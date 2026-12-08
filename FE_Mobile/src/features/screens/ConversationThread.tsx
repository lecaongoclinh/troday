import React, { useEffect, useRef, useState } from "react";
import {
    AppState,
    Image,
    Pressable,
    ScrollView,
    Text,
    TextInput,
    View,
} from "react-native";
import { randomUUID } from "expo-crypto";
import { useIsFocused } from "@react-navigation/native";
import { fillMessageGap } from "../../../../shared/api/chat-history.ts";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../../navigation/types";
import { useApp } from "../../contexts/AppContext";
import { useApi } from "../../hooks/useApi";
import { endpoint } from "../../api/catalog";
import { ApiError, safeHttpUrl } from "../../api/client";
import { isRecord } from "../../api/types";
import type { RecordValue } from "../../api/types";
import {
    Button,
    EmptyState,
    ErrorState,
    Icon,
    Loading,
    Tag,
} from "../../components/common";
import { colors, ui } from "../../theme";
import { dateTime, money } from "../../utils/format";
import { MutationAttempt } from "../forms/attempt";
import { displayFieldValue, displayValue } from "../forms/labels";

type Navigation = NativeStackNavigationProp<RootStackParamList, "Resource">;

export function canViewPost(post: RecordValue) {
    return (
        post.status === "APPROVED" &&
        (post.availabilityStatus == null ||
            post.availabilityStatus === "OPEN") &&
        isRecord(post.room) &&
        post.room.status === "AVAILABLE"
    );
}

export function postRoomLabel(post: RecordValue) {
    const room = isRecord(post.room) ? post.room : {};
    return (
        [room.code, post.title].filter(Boolean).join(" · ") ||
        "Phòng đang trao đổi"
    );
}

export function Chat(props: { conversationId: string; conversation: RecordValue; navigation: Navigation }) {
    return <ChatThread key={props.conversationId} {...props} />;
}

function ChatThread({
    conversationId,
    conversation,
    navigation,
}: {
    conversationId: string;
    conversation: RecordValue;
    navigation: Navigation;
}) {
    const app = useApp(),
        messages = useApi(79, {
            params: { conversationId },
            query: { limit: 20 },
        });
    const [history, setHistory] = useState<RecordValue[]>([]);
    const [olderCursor, setOlderCursor] = useState<string | null>(null);
    const [loadingOlder, setLoadingOlder] = useState(false);
    const initialized = useRef(false);
    const scrollToLatest = useRef(true);
    const [nearLatest, setNearLatest] = useState(true);
    const [foreground, setForeground] = useState(AppState.currentState);
    const focused = useIsFocused();
    const historyRef = useRef(history);
    historyRef.current = history;
    const readMessage = useRef<unknown>(null);
    const [syncError, setSyncError] = useState("");
    const scrollPosition = useRef({ height: 0, y: 0 });
    const prependPosition = useRef<{ height: number; y: number } | null>(null);
    const merge = (old: RecordValue[], incoming: RecordValue[]) =>
        [...new Map([...old, ...incoming].map(row => [String(row.id), row])).values()]
            .sort((a, b) => String(a.sentAt).localeCompare(String(b.sentAt)) ||
                (a.id === b.id ? 0 : BigInt(String(a.id)) < BigInt(String(b.id)) ? -1 : 1));
    useEffect(() => {
        const data = messages.result?.data;
        if (!isRecord(data) || !Array.isArray(data.items)) return;
        const controller = new AbortController();
        const last = historyRef.current.at(-1);
        const cursor = data.nextCursor == null ? null : String(data.nextCursor);
        fillMessageGap({ items: data.items.filter(isRecord), cursor }, last ? String(last.id) : undefined, async before => {
            const result = await app.client.request(endpoint(79), {
                params: { conversationId }, query: { limit: 20, before }, signal: controller.signal,
            });
            if (!isRecord(result.data) || !Array.isArray(result.data.items)) throw new Error("Dữ liệu tin nhắn không hợp lệ.");
            return { items: result.data.items.filter(isRecord), cursor: result.data.nextCursor == null ? null : String(result.data.nextCursor) };
        }).then(rows => {
            if (controller.signal.aborted) return;
            setSyncError("");
            if (rows.length && !initialized.current) {
                setOlderCursor(cursor);
                initialized.current = true;
            }
            setHistory(old => merge(old, rows));
        }).catch(() => {
            if (!controller.signal.aborted) setSyncError("Chưa đồng bộ đủ tin nhắn. Hệ thống sẽ tự thử lại.");
        });
        return () => controller.abort();
    }, [messages.result, app.client, conversationId]);
    async function loadOlder() {
        if (!olderCursor || loadingOlder) return;
        setLoadingOlder(true);
        setError("");
        try {
            const result = await app.client.request(endpoint(79), {
                params: { conversationId }, query: { limit: 20, before: olderCursor },
            });
            if (isRecord(result.data) && Array.isArray(result.data.items)) {
                const rows = result.data.items.filter(isRecord);
                scrollToLatest.current = false;
                prependPosition.current = { ...scrollPosition.current };
                setHistory(old => merge(old, rows));
                setOlderCursor(result.data.nextCursor == null ? null : String(result.data.nextCursor));
            }
        } catch (caught) {
            setError(caught instanceof Error ? caught.message : "Không tải được tin nhắn cũ.");
        } finally { setLoadingOlder(false); }
    }
    const postId =
        conversation.type === "ROOM_INQUIRY" &&
        typeof conversation.postId === "string"
            ? conversation.postId
            : "";
    const roomId =
        typeof conversation.roomId === "string" ? conversation.roomId : "";
    const linkedPost = useApi(postId ? 58 : null, { params: { postId } });
    const timeline = useApi(conversation.type === "ROOM_INQUIRY" ? 83 : null, {
        params: { conversationId },
    });
    const post =
        isRecord(linkedPost.result?.data) &&
        linkedPost.result.data.roomId === roomId
            ? linkedPost.result.data
            : undefined;
    const landlord = app.role === "landlord";
    const peer = Array.isArray(conversation.participants)
        ? conversation.participants
              .filter(isRecord)
              .find((participant) => participant.userId !== app.user?.id)
        : undefined;
    const canView =
        !!post &&
        canViewPost(post) &&
        (!landlord || typeof peer?.userId === "string");
    const [text, setText] = useState(""),
        [error, setError] = useState(""),
        [busy, setBusy] = useState(false);
    const attempt = useRef(new MutationAttempt(randomUUID));
    const messageKey = useRef(randomUUID());
    const log = useRef<React.ElementRef<typeof ScrollView>>(null);
    useEffect(() => {
        const listener = AppState.addEventListener("change", setForeground);
        return () => listener.remove();
    }, []);
    const active = focused && (foreground === "active" || foreground === null);
    useEffect(() => {
        if (!active) return;
        messages.refresh();
    }, [active, messages.refresh]);
    useEffect(() => {
        if (!active || messages.loading) return;
        const timer = setTimeout(messages.refresh, 5000);
        return () => clearTimeout(timer);
    }, [active, messages.loading, messages.refresh]);
    const lastMessageId = history.at(-1)?.id;
    useEffect(() => {
        if (!active || !nearLatest || typeof lastMessageId !== "string" || readMessage.current === lastMessageId) return;
        readMessage.current = lastMessageId;
        app.client.request(endpoint(81), {
            params: { conversationId }, body: { lastReadMessageId: lastMessageId },
        }).then(({ data }) => {
            if (isRecord(data) && data.unreadCount === 0) app.confirmChatRead(conversationId, lastMessageId);
            app.refreshChatBadge();
            app.invalidate();
        }).catch(() => {
            if (readMessage.current === lastMessageId) readMessage.current = null;
        });
    }, [active, nearLatest, lastMessageId, messages.result, app.client, app.invalidate, app.refreshChatBadge, app.confirmChatRead, conversationId]);
    async function send() {
        if (busy || !text.trim()) return;
        if (text.trim().length > 2000) {
            setError("Tin nhắn tối đa 2.000 ký tự.");
            return;
        }
        setBusy(true);
        setError("");
        try {
            const body = {
                clientMessageKey: messageKey.current,
                type: "TEXT",
                content: text.trim(),
            };
            const key = attempt.current.begin(body);
            await app.client.request(endpoint(80), {
                params: { conversationId },
                body,
                idempotencyKey: key,
            });
            attempt.current = new MutationAttempt(randomUUID);
            messageKey.current = randomUUID();
            setText("");
            scrollToLatest.current = true;
            messages.refresh();
            app.invalidate();
        } catch (caught) {
            const e =
                caught instanceof ApiError
                    ? caught
                    : new ApiError("Không thể gửi tin.");
            attempt.current.finish(e.ambiguous);
            setError(
                e.message +
                    (e.ambiguous ? " Giữ nguyên nội dung và thử lại." : ""),
            );
        } finally {
            setBusy(false);
        }
    }
    return (
        <View style={{ flex: 1, backgroundColor: colors.page }}>
            <ScrollView
                ref={log}
                style={{ flex: 1 }}
                contentContainerStyle={ui.body}
                keyboardShouldPersistTaps="handled"
                onScroll={event => {
                    const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
                    scrollPosition.current.y = contentOffset.y;
                    setNearLatest(contentSize.height - contentOffset.y - layoutMeasurement.height < 48);
                }}
                scrollEventThrottle={16}
                onContentSizeChange={(_, height) => {
                    scrollPosition.current.height = height;
                    if (prependPosition.current) {
                        const previous = prependPosition.current;
                        log.current?.scrollTo({ y: previous.y + height - previous.height, animated: false });
                        prependPosition.current = null;
                    } else if (scrollToLatest.current || nearLatest) {
                        log.current?.scrollToEnd({ animated: false });
                        scrollToLatest.current = false;
                    }
                }}
            >
                {!!syncError && <Text accessibilityRole="alert">{syncError}</Text>}
                {olderCursor && <Button secondary title={loadingOlder ? "Đang tải…" : "Tải tin nhắn cũ"} disabled={loadingOlder} onPress={loadOlder} />}
                {post && (
                    <>
                        <Text style={ui.section}>Phòng đã trao đổi</Text>
                        <RoomLink
                            post={post}
                            id={postId}
                            navigation={navigation}
                        />
                    </>
                )}
                {conversation.type === "ROOMMATE" && (
                    <Text style={ui.muted}>
                        Hai bạn đã kết nối để trao đổi về việc ở ghép.
                    </Text>
                )}
                {canView && (
                    <Button
                        secondary
                        title={landlord ? "Hẹn xem" : "Đề nghị lịch xem"}
                        icon="calendar"
                        onPress={() =>
                            navigation.navigate("Operation", {
                                endpointId: landlord ? 97 : 92,
                                initial: {
                                    conversationId,
                                    roomId,
                                    durationMinutes: 60,
                                    ...(landlord
                                        ? { tenantId: peer?.userId }
                                        : {}),
                                },
                                viewingContext: {
                                    roomLabel: postRoomLabel(post),
                                },
                                title: landlord
                                    ? "Tạo lịch xem phòng"
                                    : "Đề nghị lịch xem phòng",
                            })
                        }
                    />
                )}
                {messages.loading && !messages.result ? (
                    <Loading />
                ) : messages.error ? (
                    <ErrorState
                        error={messages.error}
                        retry={messages.refresh}
                    />
                ) : history.length ? (
                    history.map((item, index) => {
                        if (!isRecord(item)) return null;
                        const mine = item.senderId === app.user?.id;
                        return (
                            <View
                                key={
                                    typeof item.id === "string"
                                        ? item.id
                                        : index
                                }
                                style={{
                                    maxWidth: "87%",
                                    alignSelf: mine ? "flex-end" : "flex-start",
                                    backgroundColor: mine
                                        ? colors.teal
                                        : colors.white,
                                    padding: 14,
                                    borderRadius: 15,
                                    ...(mine
                                        ? { borderBottomRightRadius: 4 }
                                        : { borderBottomLeftRadius: 4 }),
                                    gap: 7,
                                }}
                            >
                                {typeof item.sharedPostId === "string" && (
                                    <SharedRoom
                                        postId={item.sharedPostId}
                                        navigation={navigation}
                                    />
                                )}
                                {typeof item.sharedPostId !== "string" && (
                                    <Text
                                        style={[
                                            ui.text,
                                            {
                                                color: mine
                                                    ? colors.white
                                                    : colors.ink,
                                            },
                                        ]}
                                    >
                                        {typeof item.content === "string"
                                            ? item.content
                                            : item.type === "POST_SHARE"
                                              ? "Tin phòng được chia sẻ"
                                              : item.type === "IMAGE"
                                                ? "Ảnh đính kèm"
                                                : "Thông báo hệ thống"}
                                    </Text>
                                )}
                                {typeof item.sentAt === "string" && (
                                    <Text
                                        style={[
                                            ui.muted,
                                            {
                                                fontSize: 10,
                                                color: mine
                                                    ? "#BDD1C2"
                                                    : colors.muted,
                                            },
                                        ]}
                                    >
                                        {dateTime(item.sentAt)}
                                    </Text>
                                )}
                            </View>
                        );
                    })
                ) : (
                    <EmptyState
                        icon="message-circle"
                        title="Bắt đầu cuộc trò chuyện"
                        description="Gửi lời chào để bắt đầu trao đổi."
                    />
                )}
                {timeline.error && (
                    <ErrorState
                        error={timeline.error}
                        retry={timeline.refresh}
                    />
                )}
                {isRecord(timeline.result?.data) && (
                    <ChatViewings
                        data={timeline.result.data}
                        navigation={navigation}
                        landlord={landlord}
                        title={post ? postRoomLabel(post) : "Phòng đã trao đổi"}
                    />
                )}
            </ScrollView>
            <View
                style={{
                    padding: 12,
                    gap: 8,
                    backgroundColor: colors.white,
                    borderTopWidth: 1,
                    borderColor: colors.line,
                }}
            >
                {post && (
                    <View style={ui.row}>
                        <Icon name="home" size={15} />
                        <Text style={[ui.muted, { flex: 1 }]} numberOfLines={1}>
                            Trao đổi về {postRoomLabel(post)}
                        </Text>
                    </View>
                )}
                <TextInput
                    accessibilityLabel="Nội dung tin nhắn"
                    editable={!busy && !attempt.current.uncertain}
                    style={[
                        ui.input,
                        {
                            minHeight: 58,
                            maxHeight: 150,
                            textAlignVertical: "top",
                            borderWidth: 0,
                        },
                    ]}
                    multiline
                    value={text}
                    onChangeText={setText}
                    placeholder="Viết lời nhắn của bạn…"
                    maxLength={2000}
                />
                {error && (
                    <Text accessibilityRole="alert" style={ui.error}>
                        {error}
                    </Text>
                )}
                <Button
                    title={
                        attempt.current.uncertain
                            ? "Thử gửi lại"
                            : "Gửi tin nhắn"
                    }
                    icon="send"
                    loading={busy}
                    disabled={!text.trim()}
                    onPress={() => void send()}
                />
            </View>
        </View>
    );
}

function ChatViewings({
    data,
    navigation,
    landlord,
    title,
}: {
    data: RecordValue;
    navigation: Navigation;
    landlord: boolean;
    title: string;
}) {
    const groups = [
        { label: "Đề nghị lịch xem", items: data.proposals, proposal: true },
        { label: "Lịch xem phòng", items: data.viewings, proposal: false },
    ];
    return groups.map(
        ({ label, items, proposal }) =>
            Array.isArray(items) &&
            items.length > 0 && (
                <View key={label} style={{ gap: 8 }}>
                    <Text style={ui.section}>{label}</Text>
                    {items.filter(isRecord).map((item) => {
                        if (typeof item.id !== "string") return null;
                        const id = item.id;
                        const decision = (decision: string) =>
                            navigation.navigate("Operation", {
                                endpointId: 93,
                                params: { proposalId: id },
                                initial: { decision },
                                title:
                                    decision === "ACCEPT"
                                        ? "Chấp nhận đề nghị"
                                        : "Từ chối đề nghị",
                            });
                        return (
                            <View key={id} style={[ui.card, { gap: 9 }]}>
                                <View style={ui.row}>
                                    <Icon name="calendar" size={17} />
                                    <Text style={[ui.text, { flex: 1 }]}>
                                        {title}
                                    </Text>
                                    <Tag
                                        text={
                                            proposal &&
                                            item.status === "ACCEPTED"
                                                ? "Đã chấp nhận"
                                                : String(
                                                      displayValue(item.status),
                                                  )
                                        }
                                    />
                                </View>
                                <Text style={ui.text}>
                                    {dateTime(item.startsAt)} (UTC+7)
                                </Text>
                                {!!item.rentalDecision &&
                                    item.status === "COMPLETED" && (
                                        <Text style={ui.muted}>
                                            {displayFieldValue(
                                                "rentalDecision",
                                                item.rentalDecision,
                                            )}
                                        </Text>
                                    )}
                                {proposal && item.status === "PENDING" && (
                                    <View
                                        style={{
                                            flexDirection: "row",
                                            flexWrap: "wrap",
                                            gap: 8,
                                        }}
                                    >
                                        {landlord ? (
                                            <>
                                                <Button
                                                    title="Chấp nhận"
                                                    onPress={() =>
                                                        decision("ACCEPT")
                                                    }
                                                />
                                                <Button
                                                    secondary
                                                    title="Từ chối"
                                                    onPress={() =>
                                                        decision("REJECT")
                                                    }
                                                />
                                            </>
                                        ) : (
                                            <Button
                                                secondary
                                                title="Rút đề nghị"
                                                onPress={() =>
                                                    navigation.navigate(
                                                        "Operation",
                                                        {
                                                            endpointId: 94,
                                                            params: {
                                                                proposalId: id,
                                                            },
                                                            title: "Rút đề nghị",
                                                        },
                                                    )
                                                }
                                            />
                                        )}
                                    </View>
                                )}
                                {!proposal && (
                                    <Button
                                        secondary
                                        title="Xem lịch hẹn"
                                        onPress={() =>
                                            navigation.push("Resource", {
                                                endpointId: 96,
                                                params: { viewingId: id },
                                                title: "Lịch xem phòng",
                                                kind: "viewing",
                                            })
                                        }
                                    />
                                )}
                            </View>
                        );
                    })}
                </View>
            ),
    );
}

function RoomLink({
    post,
    id,
    navigation,
}: {
    post: RecordValue;
    id: string;
    navigation: Navigation;
}) {
    const { baseUrl } = useApp();
    const room = isRecord(post.room) ? post.room : {};
    const image = safeHttpUrl(
        post.photoUrl ??
            (Array.isArray(post.images) ? post.images[0] : undefined),
        baseUrl,
    );
    return (
        <Pressable
            accessibilityRole="button"
            style={[ui.card, ui.row, { gap: 10, padding: 10 }]}
            onPress={() =>
                navigation.push("Resource", {
                    endpointId: 58,
                    params: { postId: id },
                    title: "Tin phòng",
                    kind: "post",
                })
            }
        >
            {image ? (
                <Image
                    source={{ uri: image }}
                    style={{ width: 54, height: 49, borderRadius: 9 }}
                />
            ) : (
                <Icon name="home" size={22} />
            )}
            <View style={{ flex: 1 }}>
                <Text style={ui.text}>{postRoomLabel(post)}</Text>
                <Text style={ui.muted}>
                    {money(room.rentAmount ?? post.rentAmount)} / tháng
                </Text>
            </View>
            <Icon name="chevron-right" size={16} />
        </Pressable>
    );
}

function SharedRoom({
    postId,
    navigation,
}: {
    postId: string;
    navigation: Navigation;
}) {
    const post = useApi(58, { params: { postId } });
    return isRecord(post.result?.data) ? (
        <RoomLink post={post.result.data} id={postId} navigation={navigation} />
    ) : (
        <Text style={ui.muted}>
            {post.error
                ? "Tin phòng không còn hiển thị."
                : "Tin phòng được chia sẻ"}
        </Text>
    );
}

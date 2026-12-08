import React, { useEffect, useRef, useState } from "react";
import {
    Image,
    Pressable,
    ScrollView,
    Text,
    TextInput,
    View,
    useWindowDimensions,
} from "react-native";
import { randomUUID } from "expo-crypto";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../../navigation/types";
import { useApp } from "../../contexts/AppContext";
import { useIsFocused } from "@react-navigation/native";
import { useApi } from "../../hooks/useApi";
import { useChatHistory } from "../../hooks/useChatHistory";
import { useListPreviews } from "../../hooks/useListPreviews";
import { useForegroundRefresh } from "../../hooks/useForegroundRefresh";
import { ViewingActions } from "../../components/ViewingActions";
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
import { messagePreview, roomName } from "../presentation";
import { chatPartner, chatTimeline, groupChatConversations } from "../../../../shared/api/chat.ts";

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

export function Chat({
    conversationId,
    conversation,
    navigation,
}: {
    conversationId: string;
    conversation: RecordValue;
    navigation: Navigation;
}) {
    const app = useApp();
    const focused = useIsFocused();
    const me = app.user?.id;
    const peer = chatPartner(conversation, me);
    const list = useApi(peer ? 77 : null, { all: true });
    const rows = Array.isArray(list.result?.data) ? list.result.data.filter(isRecord) : [];
    const group = groupChatConversations([{ ...conversation, id: conversationId }, ...rows], me)[0];
    const conversations = peer ? group.conversations : [];
    const enrich = useListPreviews(conversations, "chat-history");
    const threads = conversations.map(enrich);
    const [selectedId, setSelectedId] = useState(conversationId);
    const active = threads.find(item => item.id === selectedId) ?? threads[0];
    const activeId = typeof active?.id === "string" ? active.id : conversationId;
    const { history, refresh } = useChatHistory(conversations.map(item => String(item.id)), list.refresh);
    const [drafts, setDrafts] = useState<Record<string, string>>({});
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [busy, setBusy] = useState(false);
    const attempts = useRef(new Map<string, { messageKey: string; request: MutationAttempt }>());
    const readMessages = useRef(new Map<string, string>());
    const log = useRef<React.ElementRef<typeof ScrollView>>(null);
    const followNewMessages = useRef(true);
    const currentAttempt = attempts.current.get(activeId);
    const text = drafts[activeId] ?? "";
    const sections = chatTimeline(threads.filter(item => history[String(item.id)]), item => history[String(item.id)].messages);
    const firstRoomSection = sections.find(section => section.conversation.type === "ROOM_INQUIRY");
    const historyErrors = threads.filter(item => history[String(item.id)]?.error);
    const { client } = app;
    useEffect(() => {
        if (!focused || !activeId || !me) return;
        const latest = history[activeId]?.messages.findLast(message => typeof message.id === "string" && message.senderId !== me);
        if (!latest || typeof latest.id !== "string" || readMessages.current.get(activeId) === latest.id) return;
        const messageId = latest.id;
        readMessages.current.set(activeId, messageId);
        void client.request(endpoint(81), {
            params: { conversationId: activeId }, body: { lastReadMessageId: messageId },
        }).then(list.refresh).catch(() => {
            if (readMessages.current.get(activeId) === messageId) readMessages.current.delete(activeId);
        });
    }, [activeId, client, focused, history, list.refresh, me]);

    async function send() {
        if (!peer || !active || busy || !text.trim()) return;
        if (text.trim().length > 2000) {
            setErrors(previous => ({ ...previous, [activeId]: "Tin nhắn tối đa 2.000 ký tự." }));
            return;
        }
        const attempt = currentAttempt ?? {
            messageKey: randomUUID(),
            request: new MutationAttempt(randomUUID),
        };
        attempts.current.set(activeId, attempt);
        setBusy(true);
        setErrors(previous => ({ ...previous, [activeId]: "" }));
        try {
            const body = {
                clientMessageKey: attempt.messageKey,
                type: "TEXT",
                content: text.trim(),
            };
            const key = attempt.request.begin(body);
            await app.client.request(endpoint(80), {
                params: { conversationId: activeId },
                body,
                idempotencyKey: key,
            });
            attempts.current.delete(activeId);
            setDrafts(previous => ({ ...previous, [activeId]: "" }));
            followNewMessages.current = true;
            refresh();
            app.invalidate();
        } catch (caught) {
            const error = caught instanceof ApiError ? caught : new ApiError("Không thể gửi tin.");
            attempt.request.finish(error.ambiguous);
            if (!error.ambiguous) attempts.current.delete(activeId);
            setErrors(previous => ({
                ...previous,
                [activeId]: error.message + (error.ambiguous ? " Giữ nguyên nội dung và thử lại." : ""),
            }));
        } finally {
            setBusy(false);
        }
    }

    if (!peer || !active) return <EmptyState
        icon="message-circle"
        title="Không thể mở cuộc trò chuyện"
        description="Cuộc trò chuyện cần có đúng hai người tham gia."
    />;

    return (
        <View style={{ flex: 1, backgroundColor: colors.page }}>
            {active.type === "ROOM_INQUIRY" && (
                <ChatViewingContext key={activeId} conversation={active} peerId={String(peer.userId)} navigation={navigation} />
            )}
            <ScrollView
                ref={log}
                testID="chat-message-log"
                style={{ flex: 1 }}
                contentContainerStyle={ui.body}
                keyboardShouldPersistTaps="handled"
                scrollEventThrottle={16}
                onScroll={({ nativeEvent: { contentOffset, contentSize, layoutMeasurement } }) => {
                    followNewMessages.current = contentSize.height - layoutMeasurement.height - contentOffset.y < 96;
                }}
                onContentSizeChange={() => {
                    if (followNewMessages.current) log.current?.scrollToEnd({ animated: false });
                }}
            >
                {list.error && <ErrorState error={list.error} retry={list.refresh} />}
                {threads.some(item => !history[String(item.id)]) && <Loading />}
                {sections.map(section => {
                    const { conversation: item, messages } = section;
                    const post = linkedRoomPost(item);
                    const error = history[String(item.id)]?.error;
                    return (
                        <View key={`${item.id}:${messages[0]?.id ?? "empty"}`} style={{ gap: 8 }}>
                            {section === firstRoomSection && <Text style={ui.section}>Phòng đã trao đổi</Text>}
                            {post && typeof item.postId === "string" ? (
                                <RoomLink post={post} id={item.postId} navigation={navigation} />
                            ) : (
                                <View style={[ui.card, ui.row]}>
                                    <Icon name={item.type === "ROOMMATE" ? "users" : "home"} size={18} />
                                    <Text style={[ui.text, { flex: 1 }]}>{chatContextLabel(item)}</Text>
                                </View>
                            )}
                            {messages.map((message, index) => (
                                <ChatMessage
                                    key={String(message.id ?? index)}
                                    message={message}
                                    mine={message.senderId === me}
                                    navigation={navigation}
                                />
                            ))}
                            {!messages.length && (error
                                ? <ErrorState error={error} retry={refresh} />
                                : <Text style={ui.muted}>Gửi lời chào để bắt đầu cuộc trò chuyện.</Text>)}
                        </View>
                    );
                })}
                {historyErrors.some(item => history[String(item.id)].messages.length > 0) && (
                    <ErrorState error={new ApiError("Chưa tải được tin nhắn mới.")} retry={refresh} />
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
                <Pressable accessibilityRole="button" accessibilityLabel="Cài đặt thông báo hội thoại"
                    style={{ alignSelf: "flex-end", padding: 8 }} onPress={() => navigation.navigate("Operation", {
                        endpointId: 82, params: { conversationId: activeId }, title: "Thông báo hội thoại",
                        initial: { muted: Array.isArray(active.participants)
                            ? active.participants.filter(isRecord).find(item => item.userId === me)?.muted === true : false },
                        lockedFields: ["archived", "deleted"],
                    })}>
                    <Icon name="bell" size={18} />
                </Pressable>
                {threads.length > 1 ? (
                    <View style={{ gap: 5 }}>
                        <Text style={ui.muted}>Trao đổi về</Text>
                        <ScrollView horizontal keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 6 }}>
                            {threads.map(item => {
                                const selected = item.id === activeId;
                                return (
                                    <Pressable
                                        key={String(item.id)}
                                        accessibilityRole="radio"
                                        accessibilityState={{ selected, disabled: busy }}
                                        disabled={busy}
                                        onPress={() => setSelectedId(String(item.id))}
                                        style={[ui.card, {
                                            paddingVertical: 6, paddingHorizontal: 9, maxWidth: 235,
                                            borderColor: selected ? colors.teal : colors.line,
                                            backgroundColor: selected ? colors.soft : colors.white,
                                        }]}
                                    >
                                        <Text style={ui.text} numberOfLines={1}>{chatContextLabel(item)}</Text>
                                    </Pressable>
                                );
                            })}
                        </ScrollView>
                    </View>
                ) : active.type === "ROOM_INQUIRY" && (
                    <View style={ui.row}>
                        <Icon name="home" size={15} />
                        <Text style={[ui.muted, { flex: 1 }]} numberOfLines={1}>
                            Trao đổi về {chatContextLabel(active)}
                        </Text>
                    </View>
                )}
                <TextInput
                    accessibilityLabel="Nội dung tin nhắn"
                    editable={!busy && !currentAttempt?.request.uncertain}
                    style={[ui.input, { minHeight: 58, maxHeight: 150, textAlignVertical: "top", borderWidth: 0 }]}
                    multiline
                    value={text}
                    onChangeText={value => setDrafts(previous => ({ ...previous, [activeId]: value }))}
                    placeholder="Viết lời nhắn của bạn…"
                    maxLength={2000}
                />
                {!!errors[activeId] && <Text accessibilityRole="alert" style={ui.error}>{errors[activeId]}</Text>}
                <Button
                    title={currentAttempt?.request.uncertain ? "Thử gửi lại" : "Gửi tin nhắn"}
                    icon="send"
                    loading={busy}
                    disabled={!text.trim()}
                    onPress={() => void send()}
                />
            </View>
        </View>
    );
}

function linkedRoomPost(conversation: RecordValue) {
    const post = conversation.post;
    return isRecord(post) && post.roomId === conversation.roomId ? post : undefined;
}

function chatContextLabel(conversation: RecordValue) {
    if (conversation.type === "ROOMMATE") return "Trao đổi ở ghép";
    const post = linkedRoomPost(conversation);
    if (post) return postRoomLabel(post);
    return roomName(conversation) ?? (conversation.roomId ? `Phòng #${conversation.roomId}` : "Phòng đã trao đổi");
}

function ChatMessage({ message, mine, navigation }: {
    message: RecordValue;
    mine: boolean;
    navigation: Navigation;
}) {
    return (
        <View style={{
            maxWidth: "87%",
            alignSelf: mine ? "flex-end" : "flex-start",
            backgroundColor: mine ? colors.teal : colors.white,
            padding: 14,
            borderRadius: 15,
            ...(mine ? { borderBottomRightRadius: 4 } : { borderBottomLeftRadius: 4 }),
            gap: 7,
        }}>
            {typeof message.sharedPostId === "string" ? (
                <SharedRoom postId={message.sharedPostId} navigation={navigation} />
            ) : (
                <Text style={[ui.text, { color: mine ? colors.white : colors.ink }]}>
                    {messagePreview(message)}
                </Text>
            )}
            {typeof message.sentAt === "string" && (
                <Text style={[ui.muted, { fontSize: 10, color: mine ? "#BDD1C2" : colors.muted }]}>
                    {dateTime(message.sentAt)}
                </Text>
            )}
        </View>
    );
}

function ChatViewingContext({ conversation, peerId, navigation }: {
    conversation: RecordValue;
    peerId: string;
    navigation: Navigation;
}) {
    const { role, user } = useApp();
    const landlord = role === "landlord";
    const [expanded, setExpanded] = useState(false);
    const { height } = useWindowDimensions();
    const conversationId = String(conversation.id);
    const roomId = String(conversation.roomId ?? "");
    const post = linkedRoomPost(conversation);
    const timeline = useApi(83, { params: { conversationId } });
    useForegroundRefresh(true, timeline.refresh);
    const data = isRecord(timeline.result?.data) ? timeline.result.data : undefined;
    const viewings = Array.isArray(data?.viewings) ? data.viewings.filter(isRecord) : [];
    const proposals = Array.isArray(data?.proposals) ? data.proposals.filter(isRecord) : [];
    const records = [...viewings, ...proposals];
    const nextViewing = viewings.find(item => item.status === "SCHEDULED")
        ?? proposals.find(item => item.status === "PENDING")
        ?? records.sort((a, b) => Date.parse(String(b.startsAt)) - Date.parse(String(a.startsAt)))[0];
    const canSchedule = post && canViewPost(post) && (landlord || role === "tenant");
    const canExpand = records.length > 0 || Boolean(timeline.error);
    if (!canSchedule && !canExpand) return null;

    return (
        <View testID="chat-viewing-bar" style={{ backgroundColor: colors.white, borderBottomWidth: 1, borderColor: colors.line }}>
            <View style={[ui.row, { paddingHorizontal: 12, paddingVertical: 8 }]}>
                {canSchedule && (
                    <Button compact secondary title={landlord ? "Hẹn xem" : "Đề nghị lịch xem"}
                        onPress={() => navigation.navigate("Operation", {
                            endpointId: landlord ? 97 : 92,
                            initial: { conversationId, roomId, ...(landlord ? { tenantId: peerId } : {}) },
                            viewingContext: { roomLabel: postRoomLabel(post) },
                            title: landlord ? "Tạo lịch xem phòng" : "Đề nghị lịch xem phòng",
                        })} />
                )}
                {canExpand && (
                    <Pressable accessibilityRole="button"
                        accessibilityLabel={expanded ? "Thu gọn lịch xem phòng" : "Mở rộng lịch xem phòng"}
                        accessibilityState={{ expanded }}
                        onPress={() => setExpanded(value => !value)}
                        style={({ pressed }) => [ui.row, { flex: 1, minWidth: 0, minHeight: 44, gap: 6, opacity: pressed ? 0.65 : 1 }]}>
                        <View style={{ flex: 1, minWidth: 0 }}>
                            <Text numberOfLines={1} style={ui.text}>Lịch xem phòng{records.length > 1 ? ` (${records.length})` : ""}</Text>
                            <Text numberOfLines={1} style={ui.muted}>
                                {nextViewing ? `${dateTime(nextViewing.startsAt)} · ${displayValue(nextViewing.status)}` : "Chưa tải được lịch xem"}
                            </Text>
                        </View>
                        <Icon name={expanded ? "chevron-up" : "chevron-down"} size={18} />
                    </Pressable>
                )}
            </View>
            {expanded && canExpand && (
                <ScrollView testID="chat-viewing-details" nestedScrollEnabled keyboardShouldPersistTaps="handled"
                    style={{ maxHeight: height * 0.38 }} contentContainerStyle={{ padding: 12, gap: 12 }}>
                    {timeline.error && <ErrorState error={timeline.error} retry={timeline.refresh} />}
                    <ChatViewings viewings={viewings} proposals={proposals}
                        proposalsFirst={Boolean(nextViewing && proposals.includes(nextViewing))} navigation={navigation}
                        title={chatContextLabel(conversation)} tenantId={landlord ? peerId : user?.id}
                        ownerId={landlord ? user?.id : peerId} />
                </ScrollView>
            )}
        </View>
    );
}

function ChatViewings({
    viewings,
    proposals,
    proposalsFirst,
    navigation,
    title,
    tenantId,
    ownerId,
}: {
    viewings: RecordValue[];
    proposals: RecordValue[];
    proposalsFirst: boolean;
    navigation: Navigation;
    title: string;
    tenantId?: string;
    ownerId?: string;
}) {
    const groups = [
        { label: "Lịch xem phòng", items: viewings, proposal: false },
        { label: "Đề nghị lịch xem", items: proposals, proposal: true },
    ];
    if (proposalsFirst) groups.reverse();
    return groups.map(
        ({ label, items, proposal }) =>
            items.length > 0 && (
                <View key={label} style={{ gap: 8 }}>
                    <Text style={ui.section}>{label}</Text>
                    {items.map((item) => {
                        if (typeof item.id !== "string") return null;
                        const id = item.id;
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
                                <ViewingActions viewing={{ ...item, tenantId, landlordId: ownerId, createdById: ownerId }}
                                    proposal={proposal} navigation={navigation} />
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

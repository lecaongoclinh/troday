import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import {
    ActivityIndicator,
    AppState,
    FlatList,
    Image,
    Keyboard,
    Platform,
    Pressable,
    ScrollView,
    Text,
    TextInput,
    View,
    useWindowDimensions,
} from "react-native";
import type { NativeScrollEvent, NativeSyntheticEvent } from "react-native";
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
import { colors, fonts, ui } from "../../theme";
import { dateTime, money } from "../../utils/format";
import { MutationAttempt } from "../forms/attempt";
import { displayFieldValue, displayValue } from "../forms/labels";
import { messagePreview, roomName } from "../presentation";
import { chatMessageUnread, chatPartner, chatTimeline, groupChatConversations, readByPartner } from "../../../../shared/api/chat.ts";
import type { PeerState } from "../../../../shared/api/chatSocket.ts";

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
    const current = rows.find(item => item.id === conversationId) ?? { ...conversation, id: conversationId };
    const group = groupChatConversations([current, ...rows], me)[0];
    const conversations = peer ? group.conversations : [];
    const enrich = useListPreviews(conversations, "chat-history");
    const threads = conversations.map(enrich);
    const [selectedId, setSelectedId] = useState(conversationId);
    const active = threads.find(item => item.id === selectedId) ?? threads[0];
    const activeId = typeof active?.id === "string" ? active.id : conversationId;
    const { chat } = app;
    const [presence, setPresence] = useState<PeerState>({});
    const peerId = peer?.userId;
    useEffect(() => {
        if (focused && peerId) return chat.watch(activeId, String(peerId), setPresence);
    }, [chat, focused, activeId, peerId]);
    const { history, refresh, hasOlder, loadingOlder, olderError, loadOlder, append } =
        useChatHistory(conversations.map(item => String(item.id)), list.refresh);
    const showOlderControls = hasOlder || loadingOlder || Boolean(olderError);
    const [drafts, setDrafts] = useState<Record<string, string>>({});
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [busy, setBusy] = useState(false);
    const attempts = useRef(new Map<string, { messageKey: string; request: MutationAttempt }>());
    const readMessages = useRef(new Map<string, string>());
    const webLog = useRef<React.ElementRef<typeof ScrollView>>(null);
    const nativeLog = useRef<FlatList<React.JSX.Element>>(null);
    const followNewMessages = useRef(true);
    const [readingLatest, setReadingLatest] = useState(true);
    const [compact, setCompact] = useState(false);
    const position = useRef({ offset: 0, height: 0, viewport: 0 });
    const prependPosition = useRef<typeof position.current | null>(null);
    const pullStart = useRef<number | null>(null);
    const currentAttempt = attempts.current.get(activeId);
    const text = drafts[activeId] ?? "";
    const sections = chatTimeline(threads.filter(item => history[String(item.id)]), item => history[String(item.id)].messages);
    const latestMessageId = sections.at(-1)?.messages.at(-1)?.id;
    const firstRoomSection = sections.find(section => section.conversation.type === "ROOM_INQUIRY");
    const historyErrors = threads.filter(item => history[String(item.id)]?.error);
    const emptyThread = threads.length > 0 && threads.every(item => {
        const page = history[String(item.id)];
        return page && !page.error && !page.messages.length;
    });
    const { client, invalidate } = app;
    const readState = JSON.stringify(threads.flatMap(item => {
        const id = String(item.id);
        const latest = history[id]?.messages.findLast(message => typeof message.id === "string" && message.senderId !== me
            && (item.lastReadAt === undefined || chatMessageUnread(message, item, me)));
        return latest ? [[id, latest.id]] : [];
    }));
    const followLatest = useCallback(() => {
        if (!followNewMessages.current || prependPosition.current) return;
        webLog.current?.scrollToEnd({ animated: false });
        nativeLog.current?.scrollToOffset({ offset: 0, animated: false });
        setReadingLatest(true);
    }, []);
    useLayoutEffect(() => {
        if (focused && latestMessageId != null) followLatest();
    }, [focused, followLatest, latestMessageId]);

    function jumpToLatest() {
        prependPosition.current = null;
        followNewMessages.current = true;
        followLatest();
    }

    function loadPrevious() {
        void loadOlder(() => {
            followNewMessages.current = false;
            setReadingLatest(false);
            if (Platform.OS === "web") prependPosition.current = { ...position.current };
        });
    }

    function handleLogScroll({ nativeEvent: { contentOffset, contentSize, layoutMeasurement } }: NativeSyntheticEvent<NativeScrollEvent>) {
        const previous = position.current;
        const scrollRange = contentSize.height - layoutMeasurement.height;
        const offsetFromOldest = Platform.OS === "web" ? contentOffset.y : scrollRange - contentOffset.y;
        const nearLatest = scrollRange - offsetFromOldest < 96;
        const movedTowardOlder = Platform.OS === "web"
            ? contentOffset.y < previous.offset - 1
            : contentOffset.y > previous.height - previous.viewport - previous.offset + 1;
        position.current = { offset: offsetFromOldest, height: contentSize.height, viewport: layoutMeasurement.height };
        // Layout changes also emit scroll events. Follow the user only when the offset actually moves.
        if (nearLatest || movedTowardOlder) {
            followNewMessages.current = nearLatest;
            setReadingLatest(nearLatest);
        }
        if (movedTowardOlder && previous.offset > 12 && offsetFromOldest <= 12 && !olderError) loadPrevious();
    }

    useEffect(() => {
        if (!focused || !readingLatest || !me) return;
        const markRead = async () => {
            if (AppState.currentState && AppState.currentState !== "active") return;
            const pending = (JSON.parse(readState) as [string, string][])
                .filter(([id, messageId]) => readMessages.current.get(id) !== messageId);
            if (!pending.length) return;
            const results = await Promise.allSettled(pending.map(async ([id, messageId]) => {
                readMessages.current.set(id, messageId);
                try {
                    const body = { lastReadMessageId: messageId };
                    const ack = await chat.request("read", id, body);
                    if (ack) return false;
                    await client.request(endpoint(81), { params: { conversationId: id }, body });
                    return true;
                } catch (error) {
                    if (readMessages.current.get(id) === messageId) readMessages.current.delete(id);
                    throw error;
                }
            }));
            if (results.some(result => result.status === "fulfilled" && result.value)) invalidate();
        };
        void markRead();
        const subscription = AppState.addEventListener("change", markRead);
        return () => subscription.remove();
    }, [client, focused, invalidate, me, readState, readingLatest, chat]);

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
        chat.typing(activeId, false);
        setBusy(true);
        setErrors(previous => ({ ...previous, [activeId]: "" }));
        try {
            const body = {
                clientMessageKey: attempt.messageKey,
                type: "TEXT",
                content: text.trim(),
            };
            const key = attempt.request.begin(body);
            const ack = await chat.request("send", activeId, body);
            if (isRecord(ack?.message)) append(ack.message);
            else {
                await app.client.request(endpoint(80), {
                    params: { conversationId: activeId }, body, idempotencyKey: key,
                });
                app.invalidate();
            }
            attempts.current.delete(activeId);
            setDrafts(previous => ({ ...previous, [activeId]: "" }));
            jumpToLatest();
        } catch (caught) {
            const error = caught instanceof ApiError ? caught :
                new ApiError(caught instanceof Error ? caught.message : "Không thể gửi tin.");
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

    const logRows = [
        showOlderControls && <View key="older" style={{ minHeight: 34, alignItems: "center", justifyContent: "center" }}>
            {loadingOlder ? (
                <ActivityIndicator color={colors.teal} accessibilityLabel="Đang tải tin nhắn cũ" />
            ) : <>
                <Pressable accessibilityRole="button" onPress={loadPrevious} style={{ padding: 8 }}>
                    <Text style={[ui.text, { color: colors.teal }]}>{olderError ? "Thử lại" : "Tải tin nhắn cũ hơn"}</Text>
                </Pressable>
                {!!olderError && <Text accessibilityRole="alert" style={ui.error}>{olderError}</Text>}
            </>}
        </View>,
        list.error && <ErrorState key="conversation-error" error={list.error} retry={list.refresh} />,
        threads.some(item => !history[String(item.id)]) && <Loading key="loading" />,
        ...sections.flatMap(section => {
            const { conversation: item, messages } = section;
            const post = linkedRoomPost(item);
            const error = history[String(item.id)]?.error;
            return [
                <View key={`context:${item.id}:${messages[0]?.id ?? "empty"}`} style={{ gap: 8 }}>
                    {section === firstRoomSection && <Text style={ui.section}>Phòng đã trao đổi</Text>}
                    {post && typeof item.postId === "string" ? (
                        <RoomLink post={post} id={item.postId} navigation={navigation} />
                    ) : emptyThread && item.type === "ROOMMATE" ? (
                        <Text style={ui.muted}>Hai bạn đã kết nối để trao đổi về việc ở ghép.</Text>
                    ) : (
                        <View style={[ui.card, ui.row]}>
                            <Icon name={item.type === "ROOMMATE" ? "users" : "home"} size={18} />
                            <Text style={[ui.text, { flex: 1 }]}>{chatContextLabel(item)}</Text>
                        </View>
                    )}
                </View>,
                ...messages.map((message, index) => (
                    <ChatMessage
                        key={String(message.id ?? `${item.id}:${index}`)}
                        message={message}
                        mine={message.senderId === me}
                        receipt={message.id === latestMessageId && message.senderId === me
                            ? readByPartner(message, item, me) ? "Đã xem" : "Đã gửi" : undefined}
                        unread={chatMessageUnread(message, item, me)}
                        navigation={navigation}
                    />
                )),
                !messages.length && error && <ErrorState key={`empty:${item.id}`} error={error} retry={refresh} />,
            ];
        }),
        emptyThread && <EmptyState
            key="empty"
            icon="message-circle"
            title="Bắt đầu cuộc trò chuyện"
            description="Gửi lời chào để bắt đầu trao đổi."
        />,
        historyErrors.some(item => history[String(item.id)].messages.length > 0) && (
            <ErrorState key="message-error" error={new ApiError("Chưa tải được tin nhắn mới.")} retry={refresh} />
        ),
    ].filter(React.isValidElement);

    return (
        <View style={{ flex: 1, minHeight: 0, backgroundColor: colors.page }}
            onLayout={({ nativeEvent }) => setCompact(nativeEvent.layout.height < 410)}>
            {(presence.typing || presence.online != null) && (
                <Text style={[ui.muted, { paddingHorizontal: 16, paddingVertical: 4, color: presence.online ? colors.teal : colors.muted }]}>
                    {presence.typing ? "Đang nhập…" : presence.online ? "Trực tuyến" : "Ngoại tuyến"}
                </Text>
            )}
            {active.type === "ROOM_INQUIRY" && (
                <ChatViewingContext key={activeId} conversation={active} peerId={String(peer.userId)} navigation={navigation} />
            )}
            {Platform.OS === "web" ? (
                <ScrollView
                    ref={webLog}
                    testID="chat-message-log"
                    style={{ flex: 1, minHeight: 0 }}
                    contentContainerStyle={ui.body}
                    keyboardShouldPersistTaps="handled"
                    scrollEventThrottle={16}
                    onLayout={event => {
                        position.current.viewport = event.nativeEvent.layout.height;
                        followLatest();
                    }}
                    onScroll={handleLogScroll}
                    onTouchStart={event => {
                        pullStart.current = position.current.offset <= 12 ? event.nativeEvent.pageY : null;
                    }}
                    onTouchEnd={event => {
                        if (pullStart.current != null && event.nativeEvent.pageY - pullStart.current > 42 && !olderError)
                            loadPrevious();
                        pullStart.current = null;
                    }}
                    onContentSizeChange={(_, height) => {
                        const previous = prependPosition.current;
                        position.current.height = height;
                        if (previous) {
                            prependPosition.current = null;
                            webLog.current?.scrollTo({ y: Math.max(0, previous.offset + height - previous.height), animated: false });
                        } else followLatest();
                    }}
                >
                    {logRows}
                </ScrollView>
            ) : (
                <FlatList
                    ref={nativeLog}
                    testID="chat-message-log"
                    inverted
                    data={logRows.reverse()}
                    keyExtractor={row => String(row.key)}
                    renderItem={({ item }) => item}
                    style={{ flex: 1, minHeight: 0 }}
                    contentContainerStyle={[ui.body, { paddingTop: 28, paddingBottom: 18 }]}
                    maintainVisibleContentPosition={{ minIndexForVisible: 0, autoscrollToTopThreshold: 96 }}
                    keyboardShouldPersistTaps="handled"
                    scrollEventThrottle={16}
                    onScroll={handleLogScroll}
                />
            )}
            <View
                testID="chat-composer"
                style={{
                    flexShrink: 0,
                    padding: compact ? 8 : 12,
                    gap: compact ? 4 : 8,
                    backgroundColor: colors.white,
                    borderTopWidth: 1,
                    borderColor: colors.line,
                }}
            >
                {!readingLatest && latestMessageId != null && (
                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Về tin mới nhất"
                        onPress={() => {
                            jumpToLatest();
                            refresh();
                        }}
                        style={[ui.row, { alignSelf: "flex-end", backgroundColor: colors.soft, paddingVertical: 6, paddingHorizontal: 10, borderRadius: 16 }]}
                    >
                        <Icon name="arrow-down" size={15} />
                        <Text style={[ui.text, { color: colors.teal, fontSize: 12 }]}>Về tin mới nhất</Text>
                    </Pressable>
                )}
                {threads.length > 1 ? (
                    <View style={{ gap: 5 }}>
                        {!compact && <Text style={ui.muted}>Trao đổi về</Text>}
                        <ScrollView horizontal style={{ width: "100%", maxWidth: "100%", minWidth: 0, flexGrow: 0, flexShrink: 1 }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 6 }}>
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
                ) : !compact && active.type === "ROOM_INQUIRY" && (
                    <View style={ui.row}>
                        <Icon name="home" size={15} />
                        <Text style={[ui.muted, { flex: 1 }]} numberOfLines={1}>
                            Trao đổi về {chatContextLabel(active)}
                        </Text>
                    </View>
                )}
                <View style={[ui.row, { alignItems: "flex-end" }]}>
                    <TextInput
                        accessibilityLabel="Nội dung tin nhắn"
                        editable={!busy && !currentAttempt?.request.uncertain}
                        style={[ui.input, {
                            flex: 1, minWidth: 0, minHeight: 48, maxHeight: compact ? 84 : 150,
                            paddingVertical: 10, textAlignVertical: "center",
                            borderColor: colors.line, borderRadius: 16,
                        }]}
                        multiline
                        numberOfLines={Platform.OS === "web" ? 1 : undefined}
                        value={text}
                        onChangeText={value => {
                            chat.typing(activeId, Boolean(value.trim()));
                            setDrafts(previous => ({ ...previous, [activeId]: value }));
                        }}
                        onBlur={() => chat.typing(activeId, false)}
                        placeholder="Nhập tin nhắn…"
                        placeholderTextColor={colors.muted}
                        maxLength={2000}
                    />
                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={currentAttempt?.request.uncertain ? "Thử gửi lại" : "Gửi tin nhắn"}
                        accessibilityState={{ busy, disabled: busy || !text.trim() }}
                        disabled={busy || !text.trim()}
                        onPress={() => void send()}
                        style={({ pressed }) => ({
                            width: 48, height: 48, borderRadius: 16,
                            alignItems: "center", justifyContent: "center",
                            backgroundColor: colors.teal,
                            opacity: busy || !text.trim() ? 0.45 : pressed ? 0.8 : 1,
                        })}
                    >
                        {busy ? <ActivityIndicator size="small" color={colors.white} />
                            : <Icon name={currentAttempt?.request.uncertain ? "rotate-ccw" : "send"} color={colors.white} />}
                    </Pressable>
                </View>
                {!!errors[activeId] && <Text accessibilityRole="alert" style={ui.error}>{errors[activeId]}</Text>}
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

function ChatMessage({ message, mine, receipt, unread, navigation }: {
    message: RecordValue;
    mine: boolean;
    receipt?: string;
    unread: boolean;
    navigation: Navigation;
}) {
    const system = message.type === "SYSTEM";
    return (
        <View style={{
            maxWidth: system ? "94%" : "87%",
            alignSelf: system ? "center" : mine ? "flex-end" : "flex-start",
            backgroundColor: system ? colors.line : mine ? colors.teal : colors.white,
            padding: system ? 10 : 14,
            borderRadius: system ? 12 : 15,
            ...(!system && mine ? { borderBottomRightRadius: 4 } : {}),
            ...(!system && !mine ? { borderBottomLeftRadius: 4 } : {}),
            gap: 7,
        }}>
            {typeof message.sharedPostId === "string" ? (
                <SharedRoom postId={message.sharedPostId} navigation={navigation} />
            ) : (
                <Text style={[ui.text, { color: system ? colors.ink : mine ? colors.white : colors.ink, textAlign: system ? "center" : "left" }, unread && { fontFamily: fonts.bold }]}>
                    {messagePreview(message)}
                </Text>
            )}
            {typeof message.sentAt === "string" && (
                <Text style={[ui.muted, { fontSize: 10, color: mine && !system ? "#BDD1C2" : colors.muted, textAlign: system ? "center" : "left" }]}>
                    {dateTime(message.sentAt)}{receipt ? " · " + receipt : ""}
                </Text>
            )}
            {unread && <View accessibilityLabel="Chưa đọc" accessible testID="chat-message-unread"
                style={{ position: "absolute", right: -14, top: 20, width: 8, height: 8, borderRadius: 4, backgroundColor: colors.red }} />}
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
    useEffect(() => {
        const listener = Keyboard.addListener("keyboardDidShow", () => setExpanded(false));
        return () => listener.remove();
    }, []);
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

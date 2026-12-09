import { isRecord, type RecordValue } from "./types.ts";

export const chatPageSize = 30;

export function chatUnreadCount(value: unknown) {
    const count = Number(value ?? 0);
    return Number.isSafeInteger(count) && count > 0 ? count : 0;
}

export function chatMessageUnread(message: RecordValue, conversation: RecordValue, viewerId?: string) {
    if (!viewerId || message.senderId == null || String(message.senderId) === viewerId) return false;
    if (conversation.lastReadAt === null) return true;
    if (typeof conversation.lastReadAt !== "string" || typeof message.sentAt !== "string") return false;
    const cursor = { id: conversation.lastReadMessageId ?? "9223372036854775807", sentAt: conversation.lastReadAt };
    return compareMessages({ message, ...messageOrder(message) }, { message: cursor, ...messageOrder(cursor) }) > 0;
}

export function chatMessageQuery(before?: string) {
    return { limit: chatPageSize + 1, ...(before === undefined ? {} : { before }) };
}

export type ChatPage<T> = { messages: T[]; before?: string };

export function chatMessagePage<T extends RecordValue>(rows: readonly T[], before?: string) {
    const ordered = chronologicalMessages(rows);
    // Older servers can return the full list even when a cursor is specified.
    const boundary = before === undefined ? -1 : ordered.findIndex(row => String(row.id) === before);
    const available = boundary === -1 ? ordered : ordered.slice(0, boundary);
    const messages = available.slice(-chatPageSize);
    return {
        messages,
        before: available.length > chatPageSize && messages[0]?.id != null ? String(messages[0].id) : undefined,
    };
}

export function refreshChatPage<T extends RecordValue>(previous: ChatPage<T> | undefined, latest: ChatPage<T>): ChatPage<T> {
    if (!previous?.messages.length || !latest.before) return latest;
    const seen = new Set(previous.messages.map(message => String(message.id)));
    // If more than a page arrived, reopen the cursor to keep the history contiguous.
    if (!latest.messages.some(message => seen.has(String(message.id)))) return latest;
    return { messages: mergeChatMessages(previous.messages, latest.messages), before: previous.before };
}

export function mergeChatMessages<T extends RecordValue>(previous: readonly T[], incoming: readonly T[]) {
    const messages = new Map([...previous, ...incoming].map(message => [String(message.id), message]));
    return chronologicalMessages([...messages.values()]);
}

function chronologicalMessages<T extends RecordValue>(messages: readonly T[]) {
    return messages.map(message => ({ message, ...messageOrder(message) }))
        .sort(compareMessages).map(entry => entry.message);
}

export function compareChatRecency(a: RecordValue, b: RecordValue) {
    const latest = (conversation: RecordValue) => {
        const preview = isRecord(conversation.lastMessage) ? conversation.lastMessage : {};
        const message = {
            id: conversation.lastMessageId ?? preview.id,
            sentAt: conversation.lastMessageAt ?? preview.sentAt,
        };
        return { message, ...messageOrder(message) };
    };
    return compareMessages(latest(a), latest(b));
}

function messageOrder(message: RecordValue) {
    const sentAt = String(message.sentAt ?? "");
    const time = Date.parse(/Z$|[+-]\d{2}:\d{2}$/.test(sentAt) ? sentAt : `${sentAt}Z`);
    const fraction = (sentAt.match(/\.(\d+)/)?.[1] ?? "").padEnd(9, "0");
    return { time: Number.isNaN(time) ? 0 : time, fraction };
}

function compareMessages(a: { message: RecordValue; time: number; fraction: string }, b: typeof a) {
    return a.time - b.time || a.fraction.localeCompare(b.fraction)
        || String(a.message.id ?? "").localeCompare(String(b.message.id ?? ""), "en", { numeric: true });
}

export function chatPartner(conversation: RecordValue, viewerId?: string) {
    const people = conversation.participants;
    if (!viewerId || !Array.isArray(people) || people.length !== 2 || !people.every(isRecord)) return;
    const viewer = people.find(person => String(person.userId) === viewerId);
    const partner = people.find(person => person.userId != null && String(person.userId) !== viewerId);
    if (viewer && partner) return partner;
}

export function groupChatConversations<T extends RecordValue>(conversations: readonly T[], viewerId?: string) {
    const groups = new Map<string, { key: string; conversations: T[] }>();
    const seen = new Set<string>();
    for (const conversation of conversations) {
        if (conversation.id == null || seen.has(String(conversation.id))) continue;
        seen.add(String(conversation.id));
        const partner = chatPartner(conversation, viewerId);
        const key = partner ? `user:${partner.userId}` : `conversation:${conversation.id}`;
        const group = groups.get(key);
        if (group) group.conversations.push(conversation);
        else groups.set(key, { key, conversations: [conversation] });
    }
    return [...groups.values()];
}

export function chatTimeline<T, M extends RecordValue>(conversations: readonly T[], messagesFor: (conversation: T) => readonly M[]) {
    const sections: { conversation: T; messages: M[] }[] = [];
    const entries = conversations.flatMap(conversation => {
        const messages = messagesFor(conversation);
        if (!messages.length) sections.push({ conversation, messages: [] });
        return messages.map(message => ({ conversation, message, ...messageOrder(message) }));
    });
    entries.sort(compareMessages);
    for (const { conversation, message } of entries) {
        const previous = sections.at(-1);
        if (previous?.conversation === conversation && previous.messages.length) previous.messages.push(message);
        else sections.push({ conversation, messages: [message] });
    }
    return sections;
}

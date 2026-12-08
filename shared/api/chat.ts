import { isRecord, type RecordValue } from "./types.ts";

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
        return messages.map(message => {
            const sentAt = String(message.sentAt ?? "");
            const time = Date.parse(/Z$|[+-]\d{2}:\d{2}$/.test(sentAt) ? sentAt : `${sentAt}Z`);
            const fraction = (sentAt.match(/\.(\d+)/)?.[1] ?? "").padEnd(9, "0");
            return { conversation, message, time: Number.isNaN(time) ? 0 : time, fraction };
        });
    });
    entries.sort((a, b) => a.time - b.time || a.fraction.localeCompare(b.fraction)
        || String(a.message.id ?? "").localeCompare(String(b.message.id ?? ""), "en", { numeric: true }));
    for (const { conversation, message } of entries) {
        const previous = sections.at(-1);
        if (previous?.conversation === conversation && previous.messages.length) previous.messages.push(message);
        else sections.push({ conversation, messages: [message] });
    }
    return sections;
}

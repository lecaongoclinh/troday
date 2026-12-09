import assert from "node:assert/strict";
import test from "node:test";
import { chatMessagePage, chatMessageQuery, chatMessageUnread, chatTimeline, compareChatRecency, groupChatConversations, mergeChatMessages, refreshChatPage } from "../api/chat.ts";

test("chat contacts group separate conversations for the same participant", () => {
    const conversation = (id: string, peer: string) => ({
        id, participants: [{ userId: 1 }, { userId: peer }],
    });
    const a = conversation("a", "2");
    const b = conversation("b", "3");
    const c = conversation("c", "2");
    const legacy = { id: "legacy", participants: [{ userId: 1 }, { userId: 2 }, { userId: 3 }] };

    const groups = groupChatConversations([a, b, c, a, legacy], "1");
    assert.deepEqual(groups.map(group => group.conversations.map(row => row.id)), [["a", "c"], ["b"], ["legacy"]]);
});

test("chat history changes room context in chronological order", () => {
    const a = { id: "a", messages: [
        { id: "8", sentAt: "2026-12-08T09:00:00" },
        { id: "9", sentAt: "2026-12-08T09:00:00" },
        { id: "11", sentAt: "2026-12-08T16:00:01+07:00" },
    ] };
    const b = { id: "b", messages: [{ id: "10", sentAt: "2026-12-08T09:00:00" }] };
    const c = { id: "c", messages: [] };

    const sections = chatTimeline([b, c, a], row => row.messages);
    assert.deepEqual(
        sections.map(section => [section.conversation.id, section.messages.map(message => message.id)]),
        [["c", []], ["a", ["8", "9"]], ["b", ["10"]], ["a", ["11"]]],
    );
});

test("chat history loads 30 latest messages and can prepend an older page without overlap", () => {
    const rows = Array.from({ length: 45 }, (_, i) => ({ id: String(i + 1), sentAt: "2026-12-08T09:00:00" }));
    const latest = chatMessagePage(rows.slice(-31));
    assert.equal(latest.messages.length, 30);
    assert.deepEqual(chatMessagePage(rows.slice(-31).reverse()), latest);
    assert.deepEqual(chatMessageQuery(latest.before), { limit: 31, before: "16" });
    const older = chatMessagePage(rows.slice(0, 15), latest.before);
    assert.deepEqual(chatMessagePage(rows, latest.before), older);
    assert.equal(older.before, undefined);
    const full = mergeChatMessages(older.messages, latest.messages);
    assert.deepEqual(full, rows);

    const incoming = { id: "46", sentAt: rows[0].sentAt };
    const refreshed = refreshChatPage({ messages: full }, chatMessagePage([...rows, incoming].slice(-31)));
    assert.deepEqual(refreshed, { messages: [...rows, incoming], before: undefined });
});

test("conversation previews are ordered by latest activity, even with tied timestamps", () => {
    const time = "2026-12-09T08:55:01.123456";
    const older = { id: "12", lastMessageAt: time, lastMessageId: "110" };
    const newer = { id: "13", lastMessage: { sentAt: time, id: "111" } };
    assert.deepEqual([older, newer].sort((a, b) => compareChatRecency(b, a)), [newer, older]);
});

test("unread chat styling follows the viewer's cursor and excludes outgoing messages", () => {
    const sentAt = "2026-12-09T08:55:01.123456";
    const incoming = { id: "11", sentAt, senderId: "2" };
    assert.equal(chatMessageUnread(incoming, { lastReadAt: null }, "1"), true);
    assert.equal(chatMessageUnread(incoming, { lastReadAt: sentAt, lastReadMessageId: "10" }, "1"), true);
    assert.equal(chatMessageUnread(incoming, { lastReadAt: sentAt, lastReadMessageId: "11" }, "1"), false);
    assert.equal(chatMessageUnread(incoming, { lastReadAt: sentAt, lastReadMessageId: null }, "1"), false);
    assert.equal(chatMessageUnread({ ...incoming, senderId: 1 }, { lastReadAt: null }, "1"), false);
});

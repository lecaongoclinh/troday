import assert from "node:assert/strict";
import test from "node:test";
import { chatTimeline, groupChatConversations } from "../api/chat.ts";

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

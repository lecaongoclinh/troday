import assert from "node:assert/strict";
import test from "node:test";
import { emptyChatBadge, subscribeChatEvents, updateChatBadge, visibleChatBadge } from "../api/chat-events.ts";

test("chat events arrive before the response stream ends, including split line endings", async () => {
    const encoder = new TextEncoder();
    let stream!: ReadableStreamDefaultController<Uint8Array>;
    const body = new ReadableStream<Uint8Array>({ start(controller) { stream = controller; } });
    let stop = () => {};
    const received: string[] = [];
    const delivered = new Promise<void>(resolve => {
        stop = subscribeChatEvents(async () => ({ ok: true, body }), event => {
            received.push(event);
            if (event === "message") resolve();
        });
    });
    try {
        stream.enqueue(encoder.encode("event: connected\r\ndata: {}\r\n\r\nevent: mess"));
        stream.enqueue(encoder.encode("age\r\ndata: {}\r"));
        stream.enqueue(encoder.encode("\n\r\n"));
        await delivered;
        assert.deepEqual(received, ["connected", "message"]);
    } finally {
        stop();
        stream.close();
    }
});

test("opening chats hides the badge until the unread count grows again", () => {
    const initial = updateChatBadge(emptyChatBadge, 3);
    assert.equal(visibleChatBadge(initial), 3);
    const dismissed = { ...initial, dismissed: initial.unread };
    assert.equal(visibleChatBadge(updateChatBadge(dismissed, 3)), 0);
    const afterRead = updateChatBadge(dismissed, 1);
    assert.equal(visibleChatBadge(afterRead), 0);
    assert.equal(visibleChatBadge(updateChatBadge(afterRead, 2)), 2);
});

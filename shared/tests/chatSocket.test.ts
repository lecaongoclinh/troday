import assert from "node:assert/strict";
import test from "node:test";
import { ChatSocket, type PeerState } from "../api/chatSocket.ts";
import { readByPartner, withReadReceipt } from "../api/chat.ts";

function fixture() {
    const chat = new ChatSocket();
    const sent: Record<string, unknown>[] = [];
    let connect!: () => void;
    let disconnect!: () => void;
    let receive!: (frame: { body: string }) => void;
    chat.connect("https://example.test/api/v1/", "test-token", options => {
        assert.equal(options.brokerURL, "wss://example.test/api/v1/ws");
        assert.equal(options.connectHeaders.Authorization, "Bearer test-token");
        connect = options.onConnect;
        disconnect = options.onWebSocketClose;
        return {
            activate() { connect(); },
            async deactivate() {},
            subscribe(channel, listener) {
                assert.equal(channel, "/user/queue/chat");
                receive = listener;
            },
            publish(frame) {
                assert.equal(frame.destination, "/app/chat");
                sent.push(JSON.parse(frame.body));
            },
        };
    });
    return { chat, sent, connect, disconnect, emit: (event: object) => receive({ body: JSON.stringify(event) }) };
}

test("only transport failure allows a REST retry, business errors reject and logout cancels pending work", async () => {
    const { chat, sent, disconnect, connect, emit } = fixture();
    const body = { clientMessageKey: "same-key" };
    const pending = chat.request("send", "42", body);
    assert.equal(sent[0].clientMessageKey, "same-key");
    disconnect();
    assert.equal(await pending, null);
    assert.equal(await chat.request("read", "42", {}), null);
    connect();
    const denied = chat.request("send", "42", body);
    emit({ type: "ack", requestId: sent[0].requestId, data: { message: {} } });
    emit({ type: "error", requestId: sent[1].requestId, error: "Đã kết thúc" });
    await assert.rejects(denied, /Đã kết thúc/);
    const acknowledged = chat.request("read", "42", { lastReadMessageId: "19" });
    emit({ type: "ack", requestId: sent[2].requestId, data: { unreadCount: 0 } });
    assert.deepEqual(await acknowledged, { unreadCount: 0 });
    const beforeLogout = chat.request("send", "42", body);
    chat.close(true);
    await assert.rejects(beforeLogout, /kết thúc/);
});

test("presence is scoped to the active partner and restored on reconnect", () => {
    const { chat, sent, disconnect, connect, emit } = fixture();
    let status: PeerState = {};
    const off = chat.watch("42", "7", value => { status = value; });
    emit({ type: "presence", data: { userId: "7", online: true } });
    emit({ type: "typing", data: { userId: "8", typing: true } });
    assert.equal(status.online, true);
    assert.ok(!status.typing);
    emit({ type: "typing", data: { userId: "7", typing: true } });
    assert.equal(status.typing, true);
    disconnect();
    assert.deepEqual(status, {});
    connect();
    off();
    assert.deepEqual(sent.map(event => event.action), ["watch", "watch", "unwatch"]);
    chat.close(true);
});

test("read receipts never move backwards or change another participant's unread count", () => {
    const conversation = { id: "42", participants: [{ userId: "1" }, { userId: "2" }], unreadCount: 3 };
    const sentAt = "2026-12-01T08:11:00.000001Z";
    const receipt = { readerId: "2", conversationId: "42", lastReadAt: sentAt, lastReadMessageId: "11" };
    const next = withReadReceipt(conversation, receipt, "1");
    assert.equal(next.unreadCount, 3);
    assert.ok(readByPartner({ senderId: "1", id: "11", sentAt }, next, "1"));
    assert.ok(!readByPartner({ senderId: "1", id: "12", sentAt }, next, "1"));
    assert.equal(withReadReceipt(next, { ...receipt, lastReadMessageId: "9" }, "1"), next);
    assert.equal(withReadReceipt(next, { ...receipt, readerId: "1", unreadCount: 0 }, "1").unreadCount, 0);
});

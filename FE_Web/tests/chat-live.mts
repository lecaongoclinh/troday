// Run with node --experimental-strip-types against a disposable, seeded backend only.
import assert from 'node:assert/strict';
import { setTimeout as sleep } from 'node:timers/promises';
import { Client } from '@stomp/stompjs';
import { ChatSocket } from '../../shared/api/chatSocket.ts';

const base = process.env.TRODAY_TEST_API;
assert.ok(base && /^http:\/\/127\.0\.0\.1:\d+\/api\/v1$/.test(base) && process.env.TRODAY_ALLOW_TEST_WRITES === '1');
const sockets: ChatSocket[] = [];
const stream = new AbortController();
async function api(path, session?, body?) {
    const response = await fetch(base + path, {
        method: body ? 'POST' : 'GET',
        headers: { 'content-type': 'application/json', 'Idempotency-Key': crypto.randomUUID(),
            ...(session && { Authorization: 'Bearer ' + session.accessToken }) },
        body: body && JSON.stringify(body),
    });
    const result = await response.json();
    assert.ok(response.ok, path + ' ' + JSON.stringify(result.error));
    return result.data;
}
async function until(check: () => boolean) {
    for (let i = 0; i < 120; i++) {
        if (check()) return;
        await sleep(50);
    }
    assert.fail('Timed out waiting for ' + check);
}
async function open(session) {
    const chat = new ChatSocket();
    sockets.push(chat);
    chat.connect(base!, session.accessToken, options => new Client(options));
    await until(() => chat.connected);
    return chat;
}
const login = name => api('/auth/login', null, { identifier: name + '@troday.example', password: '123456' });
try {
    const tenant = await login('tenant01'), owner = await login('landlord01');
    const list = await api('/conversations', tenant);
    let conversation = (list.items ?? list).find(c => c.type === 'ROOM_INQUIRY'
        && c.participants.some(p => p.userId === owner.user.id));
    if (!conversation) {
        const posts = await api('/posts?pageSize=100');
        const post = (posts.items ?? posts).find(p => p.landlordId === owner.user.id);
        conversation = await api('/conversations/room-inquiries', tenant, { postId: post.id });
    }
    const id = conversation.id;
    const a = await open(tenant), b = await open(owner);
    const device = await open(owner);
    const response = await fetch(base + '/events', {
        headers: { Authorization: 'Bearer ' + owner.accessToken, Accept: 'text/event-stream' },
        signal: stream.signal,
    });
    assert.ok(response.ok);
    let events = '';
    const readEvents = (async () => {
        for await (const block of response.body!) events += new TextDecoder().decode(block);
    })().catch(error => { if (!stream.signal.aborted) throw error; });
    const received = [], reads = [];
    const synced = [], secondInbox = [];
    device.listen((type, data) => {
        if (type === 'read') synced.push(data);
        if (type === 'message') secondInbox.push(data);
    });
    b.listen((type, data) => { if (type === 'message') received.push(data); });
    a.listen((type, data) => { if (type === 'read') reads.push(data); });
    let online, typing;
    a.watch(id, owner.user.id, peer => { online = peer.online; typing = peer.typing; });
    await until(() => online === true);
    b.typing(id, true);
    await until(() => typing === true);
    const body = { type: 'TEXT', content: 'Tin nhắn thử nghiệm có dấu 🏠', clientMessageKey: crypto.randomUUID() };
    const result = await a.request('send', id, body);
    assert.ok(result?.message);
    await until(() => received.length === 1);
    await until(() => secondInbox.length === 1);
    assert.deepEqual(secondInbox, received);
    assert.deepEqual(received[0], result.message);
    assert.equal(typeof received[0].id, 'string');
    assert.equal(received[0].content, body.content);
    await until(() => events.includes('NEW_MESSAGE'));
    assert.doesNotMatch(events, /^event:\s*message\s*$/m);
    assert.ok(!events.includes(body.content));
    stream.abort();
    await readEvents;
    assert.deepEqual(await a.request('send', id, body), result);
    assert.deepEqual(await api('/conversations/' + id + '/messages', tenant, body), result);
    await assert.rejects(a.request('send', id, { ...body, content: 'Changed' }));
    const read = await b.request('read', id, { lastReadMessageId: received[0].id });
    assert.equal(read?.unreadCount, 0);
    await until(() => reads.some(r => r.readerId === owner.user.id && r.lastReadMessageId === received[0].id));
    await until(() => synced.some(r => r.readerId === owner.user.id && r.unreadCount === 0));
    assert.ok(!Object.hasOwn(reads[0], 'unreadCount'));
    assert.equal(received.length, 1);
    const other = await open(await login('admin'));
    await assert.rejects(other.request('send', id, { ...body, clientMessageKey: crypto.randomUUID() }));
    b.close(true);
    await sleep(200);
    assert.equal(online, true);
    device.close(true);
    await until(() => online === false);
    const missed = await a.request('send', id, { ...body, clientMessageKey: crypto.randomUUID() });
    const newer = await api('/conversations/' + id + '/messages?after=' + received[0].id, owner);
    assert.deepEqual(newer, [missed?.message]);
    console.log('STOMP chat passed: private delivery, multi-device presence, typing, retries, read state, access control, SSE separation and REST catch-up');
} finally {
    stream.abort();
    for (const socket of sockets) socket.close(true);
}

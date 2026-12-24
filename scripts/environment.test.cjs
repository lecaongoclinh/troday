const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const http = require('node:http');
const { once } = require('node:events');
const { text } = require('node:stream/consumers');
const { lanAddress, apiUrl, settings } = require('./environment.cjs');
const { listenForPhone } = require('../FE_Mobile/scripts/phone.cjs');

const networks = {
    'vEthernet (WSL)': [{ family: 'IPv4', internal: false, address: '172.20.0.1' }],
    'Wi-Fi': [{ family: 'IPv4', internal: false, address: '192.168.1.50' }],
    'Loopback': [{ family: 'IPv4', internal: true, address: '127.0.0.1' }],
};
test('physical phone gets LAN IP instead of loopback or virtual network', () => {
    assert.equal(lanAddress(networks), '192.168.1.50');
    assert.equal(apiUrl({}, [], networks), 'http://192.168.1.50:8081/api/v1');
    assert.equal(apiUrl({ LAN_IP: '192.168.0.99', API_PORT: '18081' }, [], networks), 'http://192.168.0.99:18081/api/v1');
});
test('web and emulator use addresses reachable from their runtime', () => {
    assert.equal(apiUrl({}, ['--web'], networks), 'http://127.0.0.1:8081/api/v1');
    assert.equal(apiUrl({}, ['--android'], networks), 'http://10.0.2.2:8081/api/v1');
    assert.throws(() => apiUrl({}, [], {}), /LAN/);
});
test('phone forwarding accepts only the selected client and a local LAN interface', async (t) => {
    // Simulate the PC and two clients on loopback without opening a LAN port.
    const hostname = '127.0.0.2';
    t.mock.method(os, 'networkInterfaces', () => ({
        wifi: [{ family: 'IPv4', address: hostname, internal: false }],
    }));
    const backend = http.createServer((req, res) => res.end(req.url));
    backend.listen(0, '127.0.0.1');
    await once(backend, 'listening');
    t.after(() => backend.close());
    const port = backend.address().port;
    await assert.rejects(listenForPhone({ hostname: '0.0.0.0', port }, '127.0.0.1'), /LAN_IP/);
    await assert.rejects(listenForPhone({ hostname, port }, hostname), /phone-ip/);
    await assert.rejects(listenForPhone({ hostname, port }, 'bad-ip'), /phone-ip/);
    const server = await listenForPhone({ hostname, port }, '127.0.0.1');
    t.after(() => server.close());
    const request = localAddress => new Promise((resolve, reject) => {
        const options = { hostname, port, path: '/api/v1/posts', localAddress, agent: false };
        http.get(options, res => resolve(text(res))).on('error', reject);
    });
    assert.equal(await request('127.0.0.1'), '/api/v1/posts');
    await assert.rejects(request('127.0.0.3'), { code: 'ECONNRESET' });
});
test('explicit hosted API takes priority and invalid URLs fail before Expo starts', () => {
    assert.equal(apiUrl({ EXPO_PUBLIC_API_BASE_URL: 'https://demo.example.com/api/v1/' }, ['--web']), 'https://demo.example.com/api/v1');
    assert.throws(() => apiUrl({ EXPO_PUBLIC_API_BASE_URL: 'https://demo.example.com' }), /api\/v1/);
    for (const url of ['https://user:secret@demo.example/api/v1', 'https://demo.example/api/v1?token=secret', 'https://demo.example/api/v1#fragment']) {
        assert.throws(() => apiUrl({ EXPO_PUBLIC_API_BASE_URL: url }), /EXPO_PUBLIC_API_BASE_URL/);
    }
    assert.throws(() => apiUrl({ API_PORT: '99999' }, ['--web']), /API_PORT/);
    assert.throws(() => apiUrl({ LAN_IP: 'http://192.168.0.1' }), /LAN_IP/);
});
test('dotenv quoting and shell > mobile > root precedence', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'troday-env-'));
    try {
        fs.mkdirSync(path.join(dir, 'FE_Mobile'));
        fs.writeFileSync(path.join(dir, '.env'), 'API_PORT=18081\nEXPO_PUBLIC_API_BASE_URL="https://root.example/api/v1"\n');
        fs.writeFileSync(path.join(dir, 'FE_Mobile/.env'), 'EXPO_PUBLIC_API_BASE_URL="https://mobile.example/api/v1"\n');
        assert.equal(settings({}, dir).API_PORT, '18081');
        assert.equal(settings({}, dir).EXPO_PUBLIC_API_BASE_URL, 'https://mobile.example/api/v1');
        assert.equal(settings({ EXPO_PUBLIC_API_BASE_URL: 'https://shell.example/api/v1' }, dir).EXPO_PUBLIC_API_BASE_URL, 'https://shell.example/api/v1');
    } finally {
        for (const file of ['.env', 'FE_Mobile/.env']) fs.unlinkSync(path.join(dir, file));
        fs.rmdirSync(path.join(dir, 'FE_Mobile'));
        fs.rmdirSync(dir);
    }
});

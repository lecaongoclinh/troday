const net = require('node:net');
const os = require('node:os');
const { once } = require('node:events');

// The backend can stay on loopback. Bind only the PC's LAN address, never all interfaces.
async function listenForPhone({ hostname, port }, phoneIp) {
    const local = Object.values(os.networkInterfaces()).flat()
        .find(ip => ip.family === 'IPv4' && !ip.internal && ip.address === hostname);
    if (!local) throw new Error('LAN_IP phải là IPv4 của máy tính. Để trống để tự nhận IP Wi-Fi.');
    if (!net.isIPv4(phoneIp) || phoneIp === hostname) {
        throw new Error('Cần nhập IPv4 của điện thoại sau --phone-ip.');
    }
    const apiPort = Number(port || 80);
    const server = net.createServer((client) => {
        if (client.remoteAddress !== phoneIp) return client.destroy();
        const backend = net.connect(apiPort, '127.0.0.1');
        const close = () => { client.destroy(); backend.destroy(); };
        client.on('error', close).on('close', close);
        backend.on('error', close);
        client.pipe(backend).pipe(client);
        // An open stream must not keep the launcher running after Expo exits.
        client.unref();
        backend.unref();
    });
    server.listen(apiPort, hostname);
    await once(server, 'listening');
    server.unref();
    return server;
}

module.exports = { listenForPhone };

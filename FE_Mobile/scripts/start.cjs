const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { root, settings, apiUrl } = require('../../scripts/environment.cjs');
const { listenForPhone } = require('./phone.cjs');

async function start() {
    const args = process.argv.slice(2);
    const phoneIndex = args.indexOf('--phone-ip');
    const phoneIp = phoneIndex === -1 ? undefined : args.splice(phoneIndex, 2)[1];
    const config = settings();
    const url = apiUrl(config, args);
    const mobile = path.join(root, 'FE_Mobile');
    const cli = path.join(mobile, 'node_modules', 'expo', 'bin', 'cli');
    if (!fs.existsSync(cli)) throw new Error('Chưa cài thư viện Mobile. Chạy npm run setup từ thư mục gốc repo.');
    console.log(`API Mobile: ${url}`);
    if (phoneIndex !== -1) {
        const incompatible = ['--web', '-w', '--android', '-a', '--localhost', '--tunnel', 'localhost', 'tunnel'];
        const otherTarget = args.flatMap(arg => arg.split('=')).some(arg => incompatible.includes(arg));
        if (config.EXPO_PUBLIC_API_BASE_URL?.trim() || otherTarget) {
            throw new Error('--phone-ip chỉ dùng cho điện thoại qua LAN với API cục bộ.');
        }
        await listenForPhone(new URL(url), phoneIp);
        console.log(`Chỉ chuyển tiếp API từ ${phoneIp} đến backend trên máy này trong phiên Expo.`);
    }
    if (args.includes('--android') && !config.EXPO_PUBLIC_API_BASE_URL) {
        console.log('Đang dùng IP Android Emulator. Với điện thoại USB, đặt EXPO_PUBLIC_API_BASE_URL trong .env.');
    }
    if (args.includes('--tunnel')) {
        console.log('Tunnel chỉ phục vụ Expo; điện thoại vẫn cần truy cập được địa chỉ API trên.');
    }
    // Do not forward root MYSQL_* secrets into the Expo build process.
    const publicEnv = Object.fromEntries(Object.entries(config).filter(([key]) => key.startsWith('EXPO_PUBLIC_')));
    const portArgs = args.some(arg => ['--port', '-p'].includes(arg) || arg.startsWith('--port=')) ? [] : ['--port', '8082'];
    const child = spawn(process.execPath, [cli, 'start', ...portArgs, ...args], {
        cwd: mobile, stdio: 'inherit',
        env: { ...process.env, ...publicEnv, EXPO_PUBLIC_API_BASE_URL: url, TRODAY_PHONE_IP: phoneIp || '' },
    });
    child.on('error', (error) => { console.error(error.message); process.exitCode = 1; });
    child.on('exit', (code) => { process.exitCode = code ?? 1; });
    // Expo shares the console and receives Ctrl+C directly on Windows.
    process.on('SIGINT', () => { if (process.platform !== 'win32') child.kill('SIGINT'); });
    process.on('SIGTERM', () => child.kill('SIGTERM'));
}

start().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
});

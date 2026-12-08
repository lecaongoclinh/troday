const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const QRCode = require('qrcode');

async function main() {
  const url = new URL(process.argv[2]);
  if (url.protocol !== 'https:' || url.username || url.password) throw new Error('A public HTTPS URL is required.');
  const output = path.resolve(process.argv[3]);
  fs.mkdirSync(output, { recursive: true });
  const buildIndex = path.join(output, 'mobile-dist/index.html');
  if (fs.existsSync(buildIndex))
    url.searchParams.set('v', createHash('sha256').update(fs.readFileSync(buildIndex)).digest('hex').slice(0, 12));
  const address = url.toString();
  const options = { errorCorrectionLevel: 'M', margin: 4, width: 640, color: { dark: '#165B4B', light: '#FFFFFF' } };
  await QRCode.toFile(path.join(output, 'troday-qr.png'), address, options);
  await QRCode.toFile(path.join(output, 'troday-qr.svg'), address, { ...options, type: 'svg' });
  const escaped = address.replace(/[&<>"']/g, value => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[value]);
  fs.writeFileSync(path.join(output, 'share.html'), `<!doctype html>
<html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Quét mã mở Trọday</title><style>
*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;background:#edf5f0;color:#20352d;font:16px/1.6 system-ui,sans-serif;padding:24px}
main{width:min(100%,460px);padding:28px;background:white;border:1px solid #d6e5dd;border-radius:24px;text-align:center}h1{font-size:26px;margin:0 0 8px}p{color:#67786f}img{display:block;width:100%;height:auto}a{display:block;padding:12px;background:#165b4b;color:white;text-decoration:none;border-radius:12px}small{display:block;margin-top:16px;overflow-wrap:anywhere}
</style><main><h1>Quét mã mở Trọday</h1><p>Dùng camera điện thoại để mở app.<br>Không cần cài đặt, dùng được qua Wi-Fi hoặc 4G.</p>
<img src="troday-qr.png" alt="Mã QR mở app Trọday"><a href="${escaped}">Mở app</a><small>${escaped}</small></main></html>`, 'utf8');
  fs.writeFileSync(path.join(output, 'public-url.txt'), address + '\n', 'utf8');
  console.log(`Public app: ${address}`);
  console.log(`QR image: ${path.join(output, 'troday-qr.png')}`);
  console.log(`QR page: ${path.join(output, 'share.html')}`);
}

main().catch(error => { console.error(error.message); process.exitCode = 1; });

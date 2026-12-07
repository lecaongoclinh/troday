const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');

async function main() {
  const output = path.resolve(__dirname, '../../.cache/share');
  const { publicUrl } = JSON.parse(fs.readFileSync(path.join(output, 'state.json'), 'utf8'));
  assert.ok(publicUrl, 'Run npm run share first');
  const entryUrl = fs.readFileSync(path.join(output, 'public-url.txt'), 'utf8').trim();
  assert.equal(new URL(entryUrl).origin, new URL(publicUrl).origin, 'The QR must open the current tunnel');
  const profile = path.join(output, 'browser-' + Date.now());
  fs.mkdirSync(profile, { recursive: true });
  const chrome = spawn(process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', [
    '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
    '--disable-background-networking', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank',
  ], { windowsHide: true, stdio: ['ignore', 'ignore', 'pipe'] });
  let socket;
  try {
    const endpoint = await new Promise((resolve, reject) => {
      let output = '';
      const timer = setTimeout(() => reject(new Error('Chrome did not start')), 15000);
      chrome.on('error', reject);
      chrome.stderr.on('data', chunk => {
        output += chunk;
        const match = output.match(/DevTools listening on (ws:\/\/\S+)/);
        if (match) { clearTimeout(timer); resolve(match[1]); }
      });
    });
    socket = new WebSocket(endpoint);
    await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
    let sequence = 0;
    const pending = new Map(), apiResponses = [], errors = [], finished = new Set(), requestHeaders = new Map();
    socket.onmessage = ({ data }) => {
      const message = JSON.parse(data);
      if (message.id) {
        const task = pending.get(message.id);
        if (!task) return;
        pending.delete(message.id); clearTimeout(task.timer);
        message.error ? task.reject(new Error(JSON.stringify(message.error))) : task.resolve(message.result);
      } else if (message.method === 'Network.requestWillBeSent' && message.params.request.url.includes('/api/v1/')) {
        requestHeaders.set(message.params.requestId, message.params.request.headers);
      } else if (message.method === 'Network.responseReceived' && message.params.response.url.includes('/api/v1/')) {
        apiResponses.push({ requestId: message.params.requestId, url: message.params.response.url, status: message.params.response.status, mimeType: message.params.response.mimeType });
      } else if (message.method === 'Network.loadingFinished') {
        finished.add(message.params.requestId);
      } else if (message.method === 'Runtime.exceptionThrown') {
        errors.push(message.params.exceptionDetails.text);
      }
    };
    const call = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
      const id = ++sequence, timer = setTimeout(() => reject(new Error('Timeout: ' + method)), 15000);
      pending.set(id, { resolve, reject, timer });
      socket.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
    });
    const { targetInfos } = await call('Target.getTargets');
    const { sessionId } = await call('Target.attachToTarget', { targetId: targetInfos.find(target => target.type === 'page').targetId, flatten: true });
    const page = (method, params = {}) => call(method, params, sessionId);
    const evaluate = async expression => {
      const result = await page('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
      if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
      return result.result.value;
    };
    const waitFor = async check => {
      for (let attempt = 0; attempt < 300; attempt++) {
        if (await check()) return;
        await new Promise(resolve => setTimeout(resolve, 100));
      }
      throw new Error('Public app did not become ready: ' + (await evaluate('document.body?.innerText || ""')).slice(0, 1000));
    };
    await page('Page.enable'); await page('Runtime.enable'); await page('Network.enable');
    await page('Network.setUserAgentOverride', {
      userAgent: 'Mozilla/5.0 (Linux; Android 15; SM-S911B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36',
      platform: 'Android',
    });
    await page('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
    await page('Page.navigate', { url: entryUrl });
    await waitFor(() => evaluate(`Boolean(document.body) && (document.body.innerText.includes('Tìm phòng phù hợp.') || [...document.querySelectorAll('button,input[type=submit]')].some(button => /visit site/i.test(button.innerText || button.value || '')))`));
    const interstitial = await evaluate(`(() => { const button = [...document.querySelectorAll('button,input[type=submit]')].find(button => /visit site/i.test(button.innerText || button.value || '')); if (!button) return false; button.click(); return true; })()`);
    await waitFor(async () => (await evaluate(`Boolean(document.body) && document.body.innerText.includes('Tìm phòng phù hợp.')`)) && apiResponses.some(response => response.status === 200));
    assert.ok(apiResponses.every(response => response.url.startsWith(publicUrl + '/api/v1/')), 'The app must use its public origin for API requests');
    await waitFor(() => Promise.resolve(apiResponses.some(response => response.url.includes('/api/v1/posts?') && finished.has(response.requestId))));
    const posts = apiResponses.find(response => response.url.includes('/api/v1/posts?') && finished.has(response.requestId));
    assert.match(posts.mimeType, /application\/json/, 'The mobile API must return JSON, not the ngrok warning with HTTP 200');
    const headers = requestHeaders.get(posts.requestId);
    assert.ok(Object.entries(headers).some(([key, value]) => key.toLowerCase() === 'ngrok-skip-browser-warning' && value === '1'));
    const responseBody = await page('Network.getResponseBody', { requestId: posts.requestId });
    const payload = JSON.parse(responseBody.base64Encoded ? Buffer.from(responseBody.body, 'base64').toString('utf8') : responseBody.body);
    assert.equal(payload.success, true);
    assert.ok(Array.isArray(payload.data.items) && payload.data.items.length > 0, 'The public app must receive real room data');
    const firstTitle = payload.data.items[0].title;
    assert.equal(typeof firstTitle, 'string');
    await waitFor(() => evaluate(`document.body.innerText.includes(${JSON.stringify(firstTitle)})`));
    assert.equal(await evaluate(`document.body.innerText.includes('Phản hồi máy chủ không đúng định dạng.')`), false);
    assert.deepEqual(errors, []);
    for (const width of [320, 390]) {
      await page('Emulation.setDeviceMetricsOverride', { width, height: 844, deviceScaleFactor: 1, mobile: true });
      assert.ok(await evaluate('document.documentElement.scrollWidth <= innerWidth'), `No overflow at ${width}px`);
    }
    await evaluate('document.fonts.ready');
    const screenshot = await page('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(output, 'app-public-mobile.png'), Buffer.from(screenshot.data, 'base64'));
    console.log(JSON.stringify({ publicUrl, entryUrl, interstitial, browser: 'Android Chrome', roomCount: payload.data.items.length, firstTitle, apiResponses, errors, mobileWidths: [320, 390], screenshot: path.join(output, 'app-public-mobile.png') }, null, 2));
  } finally {
    socket?.close();
    if (!chrome.killed) chrome.kill();
  }
}

main().catch(error => { console.error(error.message); process.exitCode = 1; });

// End-to-end checks with the installed Chrome; no browser test dependency required.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { once } = require('node:events');

async function main() {
  const root = path.resolve(__dirname, '..');
  const fixture = process.env.TRODAY_LIVE_API_URL ? { origin: process.env.TRODAY_LIVE_API_URL, live: true, close: async () => {} } : await mockBackend();
  process.env.API_PROXY_TARGET = fixture.origin;
  const { createServer } = await import('vite');
  const server = await createServer({ root, server: { host: '127.0.0.1', port: fixture.live ? 4173 : 0, strictPort: fixture.live }, mode: 'test' });
  await server.listen();
  const origin = `http://127.0.0.1:${server.httpServer.address().port}`;
  const cacheRoot = path.join(root, '.cache');
  fs.mkdirSync(cacheRoot, { recursive: true });
  const profile = fs.mkdtempSync(path.join(cacheRoot, 'browser-'));
  const screenshots = path.join(cacheRoot, 'screenshots');
  fs.mkdirSync(screenshots, { recursive: true });
  let chrome, socket;
  try {
    chrome = spawn(process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--disable-gpu', '--no-sandbox', '--no-first-run', '--no-default-browser-check', '--disable-background-networking', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { windowsHide: true, stdio: ['ignore', 'ignore', 'pipe'] });
    const endpoint = await new Promise((resolve, reject) => {
      let output = '';
      const timer = setTimeout(() => reject(new Error(`Chrome timed out: ${output.slice(-400)}`)), 20000);
      chrome.on('error', e => { clearTimeout(timer); reject(e); });
      chrome.stderr.on('data', chunk => { output += chunk; const match = output.match(/DevTools listening on (ws:\/\/\S+)/); if (match) { clearTimeout(timer); resolve(match[1]); } });
    });
    socket = new WebSocket(endpoint);
    await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
    let sequence = 0;
    const pending = new Map(), errors = [], badRequests = [], externalRequests = [];
    socket.onmessage = ({ data }) => {
      const m = JSON.parse(data);
      if (m.id) { const p = pending.get(m.id); if (p) { clearTimeout(p.timer); pending.delete(m.id); m.error ? p.reject(new Error(JSON.stringify(m.error))) : p.resolve(m.result); } }
      if (m.method === 'Runtime.exceptionThrown') { const error = m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text; errors.push(error); console.error('Browser exception:', error); }
      if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') { const error = m.params.args.map(a => a.value || a.description).join(' '); errors.push(error); console.error('Browser error:', error); }
      if (m.method === 'Network.responseReceived' && m.params.response.status >= 400) badRequests.push(`${m.params.response.status} ${m.params.response.url}`);
      if (m.method === 'Network.requestWillBeSent' && /^https?:/.test(m.params.request.url) && !m.params.request.url.startsWith(origin)) externalRequests.push(m.params.request.url);
    };
    const call = (method, params = {}, sessionId) => new Promise((resolve, reject) => { const id = ++sequence; const timer = setTimeout(() => { pending.delete(id); reject(new Error(`Timeout: ${method}`)); }, 15000); pending.set(id, { resolve, reject, timer }); socket.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) })); });
    const { targetInfos } = await call('Target.getTargets');
    const { sessionId } = await call('Target.attachToTarget', { targetId: targetInfos.find(t => t.type === 'page').targetId, flatten: true });
    const page = (method, params) => call(method, params, sessionId);
    const evaluate = async expression => { const result = await page('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text); return result.result.value; };
    const waitFor = async expression => { for (let i = 0; i < 120; i++) { if (await evaluate(expression)) return; await new Promise(r => setTimeout(r, 25)); } throw new Error(`Condition failed: ${expression}`); };
    const setInput = async (selector, value) => evaluate(`(() => { const input = document.querySelector(${JSON.stringify(selector)}); const proto = input instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype; Object.getOwnPropertyDescriptor(proto, 'value').set.call(input, ${JSON.stringify(value)}); input.dispatchEvent(new Event('input', { bubbles: true })); })()`);
    const clickText = async text => evaluate(`(() => { const button = [...document.querySelectorAll('dialog button')].find(b => b.textContent.trim() === ${JSON.stringify(text)}); if (!button) throw new Error('Missing dialog button'); button.click(); })()`);
    const shot = async name => { await evaluate('document.fonts.ready'); const { data } = await page('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false }); fs.writeFileSync(path.join(screenshots, `${name}.png`), Buffer.from(data, 'base64')); };
    await page('Page.enable'); await page('Runtime.enable'); await page('Network.enable');
    await page('Emulation.setTimezoneOverride', { timezoneId: 'Asia/Ho_Chi_Minh' });
    await page('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
    if (!fixture.live) {
      // Older WebKit has AbortController but lacks one or both static AbortSignal helpers.
      const { identifier } = await page('Page.addScriptToEvaluateOnNewDocument', {
        source: 'delete AbortSignal.any; delete AbortSignal.timeout;',
      });
      await page('Page.navigate', { url: origin });
      await waitFor('Boolean(document.querySelector(".property-card, .flow-banner"))');
      assert.equal(await evaluate('document.querySelector(".flow-banner")?.textContent ?? ""'), '', 'Guest discovery without AbortSignal helpers');
      assert.equal(await evaluate('document.querySelectorAll(".property-card").length'), 1);
      await page('Page.removeScriptToEvaluateOnNewDocument', { identifier });
      await page('Page.navigate', { url: 'about:blank' });
      await waitFor('location.href === "about:blank"');
    }
    await page('Page.navigate', { url: origin });
    await waitFor('Boolean(window.__troday) && !__troday.getState().booting && !__troday.getState().loading');
    await (fixture.live ? exerciseLive : exercise)({ assert, page, evaluate, waitFor, setInput, clickText, shot, origin, errors, badRequests, externalRequests, root, fixture });

  } finally {
    socket?.close();
    if (chrome && chrome.exitCode === null) { const ended = once(chrome, 'exit').catch(() => {}); chrome.kill(); await ended; }
    await server.close();
    await fixture.close();
    // Only remove the unique temporary Chrome profile inside this project's cache.
    const resolved = path.resolve(profile);
    if (resolved.startsWith(path.resolve(cacheRoot) + path.sep) && path.basename(resolved).startsWith('browser-')) { try { fs.rmSync(resolved, { recursive: true, force: true }); } catch { /* Chrome may briefly retain a file handle on Windows. */ } }
  }
}
async function mockBackend() {
  const http = require('node:http');
  const users = [
    { id: 1, fullName: 'Người thuê API', email: 'tenant@test.example', roles: ['TENANT'], role: 'TENANT', status: 'ACTIVE', profile: { address: 'Hà Nội', bio: '' } },
    { id: 2, fullName: 'Chủ trọ API', email: 'landlord@test.example', roles: ['LANDLORD'], role: 'LANDLORD', status: 'ACTIVE', profile: {} },
    { id: 3, fullName: 'Quản trị API', email: 'admin@test.example', roles: ['ADMIN'], role: 'ADMIN', status: 'ACTIVE', profile: {} },
    { id: 4, fullName: 'Bạn ghép API', email: 'peer@test.example', role: 'TENANT', status: 'ACTIVE', profile: {} },
    { id: 5, fullName: 'Người được mời', email: 'invitee@test.example', role: 'TENANT', status: 'ACTIVE', profile: {} },
  ];
  const rooms = [101, 102, 103].map((n, i) => ({ id: n, houseId: 11, code: `P${n}`, area: 25 + i, rentAmount: '3000000', depositAmount: '3000000', capacity: '3', status: n === 102 ? 'OCCUPIED' : 'AVAILABLE' }));
  const houses = [{ id: 11, name: 'Nhà từ API', address: '10 Đường Kiểm Thử, Hà Nội', provinceCode: '01', localityCode: '001' }];
  const posts = [201, 203].map((n, i) => ({ id: n, landlordId: 2, houseId: 11, roomId: rooms[i * 2].id, title: `Tin từ API ${n}`, content: 'Nội dung từ máy chủ', status: n === 201 ? 'APPROVED' : 'PENDING_REVIEW', availabilityStatus: 'OPEN', contentVersion: '1', amenities: ['Wi-Fi'], createdAt: `2026-11-${10 + i}T09:00:00Z` }));
  const post = p => ({ ...p, house: houses.find(h => h.id === p.houseId), room: rooms.find(r => r.id === p.roomId) });
  const serviceTerms = [{ roomServiceId: '11', houseServiceId: '21', name: 'Điện hợp đồng', unit: 'kWh', calculationMethod: 'METERED', unitPrice: '3500' }];
  const contracts = [{ id: 601, houseName: houses[0].name, roomCode: 'P102', houseAddress: houses[0].address, contractNumber: 'HD-API-601', serviceTerms, roomId: 102, houseId: 11, landlordId: 2, viewingTenantId: 1, status: 'ACTIVE', source: 'NEW_RENTAL', startDate: '2026-10-01', endDate: '2027-09-30', rentAmount: 3000000, depositAmount: 3000000, currentRevisionId: 901, members: [{ id: 801, contractId: 601, roomId: 102, tenantId: 1, fullName: users[0].fullName, status: 'ACTIVE', moveInDate: '2026-10-01' }] }];
  const revisions = [{ id: 901, contractId: 601, serviceTerms, revisionNumber: 1, status: 'CONFIRMED', content: 'Điều khoản API', startDate: '2026-10-01', endDate: '2027-09-30' }];
  const viewings = [{ id: 701, roomId: 101, houseId: 11, tenantId: 1, createdById: 2, conversationId: 501, startsAt: '2026-11-12T10:00:00', endsAt: '2026-11-12T11:00:00', status: 'COMPLETED', rentalDecision: 'WAITING' }], proposals = [], invoices = [], changes = [], joins = [];
  const conversations = [{ id: 501, type: 'ROOM_INQUIRY', roomId: 101, postId: 201, participants: users.slice(0, 2).map(({ id, fullName, role }) => ({ userId: id, fullName, role, joinedAt: '2026-11-01T10:00:00' })) }], messages = [{ id: 1101, senderId: 2, content: 'Chào bạn từ API', type: 'TEXT', sentAt: '2026-11-12T10:00:00' }];
  const services = [{ id: 1201, houseId: 11, name: 'Điện API', unit: 'kWh', unitPrice: 4000, calculationMethod: 'METERED', active: true }], settings = [], favorites = new Set(), templates = [{ id: 1301, name: 'Mẫu từ API', version: 1, content: 'Điều khoản API', active: true }, { id: 1302, name: 'Mẫu thuê theo tháng', version: 2, content: 'Điều khoản thuê theo tháng', active: true }];
  const notifications = [
    { id: 1501, type: 'CONTRACT_SENT', title: 'Contract confirmation requested', content: 'Bạn có hợp đồng mới cần xác nhận.', isRead: false, resourceType: 'CONTRACT', resourceId: 601, createdAt: '2026-12-21T11:24:00Z' },
    { id: 1502, type: 'NEW_MESSAGE', title: 'Tin nhắn mới', content: 'Bạn có tin nhắn mới', isRead: false, resourceType: 'CONVERSATION', resourceId: 501, createdAt: '2026-12-21T09:30:00Z',
      messagePreview: { senderName: 'Bảo Ngọc', content: 'Mình có thể xem phòng lúc 18 giờ không?' } },
    { id: 1503, type: 'SYSTEM', title: 'Lịch bảo trì', content: 'Hệ thống bảo trì từ 22 giờ.', isRead: false, createdAt: '2026-12-21T08:12:00Z' },
    { id: 1504, type: 'SYSTEM', title: 'Đã cập nhật hồ sơ', content: 'Đã cập nhật hồ sơ', isRead: true, createdAt: '2026-12-18T00:12:00Z' },
  ];
  const invites = [{ id: 1601, senderId: 4, receiverId: 1, status: 'PENDING', message: 'Lời mời từ API' }], lifestyles = [];
  const reports = [{ id: 1701, reportedPostId: 201, reporterId: 1, type: 'POST', reason: 'Báo cáo API', status: 'PENDING' }], audit = [], calls = [], unknown = [];
  const sessions = new Map(); let sequence = 2000, fail = null, expired = false, roommateProfile = null, heldRequest = null, heldOlderMessages = null;
  function delayNext(method, ...routes) {
    let release;
    heldRequest = { method, routes, promise: new Promise(resolve => { release = resolve; }) };
    return release;
  }
  const readCursors = new Map();
  let stream, pendingSend;
  const chatEvents = {
    emit(type, row) {
      stream.write('event: ' + type + '\r\ndata: ' + JSON.stringify(row) + '\r\n\r\n');
    },
    holdSend() {
      let release, accepted;
      const received = new Promise(resolve => { accepted = resolve; });
      pendingSend = { accepted, gate: new Promise(resolve => { release = resolve; }) };
      return { release, received };
    },
  };
  const compareMessages = (a, b) => a.sentAt.localeCompare(b.sentAt) || a.id - b.id;
  const threadMessages = id => messages.filter(m => (m.conversationId || 501) === id).sort(compareMessages);
  const readData = (id, userId) => {
    const cursor = readCursors.get(`${userId}:${id}`);
    return {
      lastReadAt: cursor?.sentAt ?? null, lastReadMessageId: cursor?.id ?? null,
      unreadCount: threadMessages(id).filter(m => m.senderId !== userId && (!cursor || compareMessages(m, cursor) > 0)).length,
    };
  };
  const roommateVotes = new Map();
  const roommateMatches = [[1801, 4, 'Phạm Gia Hân'], [1802, 5, 'Nguyễn Ngọc Mai'], [1803, 6, 'Lê Minh Phương']]
    .map(([id, tenantId, displayName]) => ({
      profile: { id, tenantId, displayName, housingStatus: 'NO_ACCOMMODATION', availableFrom: '2026-12-01', preferredLocation: 'Hà Nội', budgetMin: 2000000, budgetMax: 4000000, active: true,
        preferredGender: "FEMALE", lifestyles: [
          { code: "CLEANLINESS", label: "Gọn gàng", value: 4 },
          { code: "PETS", label: "Nuôi thú cưng", value: false },
          { code: "SMOKING", label: "Hút thuốc", value: "Không hút" },
        ] },
      explanations: ["Cùng khu vực mong muốn"],
      method: "logistic-regression", similarity: 0.85, score: 0.75, lifestyleFit: 0.8, viewerLifestyleCoverage: 0.9, feedbackRevision: `pair-v${id - 1800}`,
    }));
  const roomSearchProfiles = new Map();
  const savedRoomSearches = new Map();
  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://local'), route = url.pathname.replace(/^\/api\/v1/, ''), method = req.method;
    let raw = ''; for await (const chunk of req) raw += chunk;
    const body = raw ? JSON.parse(raw) : undefined;
    calls.push({ method, route, query: Object.fromEntries(url.searchParams), body, authorization: req.headers.authorization,
      idempotencyKey: req.headers['idempotency-key'] });
    if (method === heldRequest?.method && heldRequest.routes.includes(route)) {
      const pending = heldRequest;
      heldRequest = null;
      await pending.promise;
    }
    const reply = (data, status = 200) => {
      let pagination;
      if (method === 'GET' && status < 400 && route !== '/roommate-areas' && !route.endsWith('/messages') && (Array.isArray(data) || Array.isArray(data?.items))) {
        const rows = (Array.isArray(data) ? data : data.items).filter(row => (!url.searchParams.get('status') || row.status === url.searchParams.get('status')) && (!url.searchParams.get('q') || JSON.stringify(row).toLowerCase().includes(url.searchParams.get('q').toLowerCase())));
        const page = Number(url.searchParams.get('page') || 1), pageSize = Number(url.searchParams.get('pageSize') || 20);
        pagination = { page, pageSize, total: rows.length, totalPages: Math.ceil(rows.length / pageSize) };
        data = { ...(Array.isArray(data) ? {} : data), ...pagination, totalItems: rows.length, hasNext: page * pageSize < rows.length, items: rows.slice((page - 1) * pageSize, page * pageSize) };
      }
      res.writeHead(status, { 'Content-Type': 'application/json' });res.end(JSON.stringify(status < 400 ? { success: true, api: url.pathname, method, data, meta: { requestId: 'fixture', timestamp: new Date().toISOString(), ...(pagination ? { pagination } : {}) }, error: null, timestamp: new Date().toISOString() } : { message: data }));
    };
    if (fail && method === fail.method && route === fail.route) { const status = fail.status; fail = null; return reply('Lỗi kiểm thử có chủ đích', status); }
    const user = sessions.get(req.headers.authorization?.replace('Bearer ', ''));
    if (route === '/auth/login') { const u = users.find(u => u.email === body.identifier); if (!u || body.password !== '123456') return reply('Sai mật khẩu', 401); const token = `token-${++sequence}`; sessions.set(token, u); expired = false; return reply({ accessToken: token, refreshToken: 'never-store-this', user: u }); }
    if (route === '/auth/register') return reply({ id: ++sequence, fullName: body.fullName, roles: ['TENANT'], status: 'ACTIVE' });
    if (route === '/auth/password-resets') return reply({ selector: 'otp-selector', retryAfterSeconds: 60 });
    if (route === '/auth/password-resets/verify') return reply({ resetGrant: 'verified-reset-grant' });
    if (route === '/auth/password-resets/complete') return reply({ passwordChanged: true });
    if (method === 'GET' && ['/posts', '/recommendations/rooms'].includes(route)) { return reply(url.searchParams.get('q') === 'missing' ? [] : posts.filter(p => p.status === 'APPROVED').map(post)); }
    if (method === 'GET' && /^\/posts\/\d+$/.test(route)) { const p = posts.find(p => p.id === Number(route.split('/')[2]) && p.status === 'APPROVED'); return p ? reply(post(p)) : reply('Không tìm thấy tin', 404); }
    if (method === 'GET' && /^\/rooms\/\d+$/.test(route)) return reply(rooms.find(r => r.id === Number(route.split('/')[2])));
    if (!user || expired) return reply('Phiên đã hết hạn', 401);
    const suffixId = Number(route.match(/\/(\d+)(?:\/[^/]+)?$/)?.[1]);
    if (route === '/events') {
      stream?.end();
      stream = res;
      res.writeHead(200, { 'Content-Type': 'text/event-stream' });
      res.write('event: connected\ndata: {}\n\n');
      return;
    }
    if (route === '/me') return reply(user);
    if (route === '/auth/logout') { sessions.delete(req.headers.authorization.replace('Bearer ', '')); return reply({ revoked: true }); }
    if (route === '/me/profile') { user.fullName = body.fullName; user.profile = { ...user.profile, ...body }; return reply({ userId: user.id, ...body }); }
    if (route === '/me/notification-settings') return reply(body);
    if (route === '/me/sessions') return reply([{ id: 41, createdAt: '2026-11-01T10:00:00', expiresAt: '2026-12-01T10:00:00', revokedAt: '', isCurrent: true }, { id: 42, createdAt: '2026-11-01T10:00:00', expiresAt: '2026-12-01T10:00:00', revokedAt: '', isCurrent: false }]);
    if (method === 'DELETE' && route.startsWith('/me/sessions/')) return reply({ id: suffixId, revoked: true });
    if (route === '/me/notifications') return reply(notifications);
    if (route === '/me/notification-counts') return reply({
      notificationsUnread: notifications.filter(n => !n.isRead).length,
      messagesUnread: conversations.filter(c => c.participants.length === 2 && c.participants.some(p => p.userId === user.id))
        .reduce((sum, c) => sum + readData(c.id, user.id).unreadCount, 0),
    });
    if (/^\/me\/notifications\/\d+\/read-state$/.test(route)) { notifications.find(n => n.id === suffixId).isRead = true; return reply(notifications.find(n => n.id === suffixId)); }
    if (route === '/me/notifications/read-all') { notifications.forEach(n => n.isRead = true); return reply({ updatedCount: 1 }); }
    if (route === '/admin/identity-verifications') return reply(Array.from({ length: 23 }, (_, i) => ({
      id: i + 1, tenantId: 1000 + i, status: 'PENDING', createdAt: '2026-12-01T09:00:00',
    })));
    if (method === 'GET' && /\/(?:identity|landlord)-verifications$/.test(route)) return reply([]);
    if (route === '/me/favorites') return reply([...favorites].map(postId => ({ postId, post: posts.some(p => p.id === postId) ? post(posts.find(p => p.id === postId)) : null })));
    if (route.startsWith('/me/favorites/')) { method === 'PUT' ? favorites.add(suffixId) : favorites.delete(suffixId); return reply({ postId: suffixId, saved: method === 'PUT' }); }
    if (route === '/roommate-areas') return reply([
      { code: '01', provinceCode: '01', label: 'Thành phố Hà Nội' },
      { code: '00166', provinceCode: '01', label: 'Phường Cầu Giấy, Thành phố Hà Nội' },
    ]);
    if (route === '/me/roommate-profile') {
      if (method === 'GET') return roommateProfile ? reply(roommateProfile) : reply('Chưa có hồ sơ', 404);
      if (body.criteria) lifestyles.splice(0, lifestyles.length, ...body.criteria.map(c => ({ ...c, selfValue: JSON.stringify(c.selfValue), preferredValue: JSON.stringify(c.preferredValue) })));
      roommateProfile = { id: 1801, tenantId: user.id, ...body, preferredLocation: 'Thành phố Hà Nội', profileVersion: (roommateProfile?.profileVersion || 0) + 1 };
      return reply(roommateProfile);
    }
    if (route === '/me/room-search-profile') {
      if (method === 'PUT') roomSearchProfiles.set(user.id, body);
      return reply(roomSearchProfiles.get(user.id) ?? null);
    }
    if (route === '/me/room-saved-search') {
      if (method === 'PUT') savedRoomSearches.set(user.id, body);
      return reply(savedRoomSearches.get(user.id) ?? null);
    }
    if (route === '/roommate-matches') return reply(roommateMatches.filter(({ profile }) => url.searchParams.get('reviewed') === 'liked'
      ? roommateVotes.get(profile.id) === true : !roommateVotes.has(profile.id)));
    if (/^\/roommate-matches\/\d+\/feedback$/.test(route) && method === 'PUT') {
      const profileId = Number(route.split('/')[2]);
      roommateVotes.set(profileId, body.suitable);
      if (!body.sendInvitation) return reply({ recorded: true });
      invites.push({ id: 1602, senderId: user.id, receiverId: roommateMatches.find(m => m.profile.id === profileId).profile.tenantId, receiverName: 'Nguyễn Ngọc Mai', status: 'PENDING', message: 'Lời mời ở ghép từ thao tác vuốt phải' });
      return reply({ recorded: true, invitationStatus: 'SENT', invitationId: 1602 });
    }
    if (route === '/lifestyle-criteria') return reply([
      { id: 1, code: 'SMOKING', name: 'Hút thuốc', valueType: 'BOOLEAN', allowedValues: '[true,false]', active: true },
      { id: 2, code: 'CLEANLINESS', name: 'Mức độ gọn gàng (1–5)', valueType: 'NUMBER', active: true },
      { id: 4, code: 'SLEEP_TIME', name: 'Giờ ngủ thường ngày', valueType: 'TIME', active: true },
      { id: 3, code: 'NOISE_LEVEL', name: 'Mức độ tiếng ồn (1 yên tĩnh, 5 náo nhiệt)', valueType: 'NUMBER', active: true },
    ]);
    if (route === '/me/roommate-profile/lifestyles') { if (method === 'GET') return reply(lifestyles); lifestyles.splice(0, lifestyles.length, ...body.criteria.map(c => ({ ...c, selfValue: JSON.stringify(c.selfValue), preferredValue: JSON.stringify(c.preferredValue) }))); return reply({ profileVersion: 2, items: lifestyles }); }
    if (route === '/roommate-requests') return reply({ items: invites, counts: { incoming: 1, outgoing: 0 } });
    if (/^\/roommate-requests\/\d+\/response$/.test(route)) { const i = invites.find(i => i.id === suffixId); i.status = body.decision === 'ACCEPT' ? 'ACCEPTED' : 'REJECTED'; return reply({ request: i, conversationId: null }); }
    if (/^\/roommate-requests\/\d+\/conversation$/.test(route)) { if (!conversations.some(c => c.id === 502)) conversations.push({ id: 502, type: 'ROOMMATE', participants: [{ userId: 1, joinedAt: '2026-11-01' }, { userId: 4, joinedAt: '2026-11-01' }] }); return reply(conversations.find(c => c.id === 502)); }
    if (/^\/roommate-requests\/\d+\/(?:cancel|end)$/.test(route)) { const i = invites.find(i => i.id === suffixId); i.status = 'CANCELLED'; return reply(i); }
    if (route === '/conversations') return reply(conversations.map(c => ({ ...c, ...readData(c.id, user.id), lastMessage: threadMessages(c.id).at(-1) })));
    if (route === '/conversations/room-inquiries') return reply(conversations[0]);
    if (/^\/conversations\/\d+\/messages$/.test(route)) {
      if (method === 'GET') {
        const before = url.searchParams.get('before');
        if (before && heldOlderMessages) {
          const held = heldOlderMessages;
          heldOlderMessages = null;
          await held;
        }
        const rows = threadMessages(suffixId);
        const after = url.searchParams.get('after');
        if (after) return reply(rows.slice(rows.findIndex(m => String(m.id) === after) + 1).slice(0, Number(url.searchParams.get('limit'))));
        const end = before ? rows.findIndex(m => String(m.id) === before) : rows.length;
        return reply(rows.slice(0, end).slice(-Number(url.searchParams.get('limit') || 30)));
      }
      const m = { id: ++sequence, conversationId: suffixId, senderId: user.id, type: body.type, content: body.content, sentAt: '2026-11-13T14:00:00' };
      messages.push(m);
      if (pendingSend) {
        const held = pendingSend;
        pendingSend = null;
        held.accepted({ ...m, clientMessageKey: body.clientMessageKey });
        await held.gate;
      }
      return reply({ message: m, eventId: `message:${m.id}` });
    }
    if (/^\/conversations\/\d+\/read-state$/.test(route)) {
      const cursor = threadMessages(suffixId).find(m => String(m.id) === String(body.lastReadMessageId));
      if (cursor) readCursors.set(`${user.id}:${suffixId}`, cursor);
      return reply({ conversationId: suffixId, ...readData(suffixId, user.id) });
    }
    if (/^\/conversations\/\d+\/post-shares$/.test(route)) { const m = { id: ++sequence, conversationId: suffixId, senderId: user.id, type: 'POST_SHARE', sentAt: '2026-11-13T14:00:00', sharedPostId: body.postId }; messages.push(m); return reply(m); }
    if (/^\/conversations\/\d+\/preferences$/.test(route)) return reply({ conversationId: suffixId, ...body });
    if (route === '/viewing-proposals') { if (method === 'GET') return reply(proposals); const p = { ...body, id: ++sequence, tenantId: user.id, landlordId: 2, status: 'PENDING' }; proposals.push(p); return reply(p); }
    if (/^\/viewing-proposals\/\d+\/decision$/.test(route)) { const p = proposals.find(p => p.id === suffixId); p.status = body.decision === 'ACCEPT' ? 'ACCEPTED' : 'REJECTED'; if (p.status === 'ACCEPTED') viewings.push({ ...p, id: ++sequence, createdById: 2, status: 'SCHEDULED', rentalDecision: 'WAITING' }); return reply({ proposal: p, viewing: viewings.at(-1) }); }
    if (/^\/viewing-proposals\/\d+\/withdraw$/.test(route)) { const p = proposals.find(p => p.id === suffixId); p.status = 'WITHDRAWN'; return reply(p); }
    if (route === '/viewings') {
      if (method === 'GET') return reply(viewings);
      const viewing = { ...body, id: ++sequence, createdById: user.id, status: 'SCHEDULED', rentalDecision: 'WAITING' };
      viewings.push(viewing);
      return reply(viewing);
    }
    if (/^\/viewings\/\d+\/rental-decision$/.test(route)) { const v = viewings.find(v => v.id === suffixId); v.rentalDecision = body.decision === 'AGREE' ? 'AGREED' : 'DECLINED'; return reply(v); }
    if (/^\/viewings\/\d+\/(?:attendance|cancel)$/.test(route)) { const v = viewings.find(v => v.id === suffixId); v.status = route.endsWith('/cancel') ? 'CANCELLED' : body.outcome === 'ATTENDED' ? 'COMPLETED' : 'NO_SHOW'; return reply(v); }
    if (/^\/viewings\/\d+\/contract-impact$/.test(route)) {
      const viewing = viewings.find(v => v.id === suffixId);
      const room = rooms.find(r => r.id === viewing.roomId);
      return reply({ futureViewingsCount: 1, pendingProposalsCount: 0, rentAmount: room.rentAmount });
    }
    if (route === '/houses') { if (method === 'POST') { const h = { ...body, id: ++sequence }; houses.push(h); return reply(h); } return reply(houses.map(h => ({ ...h, rooms: rooms.filter(r => r.houseId === h.id) }))); }
    if (/^\/houses\/\d+$/.test(route)) { const h = houses.find(h => h.id === suffixId); Object.assign(h, body); return reply(h); }
    if (/^\/houses\/\d+\/rooms$/.test(route)) { const r = { ...body, id: ++sequence, houseId: suffixId }; rooms.push(r); return reply(r); }
    if (/^\/rooms\/\d+$/.test(route) && method === 'PATCH') { const r = rooms.find(r => r.id === suffixId); Object.assign(r, body); return reply(r); }
    if (/^\/rooms\/\d+\/capacity$/.test(route) && method === 'PUT') { const r = rooms.find(r => r.id === suffixId); r.capacity = body.capacity; return reply(r); }
    if (/^\/houses\/\d+\/verifications$/.test(route) || route === '/admin/house-verifications') return reply([{ id: 61, houseId: 11, rightType: 'OWNER', scopeDescription: 'Toàn bộ nhà', status: 'APPROVED', validFrom: '2026-01-01' }]);
    if (/^\/houses\/\d+\/services(?:\/\d+)?$/.test(route)) { if (method === 'GET') return reply(services.filter(s => s.houseId === suffixId)); if (method === 'PATCH') { const s = services.find(s => s.id === Number(route.split('/').at(-1))); Object.assign(s, body); return reply(s); } const s = { id: ++sequence, houseId: Number(route.split('/')[2]), ...body }; services.push(s); return reply(s); }
    if (/^\/rooms\/\d+\/service-settings$/.test(route)) return reply(settings);
    if (/^\/rooms\/\d+\/service-settings\/\d+$/.test(route)) return reply({ roomId: Number(route.split('/')[2]), houseServiceId: Number(route.split('/').at(-1)), active: body.active });
    if (route === '/landlord/posts') return reply(posts.filter(p => {
      const { houseId, roomId, createdFrom, createdTo } = Object.fromEntries(url.searchParams);
      const date = p.createdAt?.slice(0, 10);
      return (!houseId || p.houseId === Number(houseId)) && (!roomId || p.roomId === Number(roomId))
        && (!createdFrom || date >= createdFrom) && (!createdTo || date <= createdTo);
    }).map(post));
    if (route === '/admin/posts') return reply(posts.map(post));
    if (route === '/posts' && method === 'POST') { const p = { ...body, id: ++sequence, roomId: Number(body.roomId), houseId: 11, landlordId: user.id, status: 'PENDING_REVIEW', contentVersion: '1' }; posts.push(p); return reply(post(p)); }
    if (/^\/posts\/\d+$/.test(route) && method === 'PATCH') { const p = posts.find(p => p.id === suffixId); Object.assign(p, body, { roomId: Number(body.roomId), status: 'PENDING_REVIEW' }); return reply(post(p)); }
    if (/^\/(?:admin\/)?posts\/\d+\/(?:decision|hide|restore)$/.test(route)) { const p = posts.find(p => p.id === suffixId); p.status = route.endsWith('/hide') ? 'HIDDEN' : body.decision === 'REJECT' ? 'REJECTED' : 'APPROVED'; return reply(post(p)); }
    if (route === '/contracts') { if (method === 'GET') return reply(contracts); const v = viewings.find(v => v.id === Number(body.viewingId)); const c = { id: ++sequence, contractNumber: body.contractNumber, roomId: v.roomId, houseId: 11, landlordId: user.id, viewingTenantId: v.tenantId, viewingId: v.id, status: 'PENDING_CONFIRMATION', source: 'NEW_RENTAL', ...body, currentRevisionId: ++sequence, members: [{ id: ++sequence, tenantId: v.tenantId, fullName: 'Người thuê API', status: 'PLANNED' }] }; contracts.push(c); revisions.push({ id: c.currentRevisionId, contractId: c.id, revisionNumber: 1, status: 'PENDING_CONFIRMATION', content: body.content }); return reply(c); }
    if (/^\/contracts\/\d+\/revisions$/.test(route)) return reply(revisions.filter(r => r.contractId === suffixId));
    if (/^\/contracts\/\d+\/change-requests$/.test(route)) {
      if (method === 'GET') return reply(changes.filter(c => c.contractId === suffixId));
      const change = { id: ++sequence, contractId: suffixId, requestedById: user.id, type: body.type,
        status: 'PENDING', requestedEffectiveDate: body.effectiveDate, baseRevisionId: body.baseRevisionId,
        proposalHash: `proposal-${sequence}`, proposalSnapshot: JSON.stringify(body) };
      changes.push(change);
      return reply(change);
    }
    if (/^\/contract-change-requests\/\d+\/(decision|confirm|cancel|apply)$/.test(route)) {
      const change = changes.find(row => row.id === suffixId);
      if (route.endsWith('/apply')) {
        if (change.status !== 'READY_TO_APPLY') return reply('Yêu cầu chưa đủ xác nhận', 409);
        change.status = 'COMPLETED';
        const contract = contracts.find(row => row.id === change.contractId);
        contract.endDate = JSON.parse(change.proposalSnapshot).newEndDate;
        contract.currentRevisionId = change.proposedRevisionId;
      }
      else if (route.endsWith('/cancel')) change.status = 'CANCELLED';
      else if (route.endsWith('/confirm')) {
        if (change.status !== 'APPROVED_WAITING_CONFIRMATION' || body.proposalHash !== change.proposalHash ||
            body.proposedRevisionId !== change.proposedRevisionId) return reply('Phương án đã thay đổi', 409);
        change.status = 'READY_TO_APPLY';
      }
      else if (body.decision === 'REJECT') change.status = 'REJECTED';
      else {
        if (body.proposalHash !== change.proposalHash) return reply('Đề nghị đã thay đổi', 409);
        change.status = 'APPROVED_WAITING_CONFIRMATION';
        change.proposalHash = `reviewed-${change.id}`;
        change.proposedRevisionId = ++sequence;
        change.proposalSnapshot = JSON.stringify({ ...JSON.parse(change.proposalSnapshot), ...body.amendment });
      }
      return reply(change);
    }
    if (/^\/contracts\/\d+\/transfer-options$/.test(route)) return reply([{ roomId: 103, code: 'P103' }]);
    if (/^\/contracts\/\d+\/(?:confirm|move-ins|cancel)$/.test(route)) { const c = contracts.find(c => c.id === suffixId); c.status = route.endsWith('/confirm') ? 'CONFIRMED' : route.endsWith('/cancel') ? 'CANCELLED' : 'ACTIVE'; if (c.status === 'ACTIVE') c.members.forEach(m => m.status = 'ACTIVE'); return reply(c); }
    if (route === '/occupant-email-invitations/claim') return reply({ id: 99, status: 'PENDING_CONSENT' });
    if (route.endsWith('/join-candidates/search')) {
      const person = users.find(item => body.query === 'duoc moi' ? item.id === 5 : item.email === body.query);
      return reply({ items: person ? [{ id: person.id, fullName: person.fullName, maskedContact: 'inv***@test.example' }] : [],
        canInviteByEmail: !person && body.query.includes('@') });
    }
    if (route.endsWith('/occupant-email-invitations')) return reply(method === 'GET' ? [] : { id: 99, ...body, deliveryStatus: 'QUEUED' });
    if (route === '/occupant-join-requests') {
      if (method === 'GET') return reply(joins.filter(j => [j.applicantId, j.requestedById, j.landlordId].includes(user.id)));
      const applicant = users.find(u => u.id === Number(body.applicantId) || u.email === body.applicantContact);
      const contract = contracts.find(c => c.id === Number(body.contractId));
      const join = { ...body, id: ++sequence, contractId: contract.id, contractNumber: contract.contractNumber, landlordId: contract.landlordId,
        roomCode: rooms.find(r => r.id === contract.roomId).code, applicantId: applicant.id, applicantName: applicant.fullName,
        requestedById: user.id, status: 'PENDING_CONSENT', representativeConsented: body.representativeConsent, applicantConsented: false };
      joins.push(join);
      return reply(join);
    }
    if (/^\/occupant-join-requests\/\d+\/(consents|approve|complete)$/.test(route)) {
      const join = joins.find(j => j.id === suffixId);
      if (route.endsWith('/consents')) { join.applicantConsented = true; join.status = 'PENDING_LANDLORD'; }
      else if (route.endsWith('/approve')) join.status = 'APPROVED';
      else join.status = 'COMPLETED';
      return reply(join);
    }
    if (/^\/contracts\/\d+\/invoice-preview$/.test(route)) {
      const contract = contracts.find(c => c.id === suffixId);
      const billingPeriod = url.searchParams.get('billingPeriod');
      const payers = contract.members.filter(m => m.status === 'ACTIVE').map(m => ({ id: m.id, name: m.fullName }));
      return reply({
        contractId: contract.id, roomId: contract.roomId, billingPeriod, rentAmount: contract.rentAmount,
        occupantCountAtBilling: payers.length, defaultPayerId: payers[0].id, payers, previewVersion: 'reviewed-invoice',
        services: [
          { roomServiceId: 81, name: 'Điện', unit: 'kWh', calculationMethod: 'METERED', unitPrice: 3500, previousReading: '120.000', previousBillingPeriod: '2026-11-01' },
          { roomServiceId: 82, name: 'Internet', unit: 'phòng', calculationMethod: 'PER_ROOM', unitPrice: 150000, previousReading: null },
        ],
      });
    }
    if (/^\/houses\/\d+\/invoice-batch-preview$/.test(route)) {
      const billingPeriod = url.searchParams.get('billingPeriod');
      return reply({
        houseId: suffixId, billingPeriod,
        rooms: [
          { contractId: 601, roomCode: 'P102', contractNumber: 'HD-API-601', blockedReason: 'Đã có hóa đơn trong kỳ' },
          { contractId: 610, roomCode: 'P101', contractNumber: 'HD-API-610', baseTotal: 1150000, previewVersion: 'first-room',
            rentAmount: 1000000, occupantCountAtBilling: 2, defaultPayerId: 801,
            payers: [{ id: 801, name: 'Nguyễn Văn An' }, { id: 802, name: 'Võ Thanh Hà' }],
            fixedServices: [{ roomServiceId: 82, name: 'Internet', unit: 'phòng', calculationMethod: 'PER_ROOM', unitPrice: 150000 }],
            services: [{ roomServiceId: 81, name: 'Điện', unit: 'kWh', calculationMethod: 'METERED', unitPrice: 3500, previousReading: '120.000' }] },
          { contractId: 611, roomCode: 'P103', contractNumber: 'HD-API-611', baseTotal: 1000000, previewVersion: 'second-room',
            rentAmount: 1000000, occupantCountAtBilling: 1, defaultPayerId: 803,
            payers: [{ id: 803, name: 'Đinh Hoàng Duy' }], fixedServices: [],
            services: [{ roomServiceId: 83, name: 'Nước', unit: 'm³', calculationMethod: 'METERED', unitPrice: 15000, previousReading: null }] },
        ].map(room => {
          const invoice = invoices.find(i => i.contractId === room.contractId && i.period === billingPeriod && i.status !== 'CANCELLED');
          return invoice ? { ...room, services: [], invoiceId: invoice.id, invoiceStatus: invoice.status,
            blockedReason: 'Đã có hóa đơn trong kỳ' } : room;
        }),
      });
    }
    if (/^\/houses\/\d+\/invoice-batches$/.test(route)) {
      const created = body.rooms.map(({ contractId, readings, extras = [], payerRoomTenantId }) => {
        const electricity = Number(contractId) === 610;
        const reading = readings[0];
        const previous = Number(reading.previousReading ?? 120);
        const current = Number(reading.currentReading);
        const price = electricity ? 3500 : 15000;
        const items = [
          { id: ++sequence, type: 'RENT', name: 'Tiền phòng', quantity: 1, unitPrice: 1000000, amount: 1000000 },
          { id: ++sequence, type: 'SERVICE', name: electricity ? 'Điện' : 'Nước', calculationMethod: 'METERED',
            quantity: current - previous, unitPrice: price, amount: (current - previous) * price, previousReading: previous, currentReading: current },
          ...(electricity ? [{ id: ++sequence, type: 'SERVICE', name: 'Internet', quantity: 1, unitPrice: 150000, amount: 150000 }] : []),
        ];
        items.push(...extras.map(item => ({ ...item, type: 'OTHER', amount: item.quantity * item.unitPrice })));
        const invoice = { id: ++sequence, contractId: Number(contractId), roomId: electricity ? 101 : 103, payerId: payerRoomTenantId,
          period: body.billingPeriod, dueDate: body.dueDate, status: body.issueImmediately ? 'UNPAID' : 'DRAFT', items, total: items.reduce((sum, item) => sum + item.amount, 0) };
        invoices.push(invoice);
        return { contractId, roomCode: electricity ? 'P101' : 'P103', invoice };
      });
      return reply({ created, skipped: [] });
    }
    if (route === '/invoices' && method === 'GET') {
      const houseId = url.searchParams.get('houseId'), q = url.searchParams.get('q')?.toLowerCase();
      const items = invoices.filter(i => (url.searchParams.get('audience') !== 'tenant' || i.status !== 'DRAFT')
        && (!houseId || String(rooms.find(r => r.id === i.roomId)?.houseId) === houseId)
        && (!q || JSON.stringify(i).toLowerCase().includes(q)));
      if (!url.searchParams.has('includeSummary')) return reply(items);
      const paid = items.filter(i => i.status === 'PAID');
      const outstanding = items.filter(i => ['UNPAID', 'OVERDUE'].includes(i.status));
      const sum = rows => rows.reduce((total, i) => total + Number(i.total), 0);
      return reply({ items, summary: {
        invoiceCount: items.length, paidCount: paid.length, paidTotal: sum(paid),
        outstandingCount: outstanding.length, outstandingTotal: sum(outstanding),
        overdueCount: items.filter(i => i.status === 'OVERDUE').length,
      } });
    }
    if (route === '/invoices') { const i = { ...body, items: body.items.map(item => item.calculationMethod === 'METERED'
      ? { ...item, inheritedReading: '120.000', previousReading: '120.000', currentReading: '150.000' } : item), id: ++sequence, contractId: Number(body.contractId), roomId: contracts.find(c => c.id === Number(body.contractId)).roomId, payerId: body.payerRoomTenantId, period: body.billingPeriod, status: 'DRAFT', total: body.items.reduce((a, i) => a + i.quantity * i.unitPrice, 0) }; invoices.push(i); return reply(i); }
    if (/^\/invoices\/\d+\/(?:issue|payment-confirmation|cancel)$/.test(route)) { const i = invoices.find(i => i.id === suffixId); i.status = route.endsWith('/issue') ? 'UNPAID' : route.endsWith('/cancel') ? 'CANCELLED' : 'PAID'; return reply(i); }
    if (route === '/residents/export') {
      const house = houses.find(h => String(h.id) === url.searchParams.get('houseId'));
      if (!house) return reply({}, 422);
      res.writeHead(200, { 'Content-Type': 'text/csv; charset=UTF-8' });
      return res.end('\uFEFFDANH SÁCH NGƯỜI ĐANG Ở\r\nNhà trọ,' + house.name);
    }
    if (route === '/residents') {
      const houseId = url.searchParams.get('houseId');
      const members = contracts.filter(c => String(c.houseId) === houseId)
        .flatMap(c => c.members.map(m => ({ ...m, contractId: c.id, roomId: c.roomId })));
      if (houseId === '11') members.push(
        { id: 8101, contractId: 601, roomId: 102, fullName: 'Nguyễn Ngọc Liên', status: 'LEFT', moveInDate: '2026-10-01', moveOutDate: '2026-12-21' },
        { id: 8102, contractId: 601, roomId: 102, fullName: 'Võ Bảo Ngân', status: 'PLANNED', plannedMoveInDate: '2026-12-24' });
      return reply(members);
    }
    if (/^\/rooms\/\d+\/(?:reviews|services)$/.test(route)) return reply([]);
    if (route === '/rental-services') return reply([{ id: 1, name: 'Điện', unit: 'kWh', defaultCalculationMethod: 'METERED' }]);
    if (route === '/contract-templates') return reply(templates.filter(t => t.active));
    if (route === '/admin/contract-templates') { const t = { ...body, active: true, id: ++sequence, version: 1 + templates.filter(row => row.name === body.name).length }; templates.push(t); return reply(t); }
    if (/^\/admin\/contract-templates\/\d+$/.test(route)) { const t = templates.find(t => t.id === suffixId); Object.assign(t, body); return reply(t); }
    if (route === '/reports') { const r = { ...body, id: ++sequence, status: 'PENDING', reporterId: user.id }; reports.push(r); return reply(r); }
    if (route === '/admin/reports') return reply(reports);
    if (/^\/admin\/reports\/\d+\/decision$/.test(route)) { const r = reports.find(r => r.id === suffixId); r.status = body.decision === 'INVESTIGATE' ? 'INVESTIGATING' : body.decision === 'RESOLVE' ? 'RESOLVED' : 'DISMISSED'; r.resolution = body.resolution; return reply(r); }
    if (route === '/admin/users') return reply(users);
    if (/^\/admin\/users\/\d+\/(?:lock|unlock)$/.test(route)) { const u = users.find(u => u.id === suffixId); u.status = route.endsWith('/unlock') ? 'ACTIVE' : 'LOCKED'; audit.push({ id: ++sequence, actorUserId: user.id, action: 'USER_LOCK', beforeSnapshot: JSON.stringify({ status: 'ACTIVE' }), afterSnapshot: JSON.stringify({ status: u.status }), reason: body?.reason || 'Mở khóa', occurredAt: '2026-11-13T12:00:00' }); return reply(u); }
    if (route === '/admin/moderation-actions') return reply(audit);
    if (route === '/admin/dashboard') return reply({
      userCount: users.length, pendingIdentityCount: 0, pendingLandlordCount: 0, pendingHouseCount: 0,
      pendingPostCount: posts.filter(p => p.status === 'PENDING_REVIEW').length,
      pendingReportCount: reports.filter(r => r.status === 'PENDING').length,
    });
    if (route === '/landlord/dashboard') return reply({ roomCount: rooms.length });
    unknown.push(`${method} ${route}`); return reply(`Missing fixture: ${method} ${route}`, 500);
  });
  // Exercise the REST fallback against the old SSE-only fixture. Live STOMP has its own integration test.
  let chatUpgrades = 0;
  server.on('upgrade', (req, socket) => {
    if (req.url === '/api/v1/ws' && req.headers.upgrade === 'websocket') chatUpgrades++;
    else unknown.push('UPGRADE ' + req.url);
    socket.end('HTTP/1.1 503 Service Unavailable\r\nConnection: close\r\n\r\n');
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  return { chatEvents, get chatUpgrades() { return chatUpgrades; }, origin: `http://127.0.0.1:${server.address().port}`, calls, unknown, users, houses, rooms, notifications, favorites, proposals, viewings, contracts, invoices, templates, posts, changes, conversations, messages,
    delayNext, delayNextRead: (...routes) => delayNext('GET', ...routes),
    delayNextOlderMessages: () => { let release; heldOlderMessages = new Promise(resolve => { release = resolve; }); return release; }, fail: (method, route, status = 409) => { fail = { method, route, status }; }, expire: () => { expired = true; }, close: () => new Promise(resolve => { stream?.end(); server.close(resolve); }) };
}

async function exercise({ page, evaluate, waitFor, setInput, clickText, shot, errors, externalRequests, fixture, root }) {
  const navigate = async (view, id = null) => {
    const start = fixture.calls.length;
    await evaluate(`__troday.navigate(${JSON.stringify(view)}, ${JSON.stringify(id)})`);
    await waitFor(`__troday.getState().view === ${JSON.stringify(view)}`);
    await new Promise(r => setTimeout(r, 50));
    await waitFor('!__troday.getState().loading');
    const reads = fixture.calls.slice(start).filter(call => call.method === 'GET');
    if (['chats', 'invoices', 'viewings', 'roommates', 'contracts', 'services', 'properties', 'detail', 'dashboard'].includes(view)) {
      assert.ok(!reads.some(c => c.route === '/posts'), view + ' should not load the public catalog');
      if (view !== 'contracts') assert.ok(!reads.some(c => /\/(revisions|change-requests)$/.test(c.route)), view + ' should not load contract history');
      if (view === 'contracts' && !id) {
        assert.ok(!reads.some(c => c.route.endsWith('/revisions') || c.route === '/contract-templates'),
          'The contract list defers revisions and templates until opening a dialog');
      }
      if (view === 'roommates') assert.ok(!reads.some(c => c.route === '/conversations'), 'Invitations include participant names');
      if (['chats', 'viewings', 'roommates'].includes(view)) assert.ok(!reads.some(c => c.route === '/invoices' || c.route === '/me/sessions'), view + ' should not load billing or sessions');
    }
  };
  const click = async (label, area = 'main') => evaluate(`(() => { const b = [...document.querySelectorAll(${JSON.stringify(area + ' button')})].find(b => b.textContent.trim() === ${JSON.stringify(label)}); if (!b) throw Error('Missing button: '+${JSON.stringify(label)}); b.click(); })()`);
  const submit = async () => { await evaluate('document.querySelector("dialog form").requestSubmit()'); await waitFor('!document.querySelector("dialog[open]") || Boolean(document.querySelector("dialog [role=alert]"))'); };
  const chooseArea = async (query, label) => {
    const province = label.split(', ').at(-1);
    await setInput('dialog input[id$="-province"]', province);
    await waitFor(`[...document.querySelectorAll('dialog .area-options button')].some(button => button.textContent === ${JSON.stringify(province)})`);
    await clickText(province);
    if (province === label) return;
    await setInput('dialog input[id$="-locality"]', query);
    await waitFor(`[...document.querySelectorAll('dialog .area-options button')].some(button => button.textContent === ${JSON.stringify(label)})`);
    await clickText(label);
  };
  const login = async (role, account = role) => {
    await navigate('login'); await waitFor('Boolean(document.querySelector(".auth-form"))');
    await setInput('input[name=identifier]', `${account}@test.example`); await setInput('input[name=password]', '123456');
    await evaluate('document.querySelector(".auth-form").requestSubmit()');
    await waitFor(`__troday.getState().authenticated && __troday.getState().role === ${JSON.stringify(role)} && !__troday.getState().loading && Boolean(document.querySelector('main h1'))`);
  };
  const selectValue = (selector, value) => evaluate(`(() => {
    const select = document.querySelector(${JSON.stringify(selector)});
    select.value = ${JSON.stringify(value)};
    select.dispatchEvent(new Event('change', { bubbles: true }));
  })()`);
  const pasteBlocked = (selector, text) => evaluate(`(() => {
    const input = document.querySelector(${JSON.stringify(selector)});
    const clipboardData = new DataTransfer();
    clipboardData.setData('text/plain', ${JSON.stringify(text)});
    return !input.dispatchEvent(new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData }));
  })()`);
  await waitFor('document.querySelectorAll(".property-card").length === 1');
  assert.equal(await evaluate('document.querySelector(".topbar-actions select")'), null, 'Guests have no role selector');
  assert.equal(await evaluate('document.querySelector(".topbar-actions .preview-tag")?.textContent'), 'Khám phá');
  await evaluate('document.querySelector(".save-room").click()'); await waitFor('Boolean(document.querySelector(".auth-form"))');
  assert.equal(await evaluate('__troday.getState().favorites.length'), 0, 'Guest cannot save locally');
  await setInput('input[name=identifier]', 'tenant@test.example'); await setInput('input[name=password]', 'wrong'); await evaluate('document.querySelector(".auth-form").requestSubmit()');
  await waitFor('Boolean(document.querySelector(".auth-error"))'); assert.equal(await evaluate('__troday.getState().authenticated'), false);
  await navigate('register');
  await waitFor('!!document.querySelector("input[name=phoneNumber]")');
  assert.ok(await pasteBlocked('input[name=phoneNumber]', '09abc123'));
  assert.ok(!await pasteBlocked('input[name=phoneNumber]', '+84912345678'));
  await login('tenant');
  await waitFor('document.querySelector(".notification-badge")?.textContent === "3"');
  assert.ok(fixture.calls.some(c => c.route === '/me/notification-counts'));
  assert.ok(!fixture.calls.some(c => c.route === '/me/notifications'), 'Only open the inbox after clicking the bell');
  const openNotifications = async () => {
    await evaluate('document.querySelector(".notification-button").click()');
    await waitFor('Boolean(document.querySelector("dialog[open] .notification-list"))');
  };
  await openNotifications();
  await waitFor('document.querySelector("dialog")?.textContent.includes("Yêu cầu xác nhận hợp đồng")');
  assert.doesNotMatch(await evaluate('document.querySelector("dialog").innerText'), /Contract confirmation requested|Bạn có tin nhắn mới|Xem nội dung|Đánh dấu đã đọc/);
  assert.equal(await evaluate('document.querySelector(".notification-badge").textContent'), '3');
  assert.equal(await evaluate('document.querySelectorAll(".notification-unread-dot").length'), 3);
  assert.equal(await evaluate('document.querySelector(".notification-copy time").textContent.includes("18:24")'), true);
  assert.equal(await evaluate('document.querySelector(".notification-item:nth-child(2) strong").textContent'), 'Bảo Ngọc');
  assert.equal(await evaluate('document.querySelector(".message-preview").textContent'), 'Mình có thể xem phòng lúc 18 giờ không?');
  assert.equal(await evaluate('document.querySelector(".notification-item:last-child .notification-copy > span")'), null);
  await shot('notifications-web');
  await page('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await shot('notifications-web-mobile');
  assert.ok(await evaluate('document.querySelector(".notification-list").scrollWidth <= document.querySelector(".notification-list").clientWidth'));
  await page('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
  fixture.fail('PUT', '/me/notifications/1502/read-state');
  await evaluate('document.querySelector(".message-preview").click()');
  await waitFor('document.querySelector("dialog [role=alert]")?.textContent.includes("có chủ đích")');
  assert.equal(await evaluate('document.querySelectorAll(".notification-unread-dot").length'), 3);
  const olderNotifications = Array.from({ length: 21 }, (_, i) => ({ ...fixture.notifications.at(-1), id: 1800 + i, title: `Cập nhật ${i + 1}` }));
  fixture.notifications.push(...olderNotifications);
  await evaluate('(() => { const button = document.querySelector(".notification-body"); button.click(); button.click(); })()');
  await waitFor('document.querySelectorAll("dialog .notification-unread-dot").length === 2 && !document.querySelector("dialog [role=alert]")');
  assert.equal(await evaluate('document.querySelector(".notification-badge").textContent'), '2');
  assert.equal(fixture.calls.filter(c => c.method === 'PUT' && c.route === '/me/notifications/1501/read-state').length, 1);
  await waitFor('document.querySelectorAll(".notification-item").length === 25');
  assert.ok(await evaluate(`(() => {
    const list = document.querySelector('.notification-list');
    const toolbar = document.querySelector('.notification-tools');
    const top = toolbar.getBoundingClientRect().top;
    list.scrollTop = list.scrollHeight;
    return list.scrollTop > 0 && toolbar.getBoundingClientRect().top === top &&
      document.querySelector('dialog .dialog-header button').getBoundingClientRect().top > 0;
  })()`));
  fixture.notifications.splice(-olderNotifications.length);
  fixture.contracts[0].landlordSummary = { id: '2', fullName: 'Nguyễn Văn Tấn' };
  await evaluate('document.querySelector(".notification-link").click()');
  await waitFor('__troday.getState().view === "contracts" && __troday.getState().id === "601" && Boolean(document.querySelector(".contract-detail-dialog[open]"))');
  assert.equal(fixture.calls.filter(c => c.method === 'PUT' && c.route === '/me/notifications/1501/read-state').length, 1);
  await waitFor('Boolean(document.querySelector("dialog #contract-details .invoice-detail"))');
  assert.deepEqual(await evaluate('[...document.querySelector("dialog #contract-details .invoice-detail").querySelectorAll("strong")].slice(0, 2).map(el => el.textContent)'), ['Nguyễn Văn Tấn', 'Người thuê API']);
  await evaluate('document.querySelector("dialog .dialog-header button").click()');
  await navigate('discover'); fixture.fail('PUT', '/me/favorites/201'); await evaluate('document.querySelector(".save-room").click()');
  await waitFor('document.querySelector(".toast").textContent.includes("có chủ đích")'); assert.equal(fixture.favorites.size, 0);
  const releaseSave = fixture.delayNext('PUT', '/me/favorites/201');
  try {
    await evaluate('document.querySelector(".save-room").click()');
    await waitFor('__troday.getState().favorites.includes("201")');
    await navigate('favorites');
    assert.equal(fixture.favorites.size, 0, 'The destination loads before the pending write is committed');
  } finally {
    releaseSave();
  }
  await waitFor('document.querySelectorAll(".property-card").length === 1 && __troday.getState().favorites.includes("201")');
  await evaluate('window.__beforeReload = true');
  await page('Page.reload');
  await waitFor('!window.__beforeReload && Boolean(window.__troday) && !__troday.getState().booting && !__troday.getState().loading && __troday.getState().favorites.includes("201")');
  assert.ok(await evaluate('!JSON.stringify(sessionStorage).includes("refreshToken") && !JSON.stringify(localStorage).includes("troday-react-demo")'));
  fixture.favorites.add(999); await navigate('favorites'); await waitFor('document.querySelector("main").textContent.includes("Tin #999")'); await click('Bỏ lưu tin'); await waitFor('!__troday.getState().favorites.includes("999")');
  await waitFor('!__troday.getState().loading && __troday.getState().pagination.totalItems === 1');
  const extraFavorites = Array.from({ length: 10 }, (_, i) => 8000 + i);
  extraFavorites.forEach(id => fixture.favorites.add(id));
  await navigate('favorites');
  await selectValue('.room-results .table-pagination select', '10');
  await waitFor('!__troday.getState().loading && __troday.getState().pagination.totalPages === 2');
  await click('2', '.page-numbers');
  await waitFor('!__troday.getState().loading && __troday.getState().pagination.page === 2 && __troday.getState().favorites.length === 1');
  await click('Bỏ lưu tin');
  await waitFor('!__troday.getState().loading && __troday.getState().pagination.totalItems === 10 && __troday.getState().pagination.page === 1 && __troday.getState().favorites.length === 10');
  extraFavorites.forEach(id => fixture.favorites.delete(id));
  const adminReads = fixture.calls.filter(c => c.route.startsWith('/admin/')).length;
  await page('Page.navigate', { url: (await evaluate('location.origin')) + '/?role=admin&view=users' });
  await waitFor('Boolean(window.__troday) && !__troday.getState().booting && !__troday.getState().loading && __troday.getState().role === "tenant"');
  assert.equal(fixture.calls.filter(c => c.route.startsWith('/admin/')).length, adminReads, 'A URL parameter cannot grant a role');
  await navigate('discover'); await setInput('input[name=query]', 'missing'); await evaluate('document.querySelector(".discovery-search").requestSubmit()');
  await waitFor('document.querySelectorAll(".property-card").length === 0'); assert.ok(fixture.calls.some(c => c.route === '/recommendations/rooms' && c.query.q === 'missing'));
  await navigate('discover');assert.equal(await evaluate('document.querySelectorAll(".property-card").length'), 0, 'FE-01: reload keeps search separate from saved posts');
  await click('Xóa bộ lọc'); await waitFor('document.querySelectorAll(".property-card").length === 1');
  const discoveryPosts = Array.from({ length: 12 }, (_, index) => ({ ...fixture.posts[0], id: 3000 + index, title: `Discovery page ${index}` }));
  fixture.posts.push(...discoveryPosts);
  await setInput('input[name=query]', 'Discovery page');
  await evaluate('document.querySelector(".discovery-search").requestSubmit()');
  await waitFor('!__troday.getState().loading && __troday.getState().pagination.totalItems === 12');
  await waitFor('!__troday.getState().loading && document.querySelectorAll(".property-card").length === 10');
  const beforeFavorites = fixture.calls.length;
  const releaseFavorite = fixture.delayNext('PUT', '/me/favorites/3000');
  fixture.fail('PUT', '/me/favorites/3000');
  try {
    await evaluate('document.querySelector(".save-room").click()');
    await waitFor('document.querySelector(".save-room:disabled")?.getAttribute("aria-pressed") === "true"');
    assert.equal(await evaluate('document.querySelectorAll(".save-room:disabled").length'), 1);
    await evaluate('document.querySelectorAll(".save-room")[1].click()');
    await waitFor('document.querySelectorAll(".save-room")[1].matches(":enabled[aria-pressed=true]")');
    assert.ok(fixture.favorites.has(3001), 'Another favorite can finish while the first save is pending');
  } finally {
    releaseFavorite();
  }
  await waitFor('document.querySelector(".save-room").matches(":enabled[aria-pressed=false]")');
  assert.deepEqual(await evaluate('__troday.getState().favorites'), ['3001', '201'], 'Only the failed save rolls back');
  await evaluate('document.querySelectorAll(".save-room")[1].click()');
  await waitFor('document.querySelectorAll(".save-room")[1].matches(":enabled[aria-pressed=false]")');
  assert.equal(fixture.calls.slice(beforeFavorites).filter(c => c.method === 'GET').length, 0, 'Saving does not reload discovery');
  assert.equal(await evaluate('document.querySelector(".rooms-section-bar .result-count").textContent'), '12');
  assert.equal(await evaluate('document.querySelector(".room-results .page-range").textContent'), '1–10 trong 12 phòng');
  assert.ok(await evaluate('!document.querySelector(".room-results .page-size")'));
  assert.ok(await evaluate('document.querySelector(".room-results .table-pagination").getBoundingClientRect().top >= document.querySelector(".property-grid").getBoundingClientRect().bottom'));
  await evaluate(`document.querySelector('.room-results [aria-label="Trang sau"]').click()`);
  await waitFor('!__troday.getState().loading && __troday.getState().pagination.page === 2 && document.querySelectorAll(".property-card").length === 2');
  assert.equal(await evaluate('document.querySelector(".room-results .page-range").textContent'), '11–12 trong 12 phòng');
  assert.equal(fixture.calls.filter(c => c.route === '/recommendations/rooms').at(-1).query.q, 'Discovery page');
  await setInput('input[name=query]', 'Discovery page 4');
  await evaluate('document.querySelector(".discovery-search").requestSubmit()');
  await waitFor('!__troday.getState().loading && __troday.getState().pagination.page === 1 && document.querySelectorAll(".property-card").length === 1');
  fixture.posts.splice(-discoveryPosts.length);
  await click('Tạo hồ sơ tìm trọ');
  await chooseArea('cau giay', 'Phường Cầu Giấy, Thành phố Hà Nội');
  assert.ok(await pasteBlocked('dialog input[name=maxRent]', '35e5'));
  assert.ok(await pasteBlocked('dialog input[name=minCapacity]', '2.5'));
  await setInput('dialog input[name=maxRent]', '3500000');
  await setInput('dialog input[name=minArea]', '20,5');
  await setInput('dialog input[name=amenities]', 'Wi-Fi, Ban công');
  await setInput('dialog textarea[name=description]', 'Phòng yên tĩnh, nhiều ánh sáng');
  await clickText('Lưu và tìm phòng');
  await waitFor('!document.querySelector("dialog") && !__troday.getState().loading && __troday.getState().exploreQuery.includes("useProfile=true")');
  const savedSearch = fixture.calls.findLast(c => c.route === '/me/room-search-profile' && c.method === 'PUT');
  assert.equal(savedSearch.body.maxRent, '3500000');
  assert.equal(savedSearch.body.minArea, '20.5');
  assert.equal(savedSearch.body.provinceCode, '01');
  assert.equal(savedSearch.body.localityCode, '00166');
  assert.deepEqual(savedSearch.body.amenities, ['Wi-Fi', 'Ban công']);
  assert.ok(fixture.calls.some(c => c.route === '/recommendations/rooms' && c.query.useProfile === 'true' && !c.query.q && c.authorization));
  await click('Sửa hồ sơ tìm trọ');
  assert.equal(await evaluate('document.querySelector("dialog textarea[name=description]").value'), 'Phòng yên tĩnh, nhiều ánh sáng');
  await clickText('Hủy');
  await navigate('profile'); await navigate('discover');
  await waitFor('!__troday.getState().loading && __troday.getState().discoveryMode === "profile"');
  await setInput('input[name=query]', 'Tin từ API');
  await selectValue('select[name=maxPrice]', '3500000');
  await click('Lưu tìm kiếm');
  await waitFor('!__troday.getState().loading && __troday.getState().discoveryMode === "saved"');
  assert.deepEqual(fixture.calls.findLast(c => c.route === '/me/room-saved-search' && c.method === 'PUT').body, { q: 'Tin từ API', maxRent: '3500000' });
  await setInput('input[name=query]', 'missing');
  await evaluate('document.querySelector(".discovery-search").requestSubmit()');
  await waitFor('!__troday.getState().loading && __troday.getState().discoveryMode === null && __troday.getState().pagination.totalItems === 0');
  assert.equal(fixture.calls.filter(c => c.route === '/me/room-saved-search' && c.method === 'PUT').length, 1);
  await navigate('profile'); await navigate('discover');
  await waitFor('!__troday.getState().loading && __troday.getState().discoveryMode === "saved"');
  assert.equal(await evaluate('document.querySelector("input[name=query]").value'), 'Tin từ API');
  assert.equal(await evaluate('document.querySelector("select[name=maxPrice]").value'), '3500000');
  assert.ok(fixture.calls.some(c => c.route === '/recommendations/rooms' && c.query.useSavedSearch === 'true' && c.authorization));
  const profileReadsStart = fixture.calls.length;await navigate('profile');assert.ok(fixture.calls.slice(profileReadsStart).filter(c => c.method === 'GET' && c.route !== '/events').length <= 6, 'FE-05: profile does not load rental datasets'); await setInput('input[name=fullName]', 'Tên đã cập nhật API'); await evaluate('document.querySelector("main form").requestSubmit()');
  await waitFor('document.querySelector(".profile-identity h2").textContent === "Tên đã cập nhật API"');
  fixture.conversations.push({ id: 510, type: 'ROOMMATE', participants: [1, 5].map(userId => ({ userId })) });
  await navigate('chats', '510');
  await waitFor('!!document.querySelector(".chat-empty-state") && !!document.querySelector(".contact-unread .chat-unread-dot")');
  assert.equal(await evaluate('document.querySelector(".chat-empty-state h2").textContent'), 'Bắt đầu cuộc trò chuyện');
  assert.deepEqual(await evaluate('[...document.querySelectorAll(".chat-unread-badge")].map(badge => badge.textContent)'), ['1', '1']);
  assert.equal(await evaluate('getComputedStyle(document.querySelector(".contact-unread .contact-preview")).fontWeight'), '700');
  await shot('chat-empty');
  await openNotifications();
  await evaluate('document.querySelector(".message-preview").click()');
  await waitFor('__troday.getState().id === "501" && !__troday.getState().loading && !document.querySelector("dialog[open]")');
  await waitFor('document.querySelector(".notification-badge")?.textContent === "1"');
  assert.deepEqual(fixture.calls.findLast(c => c.route === '/me/notifications/1502/read-state').body, { isRead: true });
  await openNotifications();
  await clickText('Đọc tất cả');
  await waitFor('!document.querySelector(".notification-badge") && !document.querySelector(".notification-item.unread") && !document.querySelector(".notification-tools button")');
  assert.ok(fixture.calls.some(c => c.method === 'POST' && c.route === '/me/notifications/read-all'));
  await evaluate('document.querySelector("dialog .dialog-header button").click()');
  fixture.conversations.pop();
  await navigate('chats', '501');
  await waitFor('!document.querySelector(".chat-unread-badge")');
  const beforeSend = fixture.calls.length;
  assert.ok(fixture.chatUpgrades > 0, 'WebSocket upgrade should be attempted before testing fallback');
  const held = fixture.chatEvents.holdSend();
  const sentBubbles = '[...document.querySelectorAll(".message-row.mine .message-text")].filter(el => el.textContent === "Tin nhắn qua API").length';
  try {
    await setInput('.chat-composer textarea', 'Tin nhắn qua API');
    await evaluate('document.querySelector(".chat-composer").requestSubmit()');
    await waitFor(sentBubbles + ' === 1 && !!document.querySelector("[data-chat-pending]") && !document.querySelector(".chat-composer textarea").value');
    await setInput('.chat-composer textarea', 'Tin nhắn tiếp theo');
    const echo = await held.received;
    fixture.chatEvents.emit('message', echo);
    await waitFor('!document.querySelector("[data-chat-pending]") && __troday.getState().conversations[0].messages.some(m => m.text === "Tin nhắn qua API")');
    assert.equal(await evaluate('document.querySelector(".chat-composer textarea").value'), 'Tin nhắn tiếp theo');
    assert.ok(await evaluate('!document.querySelector(".chat-composer button[type=submit]").disabled'));
  } finally {
    held.release();
  }
  const incoming = { id: 8101, conversationId: 501, senderId: 2, type: 'TEXT', content: 'Phản hồi từ app', sentAt: '2026-11-13T14:01:00' };
  fixture.messages.push(incoming);
  fixture.chatEvents.emit('message', incoming);
  fixture.chatEvents.emit('notification', { type: 'NEW_MESSAGE', resourceId: 501 });
  fixture.chatEvents.emit('message', incoming);
  await waitFor(`document.querySelectorAll('[data-chat-message="8101"]').length === 1 && !document.querySelector(".chat-unread-badge")`);
  await new Promise(resolve => setTimeout(resolve, 300));
  assert.equal(await evaluate(sentBubbles), 1);
  assert.deepEqual(fixture.calls.slice(beforeSend).filter(c => c.method === 'GET' && c.route !== '/events').map(c => c.route), [],
    'Sending, receiving, and marking read should not reload the chat screen');
  fixture.messages.push({ ...incoming, id: 8102, content: 'Tin bị lỡ', sentAt: '2026-11-13T14:02:00' });
  const releaseCatchUp = fixture.delayNextRead('/conversations/501/messages');
  try {
    await evaluate('document.dispatchEvent(new Event("visibilitychange"))');
    const catchingUp = () => fixture.calls.some(c => c.route === '/conversations/501/messages' && c.query.after === '8101');
    for (let i = 0; i < 100 && !catchingUp(); i++) await new Promise(resolve => setTimeout(resolve, 20));
    assert.ok(catchingUp(), 'Only request messages newer than the last displayed ID');
    const live = { ...incoming, id: 8103, content: 'Tin mới khi đang đồng bộ', sentAt: '2026-11-13T14:03:00' };
    fixture.messages.push(live);
    fixture.chatEvents.emit('message', live);
    await waitFor(`!!document.querySelector('[data-chat-message="8103"]')`);
  } finally {
    releaseCatchUp();
  }
  await waitFor(`!!document.querySelector('[data-chat-message="8102"]')`);
  assert.deepEqual(await evaluate('[...document.querySelectorAll("[data-chat-message]")].slice(-3).map(el => el.dataset.chatMessage)'), ['8101', '8102', '8103']);
  const sent = fixture.calls.find(c => c.method === 'POST' && c.route === '/conversations/501/messages'); assert.equal(sent.body.type, 'TEXT'); assert.ok(sent.body.clientMessageKey);
  fixture.fail('POST', '/conversations/501/messages'); await setInput('.chat-composer textarea', 'Giữ bản nháp khi lỗi'); await evaluate('document.querySelector(".chat-composer").requestSubmit()'); await waitFor('document.querySelector(".toast").textContent.includes("có chủ đích")'); assert.equal(await evaluate('document.querySelector(".chat-composer textarea").value'), 'Giữ bản nháp khi lỗi');
  await navigate('profile');await navigate('chats', '501');assert.equal(await evaluate('document.querySelector(".chat-composer textarea").value'), 'Giữ bản nháp khi lỗi', 'FE-03: draft survives navigation');
  assert.equal(await evaluate(sentBubbles), 1, 'Refreshing history does not duplicate a confirmed message');
  await page('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  const mobileReads = fixture.calls.filter(c => c.method === 'PUT' && c.route === '/conversations/501/read-state').length;
  await navigate('chats');await new Promise(resolve => setTimeout(resolve,100));assert.equal(fixture.calls.filter(c => c.method === 'PUT' && c.route === '/conversations/501/read-state').length,mobileReads,'FE-02: closed mobile pane never marks read');
  await navigate('chats', '501');await page('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
  await navigate('profile');
  const chatBacklog = Array.from({ length: 45 }, (_, index) => ({
    id: 7000 + index, conversationId: 501, senderId: 2, type: 'TEXT',
    sentAt: '2026-11-10T10:00:00', content: `Tin cũ ${index + 1}`,
  }));
  fixture.messages.push(...chatBacklog);
  await navigate('chats', '501');
  await waitFor('document.querySelectorAll("[data-chat-message]").length === 30');
  const shellHeight = await evaluate('document.querySelector(".chat-shell").getBoundingClientRect().height');
  assert.equal(await evaluate('document.querySelector(".chat-room-current strong").textContent'), 'Nhà từ API');
  assert.equal(await evaluate('document.querySelector(".chat-room-current small").textContent'), '10 Đường Kiểm Thử, Hà Nội');
  assert.equal(await evaluate('document.querySelector(".chat-composer button.chat-room-current")'), null);
  assert.equal(await evaluate('document.querySelectorAll(".chat-shell > aside").length'), 1);
  assert.ok(await evaluate('Math.abs(document.querySelector(".chat-pane").getBoundingClientRect().right - document.querySelector(".chat-shell").getBoundingClientRect().right) < 2'));
  const toggleViewings = async expanded => {
    await evaluate('document.querySelector(".chat-viewing-toggle").click()');
    await waitFor(`document.querySelector(".chat-viewing-toggle").getAttribute("aria-expanded") === "${expanded}"`);
  };
  assert.ok(await evaluate('document.querySelector(".chat-pane-head + .chat-viewing-bar + .chat-pane-body") !== null'));
  assert.ok(await evaluate('document.querySelector(".chat-viewing-details").hidden'));
  await toggleViewings(true);
  await waitFor('(() => { const log = document.querySelector(".chat-pane-body"); return log.scrollHeight - log.scrollTop - log.clientHeight < 2; })()');
  await toggleViewings(false);
  assert.ok(await evaluate('(() => { const log = document.querySelector(".chat-pane-body"); return log.scrollHeight > log.clientHeight && log.scrollTop > 0; })()'));
  assert.equal(await evaluate(`Boolean(document.querySelector('[data-chat-message="7000"]'))`), false);
  const releaseOlder = fixture.delayNextOlderMessages();
  let firstMessage;
  let initialOffset;
  try {
    firstMessage = await evaluate('document.querySelector("[data-chat-message]").dataset.chatMessage');
    await evaluate(`(() => {
      const log = document.querySelector(".chat-pane-body");
      log.scrollTop = 0;
      log.dispatchEvent(new WheelEvent("wheel", { deltaY: -100, bubbles: true }));
    })()`);
    await waitFor('Boolean(document.querySelector(".chat-history-spinner"))');
    initialOffset = await evaluate(`document.querySelector('[data-chat-message="${firstMessage}"]').getBoundingClientRect().top - document.querySelector('.chat-pane-body').getBoundingClientRect().top`);
  } finally {
    releaseOlder();
  }
  await waitFor(`Boolean(document.querySelector('[data-chat-message="7000"]'))`);
  const finalOffset = await evaluate(`document.querySelector('[data-chat-message="${firstMessage}"]').getBoundingClientRect().top - document.querySelector('.chat-pane-body').getBoundingClientRect().top`);
  assert.equal(await evaluate('document.querySelector(".chat-shell").getBoundingClientRect().height'), shellHeight);
  assert.ok(Math.abs(finalOffset - initialOffset) < 4, `Prepending chat history moved message ${firstMessage} from ${initialOffset}px to ${finalOffset}px`);
  assert.ok(fixture.calls.some(call => call.route === '/conversations/501/messages' && call.query.before === firstMessage && call.query.limit === '31'));
  fixture.messages.splice(-chatBacklog.length);
  const otherPost = fixture.posts.find(p => p.id === 203);
  otherPost.status = 'APPROVED';
  fixture.conversations.push({ ...fixture.conversations[0], id: 509, postId: 203, roomId: 103 });
  const samplePost = fixture.posts.find(p => p.id === 201);
  samplePost.photoUrl = '/assets/r1.webp';
  samplePost.landlordSummary = { id: samplePost.landlordId, fullName: 'Lê Thanh Bình' };
  await navigate('detail', '201');
  await waitFor('document.querySelector(".detail-image")?.naturalWidth > 0');
  assert.equal(await evaluate('document.querySelector(".owner-copy strong").textContent'), 'Lê Thanh Bình');
  assert.equal(await evaluate('document.querySelector(".detail-sidebar .avatar").textContent'), 'TB');
  assert.equal(await evaluate('document.querySelector(".detail-image").getAttribute("src")'), '/assets/r1.webp');
  assert.equal(await evaluate('document.querySelectorAll(".post-gallery .detail-image").length'), 1);
  delete samplePost.landlordSummary;
  samplePost.images = ['/assets/r1.webp', '/assets/r2.webp'];
  await navigate('detail', '201');
  await waitFor('document.querySelectorAll(".post-gallery .detail-image").length === 2 && [...document.querySelectorAll(".detail-image")].every(img => img.naturalWidth)');
  assert.equal(await evaluate('document.querySelector(".owner-copy strong").textContent'), 'Chủ trọ');
  assert.ok(await evaluate('document.querySelector(".post-gallery").getBoundingClientRect().height <= 300'));
  await shot('listing-photos-pair');
  await evaluate('document.querySelector(".post-gallery > button:nth-child(2)").click()');
  await waitFor('document.querySelector(".post-viewer[open] img")?.getAttribute("src") === "/assets/r2.webp"');
  await evaluate('document.querySelector(".post-viewer-stage button:last-child").click()');
  await waitFor('document.querySelector(".post-viewer img")?.getAttribute("src") === "/assets/r1.webp"');
  await evaluate('document.querySelector(".post-viewer").dispatchEvent(new KeyboardEvent("keydown", {key:"ArrowLeft",bubbles:true}))');
  await waitFor('document.querySelector(".post-viewer img")?.getAttribute("src") === "/assets/r2.webp"');
  await shot('listing-photo-viewer');
  await evaluate('document.querySelector(".post-viewer-header button").click()');
  await waitFor('!document.querySelector(".post-viewer")');
  samplePost.images = Array.from({ length: 12 }, (_, i) => '/assets/r' + (i % 6 + 1) + '.webp?photo=' + i);
  await navigate('detail', '201');
  await waitFor('document.querySelectorAll(".post-gallery .detail-image").length === 12 && [...document.querySelectorAll(".detail-image")].every(img => img.naturalWidth)');
  for (const width of [1440, 390, 320]) {
    await page('Emulation.setDeviceMetricsOverride', { width, height: 844, deviceScaleFactor: 1, mobile: width < 650 });
    await shot('listing-photos-' + width);
    assert.ok(await evaluate('document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll(".post-gallery .detail-image")].every(img => img.height > 0 && img.width > 0 && img.getBoundingClientRect().bottom <= document.querySelector(".post-gallery").getBoundingClientRect().bottom + 1)'));
  }
  await page('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
  delete samplePost.images;
  await navigate('detail', '201');
  await click('Đề nghị lịch xem');
  await waitFor('document.querySelector(".viewing-room-summary")?.textContent.includes("Tin từ API 201")');
  assert.equal(await evaluate('!!document.querySelector("dialog select[name=contextId]")'), false);
  await submit();
  assert.equal(fixture.proposals.length, 1);
  const proposed = fixture.calls.find(c => c.method === 'POST' && c.route === '/viewing-proposals');
  assert.equal(proposed.body.durationMinutes, 60);
  assert.ok(proposed.body.startsAt.endsWith('+07:00'));
  assert.equal(String(proposed.body.conversationId), '501');
  assert.equal(String(proposed.body.roomId), '101');
  assert.equal(String(fixture.calls.findLast(c => c.route === '/conversations/room-inquiries').body.postId), '201');
  await navigate('chats', '501');
  assert.equal(await evaluate('__troday.getState().viewingProposals.length'), 1);
  assert.match(await evaluate('document.querySelector(".chat-viewing-toggle").textContent'), /Lịch xem phòng \(2\).*Chờ duyệt/);
  await shot('chat-viewings-pinned');
  await toggleViewings(true);
  assert.equal(await evaluate('document.querySelector(".chat-viewings").getAttribute("aria-label")'), 'Đề nghị lịch xem');
  assert.equal(await evaluate('document.querySelector(".chat-pane-body .chat-viewing-card")'), null);
  assert.equal(await evaluate('document.querySelectorAll(".chat-pane [data-proposal-id]").length'), 1);
  assert.equal(await evaluate('document.querySelectorAll(".chat-pane [data-viewing-id]").length'), 1);
  await shot('chat-viewings-expanded');
  await page('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  assert.ok(await evaluate(`(() => {
    const panel = document.querySelector(".chat-viewing-details");
    const log = document.querySelector(".chat-pane-body");
    return panel.scrollHeight > panel.clientHeight && panel.scrollWidth <= panel.clientWidth && log.clientHeight > 0
      && document.querySelector(".chat-composer").getBoundingClientRect().bottom <= innerHeight;
  })()`));
  await shot('chat-viewings-narrow');
  await page('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
  assert.deepEqual(await evaluate('[...document.querySelectorAll(".contact-name")].map(name => name.textContent)'), ['Chủ trọ API']);
  const openRoomPicker = async () => {
    await evaluate('document.querySelector("#chat-room-context").click()');
    await waitFor('document.querySelectorAll("#chat-room-options [role=option]").length === 2');
    assert.deepEqual(await evaluate('[...document.querySelectorAll("#chat-room-options small")].map(el => el.textContent)'),
      ['10 Đường Kiểm Thử, Hà Nội', '10 Đường Kiểm Thử, Hà Nội']);
    assert.ok(await evaluate('document.querySelector(".chat-room-menu").getBoundingClientRect().bottom < document.querySelector(".chat-compose-row").getBoundingClientRect().top'));
  };
  await page('Emulation.setFocusEmulationEnabled', { enabled: true });
  await openRoomPicker();
  assert.match(await evaluate('document.querySelector("#chat-room-options [aria-selected=true]").textContent'), /Nhà từ API.*Phòng P101/);
  await shot('chat-room-picker');
  await evaluate('document.querySelector("#chat-room-options [aria-selected=true]").dispatchEvent(new KeyboardEvent("keydown", {key:"Escape",bubbles:true}))');
  await waitFor('!document.querySelector(".chat-room-menu")');
  assert.equal(await evaluate('__troday.getState().id'), '501');
  for (const width of [390, 320]) {
    await page('Emulation.setDeviceMetricsOverride', { width, height: 844, deviceScaleFactor: 1, mobile: true });
    await openRoomPicker();
    await shot('chat-room-picker-' + width);
    assert.ok(await evaluate('[...document.querySelectorAll(".chat-room-menu, .chat-room-current, .chat-composer")].every(el => el.scrollWidth <= el.clientWidth)'));
    await evaluate('document.querySelector(".chat-compose-row textarea").focus()');
    await waitFor('!document.querySelector(".chat-room-menu")');
  }
  await page('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
  await openRoomPicker();
  await evaluate('[...document.querySelectorAll("#chat-room-options [role=option]")].find(o => o.textContent.includes("Phòng P103")).click()');
  await page('Emulation.setFocusEmulationEnabled', { enabled: false });
  await waitFor('__troday.getState().id === "509" && !__troday.getState().loading');
  assert.equal(await evaluate('document.querySelector(".chat-viewing-bar")'), null);
  await setInput('.chat-composer textarea', 'Tin nhắn cho phòng P103');
  await evaluate('document.querySelector(".chat-composer").requestSubmit()');
  await waitFor('!document.querySelector("[data-chat-pending]") && document.querySelector(".chat-pane-body").textContent.includes("Tin nhắn cho phòng P103")');
  assert.equal(fixture.calls.findLast(c => c.method === 'POST' && c.route.endsWith('/messages')).route, '/conversations/509/messages');
  assert.ok(await evaluate('[...document.querySelectorAll(".chat-room-event")].some(card => card.textContent.includes("Tin từ API 203") && card.parentElement.textContent.includes("Tin nhắn cho phòng P103"))'));
  assert.ok(await evaluate('document.querySelector(".chat-pane-body").textContent.includes("Chào bạn từ API")'));
  assert.equal(await evaluate('document.querySelectorAll(".chat-pane [data-proposal-id], .chat-pane [data-viewing-id]").length'), 0);
  assert.equal(await evaluate('document.querySelector("#chat-room-context small").textContent'), '10 Đường Kiểm Thử, Hà Nội');
  assert.equal(await evaluate('document.querySelector("#chat-room-context .chat-room-name span").textContent'), 'Phòng P103');
  await click('Đề nghị lịch xem');
  assert.deepEqual(await evaluate('Array.from(document.querySelectorAll("dialog select[name=contextId] option")).map(o => o.value)'), ['509']);
  const inquiries = fixture.calls.filter(c => c.route === '/conversations/room-inquiries').length;
  await submit();
  await waitFor('__troday.getState().viewingProposals.length === 2');
  assert.ok(await evaluate('document.querySelector(".chat-viewing-details").hidden'));
  assert.match(await evaluate('document.querySelector(".chat-viewing-toggle").textContent'), /Đề nghị lịch xem.*P103/);
  const chatProposal = fixture.calls.findLast(c => c.method === 'POST' && c.route === '/viewing-proposals');
  assert.equal(String(chatProposal.body.conversationId), '509');
  assert.equal(String(chatProposal.body.roomId), '103');
  assert.equal(fixture.calls.filter(c => c.route === '/conversations/room-inquiries').length, inquiries);
  fixture.proposals.pop();
  fixture.conversations.pop();
  otherPost.status = 'PENDING_REVIEW';
  await navigate('viewings');
  assert.equal(await evaluate('document.querySelector(".server-list-controls")'), null);
  assert.equal(await evaluate('document.querySelector(".viewing-request .viewing-room strong").textContent'), 'Nhà từ API · Phòng P101');
  assert.equal(await evaluate('document.querySelector(".viewing-request .viewing-room span").textContent'), '10 Đường Kiểm Thử, Hà Nội');
  assert.ok(await evaluate('document.querySelector(".viewing-proposals").getBoundingClientRect().right < document.querySelector(".viewing-bookings").getBoundingClientRect().left'));
  assert.ok(await evaluate('document.querySelector(".viewing-request").textContent.includes("Rút đề nghị")'));
  await setInput('.viewing-search input', 'duong kiem thu');
  assert.equal(await evaluate('document.querySelectorAll(".viewing-request, .viewing-appointment").length'), 2);
  await setInput('.viewing-search input', 'P999');
  assert.equal(await evaluate('document.querySelectorAll(".viewing-empty").length'), 2);
  await setInput('.viewing-search input', '');
  await click('Sắp tới (0)', '.viewing-filters');
  assert.equal(await evaluate('document.querySelectorAll(".viewing-appointment").length'), 0);
  assert.equal(await evaluate('document.querySelectorAll(".viewing-request").length'), 1);
  await click('Tất cả', '.viewing-filters');
  await shot('viewings-tenant');
  await click('Đồng ý thuê'); await waitFor('__troday.getState().viewings[0].decision === "AGREED"');
  const moreAppointments = Array.from({ length: 22 }, (_, i) => ({ ...fixture.viewings[0], id: 8100 + i, status: 'NO_SHOW' }));
  const moreProposals = Array.from({ length: 4 }, (_, i) => ({ ...fixture.proposals[0], id: 8200 + i }));
  fixture.viewings.push(...moreAppointments);
  fixture.proposals.push(...moreProposals);
  await navigate('viewings');
  await click('2', '.viewing-proposals .page-numbers');
  await click('6', '.viewing-bookings .page-numbers');
  assert.equal(await evaluate('document.querySelectorAll(".viewing-request").length'), 2);
  assert.equal(await evaluate('document.querySelectorAll(".viewing-appointment").length'), 3);
  await click('Vắng mặt (22)', '.viewing-filters');
  assert.equal(await evaluate('document.querySelector(".viewing-bookings .page-range").textContent'), '1–4 trong 22 lịch đã hẹn');
  assert.equal(await evaluate('document.querySelector(".viewing-proposals .page-range").textContent'), '4–5 trong 5 đề nghị');
  await page('Emulation.setDeviceMetricsOverride', { width: 320, height: 844, deviceScaleFactor: 1, mobile: true });
  await waitFor('document.querySelectorAll(".viewing-request").length === 1');
  await evaluate('document.querySelector(".viewing-bookings .page-numbers").scrollIntoView({block:"center"})');
  assert.ok(await evaluate('[...document.querySelectorAll(".viewing-list .page-numbers")].every(el => el.scrollWidth <= el.clientWidth && el.firstElementChild.offsetTop === el.lastElementChild.offsetTop)'));
  await shot('tenant-viewing-pages-320');
  await page('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
  fixture.viewings.splice(-moreAppointments.length);
  fixture.proposals.splice(-moreProposals.length);
  await navigate('roommates');
  await waitFor('document.querySelector(".roommate-swipe-guide[open]")?.textContent.includes("Vuốt phải để gửi lời mời ở ghép")');
  await click('Đã hiểu'); await waitFor('!document.querySelector(".roommate-swipe-guide[open]")');
  await navigate('discover'); await navigate('roommates');
  assert.ok(await evaluate('!document.querySelector(".roommate-swipe-guide[open]")'));
  await click('Tạo hồ sơ ở ghép'); await waitFor('Boolean(document.querySelector("dialog form"))');
  const checkLockedHousing = async () => {
    assert.equal(await evaluate('document.querySelector("dialog .roommate-housing .pill")?.textContent'), 'Đang ở trong hệ thống');
    assert.ok(await evaluate('Boolean(document.querySelector("dialog .roommate-housing svg"))'));
    assert.equal(await evaluate('document.querySelector("dialog [name=housingStatus], dialog .roommate-housing :is(input, select, textarea, [contenteditable], [tabindex])")'), null);
  };
  await checkLockedHousing();
  await setInput('dialog input#roommate-province-search', 'ha noi');
  await submit();
  await waitFor('document.querySelector("dialog .form-error")?.textContent.includes("chọn khu vực từ danh sách")');
  assert.ok(!fixture.calls.some(c => c.method === 'PUT' && c.route === '/me/roommate-profile'));
  await waitFor('[...document.querySelectorAll("dialog button")].some(button => button.textContent === "Thành phố Hà Nội")');
  await click('Thành phố Hà Nội', 'dialog');
  await evaluate(`for (const [name, value] of [['selfValue', 'false'], ['preferredValue', 'true']]) {
    const field = document.querySelector('dialog select[name="1-' + name + '"]');
    field.value = value; field.dispatchEvent(new Event('change', { bubbles: true }));
  }`);
  const chooseHabit = async (name, label) => evaluate(`(() => {
    const field = document.querySelector('dialog select[name="' + ${JSON.stringify(name)} + '"]');
    const option = [...field.options].find(item => item.text === ${JSON.stringify(label)});
    if (!option) throw Error('Missing lifestyle label');
    field.value = option.value;
    field.dispatchEvent(new Event('change', { bubbles: true }));
  })()`);
  assert.deepEqual(await evaluate(`[...document.querySelector('dialog select[name="2-selfValue"]').options].slice(1).map(option => option.text)`),
    ['Thường bừa bộn', 'Hơi bừa bộn', 'Gọn gàng vừa phải', 'Khá gọn gàng', 'Rất gọn gàng']);
  await chooseHabit('2-selfValue', 'Khá gọn gàng');
  await chooseHabit('2-preferredValue', 'Rất gọn gàng');
  await chooseHabit('2-importance', 'Khá quan trọng');
  await chooseHabit('3-preferredValue', 'Rất yên tĩnh');
  await setInput('dialog input[name="4-selfValue"]', '23:30');
  await setInput('dialog input[name="4-preferredValue"]', '00:30');
  await submit(); await waitFor('Boolean(__troday.getState().roommateProfile && document.querySelector(".roommate-swipe-card")) && !document.querySelector("dialog[open]")');
  const lifestyle = fixture.calls.find(c => c.method === 'PUT' && c.route === '/me/roommate-profile');
  assert.equal(lifestyle.body.housingStatus, 'IN_SYSTEM');
  assert.equal(lifestyle.body.externalContext, null);
  assert.equal(lifestyle.body.preferredAreaCode, '01');
  assert.ok(!Object.hasOwn(lifestyle.body, 'preferredLocation'));
  assert.equal(lifestyle.body.criteria[0].selfValue, false); assert.equal(lifestyle.body.criteria[0].preferredValue, true);
  assert.deepEqual(lifestyle.body.criteria[1], { criterionId: '2', selfValue: 4, preferredValue: 5, isMandatory: false, importance: 4 });
  assert.equal(lifestyle.body.criteria.find(row => row.criterionId === '3').preferredValue, 1);
  assert.deepEqual(lifestyle.body.criteria.find(row => row.criterionId === '4'),
    { criterionId: '4', selfValue: '23:30', preferredValue: '00:30', isMandatory: false, importance: 3 });
  await waitFor('document.querySelector(".roommate-swipe-card h2")?.textContent.includes("Phạm Gia Hân")');
  const cardText = await evaluate('document.querySelector(".roommate-swipe-card").textContent');
  assert.match(cardText, /Hà Nội/);
  assert.doesNotMatch(cardText, /Cosine|Xác suất cả hai|mong muốn sinh hoạt|tổng trọng số|Cùng khu vực mong muốn/);
  const lease = fixture.contracts[0];
  const originalLease = { ...lease };
  lease.representativeTenantId = 4;
  lease.members = [...lease.members, { id: 802, tenantId: 4, status: 'ACTIVE' }];
  await navigate('discover'); await navigate('roommates');
  await click('Sửa hồ sơ ở ghép');
  await waitFor(`document.querySelector('dialog select[name="2-selfValue"] option:checked')?.textContent === 'Khá gọn gàng'`);
  await checkLockedHousing();
  await shot('roommate-housing-locked');
  await click('Hủy', 'dialog');
  lease.members = [{ ...lease.members[0], status: 'LEFT' }, lease.members[1]];
  await navigate('discover'); await navigate('roommates');
  await click('Sửa hồ sơ ở ghép');
  await waitFor('Boolean(document.querySelector("dialog select[name=housingStatus]"))');
  assert.equal(await evaluate('document.querySelector("dialog select[name=housingStatus]").value'), 'NO_ACCOMMODATION');
  await selectValue('dialog select[name=housingStatus]', 'EXTERNAL');
  await waitFor('Boolean(document.querySelector("dialog textarea"))');
  await click('Hủy', 'dialog');
  fixture.contracts[0] = originalLease;
  await navigate('discover'); await navigate('roommates');
  const swipeRoommate = (start, end) => evaluate(`(() => {
    const card = document.querySelector('.roommate-swipe-card');
    for (const [type, clientX] of [['pointerdown', ${start}], ['pointermove', ${end}], ['pointerup', ${end}]]) {
      card.dispatchEvent(new PointerEvent(type, { pointerId: 1, button: 0, clientX, clientY: 32, bubbles: true }));
    }
  })()`);
  const face = 'document.querySelector(".roommate-swipe-card .roommate-face")';
  const flipCard = async label => {
    await waitFor(`!${face}.closest(".roommate-swipe-entry").getAnimations().some(a => a.playState === "running")`);
    await evaluate(`(() => {
      const el = ${face};
      el.scrollIntoView({block: 'center', behavior: 'instant'});
      const box = el.querySelector('h2').getBoundingClientRect();
      const target = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
      if (!el.contains(target)) throw new Error("Card obscured by " + target?.outerHTML.slice(0, 140));
      target.click();
    })()`);
    await waitFor(`${face}.textContent.includes(${JSON.stringify(label)}) && !${face}.parentElement.getAnimations().length`);
  };
  await shot('roommate-summary');
  await flipCard("Khá gọn gàng");
  assert.doesNotMatch(await evaluate(`${face}.innerText`), /Cosine|Xác suất cả hai|mong muốn sinh hoạt|Cùng khu vực mong muốn/);
  await shot('roommate-details');
  await flipCard("Lật thẻ xem chi tiết");
  await flipCard("Quay lại mặt trước");
  assert.equal(fixture.calls.some(c => c.route.endsWith('/feedback')), false);
  const beforeSwipe = fixture.calls.length;
  const releaseSkip = fixture.delayNext('PUT', '/roommate-matches/1801/feedback');
  try {
    await swipeRoommate(192, 80);
    await waitFor('document.querySelector(".roommate-swipe-card h2")?.textContent.includes("Nguyễn Ngọc Mai")');
    assert.match(await evaluate(`${face}.innerText`), /Lật thẻ xem chi tiết/);
    const skipped = fixture.calls.find(c => c.route === '/roommate-matches/1801/feedback');
    assert.deepEqual(skipped.body, { suitable: false, feedbackRevision: 'pair-v1' });
    assert.ok(await evaluate('!document.querySelector(".toast").textContent.includes("phản hồi không phù hợp")'));
    await swipeRoommate(80, 192);
    await waitFor('document.querySelector(".roommate-swipe-card h2")?.textContent.includes("Lê Minh Phương") && document.querySelector(".toast").textContent.includes("Đã gửi lời mời ở ghép")');
  } finally {
    releaseSkip();
  }
  await waitFor('!__troday.getState().roommateProfiles["1801"] && __troday.getState().roommateProfiles["1802"]?.liked === true');
  await waitFor('__troday.getState().profiles["5"]?.name === "Nguyễn Ngọc Mai"');
  assert.deepEqual(fixture.calls.slice(beforeSwipe).filter(c => c.method === 'GET').map(c => c.route), ['/roommate-requests']);
  fixture.fail('PUT', '/roommate-matches/1803/feedback');
  await click('Không phù hợp', '.roommate-swipe-actions');
  await waitFor('document.querySelector(".roommate-deck [role=alert]")?.textContent.includes("có chủ đích")');
  assert.ok(await evaluate('document.querySelector(".roommate-swipe-card h2").textContent.includes("Lê Minh Phương")'));
  const feedback = fixture.calls.find(c => c.route === '/roommate-matches/1802/feedback');
  assert.deepEqual(feedback.body, { suitable: true, feedbackRevision: 'pair-v2', sendInvitation: true });
  await click('Bạn quan tâm'); await click('Xem lời mời');
  await waitFor('__troday.getState().id === "outgoing" && document.body.innerText.includes("Lời mời ở ghép từ thao tác vuốt phải")');
  await click('Lời mời đã nhận (1)'); await click('Chấp nhận'); await waitFor('__troday.getState().roommateInvites[0].status === "ACCEPTED"');
  await click('Nhắn tin'); await waitFor('__troday.getState().view === "chats" && __troday.getState().id === "502" && !__troday.getState().loading');
  await navigate('detail', '201'); await click('Chia sẻ cho bạn ghép'); await waitFor('Boolean(document.querySelector("dialog form"))'); await submit(); await navigate('chats', '502'); await waitFor('Boolean(document.querySelector(".shared-post-card"))');
  const readsBefore = fixture.calls.filter(c => c.route === '/conversations/501/messages' && c.method === 'GET').length;
  fixture.conversations[0].participants.push({ userId: 4, joinedAt: '2026-11-13' }); await navigate('chats', '501');
  assert.equal(fixture.calls.filter(c => c.route === '/conversations/501/messages' && c.method === 'GET').length, readsBefore, 'Do not fetch messages from a merged private conversation');
  assert.ok(await evaluate('document.querySelector(".chat-pane-body").textContent.includes("kiểm tra quyền truy cập")')); fixture.conversations[0].participants.pop();
  await login('landlord'); await navigate('chats', '501');
  await toggleViewings(true);
  assert.match(await evaluate('document.querySelector(".chat-viewing-details").innerText'), /Từ chối/);
  await click('Chấp nhận', '.chat-viewing-details'); await waitFor('Boolean(document.querySelector("dialog form"))'); await submit(); await waitFor('__troday.getState().viewingProposals[0].status === "ACCEPTED"');
  await waitFor('document.querySelector(".chat-viewing-toggle").textContent.includes("Đã lên lịch")');
  const checkEarlyAttendance = async (area, screenshot) => {
    const calls = fixture.calls.filter(c => c.route.endsWith('/attendance')).length;
    for (const label of ['Đã đến xem', 'Không đến']) {
      await click(label, area);
      await waitFor('document.querySelector("dialog[open] .viewing-warning h2")?.textContent === "Chưa đến lịch hẹn xem phòng."');
      assert.ok(await evaluate('(() => { const r = document.querySelector("dialog[open]").getBoundingClientRect(); return Math.abs(r.top + r.height / 2 - innerHeight / 2) < 2 && Math.abs(r.left + r.width / 2 - innerWidth / 2) < 12; })()'));
      assert.equal(await evaluate('Boolean(document.querySelector("dialog form"))'), false);
      if (screenshot && label === 'Không đến') await shot(screenshot);
      await click('Đã hiểu', 'dialog');
      await waitFor('!document.querySelector("dialog[open]")');
    }
    assert.equal(fixture.calls.filter(c => c.route.endsWith('/attendance')).length, calls);
  };
  if (await evaluate('document.querySelector(".chat-viewing-details").hidden')) await toggleViewings(true);
  await checkEarlyAttendance('.chat-viewing-details');
  for (let i = 1; i <= 4; i++) {
    fixture.proposals.push({ ...fixture.proposals[0], id: 9000 + i, status: 'PENDING', startsAt: '2027-01-0' + i + 'T09:00:00' });
  }
  // Include a second API page so counts and filtering cover the entire list.
  for (let i = 1; i <= 20; i++) {
    fixture.viewings.push({ ...fixture.viewings[0], id: 9100 + i, status: 'NO_SHOW' });
  }
  await navigate('viewings');
  assert.equal(await evaluate('document.querySelector(".viewing-count").textContent'), '22');
  assert.equal(await evaluate('document.querySelectorAll(".viewing-request").length'), 3);
  assert.equal(await evaluate('document.querySelectorAll(".viewing-appointment").length'), 4);
  assert.ok(await evaluate('document.querySelector(".viewing-appointment").textContent.includes("Đã đến xem")'));
  assert.ok(await evaluate('document.querySelector(".viewing-bookings").textContent.includes("Lập hợp đồng")'));
  assert.equal(await evaluate('document.querySelector(".viewing-history").open'), false);
  await checkEarlyAttendance('.viewing-appointment', 'viewing-warning');
  await shot('viewings-landlord');
  await click('Lập hợp đồng', '.viewing-bookings');
  await waitFor('Boolean(document.querySelector("dialog .contract-viewing input"))');
  assert.equal(await evaluate('document.querySelector("dialog .contract-viewing input").value'), 'Lịch #701 · Nhà từ API · Phòng P101 · Người thuê API');
  assert.equal(await evaluate('document.querySelector("dialog input[name=rent]").value'), '3.000.000 đ');
  assert.ok(await evaluate('document.querySelector("dialog input[name=rent]").readOnly'));
  await evaluate('document.querySelector("dialog .dialog-header button").click()');
  await click('Sau', '.viewing-proposals');
  assert.equal(await evaluate('document.querySelectorAll(".viewing-request").length'), 1);
  assert.ok(await evaluate('document.querySelector(".viewing-appointment").textContent.includes("Đã đến xem")'));
  await click('Sau', '.viewing-bookings');
  assert.equal(await evaluate('document.querySelector(".viewing-bookings .viewing-pages span").textContent'), '2 / 6');
  await evaluate('document.querySelector(".viewing-history summary").click()');
  assert.ok(await evaluate('document.querySelector(".viewing-record").innerText.includes("Đã chấp nhận")'));
  await evaluate('document.querySelector(".viewing-history summary").click()');
  await click('Sắp tới (1)', '.viewing-filters');
  for (const width of [390, 320]) {
    await page('Emulation.setDeviceMetricsOverride', { width, height: 844, deviceScaleFactor: 1, mobile: true });
    await waitFor('document.querySelector(".viewing-proposals .viewing-pages span").textContent === "1 / 4"');
    assert.ok(await evaluate('document.querySelector(".toast").getBoundingClientRect().bottom < document.querySelector(".viewing-proposals").getBoundingClientRect().top'));
    assert.ok(await evaluate('document.querySelector(".viewing-proposals").getBoundingClientRect().bottom < document.querySelector(".viewing-bookings").getBoundingClientRect().top'));
    assert.ok(await evaluate('[...document.querySelectorAll(".viewing-panel")].every(el => el.scrollWidth <= el.clientWidth)'));
    await shot('viewings-' + width);
    await checkEarlyAttendance('.viewing-appointment', 'viewing-warning-' + width);
  }
  await page('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
  fixture.proposals.splice(1);
  fixture.viewings.splice(2);

  // Same room code in two houses, two contacts for one room, and a different contact next door.
  fixture.houses.push({ id: 18, name: 'Nhà trọ Mộc Lan', address: '12 Nguyễn Gia Trí, Bình Thạnh' });
  fixture.rooms.push({ ...fixture.rooms[0], id: 181, houseId: 18 }, { ...fixture.rooms[0], id: 182, houseId: 18, code: 'P201' });
  fixture.posts.push({ ...samplePost, id: 281, houseId: 18, roomId: 181 }, { ...samplePost, id: 282, houseId: 18, roomId: 182 });
  const inquiry = (id, roomId, userId, fullName) => ({
    id, type: 'ROOM_INQUIRY', roomId, postId: roomId + 100, participants: [{ userId: 2 }, { userId, fullName }]
  });
  fixture.conversations.push(inquiry(581, 181, 14, 'Đỗ Bích Ngọc'), inquiry(582, 181, 15, 'Ngô Hải An'), inquiry(583, 182, 16, 'Trần Gia Hân'));
  await navigate('viewings');
  await click('Tạo lịch xem');
  await waitFor('document.querySelectorAll(".viewing-picker input").length === 3');
  const pickViewing = async (index, query, expected) => {
    const input = '.viewing-picker .listing-choice:nth-child(' + index + ') input';
    await evaluate(`document.querySelector("${input}").focus()`);
    await setInput(input, query);
    await waitFor('!!document.querySelector(".viewing-picker [role=option]")');
    assert.deepEqual(await evaluate('[...document.querySelectorAll(".viewing-picker [role=option] strong")].map(el => el.textContent).sort()'), expected.sort());
    await evaluate('document.querySelector(".viewing-picker [role=option]").click()');
  };
  const viewingInputs = () => evaluate('[...document.querySelectorAll(".viewing-picker input")].map(i => i.disabled ? null : i.value)');
  assert.deepEqual(await viewingInputs(), ['', null, null]);
  await pickViewing(1, 'moc lan', ['Nhà trọ Mộc Lan']);
  await pickViewing(2, '101', ['P101']);
  await pickViewing(3, 'ngo hai', ['Ngô Hải An']);
  await pickViewing(2, '201', ['P201']);
  assert.deepEqual(await viewingInputs(), ['Nhà trọ Mộc Lan', 'P201', '']);
  assert.ok(await evaluate('document.querySelector("dialog button[type=submit]").disabled'));
  await pickViewing(3, 'han', ['Trần Gia Hân']);
  await pickViewing(1, 'kiem thu', ['Nhà từ API']);
  assert.deepEqual(await viewingInputs(), ['Nhà từ API', '', null]);
  await pickViewing(1, 'moc lan', ['Nhà trọ Mộc Lan']);
  await pickViewing(2, '101', ['P101']);
  await pickViewing(3, 'ngoc', ['Đỗ Bích Ngọc']);
  await shot('viewing-picker');
  const beforeBooking = fixture.calls.length;
  await submit();
  const booking = fixture.calls.findLast(c => c.method === 'POST' && c.route === '/viewings').body;
  assert.deepEqual([booking.roomId, booking.tenantId, booking.conversationId].map(String), ['181', '14', '581']);
  await waitFor('__troday.getState().viewings.some(v => v.roomId === "181" && v.tenantId === "14" && v.status === "SCHEDULED")');
  assert.ok(!fixture.calls.slice(beforeBooking).some(c => c.method === 'GET'), 'Booking uses the returned appointment');
  fixture.viewings.pop();
  fixture.conversations.splice(-3);
  fixture.posts.splice(-2);
  fixture.rooms.splice(-2);
  fixture.houses.pop();

  const otherHouses = Array.from({ length: 19 }, (_, index) => ({
    id: 100 + index, name: 'Nhà trọ An Phú', address: `${index + 1} Đường An Phú, Thủ Đức, Hồ Chí Minh`
  }));
  otherHouses.push({ id: 119, name: 'Nhà trọ Bùi Đình Túy', address: 'Đường Bùi Đình Túy, Bình Thạnh, Hồ Chí Minh' });
  fixture.houses.push(...otherHouses);
  fixture.rooms.push({ ...fixture.rooms[0], id: 910, houseId: 119, code: 'B405' });
  await navigate('properties');
  await waitFor('document.querySelector("main tbody")?.textContent.includes("P101")');
  assert.equal(await evaluate('document.querySelectorAll("main tbody img").length'), 0);
  assert.equal(await evaluate('document.querySelectorAll("main .server-list-controls").length'), 0);
  await click('Thêm phòng');
  await waitFor('!!document.querySelector("dialog input[name=capacity]")');
  const capacity = 'dialog input[name=capacity]';
  await setInput(capacity, '');
  await evaluate('document.querySelector("dialog input[name=capacity]").focus()');
  await page('Input.insertText', { text: '3' });
  await page('Input.insertText', { text: 'e' });
  assert.equal(await evaluate('document.querySelector("dialog input[name=capacity]").value'), '3');
  for (const invalid of ['2.1', '3e2', '2 người', '-1']) assert.ok(await pasteBlocked(capacity, invalid));
  assert.ok(!await pasteBlocked('dialog input[name=code]', 'A101'));
  assert.ok(!await pasteBlocked('dialog input[name=area]', '21.75'));
  assert.ok(await pasteBlocked('dialog input[name=area]', '21,75'));
  assert.ok(await pasteBlocked('dialog input[name=price]', '1.000.000'));
  await setInput('dialog input[name=code]', 'A101');
  await setInput(capacity, '1e3');
  const beforeInvalidRoom = fixture.calls.length;
  await evaluate('document.querySelector("dialog form").requestSubmit()');
  assert.ok(await evaluate('!!document.querySelector("dialog[open]")'));
  assert.ok(!fixture.calls.slice(beforeInvalidRoom).some(c => c.method === 'POST'));
  await click('Hủy', 'dialog');
  const beforeEditRoom = fixture.calls.length;
  await evaluate(`document.querySelector('[aria-label="Sửa phòng P101"]').click()`);
  await waitFor('!!document.querySelector("dialog input[name=capacity]")');
  await setInput(capacity, '4');
  await submit();
  await waitFor('__troday.getState().rooms.find(r => r.id === "101").capacity === 4');
  assert.equal(await evaluate('__troday.getState().houses.find(h => h.id === "11").rooms.find(r => String(r.id) === "101").capacity'), 4);
  assert.deepEqual(fixture.calls.slice(beforeEditRoom).map(c => c.route), ['/rooms/101', '/rooms/101/capacity']);
  await click('Đang cho thuê');
  await waitFor('document.querySelectorAll("main tbody tr").length === 1');
  const houseInput = 'main .house-selector [role=combobox]';
  await evaluate('document.querySelector("main .house-selector input").click()');
  await waitFor('Boolean(document.querySelector(".house-selector [role=listbox]"))');
  await shot('house-options');
  assert.equal(await evaluate('document.querySelectorAll(".house-selector [role=option]").length'), 21);
  await setInput(houseInput, 'không tìm thấy nhà');
  await waitFor('Boolean(document.querySelector(".house-selector [role=status]"))');
  await setInput(houseInput, 'binh thanh');
  await waitFor('document.querySelectorAll(".house-selector [role=option]").length === 1');
  assert.equal(await evaluate('document.querySelector(".house-selector [role=option] small").textContent'), otherHouses.at(-1).address);
  assert.ok(await evaluate('document.querySelector("main tbody").textContent.includes("P102")'));
  await shot('house-search');
  await evaluate('document.querySelector(".house-selector [role=option]").click()');
  await waitFor('document.querySelector("main tbody")?.textContent.includes("B405")');
  assert.equal(await evaluate('document.querySelectorAll("main tbody tr").length'), 1);
  assert.equal(await evaluate('document.querySelector(".house-toolbar h2").textContent'), otherHouses.at(-1).name);
  assert.equal(await evaluate('document.querySelector(".house-toolbar p").textContent'), otherHouses.at(-1).address);
  assert.equal(await evaluate('document.querySelector(".house-selector input").getAttribute("aria-expanded")'), 'false');
  await shot('rooms-list');
  await page('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await waitFor('getComputedStyle(document.querySelector(".house-rooms tbody tr")).display === "grid"');
  assert.ok(await evaluate('document.querySelector(".house-rooms .table-scroll").scrollWidth <= document.querySelector(".house-rooms .table-scroll").clientWidth'));
  await shot('rooms-list-mobile');
  await setInput(houseInput, 'nha tu api');
  await waitFor('document.querySelectorAll(".house-selector [role=option]").length === 1');
  await evaluate('document.querySelector(".house-selector input").dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }))');
  await waitFor('document.querySelector("main tbody")?.textContent.includes("P101")');
  assert.equal(await evaluate('document.querySelectorAll("main tbody tr").length'), 3);
  await page('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
  fixture.houses.splice(-otherHouses.length);
  fixture.rooms.pop();
  await navigate('room-detail', '101');
  await waitFor('document.querySelector(".detail-info")?.textContent.includes("25 m²")');
  assert.equal(await evaluate('document.querySelectorAll(".detail-layout img").length'), 0);
  await shot('room-details');
  await page('Network.setBlockedURLs', { urls: ['*cdn.jsdelivr.net/npm/quill@2.0.3/dist/*'] });
  await click('Tin đăng', '.detail-layout'); await click('Tạo tin', '.detail-layout');
  await waitFor('document.querySelectorAll("dialog [role=combobox]").length === 2');
  assert.deepEqual(await evaluate('[...document.querySelectorAll("dialog [role=combobox]")].map(el => el.value)'), ['Nhà từ API', 'P101']);
  assert.equal(await evaluate('document.querySelector("dialog input[name=title]").value'), 'Nhà từ API – Phòng P101');
  await waitFor('document.querySelector("dialog .post-editor small")?.textContent.includes("văn bản thường")');
  await setInput('dialog .post-editor textarea', 'Vẫn soạn được khi mất mạng');
  assert.equal(await evaluate('document.querySelector("dialog input[name=description]").value'), 'Vẫn soạn được khi mất mạng');
  await click('Hủy', 'dialog');
  await page('Network.setBlockedURLs', { urls: [] });
  await navigate('properties'); await click('Thêm nhà trọ'); await waitFor('Boolean(document.querySelector("dialog form"))'); await setInput('dialog input[name=name]', 'Nhà tạo qua API'); await setInput('dialog input[name=address]', 'Địa chỉ kiểm thử');
  await chooseArea('cau giay', 'Phường Cầu Giấy, Thành phố Hà Nội');
  await submit(); await waitFor('__troday.getState().houses.some(h => h.name === "Nhà tạo qua API")');
  const createdHouse = fixture.calls.find(c => c.method === 'POST' && c.route === '/houses').body;
  assert.equal(createdHouse.provinceCode, '01');
  assert.equal(createdHouse.localityCode, '00166');
  assert.equal(createdHouse.areaLabel, 'Phường Cầu Giấy, Thành phố Hà Nội');
  await click('Thêm nhà trọ'); await waitFor('Boolean(document.querySelector("dialog form"))'); await setInput('dialog input[name=name]', 'Giữ dữ liệu khi lỗi'); await setInput('dialog input[name=address]', 'Địa chỉ kiểm thử');
  await chooseArea('ha noi', 'Thành phố Hà Nội');
  for (const status of [400, 403, 404, 409, 500]) {
    const before = fixture.calls.filter(c => c.method === 'POST' && c.route === '/houses').length;
    fixture.fail('POST', '/houses', status); await evaluate('document.querySelector("dialog form").requestSubmit(); document.querySelector("dialog form").requestSubmit()');
    await waitFor('Boolean(document.querySelector("dialog .form-error")) && !document.querySelector("dialog fieldset").disabled');
    assert.equal(fixture.calls.filter(c => c.method === 'POST' && c.route === '/houses').length, before + 1, 'Double submit sends one request');
    assert.equal(fixture.calls.findLast(c => c.method === 'POST' && c.route === '/houses').body.localityCode, null);
    assert.equal(await evaluate('document.querySelector("dialog input[name=name]").value'), 'Giữ dữ liệu khi lỗi');
    assert.equal(await evaluate('__troday.getState().houses.filter(h => h.name === "Giữ dữ liệu khi lỗi").length'), 0);
  }
  await evaluate('document.querySelector("dialog .dialog-header button").click()');
  await navigate('services', '11');
  await waitFor('document.querySelector(".service-actions [role=switch]")?.getAttribute("aria-checked") === "true"');
  assert.deepEqual(await evaluate('[...document.querySelectorAll(".service-actions button")].map(b => [b.title, b.innerText, !!b.querySelector("svg")])'), [
    ['Sửa dịch vụ Điện API', '', true], ['Tắt dịch vụ Điện API', '', true],
  ]);
  await shot('service-actions');
  await evaluate('document.querySelector(".service-actions button").click()');
  await waitFor('document.querySelector("dialog h2")?.textContent === "Chỉnh sửa dịch vụ"');
  assert.equal(await evaluate('document.querySelector("dialog input[name=name]").value'), 'Điện API');
  await evaluate('document.querySelector("dialog .dialog-header button").click()');
  await evaluate('document.querySelector(".service-actions [role=switch]").click()');
  await waitFor('document.querySelector(".service-actions [role=switch]:enabled")?.title === "Bật dịch vụ Điện API"');
  assert.equal(await evaluate('document.querySelector(".service-actions [role=switch]").getAttribute("aria-checked")'), 'false');
  await evaluate('document.querySelector(".service-actions [role=switch]").click()');
  await waitFor('document.querySelector(".service-actions [role=switch]:enabled")?.title === "Tắt dịch vụ Điện API"');
  assert.deepEqual(fixture.calls.filter(c => c.route === '/houses/11/services/1201' && c.method === 'PATCH').map(c => c.body.active), [false, true]);
  const serviceHouse = 'main .filter-bar select[name=houseId]';
  assert.equal(await evaluate(`document.querySelector("${serviceHouse}").selectedOptions[0].textContent`), 'Nhà từ API – 10 Đường Kiểm Thử, Hà Nội');
  const nextHouse = await evaluate(`[...document.querySelector("${serviceHouse}").options].find(o => o.textContent === 'Nhà tạo qua API – Địa chỉ kiểm thử')?.value`);
  assert.ok(nextHouse);
  await selectValue(serviceHouse, nextHouse);
  await waitFor('document.querySelector(".service-grid").innerText.includes("Chưa có phòng")');
  assert.equal(await evaluate(`document.querySelector("${serviceHouse}").title`), 'Nhà tạo qua API – Địa chỉ kiểm thử');
  const cardSamples = [
    { ...samplePost, id: 275, title: 'Căn hộ có ban công gần trường, phòng thoáng với cửa sổ lớn và bếp riêng', status: 'HIDDEN', photoUrl: '/assets/r3.webp' },
    { ...samplePost, id: 276, title: 'Phòng hai người có gác lửng', status: 'REJECTED', rejectionReason: 'Vui lòng ghi rõ phụ phí.', photoUrl: '/assets/r4.webp' },
    { ...samplePost, id: 277, title: 'Studio có góc làm việc', images: ['/assets/r5.webp', '/assets/r6.webp'], photoUrl: '/assets/r5.webp' },
  ];
  fixture.posts.push(...cardSamples);
  await navigate('listings');
  await waitFor('!!document.querySelector(".listing-results .table-pagination")');
  assert.equal(await evaluate('document.querySelectorAll("main .server-list-controls").length'), 0);
  assert.ok(await evaluate(`(() => {
    const rect = selector => document.querySelector(selector).getBoundingClientRect();
    return rect('.listing-filters').bottom <= rect('.listing-search-bar').top &&
      rect('.listing-search-bar').bottom <= rect('.listing-grid').top &&
      rect('.listing-grid').bottom <= rect('.table-pagination').top + 1;
  })()`));
  assert.equal(await evaluate('document.querySelectorAll(".page-numbers button:disabled").length'), 2);
  const cardActions = postId => evaluate(`[...document.querySelectorAll('.listing-card[data-post-id="${postId}"] .listing-actions button')].map(b => b.getAttribute("aria-label"))`);
  assert.deepEqual(await cardActions(201), ['Xem tin', 'Sửa tin', 'Ẩn tin đăng']);
  assert.deepEqual(await cardActions(203), ['Xem tin', 'Sửa tin']);
  assert.deepEqual(await cardActions(275), ['Xem tin', 'Sửa tin', 'Khôi phục tin']);
  assert.deepEqual(await cardActions(276), ['Xem tin', 'Sửa tin']);
  assert.equal(await evaluate('document.querySelector(".listing-photo-count").textContent'), '2 ảnh');
  assert.ok(await evaluate('document.querySelector(".listing-reason").textContent.includes("Vui lòng ghi rõ phụ phí.")'));
  await waitFor('[...document.querySelectorAll(".listing-card img")].every(i => i.naturalWidth > 0)');
  await shot('listings-search');
  for (const action of ['Ẩn tin đăng', 'Khôi phục tin']) {
    await evaluate(`document.querySelector('.listing-actions [aria-label="${action}"]').click()`);
    await waitFor(`document.querySelector("dialog h2")?.textContent === ${JSON.stringify(action)}`);
    await click('Hủy', 'dialog');
  }
  fixture.posts.splice(-cardSamples.length);
  await selectValue('select[name=houseId]', '11');
  await waitFor('!__troday.getState().loading && __troday.getState().listQuery.houseId === "11"');
  await selectValue('select[name=roomId]', '101');
  await setInput('input[name=createdFrom]', '2026-11-10');
  await waitFor('!__troday.getState().loading && __troday.getState().listQuery.createdFrom === "2026-11-10"');
  assert.deepEqual(fixture.calls.filter(c => c.route === '/landlord/posts').at(-1).query, { page: '1', pageSize: '20', houseId: '11', roomId: '101', createdFrom: '2026-11-10' });
  assert.equal(await evaluate('document.querySelectorAll(".listing-card").length'), 1);
  const pagedListings = Array.from({ length: 93 }, (_, i) => ({
    ...fixture.posts[0], id: 8000 + i, title: `Phòng có ban công ${i + 1}`, status: 'APPROVED',
  }));
  fixture.posts.push(...pagedListings);
  const searchListings = async term => {
    await setInput('.listing-search-bar input', term);
    await evaluate('document.querySelector(".listing-search-bar form").requestSubmit()');
    await waitFor(`!__troday.getState().loading && __troday.getState().listQuery.q === ${JSON.stringify(term)}`);
  };
  await searchListings('ban công');
  await waitFor('__troday.getState().pagination.totalItems === 93');
  await selectValue('.table-pagination select', '10');
  await waitFor('!__troday.getState().loading && __troday.getState().pagination.totalPages === 10');
  await click('5', '.page-numbers');
  await waitFor('!__troday.getState().loading && document.querySelector(".page-numbers [aria-current]")?.textContent === "5"');
  assert.equal(await evaluate('document.querySelector(".page-range").textContent'), '41–50 trong 93 tin đăng');
  assert.equal(await evaluate('document.querySelectorAll(".page-numbers span").length'), 2);
  assert.deepEqual(fixture.calls.findLast(c => c.route === '/landlord/posts').query, {
    page: '5', pageSize: '10', q: 'ban công', houseId: '11', roomId: '101', createdFrom: '2026-11-10',
  });
  await evaluate('document.querySelector(".table-pagination").scrollIntoView({block: "center"})');
  await shot('listing-pagination');
  await page('Emulation.setDeviceMetricsOverride', { width: 320, height: 760, deviceScaleFactor: 1, mobile: true });
  await evaluate('document.querySelector(".table-pagination").scrollIntoView({block: "center"})');
  assert.ok(await evaluate('document.querySelector(".table-pagination").scrollWidth <= document.querySelector(".table-pagination").clientWidth'));
  assert.ok(await evaluate('document.querySelector(".listing-grid").scrollWidth <= document.querySelector(".listing-grid").clientWidth'));
  await shot('listing-pagination-mobile');
  await evaluate('document.querySelector(".page-numbers button:last-child").click()');
  await waitFor('!__troday.getState().loading && document.querySelector(".page-numbers [aria-current]")?.textContent === "6"');
  await evaluate('document.querySelector(".page-numbers button:first-child").click()');
  await waitFor('!__troday.getState().loading && document.querySelector(".page-numbers [aria-current]")?.textContent === "5"');
  await evaluate('window.scrollTo(0, 0)');
  await shot('listing-search-mobile');
  await page('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
  await click('10', '.page-numbers');
  await waitFor('!__troday.getState().loading && document.querySelector(".page-range")?.textContent === "91–93 trong 93 tin đăng"');
  assert.ok(await evaluate('document.querySelector(".page-numbers button:last-child").disabled'));
  await searchListings('Không có kết quả nào');
  await waitFor('document.querySelector(".page-range")?.textContent === "0 tin đăng" && !document.querySelector(".page-numbers")');
  fixture.posts.splice(-pagedListings.length);
  await setInput('.listing-search-bar input', '');
  await waitFor('!__troday.getState().loading && __troday.getState().pagination.totalItems === 1');
  await click('Xóa lọc nhà, phòng và ngày');
  await waitFor('!__troday.getState().loading && !__troday.getState().listQuery.createdFrom');
  await click('Tạo tin đăng');
  const houseSearch = 'dialog .listing-choice:first-child input';
  const roomSearch = 'dialog .listing-choice:last-child input';
  const option = 'dialog .listing-options [role=option]';
  const focusSearch = selector => evaluate(`(() => {const input = document.querySelector("${selector}"); input.focus(); input.click();})()`);
  const chooseFirst = async () => {
    await waitFor(`Boolean(document.querySelector("${option}"))`);
    await evaluate(`document.querySelector("${option}").click()`);
  };
  await waitFor(`document.querySelector("${roomSearch}")?.disabled`);
  assert.equal(await evaluate('document.querySelector("dialog input[name=title]").value'), '');
  await focusSearch(houseSearch);
  await shot('listing-house-search');
  assert.deepEqual(await evaluate(`[...document.querySelectorAll("${option} strong")].map(el => el.textContent).sort()`), ['Nhà tạo qua API', 'Nhà từ API'].sort());
  await setInput(houseSearch, 'duong kiem thu');
  await chooseFirst();
  await focusSearch(roomSearch);
  await waitFor(`document.querySelectorAll("${option}").length === 3`);
  await setInput(roomSearch, 'p103');
  await waitFor(`document.querySelectorAll("${option}").length === 1 && document.querySelector("${option} strong").textContent === "P103"`);
  assert.equal(await evaluate('document.activeElement.placeholder'), 'Tìm theo mã phòng');
  const pressSearchKey = key => evaluate(`document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: ${JSON.stringify(key)}, bubbles: true, cancelable: true }))`);
  await pressSearchKey('ArrowDown');
  await waitFor(`document.activeElement.getAttribute('aria-activedescendant') === document.querySelector("${option}").id`);
  await pressSearchKey('Enter');
  await waitFor(`document.querySelector("${roomSearch}").value === "P103"`);
  assert.equal(await evaluate('document.querySelector("dialog input[name=title]").value'), 'Nhà từ API – Phòng P103');
  await setInput('dialog input[name=title]', 'Tin tạo qua API');
  await focusSearch(houseSearch);
  await setInput(houseSearch, 'nha tao');
  await chooseFirst();
  await waitFor('document.querySelector("dialog form").innerText.includes("chưa có phòng")');
  assert.ok(await evaluate(`document.querySelector("${roomSearch}").disabled && !document.querySelector("${roomSearch}").value && document.querySelector("dialog button[type=submit]").disabled`));
  await setInput(houseSearch, 'nha tu api');
  await chooseFirst();
  await setInput(roomSearch, 'p999');
  await waitFor('document.querySelector("dialog form").innerText.includes("Không tìm thấy phòng")');
  assert.ok(await evaluate('document.querySelector("dialog button[type=submit]").disabled'));
  await setInput(roomSearch, 'p101');
  await chooseFirst();
  assert.equal(await evaluate('document.querySelector("dialog input[name=title]").value'), 'Tin tạo qua API');
  await submit();
  await waitFor('document.querySelector("dialog .form-error")?.textContent.includes("nhập nội dung")');
  await waitFor('!!document.querySelector("dialog .ql-editor")');
  assert.equal(await evaluate('document.querySelector("dialog .ql-editor").getAttribute("aria-label")'), 'Mô tả thêm');
  await evaluate('document.querySelector("dialog .ql-editor").focus()');
  await page('Input.insertText', { text: 'Nội dung kiểm thử' });
  await waitFor('document.querySelector("dialog input[name=description]").value === "Nội dung kiểm thử"');
  await evaluate('document.querySelector("dialog .ql-editor").focus(); document.execCommand("selectAll"); document.querySelector("dialog .ql-bold").click()');
  await waitFor('!!document.querySelector("dialog .ql-editor strong")');
  await waitFor('!document.querySelector("dialog .form-error")');
  await shot('listing-editor');
  await submit();
  await waitFor('__troday.getState().posts.some(p => p.title === "Tin tạo qua API")');
  const createdPost = fixture.calls.find(c => c.method === 'POST' && c.route === '/posts').body;
  assert.equal(createdPost.content.replaceAll('&nbsp;', ' '), '<p><strong>Nội dung kiểm thử</strong></p>');
  assert.equal(createdPost.roomId, '101');
  assert.ok(!Object.hasOwn(createdPost, 'houseId'));
  await evaluate('document.querySelector(`.listing-card [aria-label="Sửa tin"]`).click()');
  await waitFor('document.querySelector("dialog h2")?.textContent === "Chỉnh sửa tin đăng"');
  assert.equal(await evaluate('document.querySelector("dialog input[name=title]").value'), await evaluate('document.querySelector(".listing-card .property-title button").textContent'));
  assert.equal(await evaluate('document.querySelectorAll("dialog [role=combobox]").length'), 0);
  await waitFor('document.querySelector("dialog .ql-editor")?.textContent === "Nội dung từ máy chủ"');
  await click('Hủy', 'dialog');
  await evaluate('[...document.querySelectorAll(".listing-card")].find(row => row.innerText.includes("Tin tạo qua API")).querySelector(`.listing-actions [aria-label="Sửa tin"]`).click()');
  await waitFor('document.querySelector("dialog .ql-editor strong")?.textContent === "Nội dung kiểm thử"');
  await evaluate('document.querySelector("dialog .ql-editor").focus(); document.querySelector("dialog .ql-list[value=bullet]").click()');
  await waitFor('document.querySelector("dialog input[name=description]").value.startsWith("<ul>")');
  assert.equal(await evaluate('document.querySelector("dialog input[name=description]").value'), '<ul><li><strong>Nội dung kiểm thử</strong></li></ul>');
  await click('Hủy', 'dialog');
  const richPost = fixture.posts.find(item => item.title === 'Tin tạo qua API');
  await navigate('detail', String(richPost.id));
  await waitFor('document.querySelector(".post-description strong")?.textContent === "Nội dung kiểm thử"');
  assert.ok(await evaluate('document.body.innerText.includes("Mô tả thêm")'));
  fixture.viewings.push({ ...fixture.viewings[0], id: 7903, roomId: 103 });
  await navigate('contracts');
  await click('Xem mẫu hợp đồng');
  await waitFor('Boolean(document.querySelector("dialog details summary"))');
  assert.ok(await evaluate('document.querySelector("dialog").textContent.includes("Phiên bản mẫu 2")'));
  await evaluate('document.querySelector("dialog .dialog-header button").click()');
  await click('Lập từ lịch đã xem'); await waitFor('Boolean(document.querySelector("dialog form"))');
  const contractSearch = 'dialog .contract-viewing input';
  const viewingLabel = 'Lịch #701 · Nhà từ API · Phòng P101 · Người thuê API';
  assert.equal(await evaluate(`document.querySelector("${contractSearch}").value`), viewingLabel);
  const sourceRoom = fixture.rooms.find(r => r.id === 103);
  const previousPrice = sourceRoom.rentAmount;
  sourceRoom.rentAmount = '4100000';
  await focusSearch(contractSearch);
  await setInput(contractSearch, '7903');
  await chooseFirst();
  await waitFor('document.querySelector("dialog input[name=rent]").value === "4.100.000 đ"');
  assert.ok(await evaluate('document.querySelector("dialog input[name=rent]").readOnly'));
  assert.ok(await evaluate('document.querySelector("dialog input[name=deposit]").matches(":read-write")'));
  sourceRoom.rentAmount = previousPrice;
  await focusSearch(contractSearch);
  await setInput(contractSearch, 'nguoi thue api');
  await waitFor('document.querySelector("dialog button[type=submit]").disabled');
  assert.equal(await evaluate('document.querySelector("dialog input[name=rent]").value'), '');
  await chooseFirst();
  assert.equal(await evaluate(`document.querySelector("${contractSearch}").value`), viewingLabel);
  await waitFor('document.querySelector("dialog input[name=rent]").value === "3.000.000 đ"');
  fixture.viewings.pop();
  await selectValue('dialog select[name=templateId]', '1302');
  await waitFor('document.querySelector("dialog .contract-editor .ql-editor")?.textContent === "Điều khoản thuê theo tháng"');
  assert.equal(await evaluate('document.querySelector("dialog input[name=terms]").value'), 'Điều khoản thuê theo tháng');
  for (const [width, height] of [[1440, 900], [820, 520], [390, 760]]) {
    await page('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 650 });
    if (width < 650) {
      await waitFor('document.querySelector("dialog .contract-viewing input").value === "Lịch #701 · Phòng P101"');
      assert.ok(await evaluate('document.querySelector("dialog .contract-viewing-detail").innerText.includes("Nhà từ API · Người thuê API")'));
    }
    await shot('contract-create-' + width);
    assert.ok(await evaluate(`(() => {
      const box = document.querySelector('dialog');
      const body = box.querySelector('.contract-form-body');
      const footer = box.querySelector('.form-actions');
      return box.scrollWidth <= box.clientWidth + 1 && body.scrollWidth <= body.clientWidth + 1
        && footer.getBoundingClientRect().bottom <= innerHeight && (innerWidth < 1200 || box.offsetWidth >= 960);
    })()`), 'Bố cục lập hợp đồng ở chiều rộng ' + width);
  }
  await page('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
  await setInput('dialog input[name=deposit]', '1500000'); await submit(); await waitFor('__troday.getState().contracts.length === 2');
  const contractPayload = fixture.calls.find(c => c.route === '/contracts' && c.method === 'POST').body;
  assert.equal(String(contractPayload.viewingId), '701');
  assert.equal(contractPayload.rentAmount, 3000000);
  assert.equal(contractPayload.depositAmount, 1500000);
  assert.equal(contractPayload.templateId, '1302');
  const createdContract = String(fixture.contracts.at(-1).id);
  await login('tenant'); await navigate('contracts', createdContract); await waitFor('Boolean(document.querySelector("dialog #contract-details"))'); await clickText('Xác nhận hợp đồng'); await waitFor('Boolean(document.querySelector("dialog form"))'); await submit(); await waitFor('__troday.getState().contracts.find(c => c.id === '+JSON.stringify(createdContract)+').status === "CONFIRMED"');
  await login('landlord'); await navigate('contracts', createdContract); await waitFor('Boolean(document.querySelector("dialog #contract-details"))'); await clickText('Xác nhận vào ở'); await waitFor('Boolean(document.querySelector("dialog form"))'); await submit(); await waitFor('__troday.getState().contracts.find(c => c.id === '+JSON.stringify(createdContract)+').status === "ACTIVE"');
  fixture.houses.push({ id: 455, name: 'Nhà trọ Ban Mai', address: '18 Đường Nắng, Tân Phú' });
  fixture.rooms.push({ ...fixture.rooms[0], id: 456, houseId: 455, code: 'P102' });
  const invoiceSamples = Array.from({ length: 23 }, (_, i) => ({
    id: 7500 + i, contractId: 601, roomId: i === 22 ? 456 : 101, period: '2026-12-01',
    status: i === 22 ? 'OVERDUE' : i === 21 ? 'UNPAID' : 'PAID', total: 3000000, dueDate: '2026-12-10',
  }));
  const invoiceLease = fixture.contracts.find(c => c.id === 601);
  fixture.contracts.push({ ...invoiceLease, id: 645, contractNumber: 'HD-BM-102', houseId: 455, roomId: 456,
    representativeRoomTenantId: 845, members: [{ id: 845, fullName: 'Nguyễn Minh An', status: 'ACTIVE' }] });
  const originalMembers = invoiceLease.members;
  invoiceLease.members = [...originalMembers, { id: 807, fullName: 'Mai Minh Khoa' }];
  invoiceSamples[1].payerRoomTenantId = 807;
  invoiceSamples[2].payerSnapshot = JSON.stringify({ fullName: 'Phạm Ngọc Yến' });
  invoiceSamples[22].payerSnapshot = { fullName: 'Nguyễn Minh An' };
  fixture.invoices.push(...invoiceSamples);
  await navigate('invoices');
  assert.equal(await evaluate('document.querySelector(".invoice-page th:nth-child(2)").textContent'), 'Người trả');
  assert.deepEqual(await evaluate(`[...document.querySelectorAll(".invoice-page tbody tr")].slice(0, 3)
    .map(row => row.cells[1].textContent)`), [originalMembers[0].fullName, 'Mai Minh Khoa', 'Phạm Ngọc Yến']);
  const kpis = () => evaluate('[...document.querySelectorAll(".invoice-kpis .kpi-value")].map(x => x.textContent)');
  assert.deepEqual(await kpis(), ['6.000.000 đ', '63.000.000 đ', '23']);
  assert.ok(await evaluate(`(() => {
    const rect = s => document.querySelector(s).getBoundingClientRect();
    return document.querySelectorAll('.server-list-controls').length === 1 &&
      rect('.invoice-kpis').bottom <= rect('.list-paging').top && rect('.list-paging').bottom <= rect('.invoice-page table').top;
  })()`));
  await click('Sau', '.list-paging');
  await waitFor('!__troday.getState().loading && __troday.getState().pagination.page === 2');
  assert.deepEqual(await kpis(), ['6.000.000 đ', '63.000.000 đ', '23']);
  await evaluate('document.querySelector("#invoices-house").focus()');
  await setInput('#invoices-house', 'duong nang');
  await waitFor('document.querySelectorAll("#invoice-houses [role=option]").length === 1');
  await evaluate('document.querySelector("#invoice-houses [role=option]").click()');
  await waitFor('!__troday.getState().loading && __troday.getState().pagination.totalItems === 1');
  assert.deepEqual(await kpis(), ['3.000.000 đ', '0 đ', '1']);
  assert.ok(await evaluate('document.querySelector(".invoice-page tbody").innerText.includes("Nhà trọ Ban Mai")'));
  assert.ok(await evaluate('document.querySelector(".invoice-page tbody").innerText.includes("12/2026")'));
  assert.equal(fixture.calls.findLast(c => c.route === '/invoices').query.houseId, '455');
  assert.equal(fixture.calls.findLast(c => c.route === '/invoices').query.page, '1');
  assert.equal(await evaluate('document.querySelector(".invoice-page tbody td:nth-child(2)").textContent'), 'Nguyễn Minh An');
  await shot('invoice-house');
  const invoiceCode = () => evaluate('document.querySelector(".invoice-contract strong")?.textContent ?? null');
  const pickInvoice = async (input, query) => {
    await focusSearch(input);
    await setInput(input, query);
    await waitFor(`document.querySelectorAll("${option}").length === 1`);
    await chooseFirst();
  };
  await click('Tạo hóa đơn');
  await waitFor('!!document.querySelector(".invoice-picker")');
  assert.equal(await evaluate(`document.querySelector("${houseSearch}").value`), 'Nhà trọ Ban Mai');
  await focusSearch(roomSearch);
  assert.deepEqual(await evaluate(`[...document.querySelectorAll("${option} strong")].map(el => el.textContent)`), ['P102']);
  await chooseFirst();
  assert.equal(await invoiceCode(), 'HD-BM-102');
  await waitFor('document.querySelector("dialog select")?.value === "845"');
  await setInput('dialog .invoice-service input[type=number]', '140');
  await pickInvoice(houseSearch, 'duong kiem thu');
  assert.equal(await evaluate(`document.querySelector("${roomSearch}").value`), '');
  assert.equal(await invoiceCode(), null);
  assert.ok(await evaluate('!document.querySelector("dialog .invoice-service") && document.querySelector("dialog button[type=submit]").disabled'));
  await pickInvoice(roomSearch, 'p102');
  await waitFor('document.querySelector("dialog select")?.value === "801"');
  assert.equal(await evaluate('document.querySelector("dialog .invoice-service input[type=number]").value'), '');
  assert.equal(fixture.calls.findLast(c => c.route.endsWith('/invoice-preview')).route, '/contracts/601/invoice-preview');
  assert.equal(await invoiceCode(), 'HD-API-601');
  await shot('invoice-room-choice');
  await setInput('dialog .invoice-service input[type=number]', '1');
  await waitFor('!!document.querySelector(".invoice-service [role=alert]")');
  for (const [width, height] of [[1280, 720], [390, 844], [320, 640]]) {
    await page('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 500 });
    await evaluate('document.querySelector(".invoice-service [role=alert]").scrollIntoView({block:"center"})');
    await shot('invoice-error-' + width);
    assert.ok(await evaluate(`(() => {
      const rect = selector => document.querySelector(selector).getBoundingClientRect();
      const alert = rect('.invoice-service [role=alert]');
      const footer = rect('dialog .form-actions');
      return rect('dialog').width > Math.min(620, innerWidth * .85) &&
        rect('.invoice-meter-note').bottom <= alert.top && alert.bottom <= rect('.invoice-service').bottom &&
        rect('dialog .dialog-header').top >= 0 && rect('dialog .dialog-header').bottom <= alert.top &&
        alert.bottom <= footer.top && footer.bottom <= innerHeight &&
        document.querySelector('dialog button[type=submit]').disabled &&
        [...document.querySelectorAll('dialog, .invoice-body, .invoice-service')].every(el => el.scrollWidth <= el.clientWidth + 1);
    })()`), 'Invoice layout at ' + width);
  }
  await page('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
  await setInput('dialog .invoice-service input[type=number]', '120');
  await waitFor('!document.querySelector(".invoice-service [role=alert]") && !document.querySelector("dialog button[type=submit]").disabled');
  await click('Hủy', 'dialog');
  await click('Đã thanh toán', '.invoice-filters');
  await waitFor('!__troday.getState().loading && __troday.getState().pagination.totalItems === 0');
  assert.deepEqual(await kpis(), ['3.000.000 đ', '0 đ', '1']);
  await click('Quá hạn', '.invoice-filters');
  await waitFor('!__troday.getState().loading && __troday.getState().pagination.totalItems === 1');
  await evaluate('document.querySelector("#invoices-house").focus()');
  await waitFor('!!document.querySelector("#invoice-houses [role=option]")');
  await evaluate('document.querySelector("#invoice-houses [role=option]").click()');
  await waitFor('!__troday.getState().loading && __troday.getState().pagination.summary.invoiceCount === 23');
  assert.equal(fixture.calls.findLast(c => c.route === '/invoices').query.status, 'OVERDUE');
  await page('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await shot('invoice-house-mobile');
  assert.ok(await evaluate('document.documentElement.scrollWidth <= innerWidth'));
  await page('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
  fixture.invoices.splice(-invoiceSamples.length);
  invoiceLease.members = originalMembers;
  fixture.contracts.pop();
  fixture.houses.pop();
  fixture.rooms.pop();
  await navigate('invoices'); await click('Tạo hóa đơn');
  await waitFor('!!document.querySelector(".invoice-picker")');
  await pickInvoice(houseSearch, 'duong kiem thu');
  await pickInvoice(roomSearch, 'p102');
  await waitFor('document.querySelector("dialog .invoice-service input[readonly]")?.value === "120"');
  assert.ok(await evaluate('document.querySelector("dialog button[type=submit]").disabled'));
  const meterSelector = 'dialog .invoice-service input[type=number]';
  for (const invalid of ['120.5', '123,4', '1e2', '-5', '1234567890']) assert.ok(await pasteBlocked(meterSelector, invalid));
  await evaluate('document.querySelector("dialog .invoice-service input[type=number]").focus()');
  await page('Input.insertText', { text: '140' });
  await page('Input.insertText', { text: '.' });
  await page('Input.insertText', { text: '1' });
  assert.equal(await evaluate('document.querySelector("dialog .invoice-service input[type=number]").value'), '1401');
  await setInput(meterSelector, '150.25');
  await waitFor('document.querySelector("dialog button[type=submit]").disabled && document.querySelector(".invoice-service [role=alert]")?.textContent.includes("nguyên")');
  await setInput(meterSelector, '150');
  await waitFor('document.querySelector("dialog").textContent.includes("105.000")');
  const beforeInvoice = fixture.calls.length;
  await submit();
  await waitFor('__troday.getState().invoices.length === 1 && __troday.getState().pagination.summary.invoiceCount === 1');
  assert.deepEqual(fixture.calls.slice(beforeInvoice).filter(c => c.method === 'GET').map(c => c.route), ['/invoices']);
  const submittedInvoice = fixture.calls.find(c => c.route === '/invoices' && c.method === 'POST').body;
  assert.equal(String(submittedInvoice.contractId), '601');
  assert.equal(String(submittedInvoice.payerRoomTenantId), '801');
  assert.equal(submittedInvoice.previewVersion, 'reviewed-invoice');
  assert.equal(await evaluate('document.querySelector(".invoice-page tbody td:nth-child(2)").textContent'), originalMembers[0].fullName);
  assert.deepEqual(submittedInvoice.items.filter(item => item.type === 'SERVICE').map(item => [item.roomServiceId, item.quantity, item.unitPrice]),
    [['81', '30', '3500'], ['82', '1', '150000']]);
  await click('Sửa', '.invoice-page tbody');
  await waitFor('document.querySelector("dialog .invoice-editor-row input[readonly]")?.value === "120"');
  assert.equal(await evaluate('document.querySelector("dialog .invoice-editor-row input[data-input-kind=meter]:not([readonly])").value'), '150');
  assert.ok(await pasteBlocked('dialog .invoice-editor-row input[data-input-kind=meter]:not([readonly])', '155.2'));
  await click('Hủy', 'dialog');
  await waitFor('!document.querySelector("dialog[open]")');
  await click('Chi tiết'); await waitFor('Boolean(document.querySelector("dialog[open]"))'); await clickText('Phát hành'); await waitFor('Boolean(document.querySelector("dialog form"))'); await submit(); await waitFor('__troday.getState().invoices[0].status === "UNPAID"');
  await click('Xác nhận thu'); await waitFor('Boolean(document.querySelector("dialog form"))'); await submit(); await waitFor('__troday.getState().invoices[0].status === "PAID"');
  const existingInvoiceId = fixture.invoices[0].id;
  await click('Nhập chỉ số theo nhà');
  await waitFor('document.querySelector("dialog input[name=batch-610-81-previous]")?.value === "120"');
  assert.ok(await evaluate('document.querySelector("dialog").textContent.includes("Internet")'));
  assert.ok(await evaluate('document.querySelector(".batch-room .invoice-rent").textContent.includes("1.000.000")'));
  assert.ok(await evaluate('document.querySelector("dialog input[name=batch-610-81-previous]").readOnly'));
  assert.ok(!await evaluate('document.querySelector("dialog input[name=batch-611-83-previous]").readOnly'));
  assert.ok(await pasteBlocked('dialog input[name=batch-611-83-previous]', '12.5'));
  assert.ok(await pasteBlocked('dialog input[name=batch-610-81-current]', '122.1'));
  await setInput('dialog input[name=batch-610-81-current]', '115');
  await waitFor('document.querySelector(".batch-room .form-error")?.textContent.includes("120")');
  assert.ok(await evaluate('document.querySelector(".batch-actions .primary").disabled'));
  assert.ok(await evaluate('document.querySelector("dialog.invoice-batch-dialog").getBoundingClientRect().width > 620'));
  await page('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  assert.ok(await evaluate('Array.from(document.querySelectorAll("dialog, .invoice-batch-rooms")).every(element => element.scrollWidth <= element.clientWidth + 1)'));
  await page('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
  await setInput('dialog input[name=batch-610-81-current]', '150');
  await setInput('dialog input[name=batch-611-83-previous]', '21');
  await evaluate('document.querySelector("dialog .dialog-header button").click()');
  await click('Nhập chỉ số theo nhà');
  await waitFor('document.querySelector("dialog input[name=batch-610-81-current]")?.value === "150"');
  assert.equal(await evaluate('document.querySelector("dialog input[name=batch-611-83-previous]").value'), '21');
  const billingMonth = await evaluate('document.querySelector("dialog input[type=month]").value');
  const otherMonth = billingMonth === '2026-12' ? '2027-01' : '2026-12';
  await setInput('dialog input[type=month]', otherMonth);
  await waitFor('document.querySelector("dialog input[name=batch-610-81-current]")?.value === ""');
  await setInput('dialog input[type=month]', billingMonth);
  await waitFor('document.querySelector("dialog input[name=batch-610-81-current]")?.value === "150"');
  const batchPath = fixture.calls.find(c => c.route.endsWith('/invoice-batch-preview')).route.replace('invoice-batch-preview', 'invoice-batches');
  fixture.fail('POST', batchPath, 503);
  await click('Tạo bản nháp hóa đơn (1)', 'dialog');
  await waitFor('document.querySelector("dialog .batch-actions button")?.textContent === "Thử lại tạo bản nháp"');
  await click('Thử lại tạo bản nháp', 'dialog');
  await waitFor('document.querySelector("dialog [aria-live=polite]")?.querySelectorAll("details").length === 1');
  const batchCalls = fixture.calls.filter(c => c.method === 'POST' && c.route === batchPath);
  assert.equal(batchCalls.length, 2);
  assert.ok(batchCalls[0].idempotencyKey);
  assert.equal(batchCalls[0].idempotencyKey, batchCalls[1].idempotencyKey);
  assert.deepEqual(batchCalls[0].body, batchCalls[1].body);
  assert.deepEqual(batchCalls[0].body.rooms.map(({ readings }) => readings), [
    [{ roomServiceId: '81', currentReading: '150' }],
  ]);
  assert.ok(await evaluate(`!document.querySelector('dialog [aria-live=polite]').textContent.includes('HĐ-${existingInvoiceId}')`));
  assert.ok(await evaluate('document.querySelector("dialog [aria-live=polite]").textContent.includes("Internet")'));
  await evaluate('document.querySelector("dialog .dialog-header button").click()');
  await click('Nhập chỉ số theo nhà');
  await waitFor('Array.from(document.querySelectorAll("dialog .invoice-batch-rooms section")).some(room => room.textContent.includes("Phòng P101") && room.querySelector(".pill.green")?.textContent.trim() === "Đã tạo bản nháp")');
  assert.ok(await evaluate('!document.querySelector("dialog input[name=batch-610-81-current]")'));
  assert.equal(await evaluate('document.querySelector("dialog input[name=batch-611-83-previous]").value'), '21');
  await setInput('dialog input[name=batch-611-83-current]', '24');
  await click('Tạo bản nháp hóa đơn (1)', 'dialog');
  await waitFor('document.querySelector("dialog [aria-live=polite] summary")?.textContent.includes("P103")');
  const lastBatch = fixture.calls.filter(c => c.method === 'POST' && c.route === batchPath).at(-1);
  assert.deepEqual(lastBatch.body.rooms.map(({ readings }) => readings), [
    [{ roomServiceId: '83', previousReading: '21', currentReading: '24' }],
  ]);
  await waitFor('Array.from(document.querySelectorAll("dialog .invoice-batch-rooms .pill.green")).filter(tag => tag.textContent.trim() === "Đã tạo bản nháp").length === 2');
  await evaluate('document.querySelector("dialog .dialog-header button").click()');
  const drafts = fixture.invoices.filter(i => i.status === 'DRAFT');
  assert.equal(drafts.length, 2);
  const issueButtons = '[...document.querySelectorAll(".invoice-page tbody button")].filter(b => b.textContent.trim() === "Phát hành")';
  await waitFor(`${issueButtons}.length === 2`);
  const selectedDraft = drafts[1];
  const issuePath = `/invoices/${selectedDraft.id}/issue`;
  const issueFromRow = async () => {
    await evaluate(`${issueButtons}.find(b => b.closest('tr').textContent.includes('HĐ-${selectedDraft.id}')).click()`);
    await waitFor(`document.querySelector("dialog form")?.textContent.includes("Phát hành hóa đơn HĐ-${selectedDraft.id}")`);
  };
  await issueFromRow();
  await click('Hủy', 'dialog');
  await waitFor('!document.querySelector("dialog[open]")');
  assert.ok(!fixture.calls.some(c => c.route === issuePath));
  await issueFromRow();
  await submit();
  await waitFor(`${issueButtons}.length === 1`);
  assert.equal(fixture.calls.filter(c => c.route === issuePath && c.method === 'POST').length, 1);
  assert.equal(selectedDraft.status, 'UNPAID');
  assert.equal(drafts[0].status, 'DRAFT');
  await click('Nhập chỉ số theo nhà');
  await waitFor('!!document.querySelector("dialog input[type=month]")');
  await setInput('dialog input[type=month]', otherMonth);
  await waitFor('!!document.querySelector("dialog input[name=batch-610-81-current]")');
  await setInput('dialog input[name=batch-610-81-current]', '150');
  await evaluate(`(() => {
    const select = document.querySelector('dialog select[aria-label="Người thanh toán · P101"]');
    select.value = '802';
    select.dispatchEvent(new Event('change', { bubbles: true }));
  })()`);
  await click('Thêm khoản thu', '.batch-room');
  await waitFor('!!document.querySelector(".batch-room .invoice-editor-row")');
  await setInput('.batch-room .invoice-editor-row input', 'Gửi xe');
  await setInput('.batch-room .invoice-editor-row > :nth-child(3) input', '50000');
  await waitFor('document.querySelector(".batch-summary").textContent.includes("1.305.000")');
  await shot('batch-detail');
  const beforeReview = fixture.calls.filter(c => c.route === batchPath).length;
  await click('Tạo và phát hành', 'dialog');
  await waitFor('document.querySelector(".batch-confirm")?.textContent.includes("Võ Thanh Hà")');
  assert.ok(!await evaluate('document.querySelector(".batch-confirm").textContent.includes("P103")'));
  await click('Quay lại', 'dialog');
  assert.equal(fixture.calls.filter(c => c.route === batchPath).length, beforeReview);
  await click('Tạo và phát hành', 'dialog');
  await waitFor('!!document.querySelector(".batch-confirm")');
  await shot('batch-review');
  await click('Xác nhận phát hành (1)', 'dialog');
  await waitFor('document.querySelector("dialog [aria-live=polite] summary")?.textContent.includes("Chưa thanh toán")');
  const instant = fixture.calls.findLast(c => c.route === batchPath).body;
  assert.equal(instant.issueImmediately, true);
  assert.equal(instant.rooms.length, 1);
  assert.equal(instant.rooms[0].expectedTotal, '1305000');
  assert.equal(instant.rooms[0].payerRoomTenantId, '802');
  assert.equal(instant.rooms[0].extras[0].name, 'Gửi xe');
  assert.equal(fixture.invoices.at(-1).status, 'UNPAID');
  await evaluate('document.querySelector("dialog .dialog-header button").click()');
  await login('tenant');
  const callsBeforeInvoices = fixture.calls.length;
  fixture.viewings.push({ id: 9906, roomId: 6, status: 'CANCELLED', tenantId: 1, createdById: 2 });
  await navigate('invoices');
  assert.equal(fixture.calls.findLast(c => c.route === '/invoices').query.audience, 'tenant');
  assert.ok(await evaluate('document.querySelector(".invoice-page .table-pagination").getBoundingClientRect().top >= document.querySelector(".invoice-page .table-scroll").getBoundingClientRect().bottom - 1'));
  assert.ok(!fixture.calls.slice(callsBeforeInvoices).some(c => c.route === '/rooms/6'));
  assert.ok(await evaluate('!document.querySelector(".invoice-page").innerText.includes("Bản nháp")'));
  assert.equal(await evaluate(`${issueButtons}.length`), 0);
  assert.ok(await evaluate('__troday.getState().invoices.every(i => i.status !== "DRAFT")'));
  assert.equal(await evaluate('Number(document.querySelector(".invoice-kpis .kpi:last-child .kpi-value").textContent)'),
    fixture.invoices.filter(i => i.status !== 'DRAFT').length);
  fixture.viewings.pop();
  await navigate('contracts');
  assert.ok(await evaluate('document.querySelector(".contract-register .table-pagination").getBoundingClientRect().top >= document.querySelector(".contract-register .table-scroll").getBoundingClientRect().bottom - 1'));
  assert.equal(await evaluate('document.querySelector(".rental-location h2").textContent'), 'Nhà từ API · Phòng P102');
  assert.equal(await evaluate('document.querySelector(".rental-location p").textContent'), '10 Đường Kiểm Thử, Hà Nội');
  for (const width of [1440, 320]) {
    await page('Emulation.setDeviceMetricsOverride', { width, height: 844, deviceScaleFactor: 1, mobile: width < 650 });
    await shot('current-home-' + width);
    assert.ok(await evaluate('document.querySelector(".rental-summary").scrollWidth <= document.querySelector(".rental-summary").clientWidth + 1'));
    await evaluate(`(() => {
      const title = document.querySelector('.rental-location h2');
      title.scrollIntoView({ block: 'center' });
      const box = title.getBoundingClientRect();
      document.elementFromPoint(box.left + 8, box.top + 6).click();
    })()`);
    await waitFor('document.querySelector("dialog #contract-details .contract-paper-head strong")?.textContent === "HD-API-601"');
    await click('Đóng', 'dialog');
    await waitFor('!document.querySelector("dialog")');
    assert.ok(await evaluate(`(() => {
      const invite = document.querySelector('.rental-summary > .button');
      const box = invite.getBoundingClientRect();
      return invite.contains(document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2));
    })()`));
  }
  await page('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
  await click('Mời người ở ghép vào phòng');
  await waitFor('Boolean(document.querySelector("dialog input[name=applicantContact]"))');
  assert.ok(await evaluate('document.querySelector("dialog .join-picker").textContent.includes("Phòng P102 · Hợp đồng HD-API-601")'));
  await setInput('dialog input[name=applicantContact]', 'unknown@test.example');
  await waitFor('Boolean(document.querySelector("dialog .join-email"))');
  await submit();
  await waitFor('!document.querySelector("dialog")');
  const letter = fixture.calls.find(c => c.route.endsWith('/occupant-email-invitations') && c.method === 'POST');
  assert.equal(letter.body.email, 'unknown@test.example');
  assert.equal(letter.body.representativeConsent, true);
  await click('Mời người ở ghép vào phòng');
  await waitFor('Boolean(document.querySelector("dialog input[name=applicantContact]"))');
  await setInput('dialog input[name=applicantContact]', 'invitee@test.example');
  await waitFor('Boolean(document.querySelector("dialog button.join-recipient"))');
  assert.ok(await evaluate('document.querySelector("dialog button[type=submit]").disabled'));
  await evaluate('document.querySelector("dialog button.join-recipient").click()');
  await setInput('dialog input[name=applicantContact]', '0912345678');
  assert.ok(await evaluate('document.querySelector("dialog button[type=submit]").disabled'));
  await waitFor('document.querySelector("dialog").innerText.includes("SĐT này")');
  await setInput('dialog input[name=applicantContact]', 'duoc moi');
  await waitFor('document.querySelector("dialog button.join-recipient")?.innerText.includes("Người được mời")');
  await evaluate('document.querySelector("dialog button.join-recipient").click()');
  await submit(); await waitFor('__troday.getState().joinRequests[0]?.status === "PENDING_CONSENT"');
  const selectedInvite = fixture.calls.find(c => c.route === '/occupant-join-requests' && c.method === 'POST').body;
  assert.equal(selectedInvite.representativeConsent, true);
  assert.equal(String(selectedInvite.applicantId), '5');
  assert.equal(selectedInvite.applicantContact, undefined);
  await login('tenant', 'invitee'); await navigate('contracts'); await click('Đồng ý vào ở');
  await waitFor('__troday.getState().joinRequests[0]?.status === "PENDING_LANDLORD"');
  await login('landlord'); await navigate('residents');
  await waitFor('Boolean(document.querySelector(".resident-row"))');
  assert.match(await evaluate('document.querySelector("#residents-house").value'), /^Nhà từ API · 10 Đường/);
  assert.ok(await evaluate('document.querySelector(".resident-joins").innerText.includes("Duyệt yêu cầu")'));
  assert.ok(await evaluate('document.querySelector(".resident-list").getBoundingClientRect().right < document.querySelector(".resident-joins").getBoundingClientRect().left'));
  await page('Emulation.setFocusEmulationEnabled', { enabled: true });
  const titleAboveControls = () => evaluate('document.querySelector(".resident-page > h1").getBoundingClientRect().bottom < document.querySelector(".resident-toolbar").getBoundingClientRect().top');
  assert.ok(await titleAboveControls());
  await shot('residents-house');
  await evaluate('document.querySelector(".resident-tabs button:last-child").click()');
  await waitFor('!!document.querySelector(".resident-row .resident-actions:empty") && !!document.querySelector(".resident-actions .primary")');
  const columns = await evaluate(`[...document.querySelectorAll('.resident-row')].map(row =>
    [...row.children].slice(0, 4).map(cell => {
      const { x, width } = cell.getBoundingClientRect();
      return [x, width];
    }))`);
  for (const row of columns) assert.deepEqual(row, columns[0], 'Resident columns must align across statuses');
  await shot('residents-columns');
  await evaluate('document.querySelector(".resident-tabs button:first-child").click()');
  await setInput('.resident-search input', 'xyz-not-here');
  await waitFor('!!document.querySelector(".resident-list .resident-empty")');
  assert.equal(await evaluate('document.querySelectorAll(".resident-request").length'), 1);
  await setInput('.resident-search input', '');
  for (const width of [390, 320]) {
    await page('Emulation.setDeviceMetricsOverride', { width, height: 844, deviceScaleFactor: 1, mobile: true });
    assert.ok(await evaluate('document.querySelector(".resident-joins").getBoundingClientRect().bottom < document.querySelector(".resident-list").getBoundingClientRect().top'));
    assert.ok(await evaluate('document.querySelector(".resident-row").getBoundingClientRect().top < innerHeight'));
    assert.ok(await evaluate('document.documentElement.scrollWidth <= innerWidth'));
    assert.ok(await titleAboveControls());
    await shot('residents-house-' + width);
    await evaluate('document.querySelector("#residents-house").focus()');
    await waitFor('!!document.querySelector("#resident-houses")');
    assert.ok(await evaluate('document.querySelector("#resident-houses").getBoundingClientRect().top > document.querySelector("#residents-house").getBoundingClientRect().bottom && document.documentElement.scrollWidth <= innerWidth'));
    await shot('residents-options-' + width);
    await evaluate('document.querySelector("#residents-house").blur()');
  }
  await page('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
  const focusHouse = () => evaluate('document.querySelector("#residents-house").focus()');
  const houseKey = key => evaluate(`document.querySelector("#residents-house").dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: ${JSON.stringify(key)} }))`);
  await focusHouse();
  await setInput('#residents-house', 'khong co nha nay');
  await waitFor('!!document.querySelector("#resident-houses [role=status]")');
  await houseKey('Enter');
  assert.ok(await evaluate('!!document.querySelector(".resident-row")'));
  await houseKey('Escape');
  await waitFor('!document.querySelector("#resident-houses")');
  assert.match(await evaluate('document.querySelector("#residents-house").value'), /^Nhà từ API/);
  await evaluate('document.querySelector(".resident-house button").click()');
  await waitFor('document.querySelectorAll("#resident-houses [role=option]").length >= 2');
  await shot('residents-house-options');
  await setInput('#residents-house', 'nha tao');
  await waitFor('document.querySelectorAll("#resident-houses [role=option]").length === 1');
  await houseKey('ArrowDown');
  await waitFor('document.querySelector("#residents-house").getAttribute("aria-activedescendant") === "resident-house-0"');
  await houseKey('Enter');
  await evaluate(`(() => {
    window.exportHouse = __troday.getState().houses.find(h => h.name === 'Nhà tạo qua API').id;
    const click = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function () {
      HTMLAnchorElement.prototype.click = click;
      window.exportFilename = this.download;
      fetch(this.href).then(r => r.text()).then(text => { window.exportText = text; });
    };
  })()`);
  await waitFor('document.querySelectorAll(".resident-empty").length === 2');
  assert.equal(await evaluate('document.querySelectorAll(".resident-row, .resident-request").length'), 0);
  await click('Xuất danh sách');
  await waitFor('window.exportText?.includes("Nhà tạo qua API")');
  const chosenHouse = await evaluate('window.exportHouse');
  assert.equal(fixture.calls.findLast(c => c.route === '/residents/export').query.houseId, chosenHouse);
  assert.equal(await evaluate('window.exportFilename'), 'troday-nguoi-o-nha-' + chosenHouse + '.csv');
  assert.equal(fixture.calls.findLast(c => c.route === '/residents').query.houseId, chosenHouse);
  await focusHouse();
  await setInput('#residents-house', 'duong kiem thu');
  await waitFor('document.querySelectorAll("#resident-houses [role=option]").length === 1');
  await evaluate('document.querySelector("#resident-houses [role=option]").click()');
  await waitFor('!document.querySelector("#resident-houses")');
  await waitFor('Boolean(document.querySelector(".resident-row"))');
  await click('Duyệt yêu cầu'); await submit();
  await waitFor('__troday.getState().joinRequests[0]?.status === "APPROVED"');
  await click('Xác nhận đã vào ở'); await submit();
  await waitFor('__troday.getState().joinRequests[0]?.status === "COMPLETED"');
  await waitFor('!!document.querySelector(".resident-history:not([open])")');
  assert.match(await evaluate('document.querySelector("#residents-house").value'), /^Nhà từ API · 10 Đường/);
  await page('Emulation.setFocusEmulationEnabled', { enabled: false });
  delete fixture.contracts.find(c => c.id === 601).landlordSummary;
  await login('tenant'); await navigate('contracts', '601');
  await waitFor('Boolean(document.querySelector("dialog #contract-details"))');
  assert.equal(await evaluate('document.querySelector("dialog #contract-details .invoice-detail strong").textContent'), 'Chưa có tên chủ trọ');
  assert.ok(await evaluate('document.querySelector("dialog #contract-details").innerText.includes("3.500 đ / kWh")'));
  await evaluate('document.querySelector("dialog .contract-version summary").click()');
  assert.ok(await evaluate('document.querySelector("dialog .contract-version[open]").innerText.includes("Điện hợp đồng")'));
  assert.ok(await evaluate('document.querySelector("dialog .contract-version[open]").textContent.includes("Điều khoản API")'));
  await clickText('Đề nghị điều chỉnh');
  await waitFor('Boolean(document.querySelector("dialog input[name=newEnd]"))');
  assert.deepEqual(await evaluate('[...document.querySelectorAll("dialog select[name=type] option")].map(o => o.value)'), ['RENEWAL', 'TERMINATION']);
  await setInput('dialog input[name=newEnd]', '2028-09-30');
  await setInput('dialog textarea[name=reason]', 'Tiếp tục thuê phòng');
  await submit(); await waitFor('__troday.getState().changeRequests[0]?.status === "PENDING"');
  assert.equal(fixture.calls.find(c => c.route === '/contracts/601/change-requests' && c.method === 'POST').body.acceptUnchangedProposal, undefined);
  await login('landlord'); await navigate('contracts');
  await waitFor('!!document.querySelector(".contract-register .contract-location")');
  assert.equal(await evaluate('document.querySelector(".contract-register .contract-location").textContent'), 'Nhà từ API · Phòng P102');
  assert.ok(await evaluate('document.querySelector(".contract-register td:nth-child(2)").textContent.includes("Người thuê API")'));
  assert.ok(await evaluate('document.querySelector(".contract-register").getBoundingClientRect().right < document.querySelector(".contract-sidebar").getBoundingClientRect().left'));
  assert.ok(await evaluate('document.querySelector(".contract-register .list-paging").getBoundingClientRect().top >= document.querySelector(".contract-register table").getBoundingClientRect().bottom - 1'));
  await shot('contracts-layout');
  for (const width of [1280, 390, 320]) {
    await page('Emulation.setDeviceMetricsOverride', { width, height: 844, deviceScaleFactor: 1, mobile: width < 650 });
    await shot('contracts-layout-' + width);
    assert.ok(await evaluate('document.documentElement.scrollWidth <= innerWidth && document.querySelector(".contract-register .table-surface").scrollWidth <= document.querySelector(".contract-register .table-surface").clientWidth'));
  }
  await page('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
  await setInput('.contract-register form input', 'HD-API-601');
  await click('Tìm kiếm', '.contract-register');
  await waitFor('!__troday.getState().loading && document.querySelectorAll(".contract-register tbody tr").length === 1');
  await click('Xem phương án');
  await setInput('dialog input[name=newEndDate]', '2028-10-31');
  await submit();
  await waitFor('__troday.getState().changeRequests[0]?.status === "APPROVED_WAITING_CONFIRMATION"');
  assert.equal(fixture.calls.find(c => c.route.endsWith('/decision') && c.route.startsWith('/contract-change-requests/')).body.amendment.newEndDate, '2028-10-31');
  await click('Xem phương án');
  assert.ok(await evaluate('!document.querySelector("dialog form")'));
  await evaluate('document.querySelector("dialog .dialog-header button").click()');
  await login('tenant'); await navigate('contracts'); await click('Xem phương án');
  assert.ok(await evaluate('document.querySelector("dialog").textContent.includes("31/10/2028")'));
  await submit();
  await waitFor('__troday.getState().changeRequests[0]?.status === "READY_TO_APPLY"');
  await login('landlord'); await navigate('contracts');
  await click('Xem phương án'); await submit();
  await waitFor('__troday.getState().changeRequests[0]?.status === "COMPLETED"');
  await waitFor('__troday.getState().contracts.find(c => c.id === "601")?.end === "2028-10-31"');
  const adminStart = fixture.calls.length;
  await login('admin');
  await waitFor('!!__troday.getState().postCounts && !!__troday.getState().dashboard');
  const dashboardCalls = fixture.calls.slice(adminStart).filter(c => c.method === 'GET');
  assert.ok(!dashboardCalls.some(c => ['/admin/users', '/admin/reports', '/admin/identity-verifications'].includes(c.route)));
  assert.ok(dashboardCalls.filter(c => c.route === '/admin/posts').every(c => c.query.pageSize === '1'));
  assert.equal(await evaluate('__troday.getState().postCounts.total'), fixture.posts.length);
  assert.equal(await evaluate('__troday.getState().postCounts.approved'), fixture.posts.filter(p => p.status === 'APPROVED').length);
  await navigate('verifications');
  assert.equal(await evaluate('document.querySelectorAll(".results-table .table-pagination").length'), 2);
  await click('Tất cả', '.results-toolbar');
  await click('2', '.page-numbers');
  assert.deepEqual(await evaluate('[...document.querySelectorAll(".page-range")].map(el => el.textContent)'),
    ['21–23 trong 23 hồ sơ người dùng', '1 hồ sơ nhà trọ']);
  await setInput('.results-toolbar input', '1000');
  await click('Tìm kiếm', '.results-toolbar');
  await waitFor('document.querySelector(".page-range").textContent === "1 hồ sơ người dùng"');
  assert.equal(await evaluate('document.querySelectorAll(".results-table tbody tr").length'), 1);
  await shot('admin-verifications-pagination');
  await navigate('templates');
  await waitFor('document.querySelector(".template-results .page-range")?.textContent === "1–2 trong 2 mẫu hợp đồng"');
  assert.ok(await evaluate('!document.querySelector("main .server-list-controls")'));
  await click('Thêm mẫu hợp đồng');
  await waitFor('!!document.querySelector("dialog .contract-editor .ql-editor")');
  await setInput('dialog input[name=name]', 'Mẫu phòng trọ kiểm thử');
  await submit();
  await waitFor('document.querySelector("dialog [role=alert]")?.textContent.includes("điều khoản")');
  await evaluate('document.querySelector("dialog .ql-editor").focus()');
  await page('Input.insertText', { text: 'Điều 1. Tiền thuê' });
  await evaluate('document.execCommand("selectAll")');
  await evaluate('document.querySelector("dialog .ql-bold").click()');
  await waitFor('document.querySelector("dialog input[name=content]").value.includes("<strong>")');
  await shot('template-editor');
  await page('Emulation.setDeviceMetricsOverride', { width: 360, height: 740, deviceScaleFactor: 1, mobile: true });
  assert.ok(await evaluate(`[...document.querySelectorAll(".template-dialog, .template-dialog .dialog-content, .contract-editor")].every(el => el.scrollWidth <= el.clientWidth + 1)`));
  await page('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
  await submit();
  await waitFor('!__troday.getState().loading && document.querySelector(".template-results")?.textContent.includes("Mẫu phòng trọ kiểm thử")');
  assert.ok(!await evaluate('document.querySelector(".template-results").textContent.includes("<strong>")'));
  await evaluate('Array.from(document.querySelectorAll(".template-results tr")).find(r => r.innerText.includes("Mẫu phòng trọ kiểm thử")).querySelector("button").click()');
  await waitFor('document.querySelector("dialog .ql-editor strong")?.textContent === "Điều 1. Tiền thuê"');
  await submit();
  await waitFor('!__troday.getState().loading && __troday.getState().templates.length === 4');
  assert.equal(fixture.templates.at(-1).version, 2);
  assert.equal(fixture.templates.at(-1).content, fixture.templates.at(-2).content);
  await login('landlord');
  await navigate('contracts');
  await click('Xem mẫu hợp đồng');
  await waitFor('document.querySelector("dialog .contract-terms strong")?.textContent === "Điều 1. Tiền thuê"');
  await evaluate('document.querySelector("dialog .dialog-header button").click()');
  await login('admin');
  fixture.templates.push(...Array.from({ length: 19 }, (_, i) => ({ id: 8100 + i, name: 'Biểu mẫu số ' + i, version: 1, active: true, content: 'Bàn giao phòng.' })));
  await navigate('users'); await navigate('templates');
  await waitFor('document.querySelector(".template-results .page-range")?.textContent === "1–20 trong 23 mẫu hợp đồng"');
  await evaluate(`document.querySelector('.template-results [aria-label="Trang sau"]').click()`);
  await waitFor('document.querySelector(".template-results .page-range")?.textContent === "21–23 trong 23 mẫu hợp đồng"');
  await shot('template-pagination');
  await selectValue('.template-results .page-size select', '10');
  await waitFor('document.querySelector(".template-results .page-range")?.textContent === "1–10 trong 23 mẫu hợp đồng"');
  await setInput('.template-results input[type=search]', 'Mẫu phòng trọ kiểm thử');
  await click('Tìm kiếm', '.template-results');
  await waitFor('document.querySelector(".template-results .page-range")?.textContent === "1–2 trong 2 mẫu hợp đồng"');
  await navigate('users'); assert.ok(await evaluate('document.querySelector("main").textContent.includes("Bạn ghép API")')); await click('Khóa tài khoản'); await waitFor('Boolean(document.querySelector("dialog form"))'); await setInput('dialog textarea[name=reason]', 'Lý do kiểm thử'); await submit(); await waitFor('__troday.getState().lockedUsers.length === 1');
  await navigate('moderation'); await click('Duyệt'); await waitFor('Boolean(document.querySelector("dialog form"))'); await submit();
  await waitFor('!__troday.getState().posts.some(p => p.id === "203")');
  assert.equal(fixture.posts.find(p => p.id === 203).status, 'APPROVED');
  const extraPosts = Array.from({ length: 12 }, (_, i) => ({ ...fixture.posts[0], id: 4000 + i, title: `Paging example ${4000 + i}` }));
  fixture.posts.push(...extraPosts);
  await click('Đã duyệt');
  await waitFor('!__troday.getState().loading && __troday.getState().posts.some(p => p.id === "203")');
  assert.equal(fixture.calls.filter(c => c.route === '/admin/posts').at(-1).query.status, 'APPROVED');
  assert.ok(await evaluate('document.querySelector(".page-heading").getBoundingClientRect().bottom <= document.querySelector(".results-toolbar").getBoundingClientRect().top'));
  assert.ok(await evaluate('!document.querySelector(".server-list-controls")'));
  await selectValue('.table-pagination select', '10');
  await waitFor('!__troday.getState().loading && __troday.getState().pagination.pageSize === 10');
  assert.equal(await evaluate('document.querySelectorAll("main table tbody tr").length'), 10);
  const firstPostIds = await evaluate('__troday.getState().posts.map(post => post.id)');
  await evaluate(`document.querySelector('.table-pagination [aria-label="Trang sau"]').click()`);
  await waitFor('!__troday.getState().loading && __troday.getState().pagination.page === 2');
  const secondPostIds = await evaluate('__troday.getState().posts.map(post => post.id)');
  assert.ok(secondPostIds.every(id => !firstPostIds.includes(id)), 'The second page contains different rows');
  await evaluate(`document.querySelector('.table-pagination [aria-label="Trang trước"]').click()`);
  await waitFor('!__troday.getState().loading && __troday.getState().pagination.page === 1');
  await click('2', '.page-numbers');
  await waitFor('!__troday.getState().loading && __troday.getState().pagination.page === 2');
  await page('Emulation.setDeviceMetricsOverride', { width: 320, height: 844, deviceScaleFactor: 1, mobile: true });
  await evaluate('window.scrollTo(0,0)');
  await shot('admin-moderation-filters-320');
  await evaluate('document.querySelector(".table-pagination").scrollIntoView({block:"center"})');
  await shot('admin-moderation-320');
  await page('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
  await evaluate('window.scrollTo(0,0)');
  await setInput('.results-toolbar input', 'Paging example 4000');
  await evaluate('document.querySelector(".results-toolbar form").requestSubmit()');
  await waitFor('!__troday.getState().loading && __troday.getState().pagination.page === 1 && __troday.getState().pagination.totalItems === 1');
  await shot('admin-moderation-pagination');
  assert.deepEqual(await evaluate('__troday.getState().posts.map(post => post.id)'), ['4000']);
  fixture.posts.splice(-extraPosts.length);
  await navigate('reports'); await click('Xử lý'); await waitFor('Boolean(document.querySelector("dialog form"))'); await setInput('dialog textarea[name=resolution]', 'Đang kiểm tra'); await submit(); await waitFor('__troday.getState().reports[0].status === "INVESTIGATING"');
  await login('tenant');await navigate('discover');const releaseSearch = fixture.delayNextRead('/posts', '/recommendations/rooms');await setInput('input[name=query]', 'missing');await evaluate('document.querySelector(".discovery-search").requestSubmit()');await new Promise(resolve => setTimeout(resolve,80));
  await login('admin');await navigate('moderation');const moderationBefore = await evaluate('JSON.stringify(__troday.getState().posts.map(p => p.id))');releaseSearch();await new Promise(resolve => setTimeout(resolve,150));assert.equal(await evaluate('JSON.stringify(__troday.getState().posts.map(p => p.id))'),moderationBefore,'FE-06: stale public search cannot replace moderation data');
  await navigate('forgot-password');await setInput('input[name=identifier]', 'tenant@test.example');await evaluate('document.querySelector(".auth-form").requestSubmit()');await waitFor('Boolean(document.querySelector("input[name=code]"))');await setInput('input[name=code]', '654321');await evaluate('document.querySelector(".auth-form").requestSubmit()');await waitFor('Boolean(document.querySelector("input[name=confirmPassword]"))');await setInput('input[name=password]', 'New-password-123');await setInput('input[name=confirmPassword]', 'New-password-123');await evaluate('document.querySelector(".auth-form").requestSubmit()');await waitFor('__troday.getState().view === "login"');assert.ok(fixture.calls.some(c => c.route === '/auth/password-resets/complete' && c.body.newPassword === 'New-password-123'),'FE-04: complete reset after grant');
  let screens = 0;
  for (const width of [1440, 900, 390, 320]) {
    await page('Emulation.setDeviceMetricsOverride', { width, height: width < 650 ? 844 : 1000, deviceScaleFactor: 1, mobile: width < 650 });
    for (const role of ['tenant', 'landlord', 'admin']) {
      await login(role); const nav = await evaluate(`__troday.navigation[${JSON.stringify(role)}]`);
      assert.equal(await evaluate('document.querySelector(".topbar-actions .preview-tag")'), null);
      assert.equal(await evaluate('document.querySelector(".topbar-actions select")?.value'), role);
      for (const [view] of nav) {
        await navigate(view); assert.ok(await evaluate('Boolean(document.querySelector("main h1"))'), `${role}/${view}`);
        assert.ok(await evaluate('[...document.querySelectorAll("main .table-pagination")].every(el => el.scrollWidth <= el.clientWidth + 1)'), `${width}px ${role}/${view} pagination overflow`);
        if (width <= 390) assert.ok(await evaluate('[...document.querySelectorAll(".results-table .table-scroll")].every(el => el.scrollWidth <= el.clientWidth + 1)'), `${width}px ${role}/${view} mobile list overflow`);
        if (width === 320 && role === 'tenant' && view === 'contracts') {
          await evaluate('document.querySelector(".contract-register .table-pagination").scrollIntoView({block:"center"})');
          await shot('tenant-contracts-320');
        }
        const text = await evaluate('document.querySelector("main").innerText');
        assert.doesNotMatch(text, /\b(?:AGREED|DECLINED|WAITING|PENDING_CONFIRMATION|PENDING_REVIEW|USER_LOCK|LOCKED|ROOM_INQUIRY|SUPERSEDED|EXPIRED)\b|ends At|attendance Confirmed At/, `${role}/${view} has untranslated system text`);
        const bounds = await evaluate('({ scroll: document.documentElement.scrollWidth, width: innerWidth })'); assert.ok(bounds.scroll <= bounds.width + 1, `${width}px ${role}/${view} overflow: ${JSON.stringify(bounds)}`); screens++;
      }
      if (width === 1440 || width === 390) { await navigate(role === 'tenant' ? 'discover' : 'dashboard'); await shot(`${role}-api-${width}`); }
    }
  }
  await login('tenant'); await navigate('profile'); fixture.expire(); await evaluate('document.querySelector("main .profile-signout").click()'); await waitFor('!__troday.getState().authenticated && Boolean(document.querySelector(".auth-form"))'); assert.equal(await evaluate('__troday.getState().contracts.length'), 0, 'Expiry clears private data');
  const testToken = 'a'.repeat(43);
  const inviteUrl = await evaluate('location.origin') + '/?view=register#invite=' + testToken;
  await page('Page.navigate', { url: inviteUrl });
  await waitFor('!!document.querySelector("input[name=fullName]") && !location.hash');
  assert.ok(await evaluate('document.body.innerText.includes("đúng email nhận thư")'));
  await setInput('input[name=fullName]', 'Người được mời');
  await setInput('input[name=email]', 'invitee@test.example');
  await setInput('input[name=password]', 'Test-password-123');
  await setInput('input[name=confirmPassword]', 'Test-password-123');
  await evaluate('document.querySelector(".auth-form").requestSubmit()');
  await waitFor('!!document.querySelector("input[name=identifier]")');
  await setInput('input[name=identifier]', 'invitee@test.example');
  await setInput('input[name=password]', '123456');
  await evaluate('document.querySelector(".auth-form").requestSubmit()');
  await waitFor('!!document.querySelector(".contract-register")');
  assert.equal(fixture.calls.filter(c => c.route === '/occupant-email-invitations/claim' && c.body.token === testToken).length, 1);
  assert.deepEqual([...new Set(errors.filter(e => !e.startsWith('Failed to load resource:')))], [], 'Browser exceptions');
  assert.deepEqual(fixture.unknown, [], 'Every request must have a defined backend fixture');
  const editorAssets = ['quill.js', 'quill.snow.css'].map(file => 'https://cdn.jsdelivr.net/npm/quill@2.0.3/dist/' + file);
  assert.deepEqual([...new Set(externalRequests)].sort(), editorAssets.sort(), 'Only the pinned Quill files may load outside the local proxy');
  const controllers = fs.readdirSync(path.join(root, '../BE/src/main/java/com/troday/api/controller')).filter(f => f.endsWith('.java')).flatMap(f => [...fs.readFileSync(path.join(root, '../BE/src/main/java/com/troday/api/controller', f), 'utf8').matchAll(/@(Get|Post|Patch|Put|Delete)Mapping\(\s*(?:value\s*=\s*)?"([^"]+)"/g)].map(m => ({ method: m[1].toUpperCase(), pattern: new RegExp('^' + m[2].replace(/\{[^}]+\}/g, '[^/]+') + '$') })));
  for (const c of fixture.calls) assert.ok(controllers.some(e => e.method === c.method && e.pattern.test(c.route)), `No BE controller: ${c.method} ${c.route}`);
  console.log(`Passed ${screens} screen/viewport combinations; login, errors, real-ID persistence, search, favorites, profile, chat/read state, proposals/approval, rental decision, houses, posts, contracts/confirmation/move-in, invoices/issue/payment, roommate-profile, admin moderation/users/reports and expiry.`);
  console.log(`Verified ${new Set(fixture.calls.map(c => `${c.method} ${c.route.replace(/\/\d+(?=\/|$)/g, '/:id')}`)).size} endpoint patterns against ${controllers.length} BE controller mappings.`);
}

async function exerciseLive({ page, evaluate, waitFor, setInput, shot, errors }) {
  const navigate = async (view, id = null) => {
    await evaluate(`__troday.navigate(${JSON.stringify(view)}, ${JSON.stringify(id)})`);
    await new Promise(r => setTimeout(r, 80));
    await waitFor(`__troday.getState().view === ${JSON.stringify(view)} && !__troday.getState().loading && Boolean(document.querySelector('main h1'))`);
  };
  let checked = 0;
  for (const role of ['tenant', 'landlord', 'admin']) {
    await evaluate('__troday.navigate("login")'); await waitFor('Boolean(document.querySelector(".auth-form"))');
    await setInput('input[name=identifier]', `${role === 'admin' ? 'admin' : role + '01'}@troday.example`); await setInput('input[name=password]', '123456');
    await evaluate('document.querySelector(".auth-form").requestSubmit()');
    await waitFor(`__troday.getState().authenticated && __troday.getState().role === ${JSON.stringify(role)} && !__troday.getState().loading && Boolean(document.querySelector('main h1'))`);
    const nav = await evaluate(`__troday.navigation[${JSON.stringify(role)}]`);
    for (const width of [1440, 390]) {
      await page('Emulation.setDeviceMetricsOverride', { width, height: width === 390 ? 844 : 1000, deviceScaleFactor: 1, mobile: width === 390 });
      for (const [view] of nav) {
        await navigate(view); const bounds = await evaluate('({ scroll: document.documentElement.scrollWidth, width: innerWidth })'); assert.ok(bounds.scroll <= bounds.width + 1, `Live ${role}/${view}/${width}: ${JSON.stringify(bounds)}`); checked++;
        if (view === 'invoices' && role === 'tenant') assert.equal(await evaluate('document.querySelectorAll("main table tbody tr").length'), await evaluate('__troday.getState().invoices.length'), 'Invoices remain visible when BE omits the linked contract');
        if (view === 'roommates' && role === 'tenant' && await evaluate('__troday.getState().contracts.some(c => c.members.some(m => m.tenantId === __troday.getState().me && m.status === "ACTIVE"))')) {
          await evaluate('[...document.querySelectorAll("main button")].find(b => /^(Sửa|Tạo) hồ sơ ở ghép$/.test(b.textContent.trim())).click()');
          await waitFor('document.querySelector("dialog .roommate-housing .pill")?.textContent === "Đang ở trong hệ thống"');
          assert.equal(await evaluate('document.querySelector("dialog [name=housingStatus]")'), null);
          await evaluate('document.querySelector("dialog .dialog-header button").click()');
        }
      }
      await navigate(role === 'tenant' ? 'discover' : 'dashboard'); await shot(`${role}-live-${width}`);
    }
    await navigate('profile'); await evaluate('document.querySelector(".profile-signout").click()'); await waitFor('!__troday.getState().authenticated && Boolean(document.querySelector(".auth-form"))');
  }
  assert.deepEqual([...new Set(errors.filter(e => !e.startsWith('Failed to load resource:')))], [], 'Live browser exceptions');
  console.log(`Passed ${checked} live BE screen/viewport combinations using the seed accounts, with login and logout through real APIs.`);
}
main().catch(error => { console.error(error); process.exitCode = 1; });

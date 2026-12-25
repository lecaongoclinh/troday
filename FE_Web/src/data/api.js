import { residentHouses } from '../../../shared/api/residents.ts';
import { displayFieldValue } from '../../../shared/api/labels.ts';
import { localizeNotification, snapshotText, userFacingError } from '../../../shared/api/presentation.ts';
// Contract adapters for the controllers in BE; IDs stay strings inside the UI.
import { roomSearchProfilePath } from '../../../shared/api/room-search-profile.ts';
import { savedRoomSearchPath } from '../../../shared/api/room-saved-search.ts';
import { chatMessagePage, chatMessageQuery, chatPartner, chatUnreadCount, groupChatConversations } from '../../../shared/api/chat.ts';

const base = (import.meta.env.VITE_API_BASE_URL || '/api/v1').replace(/\/$/, '');
export const SESSION_KEY = 'troday-session-v1';
export const id = value => value == null ? null : String(value);
export function landlordName({ landlordId, landlordSummary }) {
  if (landlordId == null || id(landlordSummary?.id) !== id(landlordId)) return '';
  return landlordSummary.fullName?.trim() || '';
}
const num = value => value == null || value === '' ? null : Number(value);
export const list = value => { if (value && Array.isArray(value.items)) return value.items; if (!Array.isArray(value)) throw new Error('Máy chủ trả danh sách không đúng định dạng.'); return value; };
let memorySession;
const pendingCommands = new Map();
export class ApiError extends Error {
  constructor(message, status = 0, path = '') { super(message); this.status = status; this.path = path; }
}
export function storedSession() {
  if (memorySession !== undefined) return memorySession;
  try { const s = JSON.parse(sessionStorage.getItem(SESSION_KEY)); return s?.accessToken && s?.user?.id != null ? s : null; } catch { return null; }
}
export function storeSession(session) {
  if (memorySession?.accessToken !== session?.accessToken) pendingCommands.clear();
  memorySession = session;
  try { if (session) sessionStorage.setItem(SESSION_KEY, JSON.stringify(session)); else sessionStorage.removeItem(SESSION_KEY); } catch { /* An in-memory session still works. */ }
}
// Some iOS browsers support AbortController but not AbortSignal.any/timeout.
async function fetchJson(path, options, timeoutMs = 20000) {
  const { signal } = options;
  const controller = new AbortController();
  const abort = () => controller.abort();
  if (signal?.aborted) abort();
  else signal?.addEventListener('abort', abort, { once: true });
  const timer = setTimeout(abort, timeoutMs);
  try {
    const response = await fetch(`${base}${path}`, { ...options, signal: controller.signal });
    const payload = response.status === 204 ? null : await response.json().catch(error => {
      if (controller.signal.aborted) throw error;
      return null;
    });
    return { response, payload };
  } catch (error) {
    if (signal?.aborted) throw error;
    const message = controller.signal.aborted
      ? 'Máy chủ phản hồi quá lâu. Vui lòng thử lại.'
      : 'Không kết nối được máy chủ. Vui lòng thử lại.';
    throw new ApiError(message, 0, path);
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', abort);
  }
}
export async function request(path, { method = 'GET', body, token, signal, headers = {} } = {}) {
  const access = token === undefined ? storedSession()?.accessToken : token;
  let commandScope, commandKey;
  if (['POST', 'PATCH', 'PUT', 'DELETE'].includes(method) && !headers['Idempotency-Key']) {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(body ?? null)));
    commandScope = `${access || 'guest'}:${method}:${path}:${[...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, '0')).join('')}`;
    commandKey = pendingCommands.get(commandScope) || crypto.randomUUID();pendingCommands.set(commandScope, commandKey);
  }
  const { response, payload } = await fetchJson(path, {
    method, signal, headers: { Accept: 'application/json', ...(commandKey ? { 'Idempotency-Key': commandKey } : {}), ...(body === undefined ? {} : { 'Content-Type': 'application/json' }), ...(access ? { Authorization: `Bearer ${access}` } : {}), ...headers },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  if (!response.ok || payload?.success === false) {
    if (response.status < 500 && payload?.error?.code !== 'REQUEST_IN_PROGRESS') pendingCommands.delete(commandScope);
    if (response.status === 401 && access) window.dispatchEvent(new CustomEvent('troday:unauthorized', { detail: access }));
    const fallback = ({ 400: 'Thông tin gửi lên không hợp lệ.', 401: 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn.', 403: 'Tài khoản không có quyền thực hiện thao tác này.', 404: 'Không tìm thấy dữ liệu yêu cầu.', 409: 'Dữ liệu đã thay đổi hoặc không còn đủ điều kiện.', 500: 'Máy chủ gặp lỗi khi xử lý. Vui lòng thử lại.' })[response.status];
    throw new ApiError(userFacingError(payload?.detail || payload?.message, fallback || 'Không thể hoàn tất yêu cầu. Vui lòng thử lại.'), response.status, path);
  }
  if (response.status === 204) { pendingCommands.delete(commandScope);return null; }
  if (payload?.success !== true || !Object.hasOwn(payload, 'data')) throw new ApiError('Máy chủ trả dữ liệu không đúng định dạng.', response.status, path);
  pendingCommands.delete(commandScope);return payload.data;
}
export const send = (path, body = {}, method = 'POST') => request(path, { method, body });
export function userRoles(user) { return (user?.roles || [user?.role]).filter(Boolean).map(r => r.toLowerCase()).filter(r => ['tenant', 'landlord', 'admin'].includes(r)); }
export function emptyData() {
  return { pagination: null, searchPostIds: [], houses: [], rooms: [], posts: [], favorites: [], viewingProposals: [], viewings: [], contracts: [], residentHouses: [], services: [], roomServices: [], publicServices: [], invoices: [], conversations: [], notifications: [], roommateInvites: [], roommateProfiles: {}, roommateProfile: null, roomSearchProfile: null, savedRoomSearch: null, discoveryMode: null, verifications: [], houseVerifications: [], templates: [], reports: [], audit: [], changeRequests: [], joinRequests: [], users: [], profiles: {}, lockedUsers: [], sessions: [], criteria: [], lifestyles: [], reviews: [], dashboard: null, errors: [] };
}
export function personData(u) {
  const name = u.fullName || `Người dùng #${u.id}`;
  return { ...u.profile, ...u, id: id(u.id), name, short: name.split(' ').at(-1), initials: name.split(' ').slice(-2).map(n => n[0]).join('') };
}
export function houseData(h, ownerId) { return { ...h, id: id(h.id), ownerId: id(h.landlordId ?? ownerId), area: h.areaLabel || '', notes: h.notes || '' }; }
export function roomData(r) { return { ...r, id: id(r.id), houseId: id(r.houseId), code: r.code || r.roomNumber, title: r.title || r.code || r.roomNumber, price: num(r.rentAmount ?? r.rentPrice), deposit: num(r.depositAmount), area: num(r.area), capacity: num(r.capacity ?? r.maxOccupants), amenities: r.amenities || [], distance: r.distanceKm ?? null, photo: r.photoUrl || '', description: r.description || '' }; }
export function postData(p) { return { ...p, id: id(p.id), roomId: id(p.roomId), houseId: id(p.houseId), ownerId: id(p.landlordId), description: p.content || '', photo: p.photoUrl || '', version: p.contentVersion, public: p.status === 'APPROVED' && ['OPEN', undefined, null].includes(p.availabilityStatus) }; }
export function viewingData(v, proposal = false) { return { ...v, id: id(v.id), roomId: id(v.roomId), tenantId: id(v.tenantId), ownerId: id(proposal ? v.landlordId : v.createdById), conversationId: id(v.conversationId), date: v.startsAt ? new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(v.startsAt.endsWith('Z') || /[+-]\d\d:\d\d$/.test(v.startsAt) ? v.startsAt : `${v.startsAt}+07:00`)) : '', time: v.startsAt ? new Date(v.startsAt.endsWith('Z') || /[+-]\d\d:\d\d$/.test(v.startsAt) ? v.startsAt : `${v.startsAt}+07:00`).toLocaleTimeString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit' }) : '', decision: v.rentalDecision, reason: v.cancellationReason || v.rejectionReason }; }
export function memberData(m) { return { ...m, id: id(m.id), tenantId: id(m.tenantId), contractId: id(m.contractId), roomId: id(m.roomId), name: m.fullName, moveIn: m.moveInDate, moveOut: m.moveOutDate, identity: m.identityNumber || '' }; }
export function contractData(c) { return { ...c, id: id(c.id), roomId: id(c.roomId), houseId: id(c.houseId), ownerId: id(c.landlordId), tenantId: id(c.representativeTenantId ?? c.viewingTenantId), viewingId: id(c.viewingId), number: c.contractNumber, start: c.startDate, end: c.endDate, rent: num(c.rentAmount), deposit: num(c.depositAmount), members: (c.members || []).map(memberData), revisions: [] }; }
export function invoiceData(i) { return { ...i, id: id(i.id), contractId: id(i.contractId), roomId: id(i.roomId), payerMemberId: id(i.payerRoomTenantId ?? i.payerId), code: i.invoiceNumber || `HĐ-${i.id}`, due: i.dueDate, items: (i.items || []).map(x => ({ ...x, price: num(x.unitPrice), quantity: num(x.quantity) })) }; }
export function invoiceWithPayer(raw, data) {
  const invoice = invoiceData(raw);
  return { ...invoice, ...invoicePayer(invoice, data.contracts.find(c => c.id === invoice.contractId), data.profiles) };
}
export const serviceData = s => ({ ...s, id: id(s.id), houseId: id(s.houseId), price: num(s.unitPrice), method: s.calculationMethod });
export const roomServiceData = s => ({ ...s, id: id(s.id), roomId: id(s.roomId), serviceId: id(s.houseServiceId), override: num(s.unitPriceOverride) });
export const inviteData = i => ({ ...i, id: id(i.id), senderId: id(i.senderId), receiverId: id(i.receiverId), note: i.message, status: i.endedAt ? 'ENDED' : i.status });
export const joinData = j => ({ ...j, id: id(j.id), contractId: id(j.contractId), landlordId: id(j.landlordId), applicantId: id(j.applicantId), requestedBy: id(j.requestedById) });

export function inviteList(rows, profiles, me) {
  return rows.map(raw => {
    const invite = inviteData(raw);
    const sent = invite.senderId === me;
    const peer = sent ? invite.receiverId : invite.senderId;
    const fullName = sent ? invite.receiverName : invite.senderName;
    if (peer && fullName) profiles[peer] = personData({ ...profiles[peer], id: peer, fullName });
    return invite;
  });
}
function invoicePayer(invoice, contract, profiles) {
  let snapshot = invoice.payerSnapshot;
  if (typeof snapshot === 'string') {
    try { snapshot = JSON.parse(snapshot); } catch { snapshot = null; }
  }
  const savedName = typeof snapshot?.fullName === 'string' ? snapshot.fullName.trim() : '';
  const memberId = invoice.payerMemberId || id(snapshot?.roomTenantId);
  const tenantId = id(snapshot?.tenantId);
  // Only invoices without a recorded payer default to the contract representative.
  const useRepresentative = !memberId && !tenantId && !savedName;
  const targetMemberId = memberId || (useRepresentative && id(contract?.representativeRoomTenantId));
  const targetTenantId = tenantId || (useRepresentative && contract?.tenantId);
  const member = contract?.members.find(m => targetMemberId ? m.id === targetMemberId
    : targetTenantId && m.tenantId === targetTenantId);
  const payerId = member?.tenantId || targetTenantId || null;
  return {
    payerId,
    payerName: savedName || member?.name || profiles[payerId]?.name || (targetMemberId ? `Thành viên #${targetMemberId}` : '—'),
  };
}
export function conversationData(c) { return { ...c, id: id(c.id), roomId: id(c.roomId), postId: id(c.postId), users: (c.participants || []).map(p => id(p.userId)), messages: [] }; }
export function messageData(m, roomId) { return { ...m, id: id(m.id), senderId: id(m.senderId), sharedPostId: id(m.sharedPostId), roomId, text: m.content || '', time: m.sentAt?.slice(11, 16) || '' }; }
export function chatMessagesPath(conversationId, before) {
  return `/conversations/${conversationId}/messages?${new URLSearchParams(chatMessageQuery(before))}`;
}
export function chatHistoryPage(rows, conversation, before) {
  const page = chatMessagePage(list(rows), before);
  return { ...page, messages: page.messages.map(message => messageData(message, conversation.roomId)) };
}
export function roommateData(p) { return { ...p, id: id(p.id), tenantId: id(p.tenantId), location: p.preferredLocation || '', available: p.availableFrom, habits: p.habits || '' }; }
export function verificationData(v, kind, me) { return { ...v, apiId: id(v.id), id: `${kind}:${v.id}`, kind, userId: id(v.tenantId ?? v.applicantUserId ?? me), type: kind === 'landlord' ? 'Xác minh chủ trọ' : 'Căn cước người thuê', date: v.createdAt, documents: v.documents || [] }; }
const merge = (rows, value) => { const i = rows.findIndex(x => x.id === value.id); if (i < 0) rows.push(value); else rows[i] = { ...rows[i], ...value }; };
export function mergePostLocation(data, post) {
  if (post.house) merge(data.houses, houseData(post.house, post.landlordId));
  if (post.room) merge(data.rooms, { ...roomData(post.room), amenities: post.amenities || [] });
}

export const primaryEndpoint = route => ({ discover: route.semanticExplore ? '/recommendations/rooms' : '/posts', favorites: '/me/favorites', listings: '/landlord/posts', contracts: '/contracts', invoices: '/invoices', chats: '/conversations', users: '/admin/users', reports: '/admin/reports', audit: '/admin/moderation-actions', moderation: '/admin/posts', templates: '/contract-templates' })[route.view];
export function defaultListQuery(view) {
  return { page: 1, pageSize: 20, q: '', status: ({ moderation: 'PENDING_REVIEW' })[view] || '' };
}
export async function requestListPage(path, query, options) {
  const url = new URL(path, 'http://local');
  if (url.pathname === '/invoices') url.searchParams.set('includeSummary', 'true');
  url.searchParams.set('page', query.page);
  url.searchParams.set('pageSize', query.pageSize);
  for (const key of ['q', 'status', 'houseId', 'roomId', 'contractId', 'type', 'direction', 'createdFrom', 'createdTo']) {
    if (query[key]) url.searchParams.set(key, query[key]);
  }
  const value = await request(url.pathname + url.search, options);
  if (!Array.isArray(value?.items) || !Number.isInteger(value.totalPages)) return value;
  const lastPage = Math.max(1, value.totalPages);
  if (value.page <= lastPage) return value;
  url.searchParams.set('page', lastPage);
  return request(url.pathname + url.search, options);
}
export function isOnListPage(data, target) {
  return !data.pagination || data.pagination.items.some(item => id(item.id) === target);
}
export async function allPages(path, options = {}) {
  const first = await request(path, options);
  if (!first || !Array.isArray(first.items)) return first;
  const items = [...first.items];
  const url = new URL(path, 'http://local');
  if (first.pageSize) url.searchParams.set('pageSize', first.pageSize);
  let current = first;
  while (current.hasNext ?? current.page < current.totalPages) {
    const page = current.page + 1;
    url.searchParams.set('page', page);
    const value = await request(url.pathname + url.search, options);
    if (!Array.isArray(value?.items) || value.page !== page) throw new Error('Phản hồi phân trang không hợp lệ.');
    items.push(...value.items);
    current = value;
  }
  return Object.hasOwn(first, 'counts') ? { ...first, items } : items;
}
// Include the data used by a screen's dialogs, but never default to loading every collection.
function screenResources({ view, role }) {
  const landlord = role === 'landlord';
  const checks = ['/admin/identity-verifications', '/admin/landlord-verifications', '/admin/house-verifications'];
  const schedules = ['/viewings', '/viewing-proposals', '/conversations'];
  const resources = {
    discover: ['/me/favorites'],
    favorites: ['/me/favorites'],
    detail: role === 'tenant' ? ['/me/favorites', '/roommate-requests'] : [],
    'room-detail': landlord ? ['/houses'] : ['/roommate-requests'],
    dashboard: role === 'admin'
      ? ['/admin/dashboard', '/admin/moderation-actions']
      : ['/houses', '/contracts', '/invoices', '/occupant-join-requests', ...schedules],
    properties: ['/houses', '/contracts', '/viewings'],
    services: ['/houses'],
    listings: ['/houses', '/landlord/posts'],
    viewings: [...schedules, '/houses'],
    chats: [...schedules, '/houses'],
    contracts: ['/contracts', '/occupant-join-requests', ...(landlord
      ? ['/houses', '/viewings', '/conversations']
      : ['/roommate-requests'])],
    residents: ['/houses', '/contracts', '/occupant-join-requests'],
    invoices: ['/invoices', '/contracts', '/houses'],
    roommates: ['/me/roommate-profile', '/roommate-requests', '/contracts'],
    profile: ['/me/sessions', '/me/identity-verifications', '/me/landlord-verifications'],
    users: ['/admin/users'],
    audit: ['/admin/moderation-actions', '/admin/users'],
    reports: ['/admin/reports'],
    templates: ['/contract-templates'],
    moderation: ['/admin/posts'],
    verifications: checks,
  };
  return new Set(resources[view] || []);
}

export async function loadNotifications(signal) {
  const rows = await allPages('/me/notifications', { signal });
  return list(rows).map(raw => ({
    ...localizeNotification(raw), id: id(raw.id), resourceId: id(raw.resourceId), read: raw.isRead,
  }));
}

export async function loadData(user, route, signal) {
  const data = emptyData(), role = route.role, me = id(user?.id);
  const get = async (path, fallback = [], optional404 = false, firstPageSize = null) => {
    try {
      const url = new URL(path, 'http://local');
      if (firstPageSize) return await requestListPage(path, { page: 1, pageSize: firstPageSize }, { signal });
      if (url.pathname !== '/conversations' && url.pathname === primaryEndpoint(route)) {
        const query = { ...defaultListQuery(route.view), ...route.listQuery,
          ...(route.view === 'discover' && route.semanticExplore ? { pageSize: 10 } : {}) };
        const value = await requestListPage(path, query, { signal });
        data.pagination = value?.items ? { ...value, endpoint: url.pathname } : null;
        return value;
      }
      return await allPages(path, { signal });
    }
    catch (e) { if (signal?.aborted) throw e; if (!(optional404 && e.status === 404)) data.errors.push({ path, message: e.message, status: e.status }); return fallback; }
  };
  const addPost = p => {
    merge(data.posts, postData(p));
    mergePostLocation(data, p);
    const ownerId = id(p.landlordId);
    const name = landlordName(p);
    if (ownerId && name && !data.profiles[ownerId]?.fullName) {
      data.profiles[ownerId] = personData({ id: ownerId, fullName: name });
    }
  };
  if (user && role === 'tenant' && route.view === 'discover') {
    [data.roomSearchProfile, data.savedRoomSearch] = await Promise.all([
      get(roomSearchProfilePath, null), get(savedRoomSearchPath, null),
    ]);
    if (!route.exploreQuery) {
      const flag = data.savedRoomSearch ? 'useSavedSearch' : data.roomSearchProfile ? 'useProfile' : null;
      if (flag) route = { ...route, exploreQuery: `${flag}=true`, semanticExplore: true };
    }
    const params = new URLSearchParams(route.exploreQuery);
    data.discoveryMode = params.has('useSavedSearch') ? 'saved' : params.has('useProfile') ? 'profile' : null;
  }
  const loadPublicPosts = async ids => {
    const missing = [...new Set(ids)].filter(p => p && !data.posts.some(x => x.id === p));
    await Promise.all(missing.map(async p => {
      const post = await get(`/posts/${encodeURIComponent(p)}`, null, true);
      if (post) addPost(post);
    }));
  };
  if (route.view === 'discover') {
    const rows = list(await get(`${primaryEndpoint(route)}${route.exploreQuery ? `?${route.exploreQuery}` : ''}`));
    data.searchPostIds = rows.map(p => id(p.id));
    rows.forEach(addPost);
  }
  if (route.view === 'detail' && route.id) {
    if (user && role !== 'tenant') {
      // Private posts have no detail endpoint. Stop paging as soon as the selected post is found.
      const path = role === 'admin' ? '/admin/posts' : '/landlord/posts';
      try {
        for (let page = 1; ; page++) {
          const result = await requestListPage(path, { page, pageSize: 20 }, { signal });
          const post = list(result).find(p => id(p.id) === route.id);
          if (post) { addPost(post); break; }
          if (!result?.hasNext && !(page < result?.totalPages)) break;
        }
      } catch (error) {
        if (signal?.aborted) throw error;
        data.errors.push({ path, message: error.message, status: error.status });
      }
    } else await loadPublicPosts([route.id]);
  }
  if (route.view === 'room-detail' && route.id) {
    const path = role === 'landlord' ? '/landlord/posts' : '/posts';
    list(await get(`${path}?roomId=${encodeURIComponent(route.id)}`)).forEach(addPost);
  }
  const detailRoomId = route.view === 'room-detail' ? route.id
    : route.view === 'detail' ? data.posts.find(p => p.id === route.id)?.roomId : null;
  if (user) {
    data.profiles[me] = personData(user);
    const common = [
      ['/me/sessions', rows => { data.sessions = list(rows).map(s => ({ ...s, id: id(s.id) })); }],
    ];
    if (role === 'admin') common.push(
      ['/admin/dashboard', value => { data.dashboard = value; }, null],
      ['/admin/posts', rows => list(rows).forEach(addPost)],
      ['/admin/users', rows => { data.users = list(rows).map(personData); data.users.forEach(u => { data.profiles[u.id] = u; }); data.lockedUsers = data.users.filter(u => u.status === 'LOCKED').map(u => u.id); }],
      ['/admin/reports', rows => { data.reports = list(rows); }],
      ['/admin/moderation-actions', rows => { data.audit = list(rows).map(a => ({ ...a, id: id(a.id), action: displayFieldValue('action', a.action), actorId: id(a.actorUserId), date: a.occurredAt, target: snapshotText(a.afterSnapshot, 'status') })); }],
      ['/admin/identity-verifications', rows => { data.verifications.push(...list(rows).map(v => verificationData(v, 'identity'))); }],
      ['/admin/landlord-verifications', rows => { data.verifications.push(...list(rows).map(v => verificationData(v, 'landlord'))); }],
      ['/admin/house-verifications', rows => { data.houseVerifications = list(rows).map(v => ({ ...v, id: id(v.id), houseId: id(v.houseId), applicantId: id(v.applicantLandlordId), scope: v.scopeDescription })); }],
    );
    else common.push(
      ['/contracts', rows => { data.contracts = list(rows).map(contractData); }],
      [role === 'tenant' ? '/invoices?audience=tenant' : '/invoices', rows => { data.invoices = list(rows).map(invoiceData); }],
      ['/viewings', rows => { data.viewings = list(rows).map(v => viewingData(v)); }],
      ['/viewing-proposals', rows => { data.viewingProposals = list(rows).map(v => viewingData(v, true)); }],
      ['/conversations', rows => { data.conversations = list(rows).map(conversationData); }],
      ['/occupant-join-requests', rows => { data.joinRequests = list(rows).map(joinData); }],
      ['/me/identity-verifications', rows => data.verifications.push(...list(rows).map(v => verificationData(v, 'identity', me)))],
      ['/me/landlord-verifications', rows => data.verifications.push(...list(rows).map(v => verificationData(v, 'landlord', me)))],
    );
    if (role === 'tenant') common.push(
      ['/me/favorites', rows => { list(rows).forEach(f => { data.favorites.push(id(f.postId)); if (f.post) addPost(f.post); }); }],
      ['/me/roommate-profile', value => { data.roommateProfile = value ? roommateData(value) : null; }, null, true],
      ['/roommate-requests', value => { data.roommateInvites = inviteList(list(value), data.profiles, me); }],
    );
    if (role === 'landlord') common.push(
      ['/houses', rows => list(rows).forEach(h => { merge(data.houses, houseData(h, me)); (h.rooms || []).forEach(r => merge(data.rooms, roomData(r))); })],
      ['/landlord/posts', rows => list(rows).forEach(addPost)],
    );
    if (['landlord', 'admin'].includes(role)) common.push(['/contract-templates', rows => { data.templates = list(rows).map(t => ({ ...t, id: id(t.id) })); }]);
    const needed = screenResources(route);
    if (detailRoomId && role !== 'admin') {
      needed.add('/contracts');
      if (role === 'landlord') needed.add('/viewings');
    }
    const requests = common.filter(([path]) => needed.has(path.split('?')[0])).map(async ([path, apply, fallback, optional]) => {
      const scoped = detailRoomId && path === '/contracts' ? `${path}?roomId=${encodeURIComponent(detailRoomId)}` : path;
      const recentAudit = route.view === 'dashboard' && path === '/admin/moderation-actions';
      apply(await get(scoped, fallback, optional, recentAudit ? 4 : null));
    });
    if (role === 'admin' && route.view === 'dashboard') {
      // The dashboard API has pending counts only. Use pagination totals for the chart.
      requests.push(Promise.all([
        get('/admin/posts', null, false, 1),
        get('/admin/posts?status=APPROVED', null, false, 1),
      ]).then(([all, approved]) => {
        data.postCounts = { total: Number(all?.totalItems ?? 0), approved: Number(approved?.totalItems ?? 0) };
      }));
    }
    requests.push(get('/me/notification-counts', null).then(counts => {
      data.messagesUnread = chatUnreadCount(counts?.messagesUnread);
      data.notificationsUnread = chatUnreadCount(counts?.notificationsUnread);
    }));
    await Promise.all(requests);
    if (route.view === 'residents') {
      data.residentHouses = residentHouses(data.houses, data.contracts, data.joinRequests, me);
      return data;
    }
    const partialContracts = route.listQuery?.q || route.listQuery?.status || data.pagination?.totalPages > 1;
    if (role === 'tenant' && route.view === 'contracts' && partialContracts && !data.contracts.some(c => c.status === 'ACTIVE' && c.tenantId === me)) {
      try {
        const active = list(await allPages('/contracts?status=ACTIVE', { signal }));
        active.forEach(c => merge(data.contracts, contractData(c)));
      } catch (e) {
        if (signal?.aborted) throw e;
        data.errors.push({ path: '/contracts?status=ACTIVE', message: e.message, status: e.status });
      }
    }
    const linked = ({ chats: ['conversations', conversationData], contracts: ['contracts', contractData], invoices: ['invoices', invoiceData] })[route.view];
    if (route.id && linked) {
      const [collection, adapt] = linked;
      if (!data[collection].some(row => row.id === route.id)) {
        const scope = route.view === 'invoices' && role === 'tenant' ? '?audience=tenant' : '';
        const detail = await get(`${primaryEndpoint(route)}/${encodeURIComponent(route.id)}${scope}`, null);
        if (detail) data[collection].push(adapt(detail));
      }
    }
    if (role === 'tenant') data.invoices = data.invoices.filter(i => i.status !== 'DRAFT');
    if (route.view === 'contracts') await Promise.all(data.contracts.filter(c =>
      c.id === route.id || isOnListPage(data, c.id) || (role === 'tenant' && c.status === 'ACTIVE')
    ).map(async c => {
      data.changeRequests.push(...list(await get(`/contracts/${c.id}/change-requests`)).map(x => { let proposal = {}; try { proposal = typeof x.proposalSnapshot === 'string' ? JSON.parse(x.proposalSnapshot) : x.proposalSnapshot || {}; } catch { /* Backend snapshot may be absent. */ } return { ...x, id: id(x.id), contractId: id(x.contractId), requestedById: id(x.requestedById), effective: x.requestedEffectiveDate, note: proposal.reason || '', newEndDate: proposal.newEndDate, proposal }; }));
    }));
    const detailHouseId = data.rooms.find(r => r.id === detailRoomId)?.houseId;
    if (role === 'landlord') await Promise.all(data.houses.filter(h => h.ownerId === me).map(async h => {
      if (route.view === 'properties') {
        data.houseVerifications.push(...list(await get(`/houses/${h.id}/verifications`)).map(v => ({ ...v, id: id(v.id), houseId: id(v.houseId), scope: v.scopeDescription, applicantId: me })));
      }
      if (['services', 'contracts'].includes(route.view) || detailHouseId === h.id) {
        data.services.push(...list(await get(`/houses/${h.id}/services`)).map(serviceData));
      }
    }));
    if (role === 'tenant' && route.view === 'roommates') {
      const loadMatches = async (path, liked) => list(await get(path)).forEach((match, rank) => {
        const p = roommateData(match.profile);
        data.roommateProfiles[p.id] = { ...p, rank, liked, feedbackRevision: match.feedbackRevision };
      });
      await Promise.all([
        get('/lifestyle-criteria').then(value => { data.criteria = list(value); }),
        ...(data.roommateProfile ? [
          get('/me/roommate-profile/lifestyles').then(value => { data.lifestyles = list(value); }),
          loadMatches('/roommate-matches', false),
          loadMatches('/roommate-matches?reviewed=liked', true),
        ] : []),
      ]);
    }
    for (const conversation of data.conversations) {
      for (const participant of conversation.participants || []) {
        const userId = id(participant.userId);
        if (userId && participant.fullName && !data.profiles[userId]) {
          data.profiles[userId] = personData({ ...participant, id: userId });
        }
      }
    }
    if (route.view === 'viewings' || (role === 'landlord' && route.view === 'dashboard')) {
      const viewingRooms = new Set([...data.viewings, ...data.viewingProposals].map(v => v.roomId));
      const inquiries = data.conversations.filter(c => c.type === 'ROOM_INQUIRY' &&
        (role === 'landlord' || viewingRooms.has(c.roomId)));
      await loadPublicPosts(inquiries.map(c => c.postId));
    }
    if (route.view === 'chats') {
      const groups = groupChatConversations(data.conversations.filter(c => c.users.includes(me)), me);
      const current = groups.find(group => group.conversations.some(c => c.id === route.id))
        || (route.id || window.matchMedia('(min-width: 651px)').matches ? groups[0] : undefined);
      const conversations = current?.conversations.filter(c => chatPartner(c, me)) || [];
      await Promise.all(conversations.map(async conversation => {
        const rows = await get(chatMessagesPath(conversation.id), null);
        if (rows !== null) {
          conversation.history = chatHistoryPage(rows, conversation);
          conversation.messages = conversation.history.messages;
        }
      }));
      await loadPublicPosts(conversations.flatMap(c => [c.postId, ...c.messages.map(m => m.sharedPostId)]));
    }
    if (role === 'landlord' && (route.view === 'services' || detailRoomId)) await Promise.all(data.rooms.filter(r => (!detailRoomId || r.id === detailRoomId) && data.houses.some(h => h.id === r.houseId && h.ownerId === me)).map(async r => {
      data.roomServices.push(...list(await get(`/rooms/${r.id}/service-settings`)).map(roomServiceData));
    }));
  }
  // Viewing history can outlive a public listing and does not grant access to the room.
  // Public rooms and the landlord's rooms were loaded with their posts and houses above.
  const roomIds = new Set([
    ...(route.view === 'contracts' ? data.contracts.filter(c => !c.roomCode).map(c => c.roomId) : []),
    ...data.invoices.map(i => i.roomId),
    ...(route.view === 'room-detail' ? [route.id] : []),
  ].filter(Boolean));
  await Promise.all([...roomIds].filter(r => !data.rooms.some(x => x.id === r)).map(async rid => { const r = await get(`/rooms/${rid}`, null); if (r) merge(data.rooms, roomData(r)); }));
  if (detailRoomId) {
    const houseId = data.rooms.find(r => r.id === detailRoomId)?.houseId;
    const ownerId = data.houses.find(h => h.id === houseId)?.ownerId;
    if (ownerId && !data.profiles[ownerId]?.fullName) {
      data.profiles[ownerId] = { id: ownerId, name: 'Chủ trọ', short: 'Chủ trọ', initials: 'CT' };
    }
  }
  if (detailRoomId && role !== 'admin') {
    const rid = detailRoomId;
    await Promise.all([
      get(`/rooms/${rid}/reviews`).then(rows => { data.reviews = list(rows).map(r => ({ ...r, id: id(r.id) })); }),
      role !== 'landlord' && get(`/rooms/${rid}/services`).then(rows => { data.publicServices = list(rows).map(s => ({ ...s, price: num(s.unitPrice) })); }),
    ]);
  }
  data.contracts.forEach(c => c.members.forEach(m => { if (m.tenantId && !data.profiles[m.tenantId]) data.profiles[m.tenantId] = personData({ id: m.tenantId, fullName: m.name }); }));
  data.invoices.forEach(invoice => {
    const contract = data.contracts.find(c => c.id === invoice.contractId);
    Object.assign(invoice, invoicePayer(invoice, contract, data.profiles));
  });
  data.reports = data.reports.map(r => ({ ...r, id: id(r.id), from: id(r.reporterId), date: r.createdAt, target: r.reportedPostId ? `Tin #${r.reportedPostId}` : r.contractId ? `Hợp đồng #${r.contractId}` : r.reportedUserId ? `Người dùng #${r.reportedUserId}` : r.type }));
  return data;
}

export async function saveRecord(collection, item) {
  const updating = !!item.id, method = updating ? 'PATCH' : 'POST';
  switch (collection) {
    case 'houses': return request(updating ? `/houses/${item.id}` : '/houses', { method, headers: updating ? { 'If-Match': `"${item.rowVersion}"` } : {}, body: { name: item.name, address: item.address, areaLabel: item.areaLabel ?? item.area, provinceCode: item.provinceCode, localityCode: item.localityCode || null, notes: item.notes } });
    case 'rooms': {
      const result = await send(updating ? `/rooms/${item.id}` : `/houses/${item.houseId}/rooms`, {
        code: item.code, area: item.area, ...(!updating ? { capacity: item.capacity } : {}),
        rentAmount: item.price, depositAmount: item.deposit, ...(item.status ? { status: item.status } : {}),
      }, method);
      if (updating && item.capacity != null && num(result?.capacity) !== num(item.capacity)) {
        return send(`/rooms/${item.id}/capacity`, { capacity: item.capacity }, 'PUT');
      }
      return result;
    }
    case 'services': return send(`/houses/${item.houseId}/services${updating ? `/${item.id}` : ''}`, { name: item.name, unit: item.unit, unitPrice: item.price, calculationMethod: item.method, active: item.active }, method);
    case 'posts': return send(updating ? `/posts/${item.id}` : '/posts', { roomId: item.roomId, title: item.title, content: item.description, contentVersion: item.version, amenities: item.amenities, ...(item.imageFileIds ? { imageFileIds: item.imageFileIds } : {}) }, method);
    case 'templates': return send('/admin/contract-templates', { name: item.name, content: item.content });
    case 'reports': return send('/reports', { type: 'VIOLATION', targetType: 'POST', targetId: item.postId, reason: item.reason });
    case 'invoices': return send(updating ? `/invoices/${item.id}` : '/invoices', { contractId: item.contractId, payerRoomTenantId: item.payerMemberId, billingPeriod: item.period, dueDate: item.due, items: item.items.map(i => ({ type: i.type || 'OTHER', name: i.name, unit: i.unit || 'lần', quantity: i.quantity, unitPrice: i.price, ...(i.roomServiceId ? { roomServiceId: i.roomServiceId, calculationMethod: i.calculationMethod, previousReading: i.previousReading, currentReading: i.currentReading } : {}) })) }, method);
    default: throw new Error('Luồng này chưa có hợp đồng API phù hợp.');
  }
}

export async function patchRecord(collection, item, values) {
  const { status, reason } = values, rid = item.apiId || item.id;
  switch (collection) {
    case 'services': return saveRecord(collection, { ...item, ...values });
    case 'templates': return send(`/admin/contract-templates/${rid}`, { active: values.active }, 'PATCH');
    case 'notifications': return send(`/me/notifications/${rid}/read-state`, { isRead: true }, 'PUT');
    case 'viewingProposals': return status === 'WITHDRAWN' ? send(`/viewing-proposals/${rid}/withdraw`) : send(`/viewing-proposals/${rid}/decision`, { decision: status === 'ACCEPTED' ? 'ACCEPT' : 'REJECT', reason });
    case 'viewings':
      if (values.decision) return send(`/viewings/${rid}/rental-decision`, { decision: ({ AGREED: 'AGREE', DECLINED: 'DECLINE', WITHDRAWN: 'WITHDRAW' })[values.decision] });
      return status === 'CANCELLED' ? send(`/viewings/${rid}/cancel`, { reason }) : send(`/viewings/${rid}/attendance`, { outcome: status === 'COMPLETED' ? 'ATTENDED' : 'NO_SHOW' });
    case 'posts': return status === 'HIDDEN' ? send(`/posts/${rid}/hide`, { reason }) : status === 'APPROVED' && item.status === 'HIDDEN' ? send(`/admin/posts/${rid}/restore`) : send(`/admin/posts/${rid}/decision`, { decision: status === 'APPROVED' ? 'APPROVE' : 'REJECT', reason, contentVersion: item.contentVersion });
    case 'contracts': return status === 'CONFIRMED' ? send(`/contracts/${rid}/confirm`, { revisionId: item.currentRevisionId }) : send(`/contracts/${rid}/cancel`, { reason });
    case 'invoices': return send(`/invoices/${rid}/${({ UNPAID: 'issue', PAID: 'payment-confirmation', CANCELLED: 'cancel' })[status]}`, { reason });
    case 'changeRequests': return send(`/contract-change-requests/${rid}/decision`, { decision: status === 'REJECTED' ? 'REJECT' : 'APPROVE', reason });
    case 'joinRequests': return send(`/occupant-join-requests/${rid}/${status === 'REJECTED' ? 'reject' : 'approve'}`, { reason });
    case 'verifications': return send(`/admin/${item.kind === 'landlord' ? 'landlord' : 'identity'}-verifications/${rid}/decision`, { decision: status === 'APPROVED' ? 'APPROVE' : 'REJECT', reason, evidenceChecked: values.evidenceChecked });
    case 'houseVerifications': return send(`/admin/house-verifications/${rid}/${status === 'REVOKED' ? 'revoke' : 'decision'}`, { decision: status === 'APPROVED' ? 'APPROVE' : 'REJECT', reason, evidenceChecked: values.evidenceChecked });
    default: throw new Error('Thao tác này chưa có hợp đồng API phù hợp.');
  }
}

export async function uploadFile(file, purpose) {
  if (!file || !file.size || file.size > 20000000) throw new Error('Chọn tệp có dung lượng từ 1 byte đến 20 MB.');
  const sha256 = [...new Uint8Array(await crypto.subtle.digest('SHA-256', await file.arrayBuffer()))].map(b => b.toString(16).padStart(2, '0')).join('');
  const session = await send('/files/upload-sessions', { purpose, originalName: file.name, mimeType: file.type, sizeBytes: file.size, sha256 });
  const { response, payload } = await fetchJson(`/files/${session.fileId}/content`, {
    method: 'PUT', body: file, headers: { ...session.requiredHeaders, Authorization: `Bearer ${storedSession()?.accessToken}` },
  }, 60000);
  if (!response.ok) throw new Error(payload?.detail || 'Không tải được nội dung tệp.');
  await send(`/files/${session.fileId}/complete`); return String(session.fileId);
}
export async function openFile(fileId) {
  const file = await send(`/files/${fileId}/download-links`);
  const url = new URL(file.downloadUrl, new URL(base, location.origin));
  const response = await fetch(url); if (!response.ok) throw new Error('Không đọc được tệp.');
  const blob = URL.createObjectURL(await response.blob()); const link = document.createElement('a');link.href = blob;link.target = '_blank';link.rel = 'noopener';link.click();setTimeout(() => URL.revokeObjectURL(blob), 60000);
}
export async function exportResidents(houseId) {
  if (!houseId) throw new Error('Vui lòng chọn nhà trọ.');
  const response = await fetch(`${base}/residents/export?${new URLSearchParams({ houseId })}`, {
    headers: { Accept: 'text/csv', Authorization: `Bearer ${storedSession()?.accessToken}` },
  });
  if (!response.ok || !response.headers.get('content-type')?.includes('text/csv')) {
    throw new Error('Không xuất được danh sách người ở. Vui lòng kiểm tra nhà trọ đã chọn.');
  }
  const url = URL.createObjectURL(await response.blob());
  const a = document.createElement('a');
  a.href = url;
  a.download = `troday-nguoi-o-nha-${houseId}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

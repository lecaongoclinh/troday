import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { NAV } from '../data/navigation';
import { useChatSync } from './useChatSync';
import { favoriteState, recordOptions, refreshCollection, roomSettingOptions } from '../data/updates';
import { defaultListQuery, emptyData, id, loadData, patchRecord, personData, request, saveRecord, send, storedSession, storeSession, userRoles } from '../data/api';
import { roomSearchParams, savedRoomSearchPath, validateQuickRoomSearch } from '../../../shared/api/room-saved-search.ts';

const Context = createContext(null);
function takeInvitation() {
  const token = new URLSearchParams(location.hash.slice(1)).get('invite');
  if (!token) return null;
  history.replaceState(history.state, '', location.pathname + location.search);
  return token;
}
export const AUTH_VIEWS = ['login', 'register', 'forgot-password'];
function readRoute() {
  const p = new URLSearchParams(location.search), role = Object.hasOwn(NAV, p.get('role')) ? p.get('role') : 'tenant';
  const requestedView = p.get('view');
  const view = NAV[role].some(([key]) => key === requestedView) || AUTH_VIEWS.includes(requestedView) || ['detail', 'room-detail'].includes(requestedView) ? requestedView : homeView(role);
  return { role, view, id: p.get('id') || null, listQuery: defaultListQuery(view) };
}
const homeView = role => role === 'tenant' ? 'discover' : 'dashboard';
async function quickSearchParams(filters) {
  const params = validateQuickRoomSearch(roomSearchParams({
    q: filters.query, provinceCode: filters.area === 'all' ? '' : filters.area, maxRent: filters.maxPrice,
    minArea: filters.minArea, amenities: filters.amenity, radiusKm: filters.distance, lat: filters.lat, lng: filters.lng,
  }));
  if (params.radiusKm && (!params.lat || !params.lng)) {
    const coords = await new Promise((resolve, reject) => {
      if (!navigator.geolocation) return reject(new Error('Thiết bị chưa hỗ trợ định vị.'));
      navigator.geolocation.getCurrentPosition(p => resolve(p.coords), () => reject(new Error('Cần cho phép vị trí để tìm trong bán kính.')), { timeout: 10000 });
    });
    params.lat = String(coords.latitude);
    params.lng = String(coords.longitude);
  }
  return params;
}
function writeRoute(route, replace = false) {
  const url = new URL(location.href);
  url.searchParams.set('role', route.role); url.searchParams.set('view', route.view);
  if (route.id) url.searchParams.set('id', route.id); else url.searchParams.delete('id');
  if (url.href !== location.href) history[replace ? 'replaceState' : 'pushState'](null, '', url);
}
export function AppProvider({ children }) {
  const [invitation, setInvitation] = useState(takeInvitation);
  const [claimError, setClaimError] = useState('');
  const [session, setSession] = useState(storedSession), [booting, setBooting] = useState(true);
  const [data, setData] = useState(emptyData), [route, setRoute] = useState(readRoute);
  const [loading, setLoading] = useState(false), [loadError, setLoadError] = useState('');
  const [pending, setPending] = useState(new Set());
  const mutations = useRef(new Set()), deferred = useRef(null);
  const isPending = key => pending.has(key);
  const [drafts, setDrafts] = useState({});
  const [dialog, setDialog] = useState(null), [toast, setToast] = useState('');
  const toastTimer = useRef(), mainRef = useRef(), abort = useRef(), sessionRef = useRef(session), routeRef = useRef(route), generation = useRef(0);
  sessionRef.current = session; routeRef.current = route;
  const me = id(session?.user?.id), availableRoles = userRoles(session?.user);
  const chat = useChatSync(data, setData, route, me, !booting && session?.accessToken);
  const notify = useCallback(message => { clearTimeout(toastTimer.current); setToast(message); toastTimer.current = setTimeout(() => setToast(''), 6000); }, []);
  const navigate = useCallback((view, target = null, requestedRole) => {
    const current = sessionRef.current, roles = userRoles(current?.user);
    const role = current ? roles.includes(requestedRole || routeRef.current.role) ? requestedRole || routeRef.current.role : roles[0] || 'tenant' : 'tenant';
    if (!NAV[role].some(([key]) => key === view) && !AUTH_VIEWS.includes(view) && !['detail', 'room-detail'].includes(view)) view = homeView(role);
    const previous = routeRef.current;
    const sameView = previous.view === view && previous.role === role;
    const listQuery = sameView && ['chats', 'discover'].includes(view) ? previous.listQuery : defaultListQuery(view);
    generation.current++;
    const keepSearch = sameView && view === 'discover';
    const next = { role, view, id: id(target), listQuery,
      exploreQuery: keepSearch ? previous.exploreQuery : '', semanticExplore: keepSearch && previous.semanticExplore };
    writeRoute(next); setDialog(null); setLoading(!AUTH_VIEWS.includes(view)); setRoute(next); window.scrollTo(0, 0);
    requestAnimationFrame(() => mainRef.current?.focus({ preventScroll: true }));
  }, []);
  const setListQuery = values => {
    const previous = routeRef.current;
    const next = { ...previous, id: null, listQuery: { ...defaultListQuery(previous.view), ...previous.listQuery, page: 1, ...values } };
    if (previous.id) writeRoute(next, true);
    setLoading(true); setRoute(next);
  };
  const replaceSession = useCallback(next => {
    mutations.current = new Set(); setPending(new Set()); deferred.current = null;
    abort.current?.abort(); generation.current++; setDrafts({});
    storeSession(next); sessionRef.current = next; setSession(next); setData(emptyData()); setDialog(null);
  }, []);
  const clearSession = useCallback(() => replaceSession(null), [replaceSession]);
  useEffect(() => {
    const read = () => {
      const token = takeInvitation();
      if (token) { setInvitation(token); setClaimError(''); }
    };
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, []);
  useEffect(() => {
    if (booting || !invitation || !session?.accessToken || claimError) return;
    let active = true;
    send('/occupant-email-invitations/claim', { token: invitation }).then(() => {
      if (!active) return;
      setInvitation(null);
      navigate('contracts', null, 'tenant');
      notify('Đã nhận lời mời. Hãy xem và phản hồi trong mục Hợp đồng.');
    }).catch(error => {
      if (!active || error.status === 401) return;
      setClaimError(error.status === 403 ? 'Hãy đăng nhập tài khoản người thuê có email được mời.' : error.message);
    });
    return () => { active = false; };
  }, [booting, invitation, session?.accessToken, claimError, navigate, notify]);
  const reload = useCallback(async ({ background = false, scope = 'screen' } = {}) => {
    const target = routeRef.current;
    if (background && AUTH_VIEWS.includes(target.view)) return;
    if (background && mutations.current.size) {
      deferred.current = { route: target, scope: 'screen' };
      return;
    }
    abort.current?.abort(); const controller = new AbortController(); abort.current = controller;
    controller.scope = scope;
    if (!background) setLoading(true);
    setLoadError('');
    try {
      if (scope !== 'screen') {
        const apply = await refreshCollection(scope, target, controller.signal, id(sessionRef.current?.user?.id));
        if (!controller.signal.aborted && routeRef.current === target) setData(apply);
        return;
      }
      const snapshot = await loadData(sessionRef.current?.user, target, controller.signal);
      if (controller.signal.aborted || routeRef.current !== target) return;
      if (background && snapshot.errors.length) setLoadError(snapshot.errors[0].message);
      else setData(snapshot);
    }
    catch (error) { if (!controller.signal.aborted) setLoadError(error.message || 'Không tải được dữ liệu.'); }
    finally { if (abort.current === controller) { abort.current = null; setLoading(false); } }
  }, []);
  useEffect(() => {
    let active = true;
    const initial = sessionRef.current;
    if (!initial) { setBooting(false); return; }
    request('/me', { token: initial.accessToken }).then(user => {
      if (active) { const next = { ...initial, user }; storeSession(next); setSession(next); }
    }).catch(error => { if (active) { if (error.status === 401 || error.status === 403) clearSession(); else setLoadError(error.message); } }).finally(() => { if (active) setBooting(false); });
    return () => { active = false; };
  }, [clearSession]);
  useEffect(() => {
    const denied = event => { if (sessionRef.current?.accessToken === event.detail) { clearSession(); notify('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.'); navigate('login'); } };
    const pop = () => { generation.current++; setLoading(true); setRoute(readRoute()); setDialog(null); };
    window.addEventListener('troday:unauthorized', denied); window.addEventListener('popstate', pop);
    return () => { window.removeEventListener('troday:unauthorized', denied); window.removeEventListener('popstate', pop); clearTimeout(toastTimer.current); };
  }, [clearSession, navigate, notify]);
  useEffect(() => {
    if (booting) return;
    const roles = userRoles(session?.user), actual = session ? roles.includes(route.role) ? route.role : roles[0] || 'tenant' : 'tenant';
    if (route.role !== actual) { const view = AUTH_VIEWS.includes(route.view) ? route.view : homeView(actual); const next = { role: actual, view, id: null, listQuery: defaultListQuery(view) }; writeRoute(next, true); setRoute(next); return; }
    if (AUTH_VIEWS.includes(route.view)) { setLoading(false); return; }
    reload();
    return () => abort.current?.abort();
  }, [booting, session?.accessToken, route, reload]);
  useEffect(() => {
    if (!session || booting) return;
    // Polling also reconciles notifications written by SQL workflows.
    const onVisible = () => { if (!document.hidden && chat.current.active) void chat.current.recover(); };
    const timer = setInterval(() => {
      if (document.hidden || mutations.current.size || dialog || abort.current) return;
      if (chat.current.active) {
        if (!chat.current.socket.connected || chat.current.needsRecovery.current) void chat.current.recover();
      }
      else void reload({ background: true });
    }, 30000);
    document.addEventListener('visibilitychange', onVisible);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', onVisible); };
  }, [session, booting, dialog, reload, chat]);
  useEffect(() => {
    if (!session?.accessToken || booting) return;
    const controller = new AbortController(); let retry, refresh;
    const connect = async () => {
      try {
        const response = await fetch(`${(import.meta.env.VITE_API_BASE_URL || '/api/v1').replace(/\/$/, '')}/events`, { headers: { Accept: 'text/event-stream', Authorization: `Bearer ${session.accessToken}` }, signal: controller.signal });
        if (!response.ok || !response.body) throw new Error('SSE unavailable');
        if (retry && chat.current.active && !chat.current.socket.connected) void chat.current.recover();
        const reader = response.body.getReader(), decoder = new TextDecoder(); let buffer = '';
        while (!controller.signal.aborted) {
          const chunk = await reader.read(); if (chunk.done) break;
          buffer = (buffer + decoder.decode(chunk.value, { stream: true })).replace(/\r\n/g, '\n');
          let end;
          while ((end = buffer.indexOf('\n\n')) >= 0) {
            const event = buffer.slice(0, end); buffer = buffer.slice(end + 2);
            const type = event.match(/^event:\s*(message|notification)\b/m)?.[1];
            if (type && !controller.signal.aborted) {
              let payload;
              try { payload = JSON.parse(event.split('\n').filter(line => line.startsWith('data:')).map(line => line.slice(5)).join('\n')); }
              catch { /* Recover from the API if an event cannot be decoded. */ }
              // Older API versions may still emit chat messages on SSE.
              if (type === 'message' && chat.current.socket.connected) continue;
              if (chat.current.event(type, payload)) continue;
              clearTimeout(refresh); refresh = setTimeout(() => { if (!document.hidden) reload({ background: true }); }, 200);
            }
          }
        }
      } catch { /* Polling keeps the screen usable while SSE reconnects. */ }
      if (!controller.signal.aborted) retry = setTimeout(connect, 5000);
    };
    connect(); return () => { controller.abort(); clearTimeout(retry); clearTimeout(refresh); };
  }, [session?.accessToken, booting, reload, chat]);
  useEffect(() => {
    document.body.dataset.role = route.role; document.body.dataset.view = route.view;
    document.body.classList.toggle('auth-open', AUTH_VIEWS.includes(route.view));
    document.title = `${NAV[route.role].find(([key]) => key === route.view)?.[1] || ({ detail: 'Chi tiết tin', 'room-detail': 'Chi tiết phòng', login: 'Đăng nhập', register: 'Đăng ký', 'forgot-password': 'Quên mật khẩu' })[route.view] || 'trọDay'} · trọDay`;
  }, [route]);
  const execute = async (action, {
    key = dialog ? `dialog:${dialog.type}:${dialog.id ?? ''}` : route.view,
    refresh = 'screen', update, optimistic, rollback,
  } = {}) => {
    if (!sessionRef.current) { navigate('login'); throw new Error('Vui lòng đăng nhập để tiếp tục.'); }
    const active = mutations.current, target = routeRef.current;
    if (active.has(key)) throw new Error('Thao tác này đang được xử lý.');
    active.add(key); setPending(new Set(active));
    const queue = scope => {
      if (!scope) return;
      const prior = deferred.current;
      deferred.current = { route: target, scope: prior?.route === target && prior.scope !== scope ? 'screen' : scope };
    };
    // Reads started before this write must not overwrite the new value or its rollback.
    if (abort.current && !abort.current.signal.aborted) {
      queue(abort.current.scope);
      abort.current.abort();
    }
    if (optimistic) setData(optimistic);
    try {
      const result = await action();
      if (active !== mutations.current) return result;
      if (routeRef.current === target) {
        if (update) setData(prev => update(prev, result));
        queue(typeof refresh === 'function' ? refresh(result) : refresh);
      } else if (update || optimistic || refresh) {
        // The new screen may have read the same record before the server committed it.
        deferred.current = { route: routeRef.current, scope: 'screen' };
      }
      return result;
    } catch (error) {
      if (rollback && active === mutations.current && routeRef.current === target) setData(rollback);
      throw error;
    } finally {
      active.delete(key);
      if (active === mutations.current) {
        setPending(new Set(active));
        if (!active.size && deferred.current) {
          const next = deferred.current;
          deferred.current = null;
          if (next.route === routeRef.current) void reload({ background: true, scope: next.scope });
        }
      }
    }
  };
  const run = async (action, message = 'Đã cập nhật.') => {
    const active = mutations.current;
    try {
      const result = await action();
      if (message && active === mutations.current) notify(message);
      return result;
    } catch (error) {
      if (active === mutations.current) notify(error.message);
      return null;
    }
  };
  const saveResult = (collection, action, item = {}) => execute(action, recordOptions(collection, item, route, me));
  const upsert = (collection, item) => saveResult(collection, () => saveRecord(collection, item), item);
  const patch = (collection, target, values) => run(() => decide(collection, target, values));
  const decide = (collection, target, values) => execute(() => {
    const item = data[collection].find(row => row.id === target); if (!item) throw new Error('Dữ liệu không còn khả dụng.');
    return patchRecord(collection, item, values);
  }, recordOptions(collection, { id: target }, route, me));
  const saveRoomSetting = (roomId, serviceId, values) => execute(
    () => send(`/rooms/${roomId}/service-settings/${serviceId}`, values, 'PUT'), roomSettingOptions(roomId, serviceId, values));
  const login = async values => {
    const result = await request('/auth/login', { method: 'POST', body: values, token: null });
    if (!result.accessToken || !result.user?.id || !userRoles(result.user).length) throw new Error('Phản hồi đăng nhập thiếu tài khoản hoặc vai trò.');
    const next = { accessToken: result.accessToken, expiresAt: result.expiresAt, user: result.user };
    replaceSession(next);
    if (invitation) setClaimError('');
    else navigate(homeView(userRoles(result.user)[0]), null, userRoles(result.user)[0]);
  };
  const logout = () => run(async () => {
    await send('/auth/logout');
    if (sessionRef.current?.accessToken !== session.accessToken) return;
    clearSession(); navigate('login'); notify('Đã đăng xuất.');
  }, '');
  const saveProfile = values => execute(async () => {
    const saved = await send('/me/profile', values, 'PATCH');
    const current = sessionRef.current;
    if (current?.accessToken !== session.accessToken) return;
    const user = { ...current.user, fullName: saved.fullName, profile: { ...current.user.profile, ...saved } };
    const next = { ...current, user };
    storeSession(next); sessionRef.current = next; setSession(next);
    return user;
  }, { key: 'profile:edit', refresh: false, update: (prev, user) => ({ ...prev, profiles: { ...prev.profiles, [me]: personData(user) } }) });
  const revokeSession = s => run(() => execute(async () => {
    await request(`/me/sessions/${s.id}`, { method: 'DELETE' });
    if (s.isCurrent && sessionRef.current?.accessToken === session.accessToken) { clearSession(); navigate('login'); }
  }, { key: 'session:' + s.id, refresh: false, update: prev => ({ ...prev, sessions: prev.sessions.filter(row => row.id !== s.id) }) }), 'Đã thu hồi phiên đăng nhập.');
  const toggleFavorite = postId => {
    const saved = data.favorites.includes(postId);
    return run(() => execute(() => request(`/me/favorites/${postId}`, { method: saved ? 'DELETE' : 'PUT' }), {
      key: 'favorite:' + postId, refresh: route.view === 'favorites' ? 'screen' : false,
      optimistic: prev => favoriteState(prev, postId, !saved),
      rollback: prev => favoriteState(prev, postId, saved, data.favorites.indexOf(postId)),
    }));
  };
  const saveRoomSearch = async filters => {
    const params = await quickSearchParams(filters);
    if (!Object.keys(params).length) throw new Error('Nhập mô tả hoặc chọn ít nhất một bộ lọc để lưu.');
    return execute(() => send(savedRoomSearchPath, params, 'PUT'), { key: 'save-search', refresh: false });
  };
  const searchPosts = async (filters, sort) => {
    const currentGeneration = ++generation.current;
    const flag = filters.useSavedSearch ? 'useSavedSearch' : filters.useProfile ? 'useProfile' : null;
    const semantic = sort === 'recommended' && (flag !== null || Boolean(filters.query.trim()));
    const params = new URLSearchParams({ sort: ({ recommended: 'newest', 'price-asc': 'rentAsc', 'price-desc': 'rentDesc', area: 'areaDesc' })[sort] || 'newest' });
    const values = flag ? { [flag]: 'true' } : await quickSearchParams(filters);
    for (const [key, value] of Object.entries(values)) params.set(key, value);
    if (currentGeneration !== generation.current || routeRef.current.view !== 'discover') return;
    setLoading(true);
    setRoute(previous => ({ ...previous, exploreQuery: params.toString(), semanticExplore: semantic,
      listQuery: { ...previous.listQuery, page: 1 } }));
    return flag ? null : values;
  };
  const openChat = (key, action) => run(async () => {
    const c = await execute(action, { key, refresh: false });
    if (routeRef.current !== route || sessionRef.current?.accessToken !== session.accessToken) return;
    if (c.participants?.length !== 2) throw new Error('Cuộc trò chuyện chưa tách riêng cho hai bên. Vui lòng chờ xử lý quyền truy cập.');
    navigate('chats', c.id);
  }, '');
  const startChat = postId => openChat('chat:' + postId, () => send('/conversations/room-inquiries', { postId }));
  const openRoommateChat = inviteId => openChat('roommate-chat:' + inviteId, () => send(`/roommate-requests/${inviteId}/conversation`));
  const openDialog = useCallback((type, props = {}) => setDialog({ type, ...props }), []);
  const person = target => data.profiles[target] || (target ? personData({ id: target }) : { name: 'Khách', short: 'bạn', initials: '?' });
  useEffect(() => {
    if (!import.meta.env.DEV && !import.meta.env.MODE.includes('test')) return;
    window.__troday = { getState: () => structuredClone({ ...data, ...route, me, loading, booting, authenticated: !!session }), navigate, navigation: NAV };
    return () => { delete window.__troday; };
  }, [data, route, me, loading, booting, session, navigate]);
  const dismissInvite = () => { setInvitation(null); setClaimError(''); };
  return <Context.Provider value={{ data, route, chat: chat.current, drafts, setDrafts, setListQuery, role: route.role, me, session, availableRoles, booting, loading, loadError, isPending, saveRoomSetting, saveResult, reload, execute, run, login, logout, saveProfile, revokeSession, searchPosts, saveRoomSearch, toggleFavorite, startChat, openRoommateChat, person, room: target => data.rooms.find(r => r.id === target), house: target => data.houses.find(h => h.id === target), contract: target => data.contracts.find(c => c.id === target), navigate, switchRole: role => navigate(homeView(role), null, role), upsert, patch, decide, dialog, openDialog, closeDialog: () => setDialog(current => current === dialog ? null : current), toast, notify, mainRef,
    hasInvitation: !!invitation, claimError, retryClaim: () => setClaimError(''), dismissInvite,
  }}>{children}</Context.Provider>;
}
export const useApp = () => useContext(Context);

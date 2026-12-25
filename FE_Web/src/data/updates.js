import {
  allPages, contractData, houseData, id, inviteData, inviteList, invoiceWithPayer, joinData, list,
  mergePostLocation, postData, primaryEndpoint, requestListPage, roomData, roomServiceData, serviceData, viewingData,
} from './api';
import { residentHouses } from '../../../shared/api/residents.ts';

const pageCollections = { listings: 'posts', moderation: 'posts', templates: 'templates', invoices: 'invoices' };

function postLocations(data, posts) {
  const locations = { rooms: [...data.rooms], houses: [...data.houses] };
  for (const post of posts) mergePostLocation(locations, post);
  return locations;
}

function replace(rows, row) {
  return rows.some(item => item.id === row.id)
    ? rows.map(item => item.id === row.id ? { ...item, ...row } : item)
    : [row, ...rows];
}

// Use server values (including new versions, amounts and status) only after a successful write.
const adapters = {
  houses: (row, data, me) => houseData(row, me),
  rooms: roomData,
  services: serviceData,
  posts: postData,
  invoices: invoiceWithPayer,
  contracts: contractData,
  joinRequests: joinData,
  viewings: row => viewingData(row),
  viewingProposals: row => viewingData(row, true),
  roommateInvites: inviteData,
  templates: row => ({ ...row, id: id(row.id) }),
};

export function recordOptions(collection, item, route, me) {
  const key = collection + ':' + (item.id ?? 'new');
  if (collection === 'reports') return { key, refresh: false };
  if (!Object.hasOwn(adapters, collection)) return { key };
  // Server-side filters and totals can change even when only one record was edited.
  const page = pageCollections[route.view] === collection;
  const related = collection === 'contracts' || (collection === 'rooms' && route.view === 'room-detail');
  return {
    key,
    refresh: result => {
      const row = result?.proposal ?? result?.request ?? result;
      if (related || !row?.id) return 'screen';
      if (page) return 'page';
      return false;
    },
    update(data, result) {
      const raw = result?.proposal ?? result?.request ?? result;
      if (!raw?.id) return data;
      const row = adapters[collection](raw, data, me);
      const next = { ...data, [collection]: replace(data[collection], row) };
      if (collection === 'viewingProposals' && result.viewing?.id) {
        next.viewings = replace(data.viewings, viewingData(result.viewing));
      }
      if (collection === 'rooms') {
        next.houses = data.houses.map(h => h.id === row.houseId && h.rooms
          ? { ...h, rooms: [raw, ...h.rooms.filter(r => id(r.id) !== row.id)] } : h);
      }
      if (collection === 'joinRequests' && route.view === 'residents') {
        next.residentHouses = residentHouses(next.houses, next.contracts, next.joinRequests, me);
      }
      if (collection === 'posts') Object.assign(next, postLocations(data, [raw]));
      return next;
    },
  };
}

export function roomSettingOptions(roomId, serviceId, values) {
  return {
    key: 'setting:' + roomId + ':' + serviceId,
    refresh: false,
    update(data, result) {
      const matches = row => row.roomId === roomId && row.serviceId === serviceId;
      const previous = data.roomServices.find(matches);
      const row = roomServiceData({ ...previous, ...values, ...result, roomId, houseServiceId: serviceId });
      return { ...data, roomServices: [...data.roomServices.filter(r => !matches(r)), row] };
    },
  };
}

export function favoriteState(data, postId, saved, index = 0) {
  if (data.favorites.includes(postId) === saved) return data;
  const favorites = [...data.favorites];
  if (saved) favorites.splice(index, 0, postId);
  else favorites.splice(favorites.indexOf(postId), 1);
  return { ...data, favorites };
}

// Refresh the current page only, leaving the other collections and their references intact.
export async function refreshCollection(scope, route, signal, me) {
  if (scope === 'invites') {
    const rows = list(await allPages('/roommate-requests', { signal }));
    return data => {
      const profiles = { ...data.profiles };
      return { ...data, profiles, roommateInvites: inviteList(rows, profiles, me) };
    };
  }
  const collection = pageCollections[route.view];
  const endpoint = primaryEndpoint(route);
  const path = route.view === 'invoices' && route.role === 'tenant' ? endpoint + '?audience=tenant' : endpoint;
  const page = await requestListPage(path, route.listQuery, { signal });
  const rows = route.view === 'invoices' && route.role === 'tenant'
    ? list(page).filter(row => row.status !== 'DRAFT') : list(page);
  return data => {
    const items = rows.map(row => adapters[collection](row, data));
    if (route.view === 'invoices' && route.id && !items.some(i => i.id === route.id)) {
      const linked = data.invoices.find(i => i.id === route.id);
      if (linked) items.push(linked);
    }
    const related = collection === 'posts' ? postLocations(data, rows) : null;
    return { ...data, ...related, [collection]: items, pagination: page.items ? { ...page, endpoint } : null };
  };
}

export const money = value => new Intl.NumberFormat('vi-VN').format(Number(value) || 0) + ' đ';
export const shortMoney = value => (Number(value) / 1e6).toLocaleString('vi-VN', { maximumFractionDigits: 1 }) + ' triệu';
export const dateLabel = value => value ? new Date(`${value.slice(0, 10)}T12:00:00+07:00`).toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' }) : '—';
export const day = (offset = 0) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(Date.now() + offset * 86400000));
export const totalInvoice = invoice => invoice.total != null ? Number(invoice.total) : invoice.items.reduce((sum, item) => sum + (item.type === 'DISCOUNT' ? -1 : 1) * item.quantity * item.price, 0);
export const normalize = value => String(value || '').toLocaleLowerCase('vi-VN').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
export const uid = prefix => `${prefix}-${crypto.randomUUID()}`;
const placeholder = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400"><rect width="640" height="400" fill="#edf3f0"/><text x="320" y="205" text-anchor="middle" fill="#63776f" font-family="sans-serif" font-size="22">Chưa có ảnh</text></svg>');
export const asset = name => !name ? placeholder : /^(https?:|data:|blob:)/.test(name) ? name : `${import.meta.env.BASE_URL}${String(name).replace(/^\//, '')}`;
export const houseVerified = (data, houseId) => data.houseVerifications.some(v => v.houseId === houseId && v.status === 'APPROVED' && (!v.validFrom || v.validFrom <= day()) && (!v.validUntil || v.validUntil >= day()));
export const publicPosts = data => data.posts.filter(p => p.public && data.rooms.some(r => r.id === p.roomId));
export const listings = data => publicPosts(data).map(p => ({ ...data.rooms.find(r => r.id === p.roomId), title: p.title, description: p.description, photo: p.photo, distance: p.distanceKm ?? data.rooms.find(r => r.id === p.roomId)?.distance, amenities: p.amenities || [], postStatus: p.status, postId: p.id }));
export const ownHouses = (data, me) => data.houses.filter(h => h.ownerId === me);
export const ownRooms = (data, me) => data.rooms.filter(r => ownHouses(data, me).some(h => h.id === r.houseId));
export function contractLocation(contract, room, house) {
  const unit = room(contract.roomId);
  const name = house(contract.houseId || unit?.houseId)?.name || contract.houseName || unit?.houseName;
  const code = unit?.code || contract.roomCode || (contract.roomId && '#' + contract.roomId);
  return [name, code && 'Phòng ' + code].filter(Boolean).join(' · ') || 'Chưa có thông tin phòng';
}

export const visibleContracts = (data, me, role) => data.contracts.filter(c => role === 'landlord' ? c.ownerId === me : c.tenantId === me || c.members.some(m => m.tenantId === me));

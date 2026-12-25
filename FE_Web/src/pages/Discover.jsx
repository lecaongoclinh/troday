import { useMemo, useRef, useState } from 'react';
import { useApp } from '../context/AppContext';
import { NAV } from '../data/navigation';
import { ListSearch, TablePagination } from '../components/ListControls';
import { asset, listings, normalize, shortMoney } from '../data/selectors';
import { Button, Empty, Field, Icon, PageHeader } from '../components/ui';
import { roomSearchProfilePath } from '../../../shared/api/room-search-profile.ts';
import { roomSearchParams } from '../../../shared/api/room-saved-search.ts';

export function HeroArt() { return <div className="hero-art" aria-hidden="true"><div className="hero-orbit" /><div className="hero-flower">✳</div><img className="hero-photo back" src={asset('assets/r1.webp')} alt="" /><img className="hero-photo front" src={asset('assets/r2.webp')} alt="" /><div className="hero-floating heart"><Icon name="heart" /></div><div className="hero-floating home"><Icon name="building-2" /><div><strong>Nhà là nơi...</strong><small>bạn thấy mình thuộc về.</small></div></div><span className="hero-dots">· · ·</span></div>; }
export function QuickActions({ ids }) {
  const { role, navigate } = useApp();
  const hints = { viewings: 'Sắp xếp cuộc hẹn', roommates: 'Tìm bạn cùng nhà', invoices: 'Theo dõi thanh toán', contracts: 'An tâm thuê trọ', listings: 'Quản lý bài đăng', residents: 'Thông tin cư trú', services: 'Điện, nước & tiện ích' };
  return <div className="quick-actions">{ids.map((id, index) => { const [, label, glyph] = NAV[role].find(item => item[0] === id); return <button type="button" key={id} className={`quick-action tone-${index}`} onClick={() => navigate(id)}><span className="quick-icon"><Icon name={glyph} /></span><span><strong>{label}</strong><small>{hints[id]}</small></span><Icon name="arrow-up-right" /></button>; })}</div>;
}
export function RoomCard({ listing: r }) {
  const { data, house, toggleFavorite, isPending, navigate, notify } = useApp();
  const saved = data.favorites.includes(r.postId);
  const favorite = () => toggleFavorite(r.postId);
  const explanation = data.posts.find(post => post.id === r.postId)?.recommendation?.explanations?.join(' ? ');
  return <article className="property-card" data-post-id={r.postId}><div className="property-media"><button type="button" className="photo-link" onClick={() => navigate('detail', r.postId)} aria-label={`Xem ${r.title}`}><img src={asset(r.photo)} alt={r.title} loading="lazy" /></button><span className={`room-availability ${r.status === 'AVAILABLE' ? '' : 'reserved'}`}><span />{r.status === 'AVAILABLE' ? 'Còn phòng' : 'Đã giữ chỗ'}</span><Button className={`save-room ${saved ? 'favorite-saved' : ''}`} icon="heart" aria-label={saved ? 'Bỏ lưu tin' : 'Lưu tin'} aria-pressed={saved} disabled={isPending('favorite:' + r.postId)} onClick={favorite} /></div><div className="property-body"><div className="property-location"><Icon name="map-pin" /><span>{house(r.houseId)?.area}, Hà Nội</span>{r.distance != null && <span className="room-distance">{r.distance} km</span>}</div><h2 className="property-title"><button type="button" onClick={() => navigate('detail', r.postId)}>{r.title}</button></h2><div className="property-meta"><span><Icon name="panel-top" />{r.area} m²</span><span><Icon name="users" />{r.capacity} người</span><span>{r.code}</span></div><div className="room-amenities">{r.amenities.slice(0, 3).map(a => <span key={a}>{a}</span>)}</div>{explanation && <p className="muted">{explanation}</p>}<div className="property-foot"><div className="price">{shortMoney(r.price)}<small> / tháng</small></div><Button className="room-open" icon="arrow-up-right" aria-label={`Xem tin ${r.code}`} onClick={() => navigate('detail', r.postId)} /></div></div></article>;
}
const emptyFilters = { query: '', area: 'all', maxPrice: '', minArea: '', amenity: '', distance: '' };
const priceChoices = [['', 'Tất cả mức giá'], ['3500000', 'Dưới 3,5 triệu'], ['4000000', 'Dưới 4 triệu'], ['5000000', 'Dưới 5 triệu']];
function showSavedSearch(value) {
  const { q, provinceCode, maxRent, minArea, amenities, radiusKm, lat, lng } = roomSearchParams(value);
  return { query: q || '', area: provinceCode || 'all', maxPrice: maxRent || '', minArea: minArea || '',
    amenity: amenities || '', distance: radiusKm || '', lat, lng };
}

export default function Discover({ favorites = false }) {
  const resultsRef = useRef(null);
  const { data, route, me, person, navigate, searchPosts, saveRoomSearch, toggleFavorite, isPending, loading, session, role, openDialog, reload, notify } = useApp();
  const [applied, setFilters] = useState(null), [edited, setDraft] = useState(null);
  const restored = data.discoveryMode === 'saved' ? showSavedSearch(data.savedRoomSearch) : emptyFilters;
  const draft = edited ?? restored;
  const filters = applied ?? { ...restored, useProfile: data.discoveryMode === 'profile', useSavedSearch: data.discoveryMode === 'saved' };
  const [expanded, setExpanded] = useState(null), [sort, setSort] = useState('recommended');
  const advancedOpen = expanded ?? Boolean(filters.useSavedSearch && (draft.minArea || draft.amenity || draft.distance));
  const set = (name, value) => setDraft(d => ({
    ...(d ?? restored), [name]: value, ...(name === 'distance' ? { lat: undefined, lng: undefined } : {}),
  }));
  const [searching, setSearching] = useState(false), [saving, setSaving] = useState(false), [searchError, setSearchError] = useState('');
  const search = async (values, order = sort) => {
    if (searching || saving) return;
    setSearching(true); setSearchError('');
    try {
      const params = await searchPosts(values, order);
      const coordinates = params?.radiusKm ? { lat: params.lat, lng: params.lng } : {};
      setFilters({ ...values, ...coordinates });
      if (Object.keys(coordinates).length) {
        setDraft(current => (current ?? restored).distance === values.distance ? { ...(current ?? restored), ...coordinates } : current);
      }
      setSort(order);
    }
    catch (e) { setSearchError(e.message); } finally { setSearching(false); }
  };
  const saveSearch = async () => {
    if (!session) { navigate('login'); return; }
    if (searching || saving) return;
    setSaving(true); setSearchError('');
    try {
      const saved = showSavedSearch(await saveRoomSearch(draft));
      await searchPosts({ ...saved, useSavedSearch: true }, 'recommended');
      setDraft(saved);
      setFilters({ ...saved, useSavedSearch: true });
      setSort('recommended');
      notify('Đã lưu tìm kiếm cho lần mở Khám phá sau.');
    } catch (error) { setSearchError(error.message); }
    finally { setSaving(false); }
  };
  const reset = () => { setDraft(emptyFilters); search(emptyFilters); };
  const regions = [...new Set([...data.houses.map(h => h.provinceCode), draft.area].filter(code => code && code !== 'all'))];
  const priceOptions = priceChoices.some(([value]) => value === draft.maxPrice) ? priceChoices
    : [...priceChoices, [draft.maxPrice, `Tối đa ${Number(draft.maxPrice).toLocaleString('vi-VN')} đ`]];
  const amenityOptions = [...new Set(['Điều hòa', 'Wi-Fi', 'Ban công', 'Thang máy', 'Máy giặt', draft.amenity].filter(Boolean))];
  const distanceOptions = [...new Set(['1', '2', '3', '5', draft.distance].filter(Boolean))];
  const regionLabel = code => ({ '01': 'Hà Nội', '79': 'TP. Hồ Chí Minh' })[code] || `Tỉnh/thành ${code}`;
  const visible = useMemo(() => {
    const byPostId = new Map(listings(data).map(room => [room.postId, room]));
    return (favorites ? data.favorites : data.searchPostIds).map(id => byPostId.get(id)).filter(Boolean);
  }, [data, favorites]);
  const filterCount = ['minArea', 'amenity', 'distance'].filter(key => filters[key]).length;
  const unavailable = data.favorites.filter(id => !data.posts.some(p => p.id === id && p.public));
  const profileError = data.errors.find(error => error.path === roomSearchProfilePath);
  const applyProfile = () => search({ ...emptyFilters, useProfile: true }, 'recommended');
  const total = data.pagination?.totalItems ?? (favorites ? data.favorites.length : visible.length);
  if (favorites) return <>
    <PageHeader title="Phòng đã lưu" description={route.listQuery.q ? `${total} tin phù hợp.` : `${total} tin đã lưu.`} />
    <div className="paged-results room-results" ref={resultsRef}>
      <div className="results-toolbar"><ListSearch label="Tìm trong phòng đã lưu" primary clearable /></div>
      {visible.length > 0 && <div className="property-grid">{visible.map(r => <RoomCard key={r.postId} listing={r} />)}</div>}
      {unavailable.map(id => <div className="list-row flat-surface padded" key={id}>
        <span>Tin #{id} hiện không còn công khai.</span>
        <Button disabled={isPending('favorite:' + id)} onClick={() => toggleFavorite(id)}>Bỏ lưu tin</Button>
      </div>)}
      {!data.favorites.length && (route.listQuery.q
        ? <Empty title="Không tìm thấy phòng đã lưu" icon="search">Thử từ khóa khác hoặc xóa nội dung tìm kiếm.</Empty>
        : <Empty title="Bộ sưu tập đang chờ bạn" icon="heart" action={<Button variant="primary" onClick={() => navigate('discover')}>Khám phá phòng</Button>}>Chạm trái tim trên tin đăng để lưu căn phòng bạn thích.</Empty>)}
      <TablePagination resultsRef={resultsRef} resource="tin đã lưu" unit="tin" />
    </div>
  </>;
  return <><section className="discover-hero" aria-labelledby="discover-title"><div className="hero-copy"><span className="eyebrow">Một chỗ ở. Nhiều an tâm.</span><p className="hero-hello">Chào {person(me).short}, <span className="hello-sun">☀</span></p><h1 id="discover-title">Tìm một nơi<br />gọi là <span>nhà.</span></h1><p className="hero-description">Không gian phù hợp, cuộc sống an nhiên. <br />Hành trình tìm nhà của bạn bắt đầu từ đây.</p><div className="hero-proof"><Icon name="shield-check" /><span>Thông tin rõ ràng</span><span className="proof-dot" /><Icon name="heart-handshake" /><span>Kết nối an tâm</span></div></div><HeroArt /></section><section className="search-section" aria-label="Tìm kiếm phòng"><form className="discovery-search" onSubmit={e => { e.preventDefault(); search(draft); }}><div className="search-main-row"><label className="search-query"><Icon name="search" /><span className="sr-only">Tìm khu vực, tên hoặc mã phòng</span><input name="query" value={draft.query} onChange={e => set('query', e.target.value)} maxLength={1000} placeholder="Mô tả phòng bạn muốn" /></label><label className="search-select"><span>Khu vực</span><select name="area" aria-label="Khu vực" value={draft.area} onChange={e => set('area', e.target.value)}><option value="all">Tất cả khu vực</option>{regions.map(a => <option key={a} value={a}>{regionLabel(a)}</option>)}</select></label><label className="search-select"><span>Ngân sách</span><select name="maxPrice" aria-label="Giá thuê tối đa" value={draft.maxPrice} onChange={e => set('maxPrice', e.target.value)}>{priceOptions.map(([v, label]) => <option value={v} key={v}>{label}</option>)}</select></label><Button type="submit" variant="primary" className="search-submit" disabled={searching || saving || loading} icon="search">{searching || loading ? 'Đang tìm…' : 'Tìm phòng'}</Button><Button className="filter-toggle" icon="sliders-horizontal" onClick={() => setExpanded(!advancedOpen)} aria-expanded={advancedOpen} aria-controls="advanced-filters"><span>Bộ lọc{filterCount > 0 && ` (${filterCount})`}</span></Button></div><div className="advanced-filters" id="advanced-filters" hidden={!advancedOpen}><Field label="Diện tích tối thiểu (m²)"><input name="minArea" type="number" min="0" step="0.01" max="99999999.99" value={draft.minArea} onChange={e => set('minArea', e.target.value)} placeholder="Ví dụ: 20" /></Field><Field label="Tiện ích"><select name="amenity" value={draft.amenity} onChange={e => set('amenity', e.target.value)}><option value="">Tất cả tiện ích</option>{amenityOptions.map(a => <option key={a}>{a}</option>)}</select></Field><Field label="Trong bán kính"><select name="distance" value={draft.distance} onChange={e => set('distance', e.target.value)}><option value="">Không giới hạn</option>{distanceOptions.map(v => <option key={v} value={v}>{v} km</option>)}</select></Field><Button variant="text-button" onClick={reset}>Xóa bộ lọc</Button></div><div className="save-search-actions"><Button onClick={saveSearch} disabled={searching || saving || loading}>{saving ? 'Đang lưu…' : 'Lưu tìm kiếm'}</Button>{filters.useSavedSearch && <span role="status">Đang dùng tìm kiếm đã lưu</span>}{draft.distance && draft.lat && <span>Trong bán kính quanh vị trí đã lưu</span>}</div></form>{searchError && <p className="form-error" role="alert">{searchError}</p>}<div className="area-suggestions"><span>Khám phá khu vực</span>{['all', ...regions].map(a => <button key={a} type="button" className={`area-chip ${filters.area === a ? 'active' : ''}`} aria-pressed={filters.area === a} onClick={() => { set('area', a); search({ ...draft, area: a }); }}>{a === 'all' ? 'Tất cả' : regionLabel(a)}{a === filters.area && <Icon name="check" />}</button>)}</div></section>{session && role === 'tenant' && (
    <section className="flat-surface padded room-search-profile" aria-label="Hồ sơ tìm trọ">
      <div>
        <h2>Hồ sơ tìm trọ</h2>
        <p className="muted">{filters.useProfile ? 'Đang tìm theo hồ sơ của bạn.' : 'Lưu nhu cầu để tìm phòng phù hợp trên các thiết bị.'}</p>
      </div>
      {profileError ? <Button disabled={loading} onClick={() => reload()}>Tải lại hồ sơ</Button> : <div className="room-search-profile-actions">
        <Button disabled={loading || searching} onClick={() => openDialog('room-search-profile', { onApply: applyProfile })}>
          {data.roomSearchProfile ? 'Sửa hồ sơ tìm trọ' : 'Tạo hồ sơ tìm trọ'}
        </Button>
        {data.roomSearchProfile && <Button variant="primary" disabled={loading || searching} onClick={applyProfile}>Tìm theo hồ sơ</Button>}
      </div>}
    </section>
  )}<QuickActions ids={['viewings', 'roommates', 'invoices', 'contracts']} />
    <section className="paged-results room-results" aria-labelledby="rooms-title" ref={resultsRef}>
      <div className="section-bar rooms-section-bar"><div><div className="section-title-line"><h2 id="rooms-title">Phòng hợp với bạn</h2><span className="result-count">{total}</span></div>{data.pagination?.method === 'keyword-fallback' && <p className="section-description">Đang hiển thị kết quả theo từ khóa.</p>}{(filters.useProfile || filters.useSavedSearch) && visible.length > 0 && data.pagination?.method === 'filters-only' && <p className="section-description">Đang hiển thị phòng theo bộ lọc đã lưu.</p>}</div><label className="sort-label"><span>Sắp xếp:</span><select value={sort} onChange={e => search(filters, e.target.value)} aria-label="Sắp xếp phòng">{[['recommended', 'Phù hợp nhất'], ['price-asc', 'Giá thấp đến cao'], ['price-desc', 'Giá cao đến thấp'], ['area', 'Diện tích lớn nhất']].map(([v, label]) => <option key={v} value={v}>{label}</option>)}</select></label></div>
      {visible.length ? <div className="property-grid">{visible.map(r => <RoomCard key={r.postId} listing={r} />)}</div> : <div className="flat-surface"><Empty title="Chưa tìm thấy căn phòng phù hợp" action={<Button icon="rotate-ccw" onClick={reset}>Xóa bộ lọc</Button>}>Thử thay đổi khu vực hoặc ngân sách để khám phá thêm nhé.</Empty></div>}
      <TablePagination resultsRef={resultsRef} resource="phòng" unit="phòng" busy={searching || saving} />
    </section>
    <section className="roommate-banner"><span className="banner-icon"><Icon name="users" /></span><div><span className="eyebrow">Cùng nhà, cùng gu</span><h2>Ở hợp gu, sống hợp ý.</h2><p>Tìm một người bạn cùng chia sẻ không gian và những điều nhỏ mỗi ngày.</p></div><Button variant="primary" onClick={() => navigate('roommates')}>Tìm bạn cùng nhà <Icon name="arrow-right" /></Button><span className="banner-flower" aria-hidden="true">✳</span></section></>;
}

import { useEffect, useRef, useState } from 'react';
import { ListSearch, PagedTable, Pagination, TablePagination } from '../components/ListControls';
import { postText } from '../../../shared/api/post-content.ts';
import '../styles/templates.css';
import { useApp } from '../context/AppContext';
import PostGallery from '../components/PostGallery';
import { PostContent } from '../components/PostContent';
import { asset, dateLabel, money, normalize } from '../data/selectors';
import { Avatar, Badge, Button, Empty, PageHeader, Section, Table, Tabs } from '../components/ui';

function VerificationTable({ title, resource, rows, columns, filter }) {
  const resultsRef = useRef(null);
  const [pageSize, setSize] = useState(20);
  const [selected, setPage] = useState(1);
  const totalPages = Math.ceil(rows.length / pageSize);
  const page = Math.min(selected, Math.max(1, totalPages));
  useEffect(() => setPage(1), [filter]);
  useEffect(() => { if (selected !== page) setPage(page); }, [selected, page]);

  return <div className="paged-results" ref={resultsRef}>
    <Section title={title}>
      <div className="results-table">
        <Table rows={rows.slice((page - 1) * pageSize, page * pageSize)} columns={columns} empty="Không có hồ sơ phù hợp" />
        <Pagination resultsRef={resultsRef} resource={resource} unit="hồ sơ"
          pagination={{ page, pageSize, totalPages, totalItems: rows.length }}
          onChange={(next, size) => { setPage(next); setSize(size); }} />
      </div>
    </Section>
  </div>;
}

export function Verifications() {
  const { data, person, house, openDialog } = useApp();
  const [tab, setTab] = useState('PENDING');
  const [query, search] = useState('');
  const matches = (v, text) => (tab === 'all' || v.status === tab) && normalize(text).includes(normalize(query));
  const people = data.verifications
    .filter(v => matches(v, `${person(v.userId).name} #${v.userId} ${v.type}`))
    .sort((a, b) => (b.date || '').localeCompare(a.date || '') || b.id.localeCompare(a.id, 'vi', { numeric: true }));
  const houses = data.houseVerifications.filter(v => matches(v,
    `${house(v.houseId)?.name || ''} #${v.houseId} ${person(v.applicantId).name} #${v.applicantId}`));
  const filter = tab + ':' + query;
  return <>
    <PageHeader title="Xác minh hồ sơ" description="Cẩn trọng từng hồ sơ, xây dựng cộng đồng đáng tin cậy." />
    <div className="results-toolbar">
      <Tabs value={tab} onChange={setTab} items={[['PENDING', 'Chờ xét duyệt'], ['APPROVED', 'Đã duyệt'], ['REJECTED', 'Cần bổ sung'], ['all', 'Tất cả']]} />
      <ListSearch label="Tìm người nộp, loại hồ sơ hoặc nhà trọ" primary clearable onSearch={search} />
    </div>
    <VerificationTable title="Danh tính người dùng" resource="hồ sơ người dùng" rows={people} filter={filter} columns={[
      { label: 'Người gửi', render: v => <div className="room-row"><Avatar id={v.userId} /><strong>{person(v.userId).name}</strong></div> },
      { label: 'Loại hồ sơ', key: 'type' },
      { label: 'Ngày gửi', render: v => dateLabel(v.date) },
      { label: 'Trạng thái', render: v => <Badge status={v.status} /> },
      { actions: true, render: v => <Button variant="small" onClick={() => openDialog('verification', { id: v.id, kind: 'identity' })}>Xem hồ sơ</Button> },
    ]} />
    <VerificationTable title="Quyền cho thuê từng nhà trọ" resource="hồ sơ nhà trọ" rows={houses} filter={filter} columns={[
      { label: 'Nhà trọ', render: v => <><strong>{house(v.houseId)?.name || `Nhà #${v.houseId}`}</strong><span className="cell-sub">{house(v.houseId)?.address}</span></> },
      { label: 'Người nộp', render: v => person(v.applicantId).name },
      { label: 'Căn cứ', render: v => ({ OWNER: 'Chủ sở hữu', AUTHORIZED: 'Được ủy quyền', SUBLESSOR: 'Cho thuê lại' })[v.rightType] || 'Chủ sở hữu' },
      { label: 'Trạng thái', render: v => <Badge status={v.status} /> },
      { actions: true, render: v => <Button variant="small" onClick={() => openDialog('verification', { id: v.id, kind: 'house' })}>Xem hồ sơ</Button> },
    ]} />
  </>;
}

export function Moderation() {
  const { data, route, room, house, navigate, openDialog, setListQuery } = useApp();
  const filters = <Tabs value={route.listQuery.status || 'all'}
    onChange={value => setListQuery({ status: value === 'all' ? '' : value })}
    items={[['PENDING_REVIEW', 'Chờ duyệt'], ['APPROVED', 'Đã duyệt'], ['REJECTED', 'Từ chối'], ['HIDDEN', 'Đã ẩn'], ['all', 'Tất cả']]} />;
  return <>
    <PageHeader title="Kiểm duyệt tin đăng" description="Để mọi thông tin đến với người thuê đều rõ ràng và phù hợp." />
    <PagedTable resource="tin đăng" unit="tin" searchLabel="Tìm tiêu đề, nội dung hoặc mã phòng" filters={filters}>
      <Table rows={data.posts} empty="Không có tin đăng phù hợp" columns={[
        { label: 'Tin đăng', render: p => <div className="room-row"><img src={asset(p.photo)} alt="" /><div><strong>{p.title}</strong>
          <span className="cell-sub">{room(p.roomId)?.code} · {house(room(p.roomId)?.houseId)?.name}</span></div></div> },
        { label: 'Giá thuê', render: p => money(room(p.roomId)?.price) },
        { label: 'Trạng thái', render: p => <Badge status={p.status} /> },
        { actions: true, render: p => <div className="table-actions">
          <Button variant="small" onClick={() => navigate('detail', p.id)}>Xem tin</Button>
          {p.status === 'PENDING_REVIEW' && <>
            <Button variant="small primary" onClick={() => openDialog('decision', { collection: 'posts', id: p.id, status: 'APPROVED', title: 'Duyệt tin đăng' })}>Duyệt</Button>
            <Button variant="small" onClick={() => openDialog('decision', { collection: 'posts', id: p.id, status: 'REJECTED', title: 'Từ chối tin đăng', reason: true })}>Từ chối</Button>
          </>}
          {p.status === 'APPROVED' && <Button variant="small" onClick={() => openDialog('decision', { collection: 'posts', id: p.id, status: 'HIDDEN', title: 'Ẩn tin đăng', reason: true })}>Ẩn tin</Button>}
          {p.status === 'HIDDEN' && <Button variant="small" onClick={() => openDialog('decision', { collection: 'posts', id: p.id, status: 'APPROVED', title: 'Khôi phục tin đăng' })}>Khôi phục</Button>}
        </div> },
      ]} />
    </PagedTable>
  </>;
}

export function PostReviewDetail() {
  const { data, route, room, house, navigate, openDialog } = useApp();
  const post = data.posts.find(item => item.id === route.id);
  if (!post) return <Empty title="Không tìm thấy tin đăng" action={<Button onClick={() => navigate('moderation')}>Quay lại danh sách duyệt</Button>}>Tin đăng có thể đã bị gỡ hoặc không còn khả dụng.</Empty>;

  const linkedRoom = room(post.roomId);
  const linkedHouse = linkedRoom ? house(linkedRoom.houseId) : null;
  const decide = (status, title, reason = false) => openDialog('decision', { collection: 'posts', id: post.id, status, title, reason });

  return <>
    <PageHeader title="Chi tiết tin đăng" description="Nội dung gửi duyệt và thông tin căn phòng được liên kết.">
      <Button icon="arrow-left" onClick={() => navigate('moderation')}>Danh sách duyệt</Button>
      {post.status === 'PENDING_REVIEW' && <>
        <Button variant="primary" onClick={() => decide('APPROVED', 'Duyệt tin đăng')}>Duyệt tin</Button>
        <Button onClick={() => decide('REJECTED', 'Từ chối tin đăng', true)}>Từ chối</Button>
      </>}
      {post.status === 'APPROVED' && <Button onClick={() => decide('HIDDEN', 'Ẩn tin đăng', true)}>Ẩn tin</Button>}
      {post.status === 'HIDDEN' && <Button onClick={() => decide('APPROVED', 'Khôi phục tin đăng')}>Khôi phục tin</Button>}
    </PageHeader>
    <div className="detail-layout post-review-layout">
      <div>
        <PostGallery key={post.id} post={post} />
        <Section title="Nội dung tin đăng">
          <div className="flat-surface padded">
            <h2>{post.title || 'Chưa có tiêu đề'}</h2>
            <PostContent content={post.description || 'Tin đăng chưa có phần mô tả.'} />
            {Array.isArray(post.amenities) && post.amenities.length > 0 && <div className="amenity-list">{post.amenities.map((amenity, index) => <span key={`${amenity}-${index}`}>{amenity}</span>)}</div>}
          </div>
        </Section>
        <Section title="Thông tin phòng được liên kết">
          <div className="flat-surface padded">
            <div className="detail-info">
              <div><span className="muted tiny">Phòng</span><strong>{linkedRoom?.code || `#${post.roomId}`}</strong></div>
              <div><span className="muted tiny">Giá thuê</span><strong>{linkedRoom ? money(linkedRoom.price) : 'Chưa có dữ liệu'}</strong></div>
              <div><span className="muted tiny">Diện tích</span><strong>{linkedRoom ? `${linkedRoom.area} m²` : 'Chưa có dữ liệu'}</strong></div>
            </div>
            <p className="muted tiny">{linkedHouse?.name || 'Chưa có thông tin nhà trọ'}{linkedHouse?.address ? ` · ${linkedHouse.address}` : ''}</p>
          </div>
        </Section>
      </div>
      <aside className="detail-sidebar">
        <Section title="Trạng thái kiểm duyệt">
          <div className="flat-surface padded stack">
            <Badge status={post.status} />
            <div className="list-row"><span>Mã tin đăng</span><strong>#{post.id}</strong></div>
            <div className="list-row"><span>Ngày gửi</span><strong>{post.createdAt ? dateLabel(post.createdAt) : 'Chưa có dữ liệu'}</strong></div>
          </div>
        </Section>
      </aside>
    </div>
  </>;
}

export function Templates() {
  const { data, patch, isPending, openDialog } = useApp();
  const resultsRef = useRef(null);
  return <div className="templates-page">
    <PageHeader title="Mẫu hợp đồng" description="Thống nhất thỏa thuận, rõ ràng quyền lợi của mỗi bên.">
      <Button variant="primary" icon="plus" onClick={() => openDialog('template')}>Thêm mẫu hợp đồng</Button>
    </PageHeader>
    <div className="template-results" ref={resultsRef}>
      <ListSearch label="Tìm mẫu hợp đồng" placeholder="Tìm theo tên, nội dung mẫu…" primary clearable />
      <Table rows={data.templates} empty="Không tìm thấy mẫu hợp đồng" columns={[
        { label: 'Tên mẫu', render: t => <strong>{t.name}</strong> },
        { label: 'Phiên bản', render: t => `v${t.version}` },
        { label: 'Nội dung', render: t => <span className="template-excerpt">{postText(t.content)}</span> },
        { label: 'Trạng thái', render: t => <Badge tone={t.active ? 'green' : 'gray'}>
          {t.active ? 'Đang sử dụng' : 'Ngừng sử dụng'}
        </Badge> },
        { actions: true, render: t => <div className="table-actions">
          <Button variant="small" onClick={() => openDialog('template', { id: t.id })}>Xem / sửa</Button>
          <Button variant="small" disabled={isPending('templates:' + t.id)} onClick={() => patch('templates', t.id, { active: !t.active })}>
            {t.active ? 'Ngừng dùng' : 'Bật'}
          </Button>
        </div> },
      ]} />
      <TablePagination resultsRef={resultsRef} resource="mẫu hợp đồng" unit="mẫu" />
    </div>
  </div>;
}
export function Reports() {
  const { data, route, person, openDialog, setListQuery } = useApp();
  const filters = <Tabs value={route.listQuery.status || 'all'}
    onChange={value => setListQuery({ status: value === 'all' ? '' : value })}
    items={[['all', 'Tất cả'], ['PENDING', 'Chờ xử lý'], ['RESOLVED', 'Đã xử lý']]} />;
  return <>
    <PageHeader title="Báo cáo & tranh chấp" description="Lắng nghe cộng đồng và xử lý những điều cần làm rõ." />
    <PagedTable resource="báo cáo" unit="báo cáo" searchLabel="Tìm nội dung báo cáo" filters={filters}>
      <Table rows={data.reports} empty="Không có báo cáo phù hợp" columns={[
        { label: 'Đối tượng', key: 'target' },
        { label: 'Người gửi', render: r => person(r.from).name },
        { label: 'Nội dung', render: r => <>{r.reason}{r.resolution && <span className="cell-sub">Kết luận: {r.resolution}</span>}</> },
        { label: 'Ngày gửi', render: r => dateLabel(r.date) },
        { label: 'Trạng thái', render: r => <Badge status={r.status} /> },
        { actions: true, render: r => ['PENDING', 'INVESTIGATING'].includes(r.status) && <Button variant="small primary" onClick={() => openDialog('resolve-report', { id: r.id })}>Xử lý</Button> },
      ]} />
    </PagedTable>
  </>;
}

export function Users() {
  const { data, me, openDialog } = useApp();
  return <>
    <PageHeader title="Người dùng" description="Quản lý thành viên và giữ gìn cộng đồng trọDay an toàn." />
    <PagedTable resource="người dùng" unit="người" searchLabel="Tìm tên, email hoặc số điện thoại">
      <Table rows={data.users} empty="Không tìm thấy người dùng" columns={[
        { label: 'Thành viên', render: p => <div className="room-row"><Avatar id={p.id} /><strong>{p.name}</strong></div> },
        { label: 'Vai trò', render: p => ({ ADMIN: 'Quản trị', LANDLORD: 'Chủ trọ', TENANT: 'Người thuê' })[p.role] },
        { label: 'Trạng thái', render: p => <Badge tone={data.lockedUsers.includes(p.id) ? 'red' : 'green'}>{data.lockedUsers.includes(p.id) ? 'Đã khóa' : 'Hoạt động'}</Badge> },
        { actions: true, render: p => p.id !== me && <Button variant="small" onClick={() => openDialog('user-lock', { id: p.id })}>{data.lockedUsers.includes(p.id) ? 'Mở khóa' : 'Khóa tài khoản'}</Button> },
      ]} />
    </PagedTable>
  </>;
}

export function Audit() {
  const { data, person } = useApp();
  return <>
    <PageHeader title="Nhật ký quản trị" description="Lịch sử hoạt động được ghi lại để dễ dàng đối chiếu." />
    <PagedTable resource="hoạt động" unit="dòng" searchLabel="Tìm thao tác hoặc ghi chú">
      <Table rows={data.audit} empty="Không tìm thấy hoạt động" columns={[
        { label: 'Thời gian', render: a => dateLabel(a.date) },
        { label: 'Người thực hiện', render: a => person(a.actorId).name },
        { label: 'Thao tác', render: a => <Badge tone="green">{a.action}</Badge> },
        { label: 'Đối tượng', key: 'target' },
        { label: 'Lý do / ghi chú', key: 'reason' },
      ]} />
    </PagedTable>
  </>;
}

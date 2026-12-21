import { SearchChoice } from './SearchChoice';

export default function ListingRoomPicker({ houses, house, room, onHouse, onRoom }) {
  return <>
    <div className="form-grid">
      <SearchChoice label="Nhà trọ" placeholder="Tìm theo tên hoặc địa chỉ" choices={houses}
        selected={house} onSelect={onHouse} disabled={!houses.length} />
      <SearchChoice key={house?.id} label="Phòng" placeholder={house ? 'Tìm theo mã phòng' : 'Chọn nhà trọ trước'}
        choices={house?.rooms ?? []} selected={room} onSelect={onRoom} disabled={!house?.rooms.length} />
    </div>
    {!houses.length && <p role="status">Bạn chưa có nhà trọ. Hãy thêm nhà trọ trước khi đăng tin.</p>}
    {house && !house.rooms.length && <p role="status">Nhà trọ này chưa có phòng. Hãy chọn nhà khác hoặc thêm phòng.</p>}
  </>;
}

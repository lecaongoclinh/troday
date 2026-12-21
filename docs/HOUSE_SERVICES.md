# Dịch vụ quản lý theo từng nhà

Mỗi nhà tự khai báo dịch vụ, đơn vị tính, giá và cách tính. Mỗi phòng chọn một phần hoặc toàn bộ dịch vụ thuộc nhà đó. Không quản lý danh mục dịch vụ mẫu toàn hệ thống.

| Bảng | Vai trò |
|---|---|
| `house_services` | Danh sách dịch vụ của nhà: `house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`, `is_active`. |
| `room_services` | Dịch vụ áp dụng cho phòng: `room_id`, `house_id`, `house_service_id`, `unit_price_override`, `calculation_method_override`, `is_active`. |

Tên dịch vụ duy nhất trong một nhà; hai nhà có thể dùng cùng tên với đơn vị, giá và cách tính khác nhau. Tên dài tối đa 100 ký tự, đơn vị tối đa 30 ký tự, bắt buộc có nội dung. Backend kiểm tra trước khi ghi; UNIQUE theo `(house_id,name)` xử lý trùng tên kể cả khi ghi đồng thời.

`UNIQUE(room_id,house_service_id)` ngăn gán trùng dịch vụ cho cùng phòng. Hai FK ghép `(room_id,house_id)` và `(house_service_id,house_id)` bảo đảm phòng và dịch vụ cùng nhà; backend cũng kiểm tra quyền chủ nhà và quan hệ này.

## Cách áp dụng và tính phí

- Thêm dịch vụ vào nhà rồi chọn những phòng áp dụng. Không tự gán cho tất cả phòng.
- Giá/cách tính ghi đè bằng NULL: kế thừa cấu hình hiện tại của nhà. Giá ghi đè 0 là giá riêng bằng 0.
- `METERED`: tính theo chỉ số tiêu thụ; `PER_PERSON`: theo số người; `PER_ROOM`: theo phòng.
- Bảng giá đề xuất chỉ gồm dịch vụ đang bật ở cả nhà và phòng. Tắt dịch vụ sau khi ký vẫn giữ điều khoản của hợp đồng đang áp dụng.

## Giá theo hợp đồng

Hóa đơn lấy tiền phòng từ `contract_revisions.rent_amount`. Tên dịch vụ, đơn vị, cách tính và đơn giá lấy từ `contract_revisions.service_terms_snapshot` của cùng phiên bản. Hóa đơn lưu `contract_revision_id` và các dòng tiền đã chốt.

- Khi lập hợp đồng từ lịch xem, trigger lưu các dịch vụ của phòng trong giao dịch tạo phiên bản. Khi người thuê yêu cầu sửa, bản nháp kế thừa bảng giá đó.
- Khi nhập hợp đồng giấy, gửi `serviceTerms` theo bản đã ký. Mỗi phần tử có `roomServiceId`, `houseServiceId`, `name`, `unit`, `calculationMethod`, `unitPrice`. Gửi `[]` nếu không có dịch vụ.
- Khi duyệt gia hạn, chủ trọ gửi giá niêm yết của phòng và bảng giá dịch vụ đang áp dụng cho phòng. Hệ thống giữ nguyên tiền cọc. Người thuê xác nhận đúng phương án đã gửi. Sau khi áp dụng, giá mới có hiệu lực từ ngày kế tiếp ngày kết thúc cũ (`priceFrom`). Khi chuyển phòng, hợp đồng mới lấy giá đã xác nhận cho phòng đích.
- Kỳ thu dùng phiên bản đã áp dụng trong tháng. Phí theo đồng hồ bằng lượng tiêu thụ nhân đơn giá. Chỉ số đầu có thể kế thừa từ hóa đơn đã phát hành của tháng liền trước. Phí theo người dùng số người ở tại lúc lập hóa đơn. Mỗi dịch vụ theo phòng tính một lần.
- Nếu tháng giao nhau có hai bảng giá khác nhau, API trả 409 để tránh thu cả tháng theo một giá. Mô hình hiện tại chỉ cho một hóa đơn còn hiệu lực mỗi hợp đồng mỗi tháng và một dòng cho mỗi dịch vụ. Chưa hỗ trợ tách chỉ số tại ngày đổi giá.

### Nâng cấp dữ liệu

Trên MySQL 8.0.29 trở lên, chạy [V008](../database/migrations/V008__contract_service_terms.sql) sau khi đã có view `active_room_services`. Trên bản MySQL 8 cũ hơn, bỏ `IF NOT EXISTS` khi tạo trigger lần đầu. Không chạy lại schema khởi tạo trên dữ liệu đang dùng.

Migration chỉ bổ sung dữ liệu cho ba hợp đồng mẫu có điều khoản khớp với hóa đơn đã phát hành và bản gia hạn giữ nguyên nội dung đó. Các bản còn thiếu được liệt kê sau migration. Đối chiếu từng phiên bản với bản ký trước khi bổ sung. Giá bằng 0 là hợp lệ. Giá trị `NULL` nghĩa là chưa biết các dịch vụ đã ký và sẽ chặn tính tiền. Với bản đang chờ xác nhận, người thuê có thể gửi góp ý để chủ trọ gửi lại bản có bảng giá.

## API

| Method | Đường dẫn | Chức năng |
|---|---|---|
| GET | `/api/v1/houses/{houseId}/services` | Xem dịch vụ của nhà. |
| POST | `/api/v1/houses/{houseId}/services` | Tạo dịch vụ trực tiếp trong nhà. |
| PATCH | `/api/v1/houses/{houseId}/services/{houseServiceId}` | Đổi tên, đơn vị, giá, cách tính hoặc bật/tắt. |
| GET | `/api/v1/rooms/{roomId}/service-settings` | Xem dịch vụ đã gán cho phòng. |
| PUT | `/api/v1/rooms/{roomId}/service-settings/{houseServiceId}` | Gán, bật/tắt hoặc ghi đè cấu hình ở phòng. |

Ví dụ tạo dịch vụ tại nhà:

```json
{
  "name": "Điện",
  "unit": "kWh",
  "unitPrice": 3500,
  "calculationMethod": "METERED",
  "active": true
}
```

Sau đó gán dịch vụ được trả về cho phòng bằng PUT với `{"active":true}`. Gửi thêm `unitPriceOverride` nếu phòng có giá riêng; gửi NULL để dùng lại giá nhà.

## Nâng cấp database

Database hiện có chạy V006 sau V005, khi đã tạm dừng luồng ghi. V006 bỏ bảng `rental_services`, cột `catalog_service_id`, FK và index của danh mục chung; giữ nguyên toàn bộ bản ghi dịch vụ nhà, cấu hình phòng và hóa đơn. Migration chạy lại được. Database tạo mới dùng schema/seed hiện tại có 49 bảng.

API-137/138/139 đã gỡ và trả 404. ID của các API còn lại được giữ nguyên. Không chạy lại V004 sau khi đã áp dụng V005/V006.

Đã kiểm tra ngày 13/12/2026: 119 test Java, 39 test API/database cho mỗi database tạo mới/nâng cấp, build web và các test dùng chung/mobile đều đạt. V006 chạy hai lần; cấu hình dịch vụ nhà/phòng và hóa đơn được đối chiếu không đổi. Typecheck mobile vẫn vướng dependency `@react-native-community/datetimepicker` và `expo-location` chưa có trong workspace.

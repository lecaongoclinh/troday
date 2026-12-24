-- Trọday | Dữ liệu khởi tạo cho MySQL 8
-- Nạp trên cơ sở dữ liệu local/test mới, sau BE/schema.sql hoặc BE/schema_v2.sql (chọn một).
-- Xem BE/README.md để biết cách nạp, nguồn dữ liệu và phạm vi dữ liệu tự sinh.
-- Tài khoản dùng miền .example, mật khẩu kiểm thử 123456. Chạy một lần, tránh mysql --force.
-- 60 tin gốc từ bản crawl, An Nhiên và bốn nhà bổ sung là dữ liệu mô phỏng. Chủ trọ, người thuê và giao dịch là hư cấu.
-- Hồ sơ ở ghép tham chiếu 36 dòng của cive202/Lifestyle_Preferences_Dataset (roommate_dataset.csv).
-- Khi nạp, các mốc tương đối được tính theo ngày Việt Nam. Giữ nguyên khóa ngoại và trigger.

SET NAMES utf8mb4;
SET @seed_old_mode = @@SESSION.sql_mode, @seed_old_time_zone = @@SESSION.time_zone;
SET SESSION sql_mode = CONCAT_WS(',', NULLIF(@@SESSION.sql_mode, ''), 'NO_BACKSLASH_ESCAPES');
SET time_zone = '+00:00';
SET @seed_now = UTC_TIMESTAMP(6), @seed_today = DATE(UTC_TIMESTAMP() + INTERVAL 7 HOUR);
SET @seed_password_hash = SHA2('123456', 256);
START TRANSACTION;

-- Tài khoản, vai trò và hồ sơ cá nhân.
INSERT INTO `users` (`email`, `password_hash`, `full_name`, `role`, `status`) VALUES
  ('admin@troday.example', @seed_password_hash, 'Nguyễn Thị Diệu Hương', 'ADMIN', 'ACTIVE');
SET @seed_admin = LAST_INSERT_ID();
INSERT INTO `admins` (`id`) VALUES
  (@seed_admin);
INSERT INTO `personal_profiles` (`user_id`, `gender`, `occupation`, `bio`) VALUES
  (@seed_admin, 'FEMALE', 'Chuyên viên vận hành nền tảng', 'Xử lý hồ sơ xác minh, duyệt tin đăng và theo dõi phản ánh của người thuê.');
INSERT INTO `users` (`email`, `password_hash`, `full_name`, `role`, `status`) VALUES
  ('landlord01@troday.example', @seed_password_hash, 'Nguyễn Văn Tấn', 'LANDLORD', 'ACTIVE');
SET @seed_owner1 = LAST_INSERT_ID();
INSERT INTO `landlords` (`id`) VALUES
  (@seed_owner1);
INSERT INTO `personal_profiles` (`user_id`, `gender`, `occupation`, `bio`) VALUES
  (@seed_owner1, 'MALE', 'Quản lý nhà trọ', 'Phụ trách lịch xem phòng và bàn giao chìa khóa tại các nhà cho thuê ở TP. Hồ Chí Minh.');
INSERT INTO `users` (`email`, `password_hash`, `full_name`, `role`, `status`) VALUES
  ('landlord02@troday.example', @seed_password_hash, 'Trần Thị Thu Hạnh', 'LANDLORD', 'ACTIVE');
SET @seed_owner2 = LAST_INSERT_ID();
INSERT INTO `landlords` (`id`) VALUES
  (@seed_owner2);
INSERT INTO `personal_profiles` (`user_id`, `gender`, `occupation`, `bio`) VALUES
  (@seed_owner2, 'FEMALE', 'Quản lý cho thuê', 'Trao đổi trước về tiền cọc, chỗ gửi xe và quy định sử dụng bếp với người thuê.');
INSERT INTO `users` (`email`, `password_hash`, `full_name`, `role`, `status`) VALUES
  ('landlord03@troday.example', @seed_password_hash, 'Phạm Đức Thịnh', 'LANDLORD', 'ACTIVE');
SET @seed_owner3 = LAST_INSERT_ID();
INSERT INTO `landlords` (`id`) VALUES
  (@seed_owner3);
INSERT INTO `personal_profiles` (`user_id`, `gender`, `occupation`, `bio`) VALUES
  (@seed_owner3, 'MALE', 'Chủ nhà cho thuê', 'Quản lý phòng cho thuê tại Hà Nội. Chốt chỉ số điện nước vào cuối tháng.');
INSERT INTO `users` (`email`, `password_hash`, `full_name`, `role`, `status`) VALUES
  ('landlord04@troday.example', @seed_password_hash, 'Đỗ Ngọc Hòa', 'LANDLORD', 'ACTIVE');
SET @seed_owner4 = LAST_INSERT_ID();
INSERT INTO `landlords` (`id`) VALUES
  (@seed_owner4);
INSERT INTO `personal_profiles` (`user_id`, `gender`, `occupation`, `bio`) VALUES
  (@seed_owner4, 'FEMALE', 'Quản lý nhà trọ', 'Sắp xếp lịch xem ở các nhà tại Hà Nội và tiếp nhận yêu cầu sửa chữa của người thuê.');
INSERT INTO `users` (`email`, `password_hash`, `full_name`, `role`, `status`) VALUES
  ('landlord05@troday.example', @seed_password_hash, 'Lê Thanh Bình', 'LANDLORD', 'ACTIVE');
SET @seed_owner5 = LAST_INSERT_ID();
INSERT INTO `landlords` (`id`) VALUES
  (@seed_owner5);
INSERT INTO `personal_profiles` (`user_id`, `gender`, `occupation`, `bio`) VALUES
  (@seed_owner5, 'MALE', 'Chủ nhà cho thuê', 'Quản lý phòng ở khu Đà Nẵng, phụ trách bàn giao và theo dõi chi phí dịch vụ.');
INSERT INTO `users` (`email`, `password_hash`, `full_name`, `role`, `status`) VALUES
  ('landlord06@troday.example', @seed_password_hash, 'Võ Thị Kim Oanh', 'LANDLORD', 'ACTIVE');
SET @seed_owner6 = LAST_INSERT_ID();
INSERT INTO `landlords` (`id`) VALUES
  (@seed_owner6);
INSERT INTO `personal_profiles` (`user_id`, `gender`, `occupation`, `bio`) VALUES
  (@seed_owner6, 'FEMALE', 'Quản lý nhà trọ', 'Phụ trách lịch xem nhà ở Đà Nẵng, có thể hẹn vào cuối buổi chiều hoặc cuối tuần.');
INSERT INTO `users` (`email`, `password_hash`, `full_name`, `role`, `status`) VALUES
  ('tenant01@troday.example', @seed_password_hash, 'Nguyễn Minh An', 'TENANT', 'ACTIVE');
SET @seed_tenant1 = LAST_INSERT_ID();
INSERT INTO `tenants` (`id`) VALUES
  (@seed_tenant1);
INSERT INTO `personal_profiles` (`user_id`, `gender`, `occupation`, `bio`) VALUES
  (@seed_tenant1, 'MALE', 'Thực tập sinh', 'Mình đi làm gần đường Thành Thái và muốn chia tiền phòng với một người. Cuối tuần mình thường về thăm gia đình.');
INSERT INTO `users` (`email`, `password_hash`, `full_name`, `role`, `status`) VALUES
  ('tenant02@troday.example', @seed_password_hash, 'Trần Ngọc Mai', 'TENANT', 'ACTIVE');
SET @seed_tenant2 = LAST_INSERT_ID();
INSERT INTO `tenants` (`id`) VALUES
  (@seed_tenant2);
INSERT INTO `personal_profiles` (`user_id`, `gender`, `occupation`, `bio`) VALUES
  (@seed_tenant2, 'FEMALE', 'Thực tập sinh', 'Mình đi xe buýt qua Lý Thường Kiệt, ưu tiên phòng có cửa sổ và chỗ để phơi đồ.');
INSERT INTO `users` (`email`, `password_hash`, `full_name`, `role`, `status`) VALUES
  ('tenant03@troday.example', @seed_password_hash, 'Lê Hoàng Nam', 'TENANT', 'ACTIVE');
SET @seed_tenant3 = LAST_INSERT_ID();
INSERT INTO `tenants` (`id`) VALUES
  (@seed_tenant3);
INSERT INTO `personal_profiles` (`user_id`, `gender`, `occupation`, `bio`) VALUES
  (@seed_tenant3, 'MALE', 'Sinh viên', 'Cần chỗ đặt bàn làm việc nhỏ. Mình có thể mang theo nồi cơm điện và chia lịch dọn nhà.');
INSERT INTO `users` (`email`, `password_hash`, `full_name`, `role`, `status`) VALUES
  ('tenant04@troday.example', @seed_password_hash, 'Phạm Thu Hà', 'TENANT', 'ACTIVE');
SET @seed_tenant4 = LAST_INSERT_ID();
INSERT INTO `tenants` (`id`) VALUES
  (@seed_tenant4);
INSERT INTO `personal_profiles` (`user_id`, `gender`, `occupation`, `bio`) VALUES
  (@seed_tenant4, 'FEMALE', 'Người mới tốt nghiệp', 'Mình đang tìm bạn ghép phòng gần Lương Thế Vinh. Ưu tiên lối về sáng đèn và có chỗ gửi xe máy.');
INSERT INTO `users` (`email`, `password_hash`, `full_name`, `role`, `status`) VALUES
  ('tenant05@troday.example', @seed_password_hash, 'Đặng Quốc Huy', 'TENANT', 'ACTIVE');
SET @seed_tenant5 = LAST_INSERT_ID();
INSERT INTO `tenants` (`id`) VALUES
  (@seed_tenant5);
INSERT INTO `personal_profiles` (`user_id`, `gender`, `occupation`, `bio`) VALUES
  (@seed_tenant5, 'MALE', 'Người mới tốt nghiệp', 'Mình di chuyển bằng xe máy, cần chỗ gần tuyến Tân Kỳ Tân Quý. Tiền điện nước có đồng hồ riêng thì dễ chia.');
INSERT INTO `users` (`email`, `password_hash`, `full_name`, `role`, `status`) VALUES
  ('tenant06@troday.example', @seed_password_hash, 'Vũ Bảo Ngọc', 'TENANT', 'ACTIVE');
SET @seed_tenant6 = LAST_INSERT_ID();
INSERT INTO `tenants` (`id`) VALUES
  (@seed_tenant6);
INSERT INTO `personal_profiles` (`user_id`, `gender`, `occupation`, `bio`) VALUES
  (@seed_tenant6, 'FEMALE', 'Thực tập sinh', 'Mình cần góc bếp để chuẩn bị cơm mang đi. Nếu hợp có thể xem phòng vào sáng cuối tuần.');
INSERT INTO `users` (`email`, `password_hash`, `full_name`, `role`, `status`) VALUES
  ('tenant07@troday.example', @seed_password_hash, 'Đỗ Gia Bảo', 'TENANT', 'ACTIVE');
SET @seed_tenant7 = LAST_INSERT_ID();
INSERT INTO `tenants` (`id`) VALUES
  (@seed_tenant7);
INSERT INTO `personal_profiles` (`user_id`, `gender`, `occupation`, `bio`) VALUES
  (@seed_tenant7, 'MALE', 'Sinh viên', 'Mình đi lại nhiều quanh Ung Văn Khiêm, ưu tiên nhà có lối để xe rộng và cho tự giữ chìa khóa.');
INSERT INTO `users` (`email`, `password_hash`, `full_name`, `role`, `status`) VALUES
  ('tenant08@troday.example', @seed_password_hash, 'Bùi Thanh Trúc', 'TENANT', 'ACTIVE');
SET @seed_tenant8 = LAST_INSERT_ID();
INSERT INTO `tenants` (`id`) VALUES
  (@seed_tenant8);
INSERT INTO `personal_profiles` (`user_id`, `gender`, `occupation`, `bio`) VALUES
  (@seed_tenant8, 'FEMALE', 'Người mới tốt nghiệp', 'Mình cần mạng ổn để học trực tuyến. Sẵn sàng góp mua bàn ăn nhỏ dùng chung.');
INSERT INTO `users` (`email`, `password_hash`, `full_name`, `role`, `status`) VALUES
  ('tenant09@troday.example', @seed_password_hash, 'Hồ Minh Khang', 'TENANT', 'ACTIVE');
SET @seed_tenant9 = LAST_INSERT_ID();
INSERT INTO `tenants` (`id`) VALUES
  (@seed_tenant9);
INSERT INTO `personal_profiles` (`user_id`, `gender`, `occupation`, `bio`) VALUES
  (@seed_tenant9, 'MALE', 'Sinh viên', 'Mình thường về muộn vì học ngoại ngữ. Muốn tìm nhà có khóa cổng riêng để tự ra vào.');
INSERT INTO `users` (`email`, `password_hash`, `full_name`, `role`, `status`) VALUES
  ('tenant10@troday.example', @seed_password_hash, 'Phan Khánh Linh', 'TENANT', 'ACTIVE');
SET @seed_tenant10 = LAST_INSERT_ID();
INSERT INTO `tenants` (`id`) VALUES
  (@seed_tenant10);
INSERT INTO `personal_profiles` (`user_id`, `gender`, `occupation`, `bio`) VALUES
  (@seed_tenant10, 'FEMALE', 'Nhân viên đi làm', 'Mình hay đi qua Nguyễn Lương Bằng và cần phòng ít bậc thang vì thường mang đồ làm việc.');
INSERT INTO `users` (`email`, `password_hash`, `full_name`, `role`, `status`) VALUES
  ('tenant11@troday.example', @seed_password_hash, 'Dương Tuấn Anh', 'TENANT', 'ACTIVE');
SET @seed_tenant11 = LAST_INSERT_ID();
INSERT INTO `tenants` (`id`) VALUES
  (@seed_tenant11);
INSERT INTO `personal_profiles` (`user_id`, `gender`, `occupation`, `bio`) VALUES
  (@seed_tenant11, 'MALE', 'Sinh viên', 'Mình muốn ở gần trạm xe buýt đường Huỳnh Tấn Phát, có thể hẹn đi xem phòng sau giờ làm.');
INSERT INTO `users` (`email`, `password_hash`, `full_name`, `role`, `status`) VALUES
  ('tenant12@troday.example', @seed_password_hash, 'Ngô Thảo Vy', 'TENANT', 'ACTIVE');
SET @seed_tenant12 = LAST_INSERT_ID();
INSERT INTO `tenants` (`id`) VALUES
  (@seed_tenant12);
INSERT INTO `personal_profiles` (`user_id`, `gender`, `occupation`, `bio`) VALUES
  (@seed_tenant12, 'FEMALE', 'Sinh viên', 'Ưu tiên nhà có chỗ giặt và lối đi sáng. Mình sẽ báo trước nếu có người nhà ghé thăm.');
INSERT INTO `users` (`email`, `password_hash`, `full_name`, `role`, `status`) VALUES
  ('tenant13@troday.example', @seed_password_hash, 'Võ Đức Thành', 'TENANT', 'ACTIVE');
SET @seed_tenant13 = LAST_INSERT_ID();
INSERT INTO `tenants` (`id`) VALUES
  (@seed_tenant13);
INSERT INTO `personal_profiles` (`user_id`, `gender`, `occupation`, `bio`) VALUES
  (@seed_tenant13, 'MALE', 'Nhân viên đi làm', 'Đang ở gần phố Nguyễn An Ninh. Mình cần một người chia tiền phòng và có thể chuyển vào trong tháng.');
INSERT INTO `users` (`email`, `password_hash`, `full_name`, `role`, `status`) VALUES
  ('tenant14@troday.example', @seed_password_hash, 'Hoàng Mai Chi', 'TENANT', 'ACTIVE');
SET @seed_tenant14 = LAST_INSERT_ID();
INSERT INTO `tenants` (`id`) VALUES
  (@seed_tenant14);
INSERT INTO `personal_profiles` (`user_id`, `gender`, `occupation`, `bio`) VALUES
  (@seed_tenant14, 'FEMALE', 'Sinh viên', 'Mình tìm chỗ gần đường Minh Khai để tiện chuyển xe buýt. Mình sẽ mang theo kệ sách thấp.');
INSERT INTO `users` (`email`, `password_hash`, `full_name`, `role`, `status`) VALUES
  ('tenant15@troday.example', @seed_password_hash, 'Đinh Hải Đăng', 'TENANT', 'ACTIVE');
SET @seed_tenant15 = LAST_INSERT_ID();
INSERT INTO `tenants` (`id`) VALUES
  (@seed_tenant15);
INSERT INTO `personal_profiles` (`user_id`, `gender`, `occupation`, `bio`) VALUES
  (@seed_tenant15, 'MALE', 'Sinh viên', 'Mình cần phòng có không gian học buổi tối, có thể mang bàn gấp và máy lọc nước dùng chung.');
INSERT INTO `users` (`email`, `password_hash`, `full_name`, `role`, `status`) VALUES
  ('tenant16@troday.example', @seed_password_hash, 'Nguyễn Quỳnh Anh', 'TENANT', 'ACTIVE');
SET @seed_tenant16 = LAST_INSERT_ID();
INSERT INTO `tenants` (`id`) VALUES
  (@seed_tenant16);
INSERT INTO `personal_profiles` (`user_id`, `gender`, `occupation`, `bio`) VALUES
  (@seed_tenant16, 'FEMALE', 'Nhân viên đi làm', 'Mình thường đi qua Trần Khát Chân và muốn ở gần chợ. Có thể đi xem cùng vào chiều thứ Bảy.');
INSERT INTO `users` (`email`, `password_hash`, `full_name`, `role`, `status`) VALUES
  ('tenant17@troday.example', @seed_password_hash, 'Lê Bảo Châu', 'TENANT', 'ACTIVE');
SET @seed_tenant17 = LAST_INSERT_ID();
INSERT INTO `tenants` (`id`) VALUES
  (@seed_tenant17);
INSERT INTO `personal_profiles` (`user_id`, `gender`, `occupation`, `bio`) VALUES
  (@seed_tenant17, 'FEMALE', 'Sinh viên', 'Mình tập ở nhà nên cần chỗ trải một tấm thảm nhỏ. Ưu tiên phòng có cửa sổ và ánh sáng ban ngày.');
INSERT INTO `users` (`email`, `password_hash`, `full_name`, `role`, `status`) VALUES
  ('tenant18@troday.example', @seed_password_hash, 'Phạm Hữu Phúc', 'TENANT', 'ACTIVE');
SET @seed_tenant18 = LAST_INSERT_ID();
INSERT INTO `tenants` (`id`) VALUES
  (@seed_tenant18);
INSERT INTO `personal_profiles` (`user_id`, `gender`, `occupation`, `bio`) VALUES
  (@seed_tenant18, 'MALE', 'Nhân viên đi làm', 'Mình đi xe đạp tới chỗ làm quanh Thanh Nhàn. Tìm phòng để xe trong nhà và có thể nấu ăn đơn giản.');
INSERT INTO `users` (`email`, `password_hash`, `full_name`, `role`, `status`) VALUES
  ('tenant19@troday.example', @seed_password_hash, 'Bùi Phương Thảo', 'TENANT', 'ACTIVE');
SET @seed_tenant19 = LAST_INSERT_ID();
INSERT INTO `tenants` (`id`) VALUES
  (@seed_tenant19);
INSERT INTO `personal_profiles` (`user_id`, `gender`, `occupation`, `bio`) VALUES
  (@seed_tenant19, 'FEMALE', 'Sinh viên', 'Mình cần đi bộ ra ga đường sắt trên cao. Nhà có chỗ gửi xe đạp là một điểm cộng.');
INSERT INTO `users` (`email`, `password_hash`, `full_name`, `role`, `status`) VALUES
  ('tenant20@troday.example', @seed_password_hash, 'Đặng Tuấn Kiệt', 'TENANT', 'ACTIVE');
SET @seed_tenant20 = LAST_INSERT_ID();
INSERT INTO `tenants` (`id`) VALUES
  (@seed_tenant20);
INSERT INTO `personal_profiles` (`user_id`, `gender`, `occupation`, `bio`) VALUES
  (@seed_tenant20, 'MALE', 'Sinh viên', 'Mình di chuyển thường xuyên giữa Xuân Phương và Cầu Diễn. Cần mạng ổn và có chỗ cho bàn làm việc.');
INSERT INTO `users` (`email`, `password_hash`, `full_name`, `role`, `status`) VALUES
  ('tenant21@troday.example', @seed_password_hash, 'Trịnh Hà My', 'TENANT', 'ACTIVE');
SET @seed_tenant21 = LAST_INSERT_ID();
INSERT INTO `tenants` (`id`) VALUES
  (@seed_tenant21);
INSERT INTO `personal_profiles` (`user_id`, `gender`, `occupation`, `bio`) VALUES
  (@seed_tenant21, 'FEMALE', 'Sinh viên', 'Mình muốn tìm phòng ở lâu dài quanh Phú Diễn hoặc Trần Cung, ưu tiên có bếp riêng.');
INSERT INTO `users` (`email`, `password_hash`, `full_name`, `role`, `status`) VALUES
  ('tenant22@troday.example', @seed_password_hash, 'Phan Anh Dũng', 'TENANT', 'ACTIVE');
SET @seed_tenant22 = LAST_INSERT_ID();
INSERT INTO `tenants` (`id`) VALUES
  (@seed_tenant22);
INSERT INTO `personal_profiles` (`user_id`, `gender`, `occupation`, `bio`) VALUES
  (@seed_tenant22, 'MALE', 'Nhân viên đi làm', 'Mình làm việc quanh Âu Cơ, ưu tiên nhà không ngập khi mưa và có chỗ phơi đồ.');
INSERT INTO `users` (`email`, `password_hash`, `full_name`, `role`, `status`) VALUES
  ('tenant23@troday.example', @seed_password_hash, 'Lý Thanh Hằng', 'TENANT', 'ACTIVE');
SET @seed_tenant23 = LAST_INSERT_ID();
INSERT INTO `tenants` (`id`) VALUES
  (@seed_tenant23);
INSERT INTO `personal_profiles` (`user_id`, `gender`, `occupation`, `bio`) VALUES
  (@seed_tenant23, 'FEMALE', 'Sinh viên', 'Thường đi bộ sáng ở khu ven hồ. Mình cần phòng gần Thụy Khuê để đi làm bằng xe buýt.');
INSERT INTO `users` (`email`, `password_hash`, `full_name`, `role`, `status`) VALUES
  ('tenant24@troday.example', @seed_password_hash, 'Vũ Thế Anh', 'TENANT', 'ACTIVE');
SET @seed_tenant24 = LAST_INSERT_ID();
INSERT INTO `tenants` (`id`) VALUES
  (@seed_tenant24);
INSERT INTO `personal_profiles` (`user_id`, `gender`, `occupation`, `bio`) VALUES
  (@seed_tenant24, 'MALE', 'Sinh viên', 'Mình có máy giặt nhỏ và có thể dùng chung nếu chỗ đặt máy có đường thoát nước.');
INSERT INTO `users` (`email`, `password_hash`, `full_name`, `role`, `status`) VALUES
  ('tenant25@troday.example', @seed_password_hash, 'Nguyễn Hải Yến', 'TENANT', 'ACTIVE');
SET @seed_tenant25 = LAST_INSERT_ID();
INSERT INTO `tenants` (`id`) VALUES
  (@seed_tenant25);
INSERT INTO `personal_profiles` (`user_id`, `gender`, `occupation`, `bio`) VALUES
  (@seed_tenant25, 'FEMALE', 'Thực tập sinh', 'Đang thuê phòng gần Phạm Như Xương. Mình có sẵn bàn ăn nhỏ và muốn tìm một người ở cùng lâu dài.');
INSERT INTO `users` (`email`, `password_hash`, `full_name`, `role`, `status`) VALUES
  ('tenant26@troday.example', @seed_password_hash, 'Trần Thành Đạt', 'TENANT', 'ACTIVE');
SET @seed_tenant26 = LAST_INSERT_ID();
INSERT INTO `tenants` (`id`) VALUES
  (@seed_tenant26);
INSERT INTO `personal_profiles` (`user_id`, `gender`, `occupation`, `bio`) VALUES
  (@seed_tenant26, 'MALE', 'Thực tập sinh', 'Mình cần ở gần đường Nguyễn Lương Bằng để đi làm ca sáng, có thể trao đổi giờ mở cổng trước khi thuê.');
INSERT INTO `users` (`email`, `password_hash`, `full_name`, `role`, `status`) VALUES
  ('tenant27@troday.example', @seed_password_hash, 'Lương Ngọc Ánh', 'TENANT', 'ACTIVE');
SET @seed_tenant27 = LAST_INSERT_ID();
INSERT INTO `tenants` (`id`) VALUES
  (@seed_tenant27);
INSERT INTO `personal_profiles` (`user_id`, `gender`, `occupation`, `bio`) VALUES
  (@seed_tenant27, 'FEMALE', 'Sinh viên', 'Mình đi xe buýt qua Hòa Khánh, chỉ mang một vali và kệ đồ. Muốn xem phòng vào cuối tuần.');
INSERT INTO `users` (`email`, `password_hash`, `full_name`, `role`, `status`) VALUES
  ('tenant28@troday.example', @seed_password_hash, 'Hà Quang Minh', 'TENANT', 'ACTIVE');
SET @seed_tenant28 = LAST_INSERT_ID();
INSERT INTO `tenants` (`id`) VALUES
  (@seed_tenant28);
INSERT INTO `personal_profiles` (`user_id`, `gender`, `occupation`, `bio`) VALUES
  (@seed_tenant28, 'MALE', 'Thực tập sinh', 'Tìm phòng quanh Đa Mặn để tiện đi làm, cần chỗ đậu xe máy trong sân do thường về muộn.');
INSERT INTO `users` (`email`, `password_hash`, `full_name`, `role`, `status`) VALUES
  ('tenant29@troday.example', @seed_password_hash, 'Hồ Yến Nhi', 'TENANT', 'ACTIVE');
SET @seed_tenant29 = LAST_INSERT_ID();
INSERT INTO `tenants` (`id`) VALUES
  (@seed_tenant29);
INSERT INTO `personal_profiles` (`user_id`, `gender`, `occupation`, `bio`) VALUES
  (@seed_tenant29, 'FEMALE', 'Sinh viên', 'Mình muốn ở quanh Mỹ An để tiện đi bộ mua đồ và tìm bạn có thể chia chi phí internet.');
INSERT INTO `users` (`email`, `password_hash`, `full_name`, `role`, `status`) VALUES
  ('tenant30@troday.example', @seed_password_hash, 'Nguyễn Trọng Nghĩa', 'TENANT', 'ACTIVE');
SET @seed_tenant30 = LAST_INSERT_ID();
INSERT INTO `tenants` (`id`) VALUES
  (@seed_tenant30);
INSERT INTO `personal_profiles` (`user_id`, `gender`, `occupation`, `bio`) VALUES
  (@seed_tenant30, 'MALE', 'Sinh viên', 'Mình thường qua Huỳnh Bá Chánh, cần có góc học đủ sáng và bàn cho máy tính.');
INSERT INTO `users` (`email`, `password_hash`, `full_name`, `role`, `status`) VALUES
  ('tenant31@troday.example', @seed_password_hash, 'Đỗ Minh Thư', 'TENANT', 'ACTIVE');
SET @seed_tenant31 = LAST_INSERT_ID();
INSERT INTO `tenants` (`id`) VALUES
  (@seed_tenant31);
INSERT INTO `personal_profiles` (`user_id`, `gender`, `occupation`, `bio`) VALUES
  (@seed_tenant31, 'FEMALE', 'Người mới tốt nghiệp', 'Mình làm việc gần Phước Mỹ, ưu tiên chỗ có rèm chắn nắng và phòng tắm có cửa thông gió.');
INSERT INTO `users` (`email`, `password_hash`, `full_name`, `role`, `status`) VALUES
  ('tenant32@troday.example', @seed_password_hash, 'Mai Nhật Hào', 'TENANT', 'ACTIVE');
SET @seed_tenant32 = LAST_INSERT_ID();
INSERT INTO `tenants` (`id`) VALUES
  (@seed_tenant32);
INSERT INTO `personal_profiles` (`user_id`, `gender`, `occupation`, `bio`) VALUES
  (@seed_tenant32, 'MALE', 'Người mới tốt nghiệp', 'Mình thường đi qua An Trung Đông. Mình có thể chia tiền mua bộ bàn ghế nếu phòng chưa có sẵn.');
INSERT INTO `users` (`email`, `password_hash`, `full_name`, `role`, `status`) VALUES
  ('tenant33@troday.example', @seed_password_hash, 'Nguyễn An Khuê', 'TENANT', 'ACTIVE');
SET @seed_tenant33 = LAST_INSERT_ID();
INSERT INTO `tenants` (`id`) VALUES
  (@seed_tenant33);
INSERT INTO `personal_profiles` (`user_id`, `gender`, `occupation`, `bio`) VALUES
  (@seed_tenant33, 'FEMALE', 'Sinh viên', 'Cần chỗ ở gần tuyến đường ra biển Mỹ Khê. Mình làm việc theo ca nên muốn thống nhất lịch sử dụng bếp.');
INSERT INTO `users` (`email`, `password_hash`, `full_name`, `role`, `status`) VALUES
  ('tenant34@troday.example', @seed_password_hash, 'Võ Hoài Linh', 'TENANT', 'ACTIVE');
SET @seed_tenant34 = LAST_INSERT_ID();
INSERT INTO `tenants` (`id`) VALUES
  (@seed_tenant34);
INSERT INTO `personal_profiles` (`user_id`, `gender`, `occupation`, `bio`) VALUES
  (@seed_tenant34, 'FEMALE', 'Thực tập sinh', 'Mình tìm phòng quanh Thanh Bình để đi xe đạp. Ưu tiên nơi có chỗ phơi kín khi mưa.');
INSERT INTO `users` (`email`, `password_hash`, `full_name`, `role`, `status`) VALUES
  ('tenant35@troday.example', @seed_password_hash, 'Phạm Thùy Dương', 'TENANT', 'ACTIVE');
SET @seed_tenant35 = LAST_INSERT_ID();
INSERT INTO `tenants` (`id`) VALUES
  (@seed_tenant35);
INSERT INTO `personal_profiles` (`user_id`, `gender`, `occupation`, `bio`) VALUES
  (@seed_tenant35, 'FEMALE', 'Sinh viên', 'Mình làm gần khu Hải Sơn, muốn ở lâu dài và có thể chuyển vào sau khi chốt lịch bàn giao.');
INSERT INTO `users` (`email`, `password_hash`, `full_name`, `role`, `status`) VALUES
  ('tenant36@troday.example', @seed_password_hash, 'Lê Minh Quân', 'TENANT', 'ACTIVE');
SET @seed_tenant36 = LAST_INSERT_ID();
INSERT INTO `tenants` (`id`) VALUES
  (@seed_tenant36);
INSERT INTO `personal_profiles` (`user_id`, `gender`, `occupation`, `bio`) VALUES
  (@seed_tenant36, 'MALE', 'Nhân viên đi làm', 'Mình đi làm gần Hàn Thuyên. Cần phòng có chỗ đậu xe và muốn chia phí vệ sinh theo đầu người.');

-- Hồ sơ tài liệu giả lập. Chạy database/seed/install_demo_files.py để đặt PDF vào kho tệp.
INSERT INTO `files` (`owner_user_id`, `storage_key`, `original_name`, `mime_type`, `size_bytes`, `sha256`, `purpose`, `visibility`, `status`) VALUES
  (@seed_owner1, 'du-lieu-khoi-tao/dinh-danh/Dinh-danh-nguyen-van-tan.pdf', 'Dinh-danh-nguyen-van-tan.pdf', 'application/pdf', 647, 'fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd', 'IDENTITY', 'PRIVATE', 'ACTIVE');
SET @seed_identity = LAST_INSERT_ID();
INSERT INTO `landlord_verifications` (`applicant_user_id`, `identity_number`, `identity_file_id`, `status`, `reviewed_by_id`, `reviewed_at`) VALUES
  (@seed_owner1, 'HS-CT-001', @seed_identity, 'APPROVED', @seed_admin, @seed_now);
INSERT INTO `files` (`owner_user_id`, `storage_key`, `original_name`, `mime_type`, `size_bytes`, `sha256`, `purpose`, `visibility`, `status`) VALUES
  (@seed_owner2, 'du-lieu-khoi-tao/dinh-danh/Dinh-danh-tran-thi-thu-hanh.pdf', 'Dinh-danh-tran-thi-thu-hanh.pdf', 'application/pdf', 647, 'fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd', 'IDENTITY', 'PRIVATE', 'ACTIVE');
SET @seed_identity = LAST_INSERT_ID();
INSERT INTO `landlord_verifications` (`applicant_user_id`, `identity_number`, `identity_file_id`, `status`, `reviewed_by_id`, `reviewed_at`) VALUES
  (@seed_owner2, 'HS-CT-002', @seed_identity, 'APPROVED', @seed_admin, @seed_now);
INSERT INTO `files` (`owner_user_id`, `storage_key`, `original_name`, `mime_type`, `size_bytes`, `sha256`, `purpose`, `visibility`, `status`) VALUES
  (@seed_owner3, 'du-lieu-khoi-tao/dinh-danh/Dinh-danh-pham-duc-thinh.pdf', 'Dinh-danh-pham-duc-thinh.pdf', 'application/pdf', 647, 'fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd', 'IDENTITY', 'PRIVATE', 'ACTIVE');
SET @seed_identity = LAST_INSERT_ID();
INSERT INTO `landlord_verifications` (`applicant_user_id`, `identity_number`, `identity_file_id`, `status`, `reviewed_by_id`, `reviewed_at`) VALUES
  (@seed_owner3, 'HS-CT-003', @seed_identity, 'APPROVED', @seed_admin, @seed_now);
INSERT INTO `files` (`owner_user_id`, `storage_key`, `original_name`, `mime_type`, `size_bytes`, `sha256`, `purpose`, `visibility`, `status`) VALUES
  (@seed_owner4, 'du-lieu-khoi-tao/dinh-danh/Dinh-danh-do-ngoc-hoa.pdf', 'Dinh-danh-do-ngoc-hoa.pdf', 'application/pdf', 647, 'fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd', 'IDENTITY', 'PRIVATE', 'ACTIVE');
SET @seed_identity = LAST_INSERT_ID();
INSERT INTO `landlord_verifications` (`applicant_user_id`, `identity_number`, `identity_file_id`, `status`, `reviewed_by_id`, `reviewed_at`) VALUES
  (@seed_owner4, 'HS-CT-004', @seed_identity, 'APPROVED', @seed_admin, @seed_now);
INSERT INTO `files` (`owner_user_id`, `storage_key`, `original_name`, `mime_type`, `size_bytes`, `sha256`, `purpose`, `visibility`, `status`) VALUES
  (@seed_owner5, 'du-lieu-khoi-tao/dinh-danh/Dinh-danh-le-thanh-binh.pdf', 'Dinh-danh-le-thanh-binh.pdf', 'application/pdf', 647, 'fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd', 'IDENTITY', 'PRIVATE', 'ACTIVE');
SET @seed_identity = LAST_INSERT_ID();
INSERT INTO `landlord_verifications` (`applicant_user_id`, `identity_number`, `identity_file_id`, `status`, `reviewed_by_id`, `reviewed_at`) VALUES
  (@seed_owner5, 'HS-CT-005', @seed_identity, 'APPROVED', @seed_admin, @seed_now);
INSERT INTO `files` (`owner_user_id`, `storage_key`, `original_name`, `mime_type`, `size_bytes`, `sha256`, `purpose`, `visibility`, `status`) VALUES
  (@seed_owner6, 'du-lieu-khoi-tao/dinh-danh/Dinh-danh-vo-thi-kim-oanh.pdf', 'Dinh-danh-vo-thi-kim-oanh.pdf', 'application/pdf', 647, 'fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd', 'IDENTITY', 'PRIVATE', 'ACTIVE');
SET @seed_identity = LAST_INSERT_ID();
INSERT INTO `landlord_verifications` (`applicant_user_id`, `identity_number`, `identity_file_id`, `status`, `reviewed_by_id`, `reviewed_at`) VALUES
  (@seed_owner6, 'HS-CT-006', @seed_identity, 'APPROVED', @seed_admin, @seed_now);
INSERT INTO `files` (`owner_user_id`, `storage_key`, `original_name`, `mime_type`, `size_bytes`, `sha256`, `purpose`, `visibility`, `status`) VALUES
  (@seed_tenant1, 'du-lieu-khoi-tao/dinh-danh/Dinh-danh-nguyen-minh-an.pdf', 'Dinh-danh-nguyen-minh-an.pdf', 'application/pdf', 647, 'fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd', 'IDENTITY', 'PRIVATE', 'ACTIVE');
SET @seed_identity = LAST_INSERT_ID();
INSERT INTO `tenant_identity_verifications` (`tenant_id`, `identity_number`, `identity_file_id`, `status`, `reviewed_by_id`, `reviewed_at`, `rejection_reason`) VALUES
  (@seed_tenant1, 'HS-NT-001', @seed_identity, 'APPROVED', @seed_admin, @seed_now, NULL);
INSERT INTO `files` (`owner_user_id`, `storage_key`, `original_name`, `mime_type`, `size_bytes`, `sha256`, `purpose`, `visibility`, `status`) VALUES
  (@seed_tenant4, 'du-lieu-khoi-tao/dinh-danh/Dinh-danh-pham-thu-ha.pdf', 'Dinh-danh-pham-thu-ha.pdf', 'application/pdf', 647, 'fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd', 'IDENTITY', 'PRIVATE', 'ACTIVE');
SET @seed_identity = LAST_INSERT_ID();
INSERT INTO `tenant_identity_verifications` (`tenant_id`, `identity_number`, `identity_file_id`, `status`, `reviewed_by_id`, `reviewed_at`, `rejection_reason`) VALUES
  (@seed_tenant4, 'HS-NT-004', @seed_identity, 'PENDING', NULL, NULL, NULL);
INSERT INTO `files` (`owner_user_id`, `storage_key`, `original_name`, `mime_type`, `size_bytes`, `sha256`, `purpose`, `visibility`, `status`) VALUES
  (@seed_tenant13, 'du-lieu-khoi-tao/dinh-danh/Dinh-danh-vo-duc-thanh.pdf', 'Dinh-danh-vo-duc-thanh.pdf', 'application/pdf', 647, 'fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd', 'IDENTITY', 'PRIVATE', 'ACTIVE');
SET @seed_identity = LAST_INSERT_ID();
INSERT INTO `tenant_identity_verifications` (`tenant_id`, `identity_number`, `identity_file_id`, `status`, `reviewed_by_id`, `reviewed_at`, `rejection_reason`) VALUES
  (@seed_tenant13, 'HS-NT-013', @seed_identity, 'APPROVED', @seed_admin, @seed_now, NULL);
INSERT INTO `files` (`owner_user_id`, `storage_key`, `original_name`, `mime_type`, `size_bytes`, `sha256`, `purpose`, `visibility`, `status`) VALUES
  (@seed_tenant19, 'du-lieu-khoi-tao/dinh-danh/Dinh-danh-bui-phuong-thao.pdf', 'Dinh-danh-bui-phuong-thao.pdf', 'application/pdf', 647, 'fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd', 'IDENTITY', 'PRIVATE', 'ACTIVE');
SET @seed_identity = LAST_INSERT_ID();
INSERT INTO `tenant_identity_verifications` (`tenant_id`, `identity_number`, `identity_file_id`, `status`, `reviewed_by_id`, `reviewed_at`, `rejection_reason`) VALUES
  (@seed_tenant19, 'HS-NT-019', @seed_identity, 'REJECTED', @seed_admin, @seed_now, 'Ảnh bị lóa ở phần họ tên. Vui lòng chụp lại trên nền phẳng, đủ sáng.');
INSERT INTO `files` (`owner_user_id`, `storage_key`, `original_name`, `mime_type`, `size_bytes`, `sha256`, `purpose`, `visibility`, `status`) VALUES
  (@seed_tenant25, 'du-lieu-khoi-tao/dinh-danh/Dinh-danh-nguyen-hai-yen.pdf', 'Dinh-danh-nguyen-hai-yen.pdf', 'application/pdf', 647, 'fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd', 'IDENTITY', 'PRIVATE', 'ACTIVE');
SET @seed_identity = LAST_INSERT_ID();
INSERT INTO `tenant_identity_verifications` (`tenant_id`, `identity_number`, `identity_file_id`, `status`, `reviewed_by_id`, `reviewed_at`, `rejection_reason`) VALUES
  (@seed_tenant25, 'HS-NT-025', @seed_identity, 'APPROVED', @seed_admin, @seed_now, NULL);
INSERT INTO `files` (`owner_user_id`, `storage_key`, `original_name`, `mime_type`, `size_bytes`, `sha256`, `purpose`, `visibility`, `status`) VALUES
  (@seed_tenant27, 'du-lieu-khoi-tao/dinh-danh/Dinh-danh-luong-ngoc-anh.pdf', 'Dinh-danh-luong-ngoc-anh.pdf', 'application/pdf', 647, 'fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd', 'IDENTITY', 'PRIVATE', 'ACTIVE');
SET @seed_identity = LAST_INSERT_ID();
INSERT INTO `tenant_identity_verifications` (`tenant_id`, `identity_number`, `identity_file_id`, `status`, `reviewed_by_id`, `reviewed_at`, `rejection_reason`) VALUES
  (@seed_tenant27, 'HS-NT-027', @seed_identity, 'PENDING', NULL, NULL, NULL);

-- Lịch sử xác thực đã hết hạn; khi đăng nhập ứng dụng sẽ cấp phiên mới.
INSERT INTO `auth_sessions` (`user_id`, `session_key`, `created_at`, `expires_at`, `last_seen_at`, `revoked_at`, `revocation_reason`) VALUES
  (@seed_tenant1, UUID(), @seed_now - INTERVAL 3 DAY, @seed_now - INTERVAL 2 DAY, @seed_now - INTERVAL 3 DAY, @seed_now - INTERVAL 3 DAY, 'Người dùng đã đăng xuất trên máy tính dùng chung.');
INSERT INTO `verification_tokens` (`user_id`, `selector`, `token_hash`, `purpose`, `attempt_count`, `created_at`, `expires_at`, `consumed_at`) VALUES
  (@seed_tenant1, UUID(), SHA2(UUID(), 256), 'PASSWORD_RESET_OTP', 1, @seed_now - INTERVAL 3 DAY, @seed_now - INTERVAL 3 DAY + INTERVAL 10 MINUTE, @seed_now - INTERVAL 3 DAY + INTERVAL 2 MINUTE);

-- Mẫu hợp đồng thuê phòng.
INSERT INTO `contract_templates` (`created_by_id`, `name`, `version`, `content`) VALUES
  (@seed_admin, 'Hợp đồng thuê phòng trọ theo tháng', 1, '1. Bàn giao phòng, chìa khóa và ghi nhận chỉ số điện, nước khi nhận phòng.
2. Thanh toán tiền thuê trước ngày 10 mỗi tháng. Điện, nước tính theo số đo và đơn giá trong hợp đồng.
3. Tiền cọc được đối chiếu khi bàn giao, sau khi trừ khoản còn thiếu hoặc hư hỏng đã được hai bên ghi nhận.
4. Người ở bổ sung phải được đại diện và chủ trọ đồng ý trước khi nhận phòng.');
SET @seed_template = LAST_INSERT_ID();

-- Nhà, phòng, tin, ảnh và tiện ích từ bản crawl. Giá dịch vụ và hồ sơ xét duyệt được tự sinh.
-- Mô tả được viết lại từ từng tin gốc, bỏ thông tin liên hệ. Ghi chú phí Internet ở tin 23 thuộc kịch bản xử lý báo cáo bên dưới.

-- Tin 1: https://phongtro123.com/phong-tro-ngay-thanh-thai-trung-tam-quan-10-dep-trang-bi-day-du-noi-that-pr612116.html
INSERT INTO `rental_houses` (`landlord_id`, `name`, `address`, `province_code`, `area_label`, `notes`) VALUES
  (@seed_owner1, 'Nhà trọ Thành Thái', '43/3 Đường Thành Thái, Phường Diên Hồng, Hồ Chí Minh', '79', 'Hồ Chí Minh', NULL);
SET @seed_r0house = LAST_INSERT_ID();
INSERT INTO `rooms` (`house_id`, `room_number`, `area`, `rent_price`, `deposit_amount`, `max_occupants`, `allow_additional_occupants`, `notes`) VALUES
  (@seed_r0house, 'P101', 25.0, 4500000, 4500000, 2, 1, 'Cọc dự kiến bằng một tháng tiền thuê. Sức chứa xét theo diện tích phòng.');
SET @seed_r0room = LAST_INSERT_ID();
INSERT INTO `files` (`owner_user_id`, `storage_key`, `original_name`, `mime_type`, `size_bytes`, `sha256`, `purpose`, `visibility`, `status`) VALUES
  (@seed_owner1, 'du-lieu-khoi-tao/nha-tro/thanh-thai.pdf', 'Ho-so-cho-thue-thanh-thai.pdf', 'application/pdf', 647, 'fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd', 'LANDLORD_PROOF', 'PRIVATE', 'ACTIVE');
SET @seed_r0proof = LAST_INSERT_ID();
INSERT INTO `rental_house_verifications` (`house_id`, `applicant_landlord_id`, `house_version`, `house_snapshot`, `right_type`, `scope_description`, `valid_from`, `status`) VALUES
  (@seed_r0house, @seed_owner1, 1, '{"name":"Nhà trọ Thành Thái","address":"43/3 Đường Thành Thái, Phường Diên Hồng, Hồ Chí Minh","provinceCode":"79","localityCode":null,"latitude":null,"longitude":null}', 'OWNER', 'Quyền cho thuê phòng thuộc địa chỉ trong hồ sơ nhà trọ. Hồ sơ giả lập dùng trong môi trường kiểm thử.', @seed_today - INTERVAL 90 DAY, 'PENDING');
SET @seed_r0verification = LAST_INSERT_ID();
INSERT INTO `house_verification_documents` (`verification_id`, `file_id`, `document_type`) VALUES
  (@seed_r0verification, @seed_r0proof, 'OWNER_PROOF');
CALL _v5_validate_house_documents(@seed_r0verification);
UPDATE `rental_house_verifications` SET `status`='APPROVED', `reviewed_by_id`=@seed_admin, `reviewed_at`=@seed_now, `evidence_checked_at`=@seed_now WHERE id=@seed_r0verification;
INSERT INTO `posts` (`landlord_id`, `house_id`, `room_id`, `title`, `content`, `status`, `availability_status`, `availability_confirmed_at`, `availability_expires_at`, `published_at`, `reviewed_at`, `reviewed_by_id`) VALUES
  (@seed_owner1, @seed_r0house, @seed_r0room, 'Phòng trọ ngay Thành Thái, trung tâm Quận 10, đẹp, trang bị đầy đủ nội thất', 'Từ đây đi học ở Bách khoa, HUFLIT hay Y khoa Phạm Ngọc Thạch đều tiện. Gần Vạn Hạnh Mall và Bệnh viện 115. Giờ giấc tự do, nhận cả sinh viên và khách đi công tác ngắn ngày.', 'APPROVED', 'OPEN', @seed_now, @seed_now + INTERVAL 30 DAY, @seed_now, @seed_now, @seed_admin);
SET @seed_r0post = LAST_INSERT_ID();
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r0post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2023/01/27/z4064025740041-0c32a1d0197c20b63c64a57df8c64959_1674785592.jpg', 0);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r0post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2023/01/27/z4064025765105-04e4c8e3b0c79ad50f7c6b1939162823_1674785595.jpg', 1);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r0post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2023/01/27/z4064025759263-7ca73cc7c52cfc53a6b4a9960f37d3f8_1674785596.jpg', 2);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r0post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2023/01/27/z4064025757084-0d37877ed5b25c44a86f2a31961b5db1_1674785595.jpg', 3);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r0post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2023/01/27/z4064025770882-b775cc2fd6d60a9bf8f7d6ac80eedbfa_1674785594.jpg', 4);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r0post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2023/01/27/z4064025763180-407728bc245586586561a55608daf488_1674785593.jpg', 5);
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r0post, 'Giờ giấc tự do');
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r0house, 'Tiền điện', 'kWh', 3500, 'METERED');
SET @seed_r0hs0 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r0room, @seed_r0house, @seed_r0hs0);
SET @seed_r0rs0 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r0house, 'Tiền nước', 'm³', 20000, 'METERED');
SET @seed_r0hs1 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r0room, @seed_r0house, @seed_r0hs1);
SET @seed_r0rs1 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r0house, 'Internet', 'phòng/tháng', 100000, 'PER_ROOM');
SET @seed_r0hs2 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r0room, @seed_r0house, @seed_r0hs2);
SET @seed_r0rs2 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r0house, 'Vệ sinh khu chung', 'người/tháng', 30000, 'PER_PERSON');
SET @seed_r0hs3 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r0room, @seed_r0house, @seed_r0hs3);
SET @seed_r0rs3 = LAST_INSERT_ID();

-- Tin 2: https://phongtro123.com/phong-thue-rieng-chung-cu-era-town-quan-7-pr609404.html
INSERT INTO `rental_houses` (`landlord_id`, `name`, `address`, `province_code`, `area_label`, `notes`) VALUES
  (@seed_owner2, 'Nhà trọ Era Town Nguyễn Lương Bằng', 'Đường Nguyễn Lương Bằng, Phường Tân Mỹ, Hồ Chí Minh', '79', 'Hồ Chí Minh', NULL);
SET @seed_r1house = LAST_INSERT_ID();
INSERT INTO `rooms` (`house_id`, `room_number`, `area`, `rent_price`, `deposit_amount`, `max_occupants`, `allow_additional_occupants`, `notes`) VALUES
  (@seed_r1house, 'P101', 28.0, 3500000, 3500000, 2, 1, 'Cọc dự kiến bằng một tháng tiền thuê. Sức chứa xét theo diện tích phòng.');
SET @seed_r1room = LAST_INSERT_ID();
INSERT INTO `files` (`owner_user_id`, `storage_key`, `original_name`, `mime_type`, `size_bytes`, `sha256`, `purpose`, `visibility`, `status`) VALUES
  (@seed_owner2, 'du-lieu-khoi-tao/nha-tro/era-town-nguyen-luong-bang.pdf', 'Ho-so-cho-thue-era-town-nguyen-luong-bang.pdf', 'application/pdf', 647, 'fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd', 'LANDLORD_PROOF', 'PRIVATE', 'ACTIVE');
SET @seed_r1proof = LAST_INSERT_ID();
INSERT INTO `rental_house_verifications` (`house_id`, `applicant_landlord_id`, `house_version`, `house_snapshot`, `right_type`, `scope_description`, `valid_from`, `status`) VALUES
  (@seed_r1house, @seed_owner2, 1, '{"name":"Nhà trọ Era Town Nguyễn Lương Bằng","address":"Đường Nguyễn Lương Bằng, Phường Tân Mỹ, Hồ Chí Minh","provinceCode":"79","localityCode":null,"latitude":null,"longitude":null}', 'OWNER', 'Quyền cho thuê phòng thuộc địa chỉ trong hồ sơ nhà trọ. Hồ sơ giả lập dùng trong môi trường kiểm thử.', @seed_today - INTERVAL 90 DAY, 'PENDING');
SET @seed_r1verification = LAST_INSERT_ID();
INSERT INTO `house_verification_documents` (`verification_id`, `file_id`, `document_type`) VALUES
  (@seed_r1verification, @seed_r1proof, 'OWNER_PROOF');
CALL _v5_validate_house_documents(@seed_r1verification);
UPDATE `rental_house_verifications` SET `status`='APPROVED', `reviewed_by_id`=@seed_admin, `reviewed_at`=@seed_now, `evidence_checked_at`=@seed_now WHERE id=@seed_r1verification;
INSERT INTO `posts` (`landlord_id`, `house_id`, `room_id`, `title`, `content`, `status`, `availability_status`, `availability_confirmed_at`, `availability_expires_at`, `published_at`, `reviewed_at`, `reviewed_by_id`) VALUES
  (@seed_owner2, @seed_r1house, @seed_r1room, 'Cho thuê phòng Master Full nội thất tolet riêng Chung cư Era Town Đức Khải 3tr5, 3tr3tr9, 4tr3, 4tr', 'Khuôn viên Era Town Đức Khải có nhiều cây xanh và đường đi bộ. Phù hợp với người thích đi dạo ngay trong khu chung cư.', 'APPROVED', 'OPEN', @seed_now, @seed_now + INTERVAL 30 DAY, @seed_now, @seed_now, @seed_admin);
SET @seed_r1post = LAST_INSERT_ID();
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r1post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2023/10/12/img-5718_1697075486.jpg', 0);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r1post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2024/12/21/img-8354_1734749421.jpg', 1);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r1post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2024/12/16/img-8115_1734321173.jpg', 2);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r1post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2023/09/16/img-3453_1694868994.jpg', 3);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r1post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2024/12/16/img-8114_1734321237.jpg', 4);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r1post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2023/11/14/img-4035_1699942389.jpg', 5);
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r1post, 'WC riêng');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r1post, 'Máy giặt');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r1post, 'Tủ lạnh');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r1post, 'Bếp');
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r1house, 'Tiền điện', 'kWh', 3500, 'METERED');
SET @seed_r1hs0 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r1room, @seed_r1house, @seed_r1hs0);
SET @seed_r1rs0 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r1house, 'Tiền nước', 'm³', 20000, 'METERED');
SET @seed_r1hs1 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r1room, @seed_r1house, @seed_r1hs1);
SET @seed_r1rs1 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r1house, 'Internet', 'phòng/tháng', 100000, 'PER_ROOM');
SET @seed_r1hs2 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r1room, @seed_r1house, @seed_r1hs2);
SET @seed_r1rs2 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r1house, 'Vệ sinh khu chung', 'người/tháng', 30000, 'PER_PERSON');
SET @seed_r1hs3 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r1room, @seed_r1house, @seed_r1hs3);
SET @seed_r1rs3 = LAST_INSERT_ID();

-- Tin 3: https://phongtro123.com/chinh-chu-cho-thue-phong-tro-duong-ung-van-khiem-quan-binh-thanh-pr649687.html
INSERT INTO `rental_houses` (`landlord_id`, `name`, `address`, `province_code`, `area_label`, `notes`) VALUES
  (@seed_owner1, 'Nhà trọ Ung Văn Khiêm', '97/13 Đường Ung Văn Khiêm, Phường Thạnh Mỹ Tây, Hồ Chí Minh', '79', 'Hồ Chí Minh', NULL);
SET @seed_r2house = LAST_INSERT_ID();
INSERT INTO `rooms` (`house_id`, `room_number`, `area`, `rent_price`, `deposit_amount`, `max_occupants`, `allow_additional_occupants`, `notes`) VALUES
  (@seed_r2house, 'P101', 20.0, 3500000, 3500000, 2, 1, 'Cọc dự kiến bằng một tháng tiền thuê. Sức chứa xét theo diện tích phòng.');
SET @seed_r2room = LAST_INSERT_ID();
INSERT INTO `files` (`owner_user_id`, `storage_key`, `original_name`, `mime_type`, `size_bytes`, `sha256`, `purpose`, `visibility`, `status`) VALUES
  (@seed_owner1, 'du-lieu-khoi-tao/nha-tro/ung-van-khiem.pdf', 'Ho-so-cho-thue-ung-van-khiem.pdf', 'application/pdf', 647, 'fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd', 'LANDLORD_PROOF', 'PRIVATE', 'ACTIVE');
SET @seed_r2proof = LAST_INSERT_ID();
INSERT INTO `rental_house_verifications` (`house_id`, `applicant_landlord_id`, `house_version`, `house_snapshot`, `right_type`, `scope_description`, `valid_from`, `status`) VALUES
  (@seed_r2house, @seed_owner1, 1, '{"name":"Nhà trọ Ung Văn Khiêm","address":"97/13 Đường Ung Văn Khiêm, Phường Thạnh Mỹ Tây, Hồ Chí Minh","provinceCode":"79","localityCode":null,"latitude":null,"longitude":null}', 'OWNER', 'Quyền cho thuê phòng thuộc địa chỉ trong hồ sơ nhà trọ. Hồ sơ giả lập dùng trong môi trường kiểm thử.', @seed_today - INTERVAL 90 DAY, 'PENDING');
SET @seed_r2verification = LAST_INSERT_ID();
INSERT INTO `house_verification_documents` (`verification_id`, `file_id`, `document_type`) VALUES
  (@seed_r2verification, @seed_r2proof, 'OWNER_PROOF');
CALL _v5_validate_house_documents(@seed_r2verification);
UPDATE `rental_house_verifications` SET `status`='APPROVED', `reviewed_by_id`=@seed_admin, `reviewed_at`=@seed_now, `evidence_checked_at`=@seed_now WHERE id=@seed_r2verification;
INSERT INTO `posts` (`landlord_id`, `house_id`, `room_id`, `title`, `content`, `status`, `availability_status`, `availability_confirmed_at`, `availability_expires_at`, `published_at`, `reviewed_at`, `reviewed_by_id`) VALUES
  (@seed_owner1, @seed_r2house, @seed_r2room, 'GẦN NGOẠI THƯƠNG, GTVT, HUTECH, HỒNG BÀNG, UEF, Ga Metro-UNG VĂN KHIÊM P.Thạnh Mỹ Tây, Tp. HCM', 'Từ hẻm 97 có thể đi bộ đến Đại học Giao thông Vận tải và Đại học Ngoại thương. Khu trọ yên tĩnh, gần chợ. Lưu ý cổng chỉ mở từ 6 giờ đến 24 giờ.', 'APPROVED', 'OPEN', @seed_now, @seed_now + INTERVAL 30 DAY, @seed_now, @seed_now, @seed_admin);
SET @seed_r2post = LAST_INSERT_ID();
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r2post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2024/03/29/2_1711684797.jpg', 0);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r2post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2024/03/29/3_1711684797.jpg', 1);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r2post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2024/07/26/z5663647114739-bfcd830558f41c99effc8241092fd28b_1721959648.jpg', 2);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r2post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2024/07/26/z5663647097259-c0d3ee70453610426b44f1e68f9599ce_1721960298.jpg', 3);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r2post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2024/07/26/z5663647133669-39524d521f12dc4adcbad4664654575e_1721960313.jpg', 4);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r2post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2024/07/26/z5663646861408-0b6364646a2473b5624578f1c6c5f187_1721959591.jpg', 5);
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r2post, 'Máy lạnh');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r2post, 'Wifi');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r2post, 'Gác lửng');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r2post, 'Tủ lạnh');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r2post, 'Thang máy');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r2post, 'Chỗ để xe');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r2post, 'Bếp');
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r2house, 'Tiền điện', 'kWh', 3500, 'METERED');
SET @seed_r2hs0 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r2room, @seed_r2house, @seed_r2hs0);
SET @seed_r2rs0 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r2house, 'Tiền nước', 'm³', 20000, 'METERED');
SET @seed_r2hs1 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r2room, @seed_r2house, @seed_r2hs1);
SET @seed_r2rs1 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r2house, 'Internet', 'phòng/tháng', 100000, 'PER_ROOM');
SET @seed_r2hs2 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r2room, @seed_r2house, @seed_r2hs2);
SET @seed_r2rs2 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r2house, 'Vệ sinh khu chung', 'người/tháng', 30000, 'PER_PERSON');
SET @seed_r2hs3 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r2room, @seed_r2house, @seed_r2hs3);
SET @seed_r2rs3 = LAST_INSERT_ID();

-- Tin 4: https://phongtro123.com/phong-tro-moi-xay-48-13-luong-the-vinh-phuong-tan-thoi-hoa-tan-phu-gan-dam-sen-pr603145.html
INSERT INTO `rental_houses` (`landlord_id`, `name`, `address`, `province_code`, `area_label`, `notes`) VALUES
  (@seed_owner2, 'Nhà trọ Lương Thế Vinh', '48/13 Đường Lương Thế Vinh, Phường Tân Phú, Hồ Chí Minh', '79', 'Hồ Chí Minh', NULL);
SET @seed_r3house = LAST_INSERT_ID();
INSERT INTO `rooms` (`house_id`, `room_number`, `area`, `rent_price`, `deposit_amount`, `max_occupants`, `allow_additional_occupants`, `notes`) VALUES
  (@seed_r3house, 'P101', 20.0, 1900000, 1900000, 2, 1, 'Cọc dự kiến bằng một tháng tiền thuê. Sức chứa xét theo diện tích phòng.');
SET @seed_r3room = LAST_INSERT_ID();
INSERT INTO `files` (`owner_user_id`, `storage_key`, `original_name`, `mime_type`, `size_bytes`, `sha256`, `purpose`, `visibility`, `status`) VALUES
  (@seed_owner2, 'du-lieu-khoi-tao/nha-tro/luong-the-vinh.pdf', 'Ho-so-cho-thue-luong-the-vinh.pdf', 'application/pdf', 647, 'fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd', 'LANDLORD_PROOF', 'PRIVATE', 'ACTIVE');
SET @seed_r3proof = LAST_INSERT_ID();
INSERT INTO `rental_house_verifications` (`house_id`, `applicant_landlord_id`, `house_version`, `house_snapshot`, `right_type`, `scope_description`, `valid_from`, `status`) VALUES
  (@seed_r3house, @seed_owner2, 1, '{"name":"Nhà trọ Lương Thế Vinh","address":"48/13 Đường Lương Thế Vinh, Phường Tân Phú, Hồ Chí Minh","provinceCode":"79","localityCode":null,"latitude":null,"longitude":null}', 'OWNER', 'Quyền cho thuê phòng thuộc địa chỉ trong hồ sơ nhà trọ. Hồ sơ giả lập dùng trong môi trường kiểm thử.', @seed_today - INTERVAL 90 DAY, 'PENDING');
SET @seed_r3verification = LAST_INSERT_ID();
INSERT INTO `house_verification_documents` (`verification_id`, `file_id`, `document_type`) VALUES
  (@seed_r3verification, @seed_r3proof, 'OWNER_PROOF');
CALL _v5_validate_house_documents(@seed_r3verification);
UPDATE `rental_house_verifications` SET `status`='APPROVED', `reviewed_by_id`=@seed_admin, `reviewed_at`=@seed_now, `evidence_checked_at`=@seed_now WHERE id=@seed_r3verification;
INSERT INTO `posts` (`landlord_id`, `house_id`, `room_id`, `title`, `content`, `status`, `availability_status`, `availability_confirmed_at`, `availability_expires_at`, `published_at`, `reviewed_at`, `reviewed_by_id`) VALUES
  (@seed_owner2, @seed_r3house, @seed_r3room, 'Cho thuê phòng trọ mới sơn sửa 05/2025 - Lương Thế Vinh, P. Tân Thới Hòa, Quận Tân Phú (Gần Đầm Sen)', 'Hẻm ô tô vào được, gần chợ và Đầm Sen. Không chung chủ, giờ giấc tự do, được nấu ăn và đón bạn tới chơi.', 'APPROVED', 'OPEN', @seed_now, @seed_now + INTERVAL 30 DAY, @seed_now, @seed_now, @seed_admin);
SET @seed_r3post = LAST_INSERT_ID();
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r3post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2025/05/08/11_1746698807.png', 0);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r3post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2025/05/08/3_1746698802.png', 1);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r3post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2025/05/08/8_1746698805.png', 2);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r3post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2025/05/08/4_1746698803.png', 3);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r3post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2025/05/08/9_1746698805.png', 4);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r3post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2025/05/08/5_1746698803.png', 5);
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r3post, 'Wifi');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r3post, 'Gác lửng');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r3post, 'Cửa sổ');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r3post, 'WC riêng');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r3post, 'Chỗ để xe');
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r3house, 'Tiền điện', 'kWh', 3500, 'METERED');
SET @seed_r3hs0 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r3room, @seed_r3house, @seed_r3hs0);
SET @seed_r3rs0 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r3house, 'Tiền nước', 'm³', 20000, 'METERED');
SET @seed_r3hs1 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r3room, @seed_r3house, @seed_r3hs1);
SET @seed_r3rs1 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r3house, 'Internet', 'phòng/tháng', 100000, 'PER_ROOM');
SET @seed_r3hs2 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r3room, @seed_r3house, @seed_r3hs2);
SET @seed_r3rs2 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r3house, 'Vệ sinh khu chung', 'người/tháng', 30000, 'PER_PERSON');
SET @seed_r3hs3 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r3room, @seed_r3house, @seed_r3hs3);
SET @seed_r3rs3 = LAST_INSERT_ID();

-- Tin 5: https://phongtro123.com/cho-thue-phong-chinh-chu-3-5trieu-25m2-day-du-tien-nghi-trung-tam-quan-1-pr311292.html
INSERT INTO `rental_houses` (`landlord_id`, `name`, `address`, `province_code`, `area_label`, `notes`) VALUES
  (@seed_owner1, 'Nhà trọ Nguyễn Trãi', '212b/78 Đường Nguyễn Trãi, Phường Cầu Ông Lãnh, Hồ Chí Minh', '79', 'Hồ Chí Minh', NULL);
SET @seed_r4house = LAST_INSERT_ID();
INSERT INTO `rooms` (`house_id`, `room_number`, `area`, `rent_price`, `deposit_amount`, `max_occupants`, `allow_additional_occupants`, `notes`) VALUES
  (@seed_r4house, 'P101', 25.0, 3600000, 3600000, 2, 1, 'Cọc dự kiến bằng một tháng tiền thuê. Sức chứa xét theo diện tích phòng.');
SET @seed_r4room = LAST_INSERT_ID();
INSERT INTO `files` (`owner_user_id`, `storage_key`, `original_name`, `mime_type`, `size_bytes`, `sha256`, `purpose`, `visibility`, `status`) VALUES
  (@seed_owner1, 'du-lieu-khoi-tao/nha-tro/nguyen-trai.pdf', 'Ho-so-cho-thue-nguyen-trai.pdf', 'application/pdf', 647, 'fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd', 'LANDLORD_PROOF', 'PRIVATE', 'ACTIVE');
SET @seed_r4proof = LAST_INSERT_ID();
INSERT INTO `rental_house_verifications` (`house_id`, `applicant_landlord_id`, `house_version`, `house_snapshot`, `right_type`, `scope_description`, `valid_from`, `status`) VALUES
  (@seed_r4house, @seed_owner1, 1, '{"name":"Nhà trọ Nguyễn Trãi","address":"212b/78 Đường Nguyễn Trãi, Phường Cầu Ông Lãnh, Hồ Chí Minh","provinceCode":"79","localityCode":null,"latitude":null,"longitude":null}', 'OWNER', 'Quyền cho thuê phòng thuộc địa chỉ trong hồ sơ nhà trọ. Hồ sơ giả lập dùng trong môi trường kiểm thử.', @seed_today - INTERVAL 90 DAY, 'PENDING');
SET @seed_r4verification = LAST_INSERT_ID();
INSERT INTO `house_verification_documents` (`verification_id`, `file_id`, `document_type`) VALUES
  (@seed_r4verification, @seed_r4proof, 'OWNER_PROOF');
CALL _v5_validate_house_documents(@seed_r4verification);
UPDATE `rental_house_verifications` SET `status`='APPROVED', `reviewed_by_id`=@seed_admin, `reviewed_at`=@seed_now, `evidence_checked_at`=@seed_now WHERE id=@seed_r4verification;
INSERT INTO `posts` (`landlord_id`, `house_id`, `room_id`, `title`, `content`, `status`, `availability_status`, `availability_confirmed_at`, `availability_expires_at`, `published_at`, `reviewed_at`, `reviewed_by_id`) VALUES
  (@seed_owner1, @seed_r4house, @seed_r4room, 'Phòng trọ Full nội thất - an ninh - giờ giấc tự do - lối đi riêng', 'Gần công viên 23/9, chợ Thái Bình và trạm xe buýt. Đi học ở Đại học Sài Gòn, Khoa học Tự nhiên hoặc Sư phạm đều thuận tiện. Giờ giấc tự do.', 'APPROVED', 'OPEN', @seed_now, @seed_now + INTERVAL 30 DAY, @seed_now, @seed_now, @seed_admin);
SET @seed_r4post = LAST_INSERT_ID();
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r4post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2022/02/06/z3161610435401-889bec8460d361ae21df3396f69936e9_1644137365.jpg', 0);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r4post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2022/02/06/z3161610491004-84eba3de0816203ea82ef9a307bec21c_1644137365.jpg', 1);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r4post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2022/02/06/z3161610517928-9f5e98d238f9a5235b01cc6488c40c6c_1644137367.jpg', 2);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r4post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2022/02/06/z3161616649717-8dac6262ba703ceaad5e3d06332e7d4a_1644137475.jpg', 3);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r4post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2022/02/06/z3161617340301-f1850bfecda5a4155399be2df65772e8_1644137474.jpg', 4);
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r4post, 'Máy lạnh');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r4post, 'WC riêng');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r4post, 'Tủ lạnh');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r4post, 'Giờ giấc tự do');
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r4house, 'Tiền điện', 'kWh', 3500, 'METERED');
SET @seed_r4hs0 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r4room, @seed_r4house, @seed_r4hs0);
SET @seed_r4rs0 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r4house, 'Tiền nước', 'm³', 20000, 'METERED');
SET @seed_r4hs1 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r4room, @seed_r4house, @seed_r4hs1);
SET @seed_r4rs1 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r4house, 'Internet', 'phòng/tháng', 100000, 'PER_ROOM');
SET @seed_r4hs2 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r4room, @seed_r4house, @seed_r4hs2);
SET @seed_r4rs2 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r4house, 'Vệ sinh khu chung', 'người/tháng', 30000, 'PER_PERSON');
SET @seed_r4hs3 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r4room, @seed_r4house, @seed_r4hs3);
SET @seed_r4rs3 = LAST_INSERT_ID();

-- Tin 6: https://phongtro123.com/cho-thue-phong-tro-trung-tam-q10-ke-ben-nha-thi-dau-phu-tho-gan-cac-truong-dai-hoc-pr607860.html
INSERT INTO `rental_houses` (`landlord_id`, `name`, `address`, `province_code`, `area_label`, `notes`) VALUES
  (@seed_owner2, 'Nhà trọ Lý Thường Kiệt', '224/36 Phố Lý Thường Kiệt, Phường Diên Hồng, Hồ Chí Minh', '79', 'Hồ Chí Minh', NULL);
SET @seed_r5house = LAST_INSERT_ID();
INSERT INTO `rooms` (`house_id`, `room_number`, `area`, `rent_price`, `deposit_amount`, `max_occupants`, `allow_additional_occupants`, `notes`) VALUES
  (@seed_r5house, 'P101', 16.0, 3300000, 3300000, 2, 1, 'Cọc dự kiến bằng một tháng tiền thuê. Sức chứa xét theo diện tích phòng.');
SET @seed_r5room = LAST_INSERT_ID();
INSERT INTO `files` (`owner_user_id`, `storage_key`, `original_name`, `mime_type`, `size_bytes`, `sha256`, `purpose`, `visibility`, `status`) VALUES
  (@seed_owner2, 'du-lieu-khoi-tao/nha-tro/ly-thuong-kiet.pdf', 'Ho-so-cho-thue-ly-thuong-kiet.pdf', 'application/pdf', 647, 'fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd', 'LANDLORD_PROOF', 'PRIVATE', 'ACTIVE');
SET @seed_r5proof = LAST_INSERT_ID();
INSERT INTO `rental_house_verifications` (`house_id`, `applicant_landlord_id`, `house_version`, `house_snapshot`, `right_type`, `scope_description`, `valid_from`, `status`) VALUES
  (@seed_r5house, @seed_owner2, 1, '{"name":"Nhà trọ Lý Thường Kiệt","address":"224/36 Phố Lý Thường Kiệt, Phường Diên Hồng, Hồ Chí Minh","provinceCode":"79","localityCode":null,"latitude":null,"longitude":null}', 'OWNER', 'Quyền cho thuê phòng thuộc địa chỉ trong hồ sơ nhà trọ. Hồ sơ giả lập dùng trong môi trường kiểm thử.', @seed_today - INTERVAL 90 DAY, 'PENDING');
SET @seed_r5verification = LAST_INSERT_ID();
INSERT INTO `house_verification_documents` (`verification_id`, `file_id`, `document_type`) VALUES
  (@seed_r5verification, @seed_r5proof, 'OWNER_PROOF');
CALL _v5_validate_house_documents(@seed_r5verification);
UPDATE `rental_house_verifications` SET `status`='APPROVED', `reviewed_by_id`=@seed_admin, `reviewed_at`=@seed_now, `evidence_checked_at`=@seed_now WHERE id=@seed_r5verification;
INSERT INTO `posts` (`landlord_id`, `house_id`, `room_id`, `title`, `content`, `status`, `availability_status`, `availability_confirmed_at`, `availability_expires_at`, `published_at`, `reviewed_at`, `reviewed_by_id`) VALUES
  (@seed_owner2, @seed_r5house, @seed_r5room, 'Cho thuê phòng trọ phố Lý Thường Kiệt, đối diện tt tdtt Phú Thọ, Q10, gần các trường đại học.', 'Nhà đối diện khu thể thao Phú Thọ. Phòng ở lầu 4, người thuê tự do giờ giấc.', 'APPROVED', 'OPEN', @seed_now, @seed_now + INTERVAL 30 DAY, @seed_now, @seed_now, @seed_admin);
SET @seed_r5post = LAST_INSERT_ID();
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r5post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/02/13/img-8083_1770969899.jpg', 0);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r5post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/02/13/img-8082_1770969899.jpg', 1);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r5post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/02/13/img-8081_1770969905.jpg', 2);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r5post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/02/13/img-8080_1770969905.jpg', 3);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r5post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/02/13/img-8079_1770969911.jpg', 4);
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r5post, 'Wifi');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r5post, 'Thang máy');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r5post, 'Chỗ để xe');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r5post, 'Giờ giấc tự do');
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r5house, 'Tiền điện', 'kWh', 3500, 'METERED');
SET @seed_r5hs0 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r5room, @seed_r5house, @seed_r5hs0);
SET @seed_r5rs0 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r5house, 'Tiền nước', 'm³', 20000, 'METERED');
SET @seed_r5hs1 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r5room, @seed_r5house, @seed_r5hs1);
SET @seed_r5rs1 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r5house, 'Internet', 'phòng/tháng', 100000, 'PER_ROOM');
SET @seed_r5hs2 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r5room, @seed_r5house, @seed_r5hs2);
SET @seed_r5rs2 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r5house, 'Vệ sinh khu chung', 'người/tháng', 30000, 'PER_PERSON');
SET @seed_r5hs3 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r5room, @seed_r5house, @seed_r5hs3);
SET @seed_r5rs3 = LAST_INSERT_ID();

-- Tin 7: https://phongtro123.com/cho-thue-phong-tro-gan-ngay-mat-tien-nguyen-duy-trinh-quan-2-dien-tich-tu-25m2-den-30m2-yen-tinh-tu-do-an-ninh-pr595980.html
INSERT INTO `rental_houses` (`landlord_id`, `name`, `address`, `province_code`, `area_label`, `notes`) VALUES
  (@seed_owner1, 'Nhà trọ Đường số 5 Bình Trưng', '56/1 Đường số 5, Phường Bình Trưng, Hồ Chí Minh', '79', 'Hồ Chí Minh', NULL);
SET @seed_r6house = LAST_INSERT_ID();
INSERT INTO `rooms` (`house_id`, `room_number`, `area`, `rent_price`, `deposit_amount`, `max_occupants`, `allow_additional_occupants`, `notes`) VALUES
  (@seed_r6house, 'P101', 30.0, 3100000, 3100000, 3, 1, 'Cọc dự kiến bằng một tháng tiền thuê. Sức chứa xét theo diện tích phòng.');
SET @seed_r6room = LAST_INSERT_ID();
INSERT INTO `files` (`owner_user_id`, `storage_key`, `original_name`, `mime_type`, `size_bytes`, `sha256`, `purpose`, `visibility`, `status`) VALUES
  (@seed_owner1, 'du-lieu-khoi-tao/nha-tro/duong-so-5-binh-trung.pdf', 'Ho-so-cho-thue-duong-so-5-binh-trung.pdf', 'application/pdf', 647, 'fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd', 'LANDLORD_PROOF', 'PRIVATE', 'ACTIVE');
SET @seed_r6proof = LAST_INSERT_ID();
INSERT INTO `rental_house_verifications` (`house_id`, `applicant_landlord_id`, `house_version`, `house_snapshot`, `right_type`, `scope_description`, `valid_from`, `status`) VALUES
  (@seed_r6house, @seed_owner1, 1, '{"name":"Nhà trọ Đường số 5 Bình Trưng","address":"56/1 Đường số 5, Phường Bình Trưng, Hồ Chí Minh","provinceCode":"79","localityCode":null,"latitude":null,"longitude":null}', 'OWNER', 'Quyền cho thuê phòng thuộc địa chỉ trong hồ sơ nhà trọ. Hồ sơ giả lập dùng trong môi trường kiểm thử.', @seed_today - INTERVAL 90 DAY, 'PENDING');
SET @seed_r6verification = LAST_INSERT_ID();
INSERT INTO `house_verification_documents` (`verification_id`, `file_id`, `document_type`) VALUES
  (@seed_r6verification, @seed_r6proof, 'OWNER_PROOF');
CALL _v5_validate_house_documents(@seed_r6verification);
UPDATE `rental_house_verifications` SET `status`='APPROVED', `reviewed_by_id`=@seed_admin, `reviewed_at`=@seed_now, `evidence_checked_at`=@seed_now WHERE id=@seed_r6verification;
INSERT INTO `posts` (`landlord_id`, `house_id`, `room_id`, `title`, `content`, `status`, `availability_status`, `availability_confirmed_at`, `availability_expires_at`, `published_at`, `reviewed_at`, `reviewed_by_id`) VALUES
  (@seed_owner1, @seed_r6house, @seed_r6room, 'Cho thuê phòng trọ tại phường Bình Trưng Tây, Quận 2', 'Khu ở yên tĩnh, riêng tư. Từ đường số 5 ra hai trục Nguyễn Duy Trinh và Nguyễn Thị Định đều tiện.', 'APPROVED', 'OPEN', @seed_now, @seed_now + INTERVAL 30 DAY, @seed_now, @seed_now, @seed_admin);
SET @seed_r6post = LAST_INSERT_ID();
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r6post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2025/09/11/32ba5b3746c4cd9a94d51_1757553034.jpg', 0);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r6post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2025/09/11/5bce1a4807bb8ce5d5aa6_1757553034.jpg', 1);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r6post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2025/09/11/42ea986285910ecf57807_1757553035.jpg', 2);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r6post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2025/09/11/64bd750268f1e3afbae03_1757553035.jpg', 3);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r6post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2025/09/11/23492828479106907845_1757553036.jpg', 4);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r6post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2025/09/11/a1a4f311e9e262bc3bf32_1757553037.jpg', 5);
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r6post, 'Wifi');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r6post, 'WC riêng');
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r6house, 'Tiền điện', 'kWh', 3500, 'METERED');
SET @seed_r6hs0 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r6room, @seed_r6house, @seed_r6hs0);
SET @seed_r6rs0 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r6house, 'Tiền nước', 'm³', 20000, 'METERED');
SET @seed_r6hs1 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r6room, @seed_r6house, @seed_r6hs1);
SET @seed_r6rs1 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r6house, 'Internet', 'phòng/tháng', 100000, 'PER_ROOM');
SET @seed_r6hs2 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r6room, @seed_r6house, @seed_r6hs2);
SET @seed_r6rs2 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r6house, 'Vệ sinh khu chung', 'người/tháng', 30000, 'PER_PERSON');
SET @seed_r6hs3 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r6room, @seed_r6house, @seed_r6hs3);
SET @seed_r6rs3 = LAST_INSERT_ID();

-- Tin 8: https://phongtro123.com/chinh-chu-cho-thue-can-ho-rong-tu-25m2-phuong-binh-an-quan-2-gia-4tr8-6tr8-thang-pr679275.html
INSERT INTO `rental_houses` (`landlord_id`, `name`, `address`, `province_code`, `area_label`, `notes`) VALUES
  (@seed_owner2, 'Nhà trọ Đường số 10 An Khánh', '21B Đường số 10, Phường An Khánh, Hồ Chí Minh', '79', 'Hồ Chí Minh', NULL);
SET @seed_r7house = LAST_INSERT_ID();
INSERT INTO `rooms` (`house_id`, `room_number`, `area`, `rent_price`, `deposit_amount`, `max_occupants`, `allow_additional_occupants`, `notes`) VALUES
  (@seed_r7house, 'P101', 20.0, 3300000, 3300000, 2, 1, 'Cọc dự kiến bằng một tháng tiền thuê. Sức chứa xét theo diện tích phòng.');
SET @seed_r7room = LAST_INSERT_ID();
INSERT INTO `files` (`owner_user_id`, `storage_key`, `original_name`, `mime_type`, `size_bytes`, `sha256`, `purpose`, `visibility`, `status`) VALUES
  (@seed_owner2, 'du-lieu-khoi-tao/nha-tro/duong-so-10-an-khanh.pdf', 'Ho-so-cho-thue-duong-so-10-an-khanh.pdf', 'application/pdf', 647, 'fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd', 'LANDLORD_PROOF', 'PRIVATE', 'ACTIVE');
SET @seed_r7proof = LAST_INSERT_ID();
INSERT INTO `rental_house_verifications` (`house_id`, `applicant_landlord_id`, `house_version`, `house_snapshot`, `right_type`, `scope_description`, `valid_from`, `status`) VALUES
  (@seed_r7house, @seed_owner2, 1, '{"name":"Nhà trọ Đường số 10 An Khánh","address":"21B Đường số 10, Phường An Khánh, Hồ Chí Minh","provinceCode":"79","localityCode":null,"latitude":null,"longitude":null}', 'OWNER', 'Quyền cho thuê phòng thuộc địa chỉ trong hồ sơ nhà trọ. Hồ sơ giả lập dùng trong môi trường kiểm thử.', @seed_today - INTERVAL 90 DAY, 'PENDING');
SET @seed_r7verification = LAST_INSERT_ID();
INSERT INTO `house_verification_documents` (`verification_id`, `file_id`, `document_type`) VALUES
  (@seed_r7verification, @seed_r7proof, 'OWNER_PROOF');
CALL _v5_validate_house_documents(@seed_r7verification);
UPDATE `rental_house_verifications` SET `status`='APPROVED', `reviewed_by_id`=@seed_admin, `reviewed_at`=@seed_now, `evidence_checked_at`=@seed_now WHERE id=@seed_r7verification;
INSERT INTO `posts` (`landlord_id`, `house_id`, `room_id`, `title`, `content`, `status`, `availability_status`, `availability_confirmed_at`, `availability_expires_at`, `published_at`, `reviewed_at`, `reviewed_by_id`) VALUES
  (@seed_owner2, @seed_r7house, @seed_r7room, 'Chính chủ cho thuê phòng trọ lớn rộng 20m2, phường An Khánh, TP Thủ Đức, giá 3tr3 /tháng', 'Cách đường Trần Não khoảng 200 m, gần bến tàu Bình An và ga metro Thảo Điền. Cổng chung cư mở từ 5 giờ đến 23 giờ 30.', 'APPROVED', 'OPEN', @seed_now, @seed_now + INTERVAL 30 DAY, @seed_now, @seed_now, @seed_admin);
SET @seed_r7post = LAST_INSERT_ID();
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r7post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/11/11/1792390283475-5031620387965032671-5031620387965032671-747c8d6ee09bf8a2c8ee22a13d024804-1792390445_1794389374.jpg', 0);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r7post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/11/11/1792390283445-5031620387965032671-5031620387965032671-59007294e1c46a1054921e20d4088d05-1792392458_1794389374.jpg', 1);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r7post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/11/11/1792390283504-5031620387965032671-5031620387965032671-071f9d10a60f0b57fe2e9d3dbb077513-1792392522_1794389374.jpg', 2);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r7post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/11/11/1792390283431-5031620387965032671-5031620387965032671-46d529109b9a7c4d73f32a6a864fedab-1792390528_1794389374.jpg', 3);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r7post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/11/11/2a-1651658363_1794389374.jpg', 4);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r7post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/11/11/z3388820651646-d7bf6e28c49c82f8261e9b405785e7b9-1651713877_1794389374.jpg', 5);
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r7post, 'Máy lạnh');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r7post, 'Cửa sổ');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r7post, 'Máy giặt');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r7post, 'Tủ lạnh');
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r7house, 'Tiền điện', 'kWh', 3500, 'METERED');
SET @seed_r7hs0 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r7room, @seed_r7house, @seed_r7hs0);
SET @seed_r7rs0 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r7house, 'Tiền nước', 'm³', 20000, 'METERED');
SET @seed_r7hs1 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r7room, @seed_r7house, @seed_r7hs1);
SET @seed_r7rs1 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r7house, 'Internet', 'phòng/tháng', 100000, 'PER_ROOM');
SET @seed_r7hs2 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r7room, @seed_r7house, @seed_r7hs2);
SET @seed_r7rs2 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r7house, 'Vệ sinh khu chung', 'người/tháng', 30000, 'PER_PERSON');
SET @seed_r7hs3 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r7room, @seed_r7house, @seed_r7hs3);
SET @seed_r7rs3 = LAST_INSERT_ID();

-- Tin 9: https://phongtro123.com/cho-thue-phong-cao-cap-day-du-tien-nghi-giam-gia-mua-dich-vo-o-lien-pr591796.html
INSERT INTO `rental_houses` (`landlord_id`, `name`, `address`, `province_code`, `area_label`, `notes`) VALUES
  (@seed_owner1, 'Nhà trọ Trường Chinh', '320 Đường Trường Chinh, Phường Tân Bình, Hồ Chí Minh', '79', 'Hồ Chí Minh', NULL);
SET @seed_r8house = LAST_INSERT_ID();
INSERT INTO `rooms` (`house_id`, `room_number`, `area`, `rent_price`, `deposit_amount`, `max_occupants`, `allow_additional_occupants`, `notes`) VALUES
  (@seed_r8house, 'P101', 30.0, 4000000, 4000000, 3, 1, 'Cọc dự kiến bằng một tháng tiền thuê. Sức chứa xét theo diện tích phòng.');
SET @seed_r8room = LAST_INSERT_ID();
INSERT INTO `files` (`owner_user_id`, `storage_key`, `original_name`, `mime_type`, `size_bytes`, `sha256`, `purpose`, `visibility`, `status`) VALUES
  (@seed_owner1, 'du-lieu-khoi-tao/nha-tro/truong-chinh.pdf', 'Ho-so-cho-thue-truong-chinh.pdf', 'application/pdf', 647, 'fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd', 'LANDLORD_PROOF', 'PRIVATE', 'ACTIVE');
SET @seed_r8proof = LAST_INSERT_ID();
INSERT INTO `rental_house_verifications` (`house_id`, `applicant_landlord_id`, `house_version`, `house_snapshot`, `right_type`, `scope_description`, `valid_from`, `status`) VALUES
  (@seed_r8house, @seed_owner1, 1, '{"name":"Nhà trọ Trường Chinh","address":"320 Đường Trường Chinh, Phường Tân Bình, Hồ Chí Minh","provinceCode":"79","localityCode":null,"latitude":null,"longitude":null}', 'OWNER', 'Quyền cho thuê phòng thuộc địa chỉ trong hồ sơ nhà trọ. Hồ sơ giả lập dùng trong môi trường kiểm thử.', @seed_today - INTERVAL 90 DAY, 'PENDING');
SET @seed_r8verification = LAST_INSERT_ID();
INSERT INTO `house_verification_documents` (`verification_id`, `file_id`, `document_type`) VALUES
  (@seed_r8verification, @seed_r8proof, 'OWNER_PROOF');
CALL _v5_validate_house_documents(@seed_r8verification);
UPDATE `rental_house_verifications` SET `status`='APPROVED', `reviewed_by_id`=@seed_admin, `reviewed_at`=@seed_now, `evidence_checked_at`=@seed_now WHERE id=@seed_r8verification;
INSERT INTO `posts` (`landlord_id`, `house_id`, `room_id`, `title`, `content`, `status`, `availability_status`, `availability_confirmed_at`, `availability_expires_at`, `published_at`, `reviewed_at`, `reviewed_by_id`) VALUES
  (@seed_owner1, @seed_r8house, @seed_r8room, 'Cho thuê phòng cao cấp, Đầy đủ tiện nghi, phòng trống giao ngay. Giá: 4 triệu/tháng', 'Khu dân cư yên tĩnh gần eTown, chợ Hoàng Hoa Thám và trạm xe buýt. Ưu tiên khách thuê dài hạn.', 'APPROVED', 'OPEN', @seed_now, @seed_now + INTERVAL 30 DAY, @seed_now, @seed_now, @seed_admin);
SET @seed_r8post = LAST_INSERT_ID();
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r8post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2025/03/28/h1_1743143258.jpg', 0);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r8post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2025/03/28/h5_1743143291.jpg', 1);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r8post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2025/03/28/h6_1743143297.jpg', 2);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r8post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2025/03/28/z6282940933986-d85447eff50ac67b5078f70a0da5093d_1743143424.jpg', 3);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r8post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2025/03/28/h4_1743143308.jpg', 4);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r8post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2025/03/28/h2_1743143320.jpg', 5);
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r8post, 'Máy lạnh');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r8post, 'Wifi');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r8post, 'Ban công');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r8post, 'Cửa sổ');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r8post, 'WC riêng');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r8post, 'Máy giặt');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r8post, 'Tủ lạnh');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r8post, 'Thang máy');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r8post, 'Nước nóng');
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r8house, 'Tiền điện', 'kWh', 3500, 'METERED');
SET @seed_r8hs0 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r8room, @seed_r8house, @seed_r8hs0);
SET @seed_r8rs0 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r8house, 'Tiền nước', 'm³', 20000, 'METERED');
SET @seed_r8hs1 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r8room, @seed_r8house, @seed_r8hs1);
SET @seed_r8rs1 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r8house, 'Internet', 'phòng/tháng', 100000, 'PER_ROOM');
SET @seed_r8hs2 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r8room, @seed_r8house, @seed_r8hs2);
SET @seed_r8rs2 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r8house, 'Vệ sinh khu chung', 'người/tháng', 30000, 'PER_PERSON');
SET @seed_r8hs3 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r8room, @seed_r8house, @seed_r8hs3);
SET @seed_r8rs3 = LAST_INSERT_ID();

-- Tin 10: https://phongtro123.com/phong-day-du-tien-nghi-q-binh-thanh-co-bep-co-bao-ve-thang-may-dt-20m2-gia-4tr-thang-pr309434.html
INSERT INTO `rental_houses` (`landlord_id`, `name`, `address`, `province_code`, `area_label`, `notes`) VALUES
  (@seed_owner2, 'Nhà trọ Nguyễn Cửu Vân', '44 Đường Nguyễn Cửu Vân, Phường Gia Định, Hồ Chí Minh', '79', 'Hồ Chí Minh', NULL);
SET @seed_r9house = LAST_INSERT_ID();
INSERT INTO `rooms` (`house_id`, `room_number`, `area`, `rent_price`, `deposit_amount`, `max_occupants`, `allow_additional_occupants`, `notes`) VALUES
  (@seed_r9house, 'P101', 20.0, 4200000, 4200000, 2, 1, 'Cọc dự kiến bằng một tháng tiền thuê. Sức chứa xét theo diện tích phòng.');
SET @seed_r9room = LAST_INSERT_ID();
INSERT INTO `files` (`owner_user_id`, `storage_key`, `original_name`, `mime_type`, `size_bytes`, `sha256`, `purpose`, `visibility`, `status`) VALUES
  (@seed_owner2, 'du-lieu-khoi-tao/nha-tro/nguyen-cuu-van.pdf', 'Ho-so-cho-thue-nguyen-cuu-van.pdf', 'application/pdf', 647, 'fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd', 'LANDLORD_PROOF', 'PRIVATE', 'ACTIVE');
SET @seed_r9proof = LAST_INSERT_ID();
INSERT INTO `rental_house_verifications` (`house_id`, `applicant_landlord_id`, `house_version`, `house_snapshot`, `right_type`, `scope_description`, `valid_from`, `status`) VALUES
  (@seed_r9house, @seed_owner2, 1, '{"name":"Nhà trọ Nguyễn Cửu Vân","address":"44 Đường Nguyễn Cửu Vân, Phường Gia Định, Hồ Chí Minh","provinceCode":"79","localityCode":null,"latitude":null,"longitude":null}', 'OWNER', 'Quyền cho thuê phòng thuộc địa chỉ trong hồ sơ nhà trọ. Hồ sơ giả lập dùng trong môi trường kiểm thử.', @seed_today - INTERVAL 90 DAY, 'PENDING');
SET @seed_r9verification = LAST_INSERT_ID();
INSERT INTO `house_verification_documents` (`verification_id`, `file_id`, `document_type`) VALUES
  (@seed_r9verification, @seed_r9proof, 'OWNER_PROOF');
CALL _v5_validate_house_documents(@seed_r9verification);
UPDATE `rental_house_verifications` SET `status`='APPROVED', `reviewed_by_id`=@seed_admin, `reviewed_at`=@seed_now, `evidence_checked_at`=@seed_now WHERE id=@seed_r9verification;
INSERT INTO `posts` (`landlord_id`, `house_id`, `room_id`, `title`, `content`, `status`, `availability_status`, `availability_confirmed_at`, `availability_expires_at`, `published_at`, `reviewed_at`, `reviewed_by_id`) VALUES
  (@seed_owner2, @seed_r9house, @seed_r9room, 'Phòng Đầy Đủ Tiện Nghi Q.Bình Thạnh, Có bếp, Có Bảo vệ, Thang Máy. Dt: 20m2. Giá: 4,2tr/tháng', 'Gần cầu và chợ Thị Nghè, dễ đi ra Điện Biên Phủ hoặc Xô Viết Nghệ Tĩnh. Giờ giấc tự do, phù hợp với sinh viên và người đi làm.', 'APPROVED', 'OPEN', @seed_now, @seed_now + INTERVAL 30 DAY, @seed_now, @seed_now, @seed_admin);
SET @seed_r9post = LAST_INSERT_ID();
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r9post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/03/11/img-5368_1773220845.jpg', 0);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r9post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/03/11/img-5370_1773220848.jpg', 1);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r9post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/03/11/img-5371_1773220852.jpg', 2);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r9post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/03/11/img-5372_1773220856.jpg', 3);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r9post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/03/11/img-5373_1773220856.jpg', 4);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r9post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/03/11/4_1773220865.jpg', 5);
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r9post, 'Wifi');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r9post, 'Máy giặt');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r9post, 'Tủ lạnh');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r9post, 'Thang máy');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r9post, 'Giờ giấc tự do');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r9post, 'Bếp');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r9post, 'Nước nóng');
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r9house, 'Tiền điện', 'kWh', 3500, 'METERED');
SET @seed_r9hs0 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r9room, @seed_r9house, @seed_r9hs0);
SET @seed_r9rs0 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r9house, 'Tiền nước', 'm³', 20000, 'METERED');
SET @seed_r9hs1 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r9room, @seed_r9house, @seed_r9hs1);
SET @seed_r9rs1 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r9house, 'Internet', 'phòng/tháng', 100000, 'PER_ROOM');
SET @seed_r9hs2 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r9room, @seed_r9house, @seed_r9hs2);
SET @seed_r9rs2 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r9house, 'Vệ sinh khu chung', 'người/tháng', 30000, 'PER_PERSON');
SET @seed_r9hs3 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r9room, @seed_r9house, @seed_r9hs3);
SET @seed_r9rs3 = LAST_INSERT_ID();

-- Tin 11: https://phongtro123.com/35m-du-dh-tu-quat-giuong-4nguoi-chi-tu-2tr-pr709553.html
INSERT INTO `rental_houses` (`landlord_id`, `name`, `address`, `province_code`, `area_label`, `notes`) VALUES
  (@seed_owner3, 'Nhà trọ La Tinh An Khánh', 'Số 15, Ngõ 90 Đường La Tinh 2, Xã An Khánh, Hà Nội', '01', 'Hà Nội', NULL);
SET @seed_r10house = LAST_INSERT_ID();
INSERT INTO `rooms` (`house_id`, `room_number`, `area`, `rent_price`, `deposit_amount`, `max_occupants`, `allow_additional_occupants`, `notes`) VALUES
  (@seed_r10house, 'P101', 35.0, 2000000, 2000000, 3, 1, 'Cọc dự kiến bằng một tháng tiền thuê. Sức chứa xét theo diện tích phòng.');
SET @seed_r10room = LAST_INSERT_ID();
INSERT INTO `files` (`owner_user_id`, `storage_key`, `original_name`, `mime_type`, `size_bytes`, `sha256`, `purpose`, `visibility`, `status`) VALUES
  (@seed_owner3, 'du-lieu-khoi-tao/nha-tro/la-tinh-an-khanh.pdf', 'Ho-so-cho-thue-la-tinh-an-khanh.pdf', 'application/pdf', 647, 'fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd', 'LANDLORD_PROOF', 'PRIVATE', 'ACTIVE');
SET @seed_r10proof = LAST_INSERT_ID();
INSERT INTO `rental_house_verifications` (`house_id`, `applicant_landlord_id`, `house_version`, `house_snapshot`, `right_type`, `scope_description`, `valid_from`, `status`) VALUES
  (@seed_r10house, @seed_owner3, 1, '{"name":"Nhà trọ La Tinh An Khánh","address":"Số 15, Ngõ 90 Đường La Tinh 2, Xã An Khánh, Hà Nội","provinceCode":"01","localityCode":null,"latitude":null,"longitude":null}', 'OWNER', 'Quyền cho thuê phòng thuộc địa chỉ trong hồ sơ nhà trọ. Hồ sơ giả lập dùng trong môi trường kiểm thử.', @seed_today - INTERVAL 90 DAY, 'PENDING');
SET @seed_r10verification = LAST_INSERT_ID();
INSERT INTO `house_verification_documents` (`verification_id`, `file_id`, `document_type`) VALUES
  (@seed_r10verification, @seed_r10proof, 'OWNER_PROOF');
CALL _v5_validate_house_documents(@seed_r10verification);
UPDATE `rental_house_verifications` SET `status`='APPROVED', `reviewed_by_id`=@seed_admin, `reviewed_at`=@seed_now, `evidence_checked_at`=@seed_now WHERE id=@seed_r10verification;
INSERT INTO `posts` (`landlord_id`, `house_id`, `room_id`, `title`, `content`, `status`, `availability_status`, `availability_confirmed_at`, `availability_expires_at`, `published_at`, `reviewed_at`, `reviewed_by_id`) VALUES
  (@seed_owner3, @seed_r10house, @seed_r10room, 'Phòng 35 m² có ban công, cửa sổ và vệ sinh riêng ở An Khánh', 'Không ở chung với chủ nhà, có thể chủ động giờ ra vào. Nhà nhận cả người đi xe điện.', 'APPROVED', 'OPEN', @seed_now, @seed_now + INTERVAL 30 DAY, @seed_now, @seed_now, @seed_admin);
SET @seed_r10post = LAST_INSERT_ID();
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r10post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/07/13/7_1783913395.jpg', 0);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r10post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/10/21/4_1792538556.jpg', 1);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r10post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/10/21/3_1792538467.jpg', 2);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r10post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/10/23/20261023-163059_1792750864.jpg', 3);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r10post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/10/23/20261023-164038_1792750780.jpg', 4);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r10post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/07/13/5_1783913400.jpg', 5);
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r10post, 'Wifi');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r10post, 'Ban công');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r10post, 'Cửa sổ');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r10post, 'Máy giặt');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r10post, 'Tủ lạnh');
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r10house, 'Tiền điện', 'kWh', 3500, 'METERED');
SET @seed_r10hs0 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r10room, @seed_r10house, @seed_r10hs0);
SET @seed_r10rs0 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r10house, 'Tiền nước', 'm³', 20000, 'METERED');
SET @seed_r10hs1 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r10room, @seed_r10house, @seed_r10hs1);
SET @seed_r10rs1 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r10house, 'Internet', 'phòng/tháng', 100000, 'PER_ROOM');
SET @seed_r10hs2 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r10room, @seed_r10house, @seed_r10hs2);
SET @seed_r10rs2 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r10house, 'Vệ sinh khu chung', 'người/tháng', 30000, 'PER_PERSON');
SET @seed_r10hs3 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r10room, @seed_r10house, @seed_r10hs3);
SET @seed_r10rs3 = LAST_INSERT_ID();

-- Tin 12: https://phongtro123.com/cho-thue-phong-khep-kin-36m2-xuan-phuong-nam-tu-liem-chi-3-trieu-thang-pr716058.html
INSERT INTO `rental_houses` (`landlord_id`, `name`, `address`, `province_code`, `area_label`, `notes`) VALUES
  (@seed_owner4, 'Nhà trọ Xuân Phương', 'Số 28C, ngõ 80/101/32 Đường Xuân Phương, Phường Xuân Phương, Hà Nội', '01', 'Hà Nội', NULL);
SET @seed_r11house = LAST_INSERT_ID();
INSERT INTO `rooms` (`house_id`, `room_number`, `area`, `rent_price`, `deposit_amount`, `max_occupants`, `allow_additional_occupants`, `notes`) VALUES
  (@seed_r11house, 'P101', 36.0, 3000000, 3000000, 3, 1, 'Cọc dự kiến bằng một tháng tiền thuê. Sức chứa xét theo diện tích phòng.');
SET @seed_r11room = LAST_INSERT_ID();
INSERT INTO `files` (`owner_user_id`, `storage_key`, `original_name`, `mime_type`, `size_bytes`, `sha256`, `purpose`, `visibility`, `status`) VALUES
  (@seed_owner4, 'du-lieu-khoi-tao/nha-tro/xuan-phuong.pdf', 'Ho-so-cho-thue-xuan-phuong.pdf', 'application/pdf', 647, 'fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd', 'LANDLORD_PROOF', 'PRIVATE', 'ACTIVE');
SET @seed_r11proof = LAST_INSERT_ID();
INSERT INTO `rental_house_verifications` (`house_id`, `applicant_landlord_id`, `house_version`, `house_snapshot`, `right_type`, `scope_description`, `valid_from`, `status`) VALUES
  (@seed_r11house, @seed_owner4, 1, '{"name":"Nhà trọ Xuân Phương","address":"Số 28C, ngõ 80/101/32 Đường Xuân Phương, Phường Xuân Phương, Hà Nội","provinceCode":"01","localityCode":null,"latitude":null,"longitude":null}', 'OWNER', 'Quyền cho thuê phòng thuộc địa chỉ trong hồ sơ nhà trọ. Hồ sơ giả lập dùng trong môi trường kiểm thử.', @seed_today - INTERVAL 90 DAY, 'PENDING');
SET @seed_r11verification = LAST_INSERT_ID();
INSERT INTO `house_verification_documents` (`verification_id`, `file_id`, `document_type`) VALUES
  (@seed_r11verification, @seed_r11proof, 'OWNER_PROOF');
CALL _v5_validate_house_documents(@seed_r11verification);
UPDATE `rental_house_verifications` SET `status`='APPROVED', `reviewed_by_id`=@seed_admin, `reviewed_at`=@seed_now, `evidence_checked_at`=@seed_now WHERE id=@seed_r11verification;
INSERT INTO `posts` (`landlord_id`, `house_id`, `room_id`, `title`, `content`, `status`, `availability_status`, `availability_confirmed_at`, `availability_expires_at`, `published_at`, `reviewed_at`, `reviewed_by_id`) VALUES
  (@seed_owner4, @seed_r11house, @seed_r11room, 'CHO THUÊ PHÒNG KHÉP KÍN 36M² – XUÂN PHƯƠNG, NAM TỪ LIÊM – CHỈ 3 TRIỆU/THÁNG', 'Ở tầng 3, gần ga Nhổn, Đại học Công nghiệp và Đại học Đông Á. Chủ nhà muốn cho thuê lâu dài, thời hạn hợp đồng tối thiểu một năm.', 'APPROVED', 'OPEN', @seed_now, @seed_now + INTERVAL 30 DAY, @seed_now, @seed_now, @seed_admin);
SET @seed_r11post = LAST_INSERT_ID();
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r11post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/11/13/871102574-122264786564273109-2221305156246182204-n_1794531576.jpg', 0);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r11post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/11/13/875878893-122264786576273109-2246256946172944618-n_1794531576.jpg', 1);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r11post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/11/13/871281720-122264786558273109-3717968252837268792-n_1794531608.jpg', 2);
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r11post, 'Wifi');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r11post, 'WC riêng');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r11post, 'Máy giặt');
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r11house, 'Tiền điện', 'kWh', 3500, 'METERED');
SET @seed_r11hs0 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r11room, @seed_r11house, @seed_r11hs0);
SET @seed_r11rs0 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r11house, 'Tiền nước', 'm³', 20000, 'METERED');
SET @seed_r11hs1 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r11room, @seed_r11house, @seed_r11hs1);
SET @seed_r11rs1 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r11house, 'Internet', 'phòng/tháng', 100000, 'PER_ROOM');
SET @seed_r11hs2 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r11room, @seed_r11house, @seed_r11hs2);
SET @seed_r11rs2 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r11house, 'Vệ sinh khu chung', 'người/tháng', 30000, 'PER_PERSON');
SET @seed_r11hs3 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r11room, @seed_r11house, @seed_r11hs3);
SET @seed_r11rs3 = LAST_INSERT_ID();

-- Tin 13: https://phongtro123.com/trong-phong-4tr-co-linh-gan-aeon-mall-long-bien-pr713562.html
INSERT INTO `rental_houses` (`landlord_id`, `name`, `address`, `province_code`, `area_label`, `notes`) VALUES
  (@seed_owner3, 'Nhà trọ Tư Đình', 'Số 6 ngõ 188/35/14 Đường Tư Đình, Phường Long Biên, Hà Nội', '01', 'Hà Nội', NULL);
SET @seed_r12house = LAST_INSERT_ID();
INSERT INTO `rooms` (`house_id`, `room_number`, `area`, `rent_price`, `deposit_amount`, `max_occupants`, `allow_additional_occupants`, `notes`) VALUES
  (@seed_r12house, 'P101', 25.0, 2500000, 2500000, 2, 1, 'Cọc dự kiến bằng một tháng tiền thuê. Sức chứa xét theo diện tích phòng.');
SET @seed_r12room = LAST_INSERT_ID();
INSERT INTO `files` (`owner_user_id`, `storage_key`, `original_name`, `mime_type`, `size_bytes`, `sha256`, `purpose`, `visibility`, `status`) VALUES
  (@seed_owner3, 'du-lieu-khoi-tao/nha-tro/tu-dinh.pdf', 'Ho-so-cho-thue-tu-dinh.pdf', 'application/pdf', 647, 'fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd', 'LANDLORD_PROOF', 'PRIVATE', 'ACTIVE');
SET @seed_r12proof = LAST_INSERT_ID();
INSERT INTO `rental_house_verifications` (`house_id`, `applicant_landlord_id`, `house_version`, `house_snapshot`, `right_type`, `scope_description`, `valid_from`, `status`) VALUES
  (@seed_r12house, @seed_owner3, 1, '{"name":"Nhà trọ Tư Đình","address":"Số 6 ngõ 188/35/14 Đường Tư Đình, Phường Long Biên, Hà Nội","provinceCode":"01","localityCode":null,"latitude":null,"longitude":null}', 'OWNER', 'Quyền cho thuê phòng thuộc địa chỉ trong hồ sơ nhà trọ. Hồ sơ giả lập dùng trong môi trường kiểm thử.', @seed_today - INTERVAL 90 DAY, 'PENDING');
SET @seed_r12verification = LAST_INSERT_ID();
INSERT INTO `house_verification_documents` (`verification_id`, `file_id`, `document_type`) VALUES
  (@seed_r12verification, @seed_r12proof, 'OWNER_PROOF');
CALL _v5_validate_house_documents(@seed_r12verification);
UPDATE `rental_house_verifications` SET `status`='APPROVED', `reviewed_by_id`=@seed_admin, `reviewed_at`=@seed_now, `evidence_checked_at`=@seed_now WHERE id=@seed_r12verification;
INSERT INTO `posts` (`landlord_id`, `house_id`, `room_id`, `title`, `content`, `status`, `availability_status`, `availability_confirmed_at`, `availability_expires_at`, `published_at`, `reviewed_at`, `reviewed_by_id`) VALUES
  (@seed_owner3, @seed_r12house, @seed_r12room, 'Trống phòng 2tr5 Tư Đình cần cho thuê . Gần AEON MALL Long Biên', 'Khu ở yên tĩnh gần cầu Vĩnh Tuy, cách AEON Mall Long Biên khoảng 300 m. Chủ nhà nhận người đi làm, sinh viên năm cuối hoặc vợ chồng chưa có con.', 'APPROVED', 'OPEN', @seed_now, @seed_now + INTERVAL 30 DAY, @seed_now, @seed_now, @seed_admin);
SET @seed_r12post = LAST_INSERT_ID();
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r12post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/11/02/1791968344081-2279144030379059256-7519835379620783554-6d46e2b03f9ab091f79678aaeaba6ff7_1793606226.jpg', 0);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r12post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/11/02/1791968344092-2279144030379059256-7519835379620783554-cdae5ebbf92b505f224420690515635f_1793606226.jpg', 1);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r12post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/11/02/1791968344102-2279144030379059256-7519835379620783554-8e21641f6a5c8214e1cf3677a497a48e_1793606228.jpg', 2);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r12post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/09/24/z3182725013332-e8ed7252554a4d1a4c250984a3c5969e_1790240779.jpg', 3);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r12post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/09/24/z3182725016617-10a1a50fb5cfabe975f5375b387f7505_1790240782.jpg', 4);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r12post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/09/24/z3182725018425-674f59699683ac31fccc57c4095605f1_1790240782.jpg', 5);
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r12post, 'Wifi');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r12post, 'Cửa sổ');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r12post, 'WC riêng');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r12post, 'Máy giặt');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r12post, 'Chỗ để xe');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r12post, 'Nước nóng');
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r12house, 'Tiền điện', 'kWh', 3500, 'METERED');
SET @seed_r12hs0 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r12room, @seed_r12house, @seed_r12hs0);
SET @seed_r12rs0 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r12house, 'Tiền nước', 'm³', 20000, 'METERED');
SET @seed_r12hs1 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r12room, @seed_r12house, @seed_r12hs1);
SET @seed_r12rs1 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r12house, 'Internet', 'phòng/tháng', 100000, 'PER_ROOM');
SET @seed_r12hs2 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r12room, @seed_r12house, @seed_r12hs2);
SET @seed_r12rs2 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r12house, 'Vệ sinh khu chung', 'người/tháng', 30000, 'PER_PERSON');
SET @seed_r12hs3 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r12room, @seed_r12house, @seed_r12hs3);
SET @seed_r12rs3 = LAST_INSERT_ID();

-- Tin 14: https://phongtro123.com/nha-khep-kin-khu-nhat-tan-tay-ho-hn-pr583316.html
INSERT INTO `rental_houses` (`landlord_id`, `name`, `address`, `province_code`, `area_label`, `notes`) VALUES
  (@seed_owner4, 'Nhà trọ Âu Cơ', 'Đường Âu Cơ, Phường Hồng Hà, Hà Nội', '01', 'Hà Nội', NULL);
SET @seed_r13house = LAST_INSERT_ID();
INSERT INTO `rooms` (`house_id`, `room_number`, `area`, `rent_price`, `deposit_amount`, `max_occupants`, `allow_additional_occupants`, `notes`) VALUES
  (@seed_r13house, 'P101', 35.0, 3000000, 3000000, 3, 1, 'Cọc dự kiến bằng một tháng tiền thuê. Sức chứa xét theo diện tích phòng.');
SET @seed_r13room = LAST_INSERT_ID();
INSERT INTO `files` (`owner_user_id`, `storage_key`, `original_name`, `mime_type`, `size_bytes`, `sha256`, `purpose`, `visibility`, `status`) VALUES
  (@seed_owner4, 'du-lieu-khoi-tao/nha-tro/au-co.pdf', 'Ho-so-cho-thue-au-co.pdf', 'application/pdf', 647, 'fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd', 'LANDLORD_PROOF', 'PRIVATE', 'ACTIVE');
SET @seed_r13proof = LAST_INSERT_ID();
INSERT INTO `rental_house_verifications` (`house_id`, `applicant_landlord_id`, `house_version`, `house_snapshot`, `right_type`, `scope_description`, `valid_from`, `status`) VALUES
  (@seed_r13house, @seed_owner4, 1, '{"name":"Nhà trọ Âu Cơ","address":"Đường Âu Cơ, Phường Hồng Hà, Hà Nội","provinceCode":"01","localityCode":null,"latitude":null,"longitude":null}', 'OWNER', 'Quyền cho thuê phòng thuộc địa chỉ trong hồ sơ nhà trọ. Hồ sơ giả lập dùng trong môi trường kiểm thử.', @seed_today - INTERVAL 90 DAY, 'PENDING');
SET @seed_r13verification = LAST_INSERT_ID();
INSERT INTO `house_verification_documents` (`verification_id`, `file_id`, `document_type`) VALUES
  (@seed_r13verification, @seed_r13proof, 'OWNER_PROOF');
CALL _v5_validate_house_documents(@seed_r13verification);
UPDATE `rental_house_verifications` SET `status`='APPROVED', `reviewed_by_id`=@seed_admin, `reviewed_at`=@seed_now, `evidence_checked_at`=@seed_now WHERE id=@seed_r13verification;
INSERT INTO `posts` (`landlord_id`, `house_id`, `room_id`, `title`, `content`, `status`, `availability_status`, `availability_confirmed_at`, `availability_expires_at`, `published_at`, `reviewed_at`, `reviewed_by_id`) VALUES
  (@seed_owner4, @seed_r13house, @seed_r13room, 'Nhà khép kín khu Nhật Tân, Tây Hồ, HN', 'Gần chợ Nhật Tân, vườn hoa Lạc Long Quân và Lotte Mart Tây Hồ. Ưu tiên gia đình muốn ở ổn định từ một năm trở lên.', 'APPROVED', 'OPEN', @seed_now, @seed_now + INTERVAL 30 DAY, @seed_now, @seed_now, @seed_admin);
SET @seed_r13post = LAST_INSERT_ID();
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r13post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2021/03/02/1b264294-67a4-46b8-af37-da389cb5d953_1614667496.jpg', 0);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r13post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2021/03/02/6852f003-1ae0-4ee2-a74d-5ab625caf47d_1614667496.jpg', 1);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r13post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2021/03/02/3d53b8b9-cd3d-4a12-a9b0-644ba2fbec91_1614667497.jpg', 2);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r13post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2021/03/02/167e44b7-a063-416b-9071-6df9489205da_1614667497.jpg', 3);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r13post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2021/03/02/aac23530-6db9-4d57-ad94-2920dab88b7a_1614667498.jpg', 4);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r13post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2021/03/02/ee7ad032-dcdb-44e1-a124-c5ceb9b8e243_1614667499.jpg', 5);
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r13post, 'Gác lửng');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r13post, 'WC riêng');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r13post, 'Nước nóng');
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r13house, 'Tiền điện', 'kWh', 3500, 'METERED');
SET @seed_r13hs0 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r13room, @seed_r13house, @seed_r13hs0);
SET @seed_r13rs0 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r13house, 'Tiền nước', 'm³', 20000, 'METERED');
SET @seed_r13hs1 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r13room, @seed_r13house, @seed_r13hs1);
SET @seed_r13rs1 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r13house, 'Internet', 'phòng/tháng', 100000, 'PER_ROOM');
SET @seed_r13hs2 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r13room, @seed_r13house, @seed_r13hs2);
SET @seed_r13rs2 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r13house, 'Vệ sinh khu chung', 'người/tháng', 30000, 'PER_PERSON');
SET @seed_r13hs3 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r13room, @seed_r13house, @seed_r13hs3);
SET @seed_r13rs3 = LAST_INSERT_ID();

-- Tin 15: https://phongtro123.com/cho-thue-phong-tai-hem-56-gia-2-4tr-co-ban-cong-rong-nau-an-tai-ngo-89-pr647806.html
INSERT INTO `rental_houses` (`landlord_id`, `name`, `address`, `province_code`, `area_label`, `notes`) VALUES
  (@seed_owner3, 'Nhà trọ Lạc Long Quân', 'Ngõ 89 ngách 38 hẻm 56 số 12 Đường Lạc Long Quân, Phường Ba Đình, Hà Nội', '01', 'Hà Nội', NULL);
SET @seed_r14house = LAST_INSERT_ID();
INSERT INTO `rooms` (`house_id`, `room_number`, `area`, `rent_price`, `deposit_amount`, `max_occupants`, `allow_additional_occupants`, `notes`) VALUES
  (@seed_r14house, 'P101', 19.0, 2400000, 2400000, 2, 1, 'Cọc dự kiến bằng một tháng tiền thuê. Sức chứa xét theo diện tích phòng.');
SET @seed_r14room = LAST_INSERT_ID();
INSERT INTO `files` (`owner_user_id`, `storage_key`, `original_name`, `mime_type`, `size_bytes`, `sha256`, `purpose`, `visibility`, `status`) VALUES
  (@seed_owner3, 'du-lieu-khoi-tao/nha-tro/lac-long-quan.pdf', 'Ho-so-cho-thue-lac-long-quan.pdf', 'application/pdf', 647, 'fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd', 'LANDLORD_PROOF', 'PRIVATE', 'ACTIVE');
SET @seed_r14proof = LAST_INSERT_ID();
INSERT INTO `rental_house_verifications` (`house_id`, `applicant_landlord_id`, `house_version`, `house_snapshot`, `right_type`, `scope_description`, `valid_from`, `status`) VALUES
  (@seed_r14house, @seed_owner3, 1, '{"name":"Nhà trọ Lạc Long Quân","address":"Ngõ 89 ngách 38 hẻm 56 số 12 Đường Lạc Long Quân, Phường Ba Đình, Hà Nội","provinceCode":"01","localityCode":null,"latitude":null,"longitude":null}', 'OWNER', 'Quyền cho thuê phòng thuộc địa chỉ trong hồ sơ nhà trọ. Hồ sơ giả lập dùng trong môi trường kiểm thử.', @seed_today - INTERVAL 90 DAY, 'PENDING');
SET @seed_r14verification = LAST_INSERT_ID();
INSERT INTO `house_verification_documents` (`verification_id`, `file_id`, `document_type`) VALUES
  (@seed_r14verification, @seed_r14proof, 'OWNER_PROOF');
CALL _v5_validate_house_documents(@seed_r14verification);
UPDATE `rental_house_verifications` SET `status`='APPROVED', `reviewed_by_id`=@seed_admin, `reviewed_at`=@seed_now, `evidence_checked_at`=@seed_now WHERE id=@seed_r14verification;
INSERT INTO `posts` (`landlord_id`, `house_id`, `room_id`, `title`, `content`, `status`, `availability_status`, `availability_confirmed_at`, `availability_expires_at`, `published_at`, `reviewed_at`, `reviewed_by_id`) VALUES
  (@seed_owner3, @seed_r14house, @seed_r14room, 'Cho thuê phòng tại hẻm 56, giá 2.4tr, có ban công rộng, nấu ăn tại Ngõ 89', 'Người thuê được sử dụng trọn tầng 5 và có thể nấu ăn tại nhà. Lưu ý cần xuống tầng 1 để sử dụng nhà vệ sinh.', 'APPROVED', 'OPEN', @seed_now, @seed_now + INTERVAL 30 DAY, @seed_now, @seed_now, @seed_admin);
SET @seed_r14post = LAST_INSERT_ID();
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r14post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2024/03/02/417498499-949390436747715-8933503454347832153-n_1709364872.jpg', 0);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r14post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2024/03/02/417523483-949390630081029-9166662435139849031-n_1709364872.jpg', 1);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r14post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2024/03/02/417547908-949390633414362-7193917740431618824-n_1709364873.jpg', 2);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r14post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2024/03/02/417562236-949390460081046-2617473266063387769-n_1709364873.jpg', 3);
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r14post, 'Ban công');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r14post, 'Máy giặt');
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r14house, 'Tiền điện', 'kWh', 3500, 'METERED');
SET @seed_r14hs0 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r14room, @seed_r14house, @seed_r14hs0);
SET @seed_r14rs0 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r14house, 'Tiền nước', 'm³', 20000, 'METERED');
SET @seed_r14hs1 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r14room, @seed_r14house, @seed_r14hs1);
SET @seed_r14rs1 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r14house, 'Internet', 'phòng/tháng', 100000, 'PER_ROOM');
SET @seed_r14hs2 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r14room, @seed_r14house, @seed_r14hs2);
SET @seed_r14rs2 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r14house, 'Vệ sinh khu chung', 'người/tháng', 30000, 'PER_PERSON');
SET @seed_r14hs3 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r14room, @seed_r14house, @seed_r14hs3);
SET @seed_r14rs3 = LAST_INSERT_ID();

-- Tin 16: https://phongtro123.com/tim-nguoi-o-ghep-khu-vuc-hai-ba-trung-pr689460.html
INSERT INTO `rental_houses` (`landlord_id`, `name`, `address`, `province_code`, `area_label`, `notes`) VALUES
  (@seed_owner4, 'Nhà trọ Mạc Thị Bưởi', '15 Phố Mạc Thị Bưởi, Phường Vĩnh Tuy, Hà Nội', '01', 'Hà Nội', NULL);
SET @seed_r15house = LAST_INSERT_ID();
INSERT INTO `rooms` (`house_id`, `room_number`, `area`, `rent_price`, `deposit_amount`, `max_occupants`, `allow_additional_occupants`, `notes`) VALUES
  (@seed_r15house, 'P101', 30.0, 4000000, 4000000, 3, 1, 'Cọc dự kiến bằng một tháng tiền thuê. Sức chứa xét theo diện tích phòng.');
SET @seed_r15room = LAST_INSERT_ID();
INSERT INTO `files` (`owner_user_id`, `storage_key`, `original_name`, `mime_type`, `size_bytes`, `sha256`, `purpose`, `visibility`, `status`) VALUES
  (@seed_owner4, 'du-lieu-khoi-tao/nha-tro/mac-thi-buoi.pdf', 'Ho-so-cho-thue-mac-thi-buoi.pdf', 'application/pdf', 647, 'fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd', 'LANDLORD_PROOF', 'PRIVATE', 'ACTIVE');
SET @seed_r15proof = LAST_INSERT_ID();
INSERT INTO `rental_house_verifications` (`house_id`, `applicant_landlord_id`, `house_version`, `house_snapshot`, `right_type`, `scope_description`, `valid_from`, `status`) VALUES
  (@seed_r15house, @seed_owner4, 1, '{"name":"Nhà trọ Mạc Thị Bưởi","address":"15 Phố Mạc Thị Bưởi, Phường Vĩnh Tuy, Hà Nội","provinceCode":"01","localityCode":null,"latitude":null,"longitude":null}', 'OWNER', 'Quyền cho thuê phòng thuộc địa chỉ trong hồ sơ nhà trọ. Hồ sơ giả lập dùng trong môi trường kiểm thử.', @seed_today - INTERVAL 90 DAY, 'PENDING');
SET @seed_r15verification = LAST_INSERT_ID();
INSERT INTO `house_verification_documents` (`verification_id`, `file_id`, `document_type`) VALUES
  (@seed_r15verification, @seed_r15proof, 'OWNER_PROOF');
CALL _v5_validate_house_documents(@seed_r15verification);
UPDATE `rental_house_verifications` SET `status`='APPROVED', `reviewed_by_id`=@seed_admin, `reviewed_at`=@seed_now, `evidence_checked_at`=@seed_now WHERE id=@seed_r15verification;
INSERT INTO `posts` (`landlord_id`, `house_id`, `room_id`, `title`, `content`, `status`, `availability_status`, `availability_confirmed_at`, `availability_expires_at`, `published_at`, `reviewed_at`, `reviewed_by_id`) VALUES
  (@seed_owner4, @seed_r15house, @seed_r15room, 'Cho thuê 1 phòng trong chung cư Hòa Bình Green, khu vực hai bà trưng', 'Tìm bạn nữ ở cùng căn hộ tại tòa B. Ưu tiên người đã đi làm, gọn gàng và có ý thức giữ gìn không gian chung.', 'APPROVED', 'OPEN', @seed_now, @seed_now + INTERVAL 30 DAY, @seed_now, @seed_now, @seed_admin);
SET @seed_r15post = LAST_INSERT_ID();
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r15post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2025/08/18/image_1755479569.jpg', 0);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r15post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2025/08/18/image_1755479592.jpg', 1);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r15post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2025/08/18/image_1755479614.jpg', 2);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r15post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/11/07/img-1695_1794017220.jpg', 3);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r15post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/11/07/img-1694_1794017220.jpg', 4);
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r15house, 'Tiền điện', 'kWh', 3500, 'METERED');
SET @seed_r15hs0 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r15room, @seed_r15house, @seed_r15hs0);
SET @seed_r15rs0 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r15house, 'Tiền nước', 'm³', 20000, 'METERED');
SET @seed_r15hs1 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r15room, @seed_r15house, @seed_r15hs1);
SET @seed_r15rs1 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r15house, 'Internet', 'phòng/tháng', 100000, 'PER_ROOM');
SET @seed_r15hs2 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r15room, @seed_r15house, @seed_r15hs2);
SET @seed_r15rs2 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r15house, 'Vệ sinh khu chung', 'người/tháng', 30000, 'PER_PERSON');
SET @seed_r15hs3 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r15room, @seed_r15house, @seed_r15hs3);
SET @seed_r15rs3 = LAST_INSERT_ID();

-- Tin 17: https://phongtro123.com/cho-thue-phong-o-nha-rieng-3-5-tang-gia-2-5-tr-th-ngo-254d-minh-khai-ha-noi-pr703188.html
INSERT INTO `rental_houses` (`landlord_id`, `name`, `address`, `province_code`, `area_label`, `notes`) VALUES
  (@seed_owner3, 'Nhà trọ Minh Khai', 'Ngõ 254D Đường Minh Khai, Phường Tương Mai, Hà Nội', '01', 'Hà Nội', NULL);
SET @seed_r16house = LAST_INSERT_ID();
INSERT INTO `rooms` (`house_id`, `room_number`, `area`, `rent_price`, `deposit_amount`, `max_occupants`, `allow_additional_occupants`, `notes`) VALUES
  (@seed_r16house, 'P101', 15.0, 1700000, 1700000, 2, 1, 'Cọc dự kiến bằng một tháng tiền thuê. Sức chứa xét theo diện tích phòng.');
SET @seed_r16room = LAST_INSERT_ID();
INSERT INTO `files` (`owner_user_id`, `storage_key`, `original_name`, `mime_type`, `size_bytes`, `sha256`, `purpose`, `visibility`, `status`) VALUES
  (@seed_owner3, 'du-lieu-khoi-tao/nha-tro/minh-khai.pdf', 'Ho-so-cho-thue-minh-khai.pdf', 'application/pdf', 647, 'fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd', 'LANDLORD_PROOF', 'PRIVATE', 'ACTIVE');
SET @seed_r16proof = LAST_INSERT_ID();
INSERT INTO `rental_house_verifications` (`house_id`, `applicant_landlord_id`, `house_version`, `house_snapshot`, `right_type`, `scope_description`, `valid_from`, `status`) VALUES
  (@seed_r16house, @seed_owner3, 1, '{"name":"Nhà trọ Minh Khai","address":"Ngõ 254D Đường Minh Khai, Phường Tương Mai, Hà Nội","provinceCode":"01","localityCode":null,"latitude":null,"longitude":null}', 'OWNER', 'Quyền cho thuê phòng thuộc địa chỉ trong hồ sơ nhà trọ. Hồ sơ giả lập dùng trong môi trường kiểm thử.', @seed_today - INTERVAL 90 DAY, 'PENDING');
SET @seed_r16verification = LAST_INSERT_ID();
INSERT INTO `house_verification_documents` (`verification_id`, `file_id`, `document_type`) VALUES
  (@seed_r16verification, @seed_r16proof, 'OWNER_PROOF');
CALL _v5_validate_house_documents(@seed_r16verification);
UPDATE `rental_house_verifications` SET `status`='APPROVED', `reviewed_by_id`=@seed_admin, `reviewed_at`=@seed_now, `evidence_checked_at`=@seed_now WHERE id=@seed_r16verification;
INSERT INTO `posts` (`landlord_id`, `house_id`, `room_id`, `title`, `content`, `status`, `availability_status`, `availability_confirmed_at`, `availability_expires_at`, `published_at`, `reviewed_at`, `reviewed_by_id`) VALUES
  (@seed_owner3, @seed_r16house, @seed_r16room, 'Cho thuê phòng ở nhà riêng 3,5 tầng, giá 1,7 tr/th, ngõ 254D Minh Khai, Hà Nội', 'Dành cho nữ, không chung chủ và tự do giờ giấc. Từ đây tiện đi đến hồ Đền Lừ và các trường Kinh tế Quốc dân, Bách khoa, Xây dựng.', 'APPROVED', 'OPEN', @seed_now, @seed_now + INTERVAL 30 DAY, @seed_now, @seed_now, @seed_admin);
SET @seed_r16post = LAST_INSERT_ID();
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r16post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/03/18/20191110-151751_1773804562.jpg', 0);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r16post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/11/11/p1_1794409993.jpg', 1);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r16post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/11/11/p2_1794410901.jpg', 2);
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r16post, 'Cửa sổ');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r16post, 'Máy giặt');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r16post, 'Tủ lạnh');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r16post, 'Chỗ để xe');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r16post, 'Giờ giấc tự do');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r16post, 'Nước nóng');
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r16house, 'Tiền điện', 'kWh', 3500, 'METERED');
SET @seed_r16hs0 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r16room, @seed_r16house, @seed_r16hs0);
SET @seed_r16rs0 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r16house, 'Tiền nước', 'm³', 20000, 'METERED');
SET @seed_r16hs1 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r16room, @seed_r16house, @seed_r16hs1);
SET @seed_r16rs1 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r16house, 'Internet', 'phòng/tháng', 100000, 'PER_ROOM');
SET @seed_r16hs2 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r16room, @seed_r16house, @seed_r16hs2);
SET @seed_r16rs2 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r16house, 'Vệ sinh khu chung', 'người/tháng', 30000, 'PER_PERSON');
SET @seed_r16hs3 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r16room, @seed_r16house, @seed_r16hs3);
SET @seed_r16rs3 = LAST_INSERT_ID();

-- Tin 18: https://phongtro123.com/cho-thue-phong-tro-tai-nguyen-an-ninh-truong-dinh-gan-dhkt-xd-bk-pr315520.html
INSERT INTO `rental_houses` (`landlord_id`, `name`, `address`, `province_code`, `area_label`, `notes`) VALUES
  (@seed_owner4, 'Nhà trọ Nguyễn An Ninh', '57/35 Đường Nguyễn An Ninh, Phường Tương Mai, Hà Nội', '01', 'Hà Nội', NULL);
SET @seed_r17house = LAST_INSERT_ID();
INSERT INTO `rooms` (`house_id`, `room_number`, `area`, `rent_price`, `deposit_amount`, `max_occupants`, `allow_additional_occupants`, `notes`) VALUES
  (@seed_r17house, 'P101', 25.0, 3500000, 3500000, 2, 1, 'Cọc dự kiến bằng một tháng tiền thuê. Sức chứa xét theo diện tích phòng.');
SET @seed_r17room = LAST_INSERT_ID();
INSERT INTO `files` (`owner_user_id`, `storage_key`, `original_name`, `mime_type`, `size_bytes`, `sha256`, `purpose`, `visibility`, `status`) VALUES
  (@seed_owner4, 'du-lieu-khoi-tao/nha-tro/nguyen-an-ninh.pdf', 'Ho-so-cho-thue-nguyen-an-ninh.pdf', 'application/pdf', 647, 'fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd', 'LANDLORD_PROOF', 'PRIVATE', 'ACTIVE');
SET @seed_r17proof = LAST_INSERT_ID();
INSERT INTO `rental_house_verifications` (`house_id`, `applicant_landlord_id`, `house_version`, `house_snapshot`, `right_type`, `scope_description`, `valid_from`, `status`) VALUES
  (@seed_r17house, @seed_owner4, 1, '{"name":"Nhà trọ Nguyễn An Ninh","address":"57/35 Đường Nguyễn An Ninh, Phường Tương Mai, Hà Nội","provinceCode":"01","localityCode":null,"latitude":null,"longitude":null}', 'OWNER', 'Quyền cho thuê phòng thuộc địa chỉ trong hồ sơ nhà trọ. Hồ sơ giả lập dùng trong môi trường kiểm thử.', @seed_today - INTERVAL 90 DAY, 'PENDING');
SET @seed_r17verification = LAST_INSERT_ID();
INSERT INTO `house_verification_documents` (`verification_id`, `file_id`, `document_type`) VALUES
  (@seed_r17verification, @seed_r17proof, 'OWNER_PROOF');
CALL _v5_validate_house_documents(@seed_r17verification);
UPDATE `rental_house_verifications` SET `status`='APPROVED', `reviewed_by_id`=@seed_admin, `reviewed_at`=@seed_now, `evidence_checked_at`=@seed_now WHERE id=@seed_r17verification;
INSERT INTO `posts` (`landlord_id`, `house_id`, `room_id`, `title`, `content`, `status`, `availability_status`, `availability_confirmed_at`, `availability_expires_at`, `published_at`, `reviewed_at`, `reviewed_by_id`) VALUES
  (@seed_owner4, @seed_r17house, @seed_r17room, 'Cho thuê phòng tại Nguyễn An Ninh, Trương Định gần ĐHKT, XD, BK', 'Ô tô có thể đón khách ngay trước cửa nhà. Gần Đại học Kinh tế Quốc dân, Đại học Xây dựng và Đại học Bách khoa Hà Nội.', 'APPROVED', 'OPEN', @seed_now, @seed_now + INTERVAL 30 DAY, @seed_now, @seed_now, @seed_admin);
SET @seed_r17post = LAST_INSERT_ID();
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r17post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2020/12/01/mt001_1606798356.jpg', 0);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r17post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/11/06/p73_1793983528.jpg', 1);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r17post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/05/01/z7781842667345-76204179ec42e1b438b49675bfeb1add_1777646236.jpg', 2);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r17post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/11/06/b004_1793983619.jpg', 3);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r17post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/05/01/b007_1777646264.jpg', 4);
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r17post, 'Máy lạnh');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r17post, 'WC riêng');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r17post, 'Máy giặt');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r17post, 'Tủ lạnh');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r17post, 'Chỗ để xe');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r17post, 'Bếp');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r17post, 'Nước nóng');
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r17house, 'Tiền điện', 'kWh', 3500, 'METERED');
SET @seed_r17hs0 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r17room, @seed_r17house, @seed_r17hs0);
SET @seed_r17rs0 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r17house, 'Tiền nước', 'm³', 20000, 'METERED');
SET @seed_r17hs1 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r17room, @seed_r17house, @seed_r17hs1);
SET @seed_r17rs1 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r17house, 'Internet', 'phòng/tháng', 100000, 'PER_ROOM');
SET @seed_r17hs2 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r17room, @seed_r17house, @seed_r17hs2);
SET @seed_r17rs2 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r17house, 'Vệ sinh khu chung', 'người/tháng', 30000, 'PER_PERSON');
SET @seed_r17hs3 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r17room, @seed_r17house, @seed_r17hs3);
SET @seed_r17rs3 = LAST_INSERT_ID();

-- Tin 19: https://phongtro123.com/cho-thue-phong-tro-homestay-khep-kin-o-ngo-192-kim-giang-pr602927.html
INSERT INTO `rental_houses` (`landlord_id`, `name`, `address`, `province_code`, `area_label`, `notes`) VALUES
  (@seed_owner3, 'Nhà trọ Kim Giang', 'Ngõ 192 Đường Kim Giang, Phường Khương Đình, Hà Nội', '01', 'Hà Nội', NULL);
SET @seed_r18house = LAST_INSERT_ID();
INSERT INTO `rooms` (`house_id`, `room_number`, `area`, `rent_price`, `deposit_amount`, `max_occupants`, `allow_additional_occupants`, `notes`) VALUES
  (@seed_r18house, 'P101', 30.0, 3300000, 3300000, 3, 1, 'Cọc dự kiến bằng một tháng tiền thuê. Sức chứa xét theo diện tích phòng.');
SET @seed_r18room = LAST_INSERT_ID();
INSERT INTO `files` (`owner_user_id`, `storage_key`, `original_name`, `mime_type`, `size_bytes`, `sha256`, `purpose`, `visibility`, `status`) VALUES
  (@seed_owner3, 'du-lieu-khoi-tao/nha-tro/kim-giang.pdf', 'Ho-so-cho-thue-kim-giang.pdf', 'application/pdf', 647, 'fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd', 'LANDLORD_PROOF', 'PRIVATE', 'ACTIVE');
SET @seed_r18proof = LAST_INSERT_ID();
INSERT INTO `rental_house_verifications` (`house_id`, `applicant_landlord_id`, `house_version`, `house_snapshot`, `right_type`, `scope_description`, `valid_from`, `status`) VALUES
  (@seed_r18house, @seed_owner3, 1, '{"name":"Nhà trọ Kim Giang","address":"Ngõ 192 Đường Kim Giang, Phường Khương Đình, Hà Nội","provinceCode":"01","localityCode":null,"latitude":null,"longitude":null}', 'OWNER', 'Quyền cho thuê phòng thuộc địa chỉ trong hồ sơ nhà trọ. Hồ sơ giả lập dùng trong môi trường kiểm thử.', @seed_today - INTERVAL 90 DAY, 'PENDING');
SET @seed_r18verification = LAST_INSERT_ID();
INSERT INTO `house_verification_documents` (`verification_id`, `file_id`, `document_type`) VALUES
  (@seed_r18verification, @seed_r18proof, 'OWNER_PROOF');
CALL _v5_validate_house_documents(@seed_r18verification);
UPDATE `rental_house_verifications` SET `status`='APPROVED', `reviewed_by_id`=@seed_admin, `reviewed_at`=@seed_now, `evidence_checked_at`=@seed_now WHERE id=@seed_r18verification;
INSERT INTO `posts` (`landlord_id`, `house_id`, `room_id`, `title`, `content`, `status`, `availability_status`, `availability_confirmed_at`, `availability_expires_at`, `published_at`, `reviewed_at`, `reviewed_by_id`) VALUES
  (@seed_owner3, @seed_r18house, @seed_r18room, 'Cho Thuê CCMN 3,3TR Khép Kín Full Đồ và Máy Giặt Máy Sấy Tại 192 Kim Giang', 'Quanh nhà có trường học, chợ và siêu thị. Giờ giấc tự do, chủ nhà ưu tiên các bạn thuê theo nhóm.', 'APPROVED', 'OPEN', @seed_now, @seed_now + INTERVAL 30 DAY, @seed_now, @seed_now, @seed_admin);
SET @seed_r18post = LAST_INSERT_ID();
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r18post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2023/03/13/z3890356541633-84d2be345b9c751261718a7a1497e7dd_1678688835.jpg', 0);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r18post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2023/05/22/z3527691681962-ba01247358a8961fa42e56f4bf3a4006_1684688580.jpg', 1);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r18post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2023/09/20/z3527691676014-bc70f384bcb6704f6e86fcab72441269_1695186049.jpg', 2);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r18post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2025/10/15/z3890356534315-bff6df343c02f581dde081f8df1ab58a_1760501960.jpg', 3);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r18post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2023/01/10/739cafa31429934de642d6818e5e13e3_1673321482.jpg', 4);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r18post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2023/01/10/4a4a611568903150f2a02316f26aed65_1673321477.jpg', 5);
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r18post, 'Máy lạnh');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r18post, 'Wifi');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r18post, 'WC riêng');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r18post, 'Máy giặt');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r18post, 'Tủ lạnh');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r18post, 'Thang máy');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r18post, 'Giờ giấc tự do');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r18post, 'Nước nóng');
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r18house, 'Tiền điện', 'kWh', 3500, 'METERED');
SET @seed_r18hs0 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r18room, @seed_r18house, @seed_r18hs0);
SET @seed_r18rs0 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r18house, 'Tiền nước', 'm³', 20000, 'METERED');
SET @seed_r18hs1 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r18room, @seed_r18house, @seed_r18hs1);
SET @seed_r18rs1 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r18house, 'Internet', 'phòng/tháng', 100000, 'PER_ROOM');
SET @seed_r18hs2 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r18room, @seed_r18house, @seed_r18hs2);
SET @seed_r18rs2 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r18house, 'Vệ sinh khu chung', 'người/tháng', 30000, 'PER_PERSON');
SET @seed_r18hs3 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r18room, @seed_r18house, @seed_r18hs3);
SET @seed_r18rs3 = LAST_INSERT_ID();

-- Tin 20: https://phongtro123.com/cho-thue-phong-tai-nha-mat-pho-395-thuy-khue-du-noi-that-dieu-hoa-may-giat-wifi-2-pr711699.html
INSERT INTO `rental_houses` (`landlord_id`, `name`, `address`, `province_code`, `area_label`, `notes`) VALUES
  (@seed_owner4, 'Nhà trọ Thụy Khuê', '395 đường Thụy Khuê, Phường Tây Hồ, Hà Nội', '01', 'Hà Nội', NULL);
SET @seed_r19house = LAST_INSERT_ID();
INSERT INTO `rooms` (`house_id`, `room_number`, `area`, `rent_price`, `deposit_amount`, `max_occupants`, `allow_additional_occupants`, `notes`) VALUES
  (@seed_r19house, 'P101', 15.0, 2600000, 2600000, 2, 1, 'Cọc dự kiến bằng một tháng tiền thuê. Sức chứa xét theo diện tích phòng.');
SET @seed_r19room = LAST_INSERT_ID();
INSERT INTO `files` (`owner_user_id`, `storage_key`, `original_name`, `mime_type`, `size_bytes`, `sha256`, `purpose`, `visibility`, `status`) VALUES
  (@seed_owner4, 'du-lieu-khoi-tao/nha-tro/thuy-khue.pdf', 'Ho-so-cho-thue-thuy-khue.pdf', 'application/pdf', 647, 'fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd', 'LANDLORD_PROOF', 'PRIVATE', 'ACTIVE');
SET @seed_r19proof = LAST_INSERT_ID();
INSERT INTO `rental_house_verifications` (`house_id`, `applicant_landlord_id`, `house_version`, `house_snapshot`, `right_type`, `scope_description`, `valid_from`, `status`) VALUES
  (@seed_r19house, @seed_owner4, 1, '{"name":"Nhà trọ Thụy Khuê","address":"395 đường Thụy Khuê, Phường Tây Hồ, Hà Nội","provinceCode":"01","localityCode":null,"latitude":null,"longitude":null}', 'OWNER', 'Quyền cho thuê phòng thuộc địa chỉ trong hồ sơ nhà trọ. Hồ sơ giả lập dùng trong môi trường kiểm thử.', @seed_today - INTERVAL 90 DAY, 'PENDING');
SET @seed_r19verification = LAST_INSERT_ID();
INSERT INTO `house_verification_documents` (`verification_id`, `file_id`, `document_type`) VALUES
  (@seed_r19verification, @seed_r19proof, 'OWNER_PROOF');
CALL _v5_validate_house_documents(@seed_r19verification);
UPDATE `rental_house_verifications` SET `status`='APPROVED', `reviewed_by_id`=@seed_admin, `reviewed_at`=@seed_now, `evidence_checked_at`=@seed_now WHERE id=@seed_r19verification;
INSERT INTO `posts` (`landlord_id`, `house_id`, `room_id`, `title`, `content`, `status`, `availability_status`, `availability_confirmed_at`, `availability_expires_at`, `published_at`, `reviewed_at`, `reviewed_by_id`) VALUES
  (@seed_owner4, @seed_r19house, @seed_r19room, 'CHO THUÊ PHÒNG TẠI NHÀ MẶT PHỐ 395 THỤY KHUÊ ĐỦ NỘI THẤT, ĐIỀU HÒA, MÁY GIẶT, WIFI', 'Nhà có hai mặt phố, một bên là Thụy Khuê, một bên là Đồng Cổ. Có thể đi bộ ra Hồ Tây, gần chợ Bưởi và Bệnh viện Thu Cúc.', 'APPROVED', 'OPEN', @seed_now, @seed_now + INTERVAL 30 DAY, @seed_now, @seed_now, @seed_admin);
SET @seed_r19post = LAST_INSERT_ID();
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r19post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/08/18/z7555259973327-d4a3586d3ec6cb077343a1eeb6711546_1787020132.jpg', 0);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r19post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/08/18/z7555259972951-e483f81f79c25c572169a44011b76470_1787020139.jpg', 1);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r19post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/08/18/z7566945131817-44d89fa08d635399294293eddafeb41e_1787020144.jpg', 2);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r19post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/08/18/z7566945181262-784ba078b93436189bd362e9d8ea5b9e_1787020147.jpg', 3);
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r19post, 'Máy lạnh');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r19post, 'Wifi');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r19post, 'Ban công');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r19post, 'Cửa sổ');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r19post, 'Máy giặt');
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r19house, 'Tiền điện', 'kWh', 3500, 'METERED');
SET @seed_r19hs0 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r19room, @seed_r19house, @seed_r19hs0);
SET @seed_r19rs0 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r19house, 'Tiền nước', 'm³', 20000, 'METERED');
SET @seed_r19hs1 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r19room, @seed_r19house, @seed_r19hs1);
SET @seed_r19rs1 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r19house, 'Internet', 'phòng/tháng', 100000, 'PER_ROOM');
SET @seed_r19hs2 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r19room, @seed_r19house, @seed_r19hs2);
SET @seed_r19rs2 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r19house, 'Vệ sinh khu chung', 'người/tháng', 30000, 'PER_PERSON');
SET @seed_r19hs3 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r19room, @seed_r19house, @seed_r19hs3);
SET @seed_r19rs3 = LAST_INSERT_ID();

-- Tin 21: https://phongtro123.com/phong-cho-thue-410-vo-nguyen-giap-da-nang-pr715719.html
INSERT INTO `rental_houses` (`landlord_id`, `name`, `address`, `province_code`, `area_label`, `notes`) VALUES
  (@seed_owner5, 'Nhà trọ Võ Nguyên Giáp', '410 Đường Võ Nguyên Giáp, Phường Ngũ Hành Sơn, Đà Nẵng', '48', 'Đà Nẵng', NULL);
SET @seed_r20house = LAST_INSERT_ID();
INSERT INTO `rooms` (`house_id`, `room_number`, `area`, `rent_price`, `deposit_amount`, `max_occupants`, `allow_additional_occupants`, `notes`) VALUES
  (@seed_r20house, 'P101', 20.0, 3900000, 3900000, 2, 1, 'Cọc dự kiến bằng một tháng tiền thuê. Sức chứa xét theo diện tích phòng.');
SET @seed_r20room = LAST_INSERT_ID();
INSERT INTO `files` (`owner_user_id`, `storage_key`, `original_name`, `mime_type`, `size_bytes`, `sha256`, `purpose`, `visibility`, `status`) VALUES
  (@seed_owner5, 'du-lieu-khoi-tao/nha-tro/vo-nguyen-giap.pdf', 'Ho-so-cho-thue-vo-nguyen-giap.pdf', 'application/pdf', 647, 'fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd', 'LANDLORD_PROOF', 'PRIVATE', 'ACTIVE');
SET @seed_r20proof = LAST_INSERT_ID();
INSERT INTO `rental_house_verifications` (`house_id`, `applicant_landlord_id`, `house_version`, `house_snapshot`, `right_type`, `scope_description`, `valid_from`, `status`) VALUES
  (@seed_r20house, @seed_owner5, 1, '{"name":"Nhà trọ Võ Nguyên Giáp","address":"410 Đường Võ Nguyên Giáp, Phường Ngũ Hành Sơn, Đà Nẵng","provinceCode":"48","localityCode":null,"latitude":null,"longitude":null}', 'OWNER', 'Quyền cho thuê phòng thuộc địa chỉ trong hồ sơ nhà trọ. Hồ sơ giả lập dùng trong môi trường kiểm thử.', @seed_today - INTERVAL 90 DAY, 'PENDING');
SET @seed_r20verification = LAST_INSERT_ID();
INSERT INTO `house_verification_documents` (`verification_id`, `file_id`, `document_type`) VALUES
  (@seed_r20verification, @seed_r20proof, 'OWNER_PROOF');
CALL _v5_validate_house_documents(@seed_r20verification);
UPDATE `rental_house_verifications` SET `status`='APPROVED', `reviewed_by_id`=@seed_admin, `reviewed_at`=@seed_now, `evidence_checked_at`=@seed_now WHERE id=@seed_r20verification;
INSERT INTO `posts` (`landlord_id`, `house_id`, `room_id`, `title`, `content`, `status`, `availability_status`, `availability_confirmed_at`, `availability_expires_at`, `published_at`, `reviewed_at`, `reviewed_by_id`) VALUES
  (@seed_owner5, @seed_r20house, @seed_r20room, 'PHÒNG CHO THUÊ – 410 VÕ NGUYÊN GIÁP, ĐÀ NẴNG', 'Chỉ mất vài phút đi bộ ra biển Mỹ Khê. Gần Đại học Kinh tế Đà Nẵng, phù hợp với sinh viên hoặc người đi làm muốn ở lâu dài. Không chung chủ.', 'APPROVED', 'OPEN', @seed_now, @seed_now + INTERVAL 30 DAY, @seed_now, @seed_now, @seed_admin);
SET @seed_r20post = LAST_INSERT_ID();
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r20post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/11/06/1793173396314-196440184262168613-5216912787822216698-daac96f9ef8f17c25b88c46b52e5c6bc_1793952093.jpg', 0);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r20post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/11/06/1793173346516-196440184262168613-5216912787822216698-944839b9360c1ed7b2415dc691e53e9a_1793952093.jpg', 1);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r20post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/11/06/1793173346503-196440184262168613-5216912787822216698-626d8e9d1d027bf5928dc2f179f87ef2_1793952095.jpg', 2);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r20post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/11/06/1793173346530-196440184262168613-5216912787822216698-af336621ef473c48b983f5ad6f011ba1_1793952095.jpg', 3);
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r20post, 'Máy lạnh');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r20post, 'Wifi');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r20post, 'WC riêng');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r20post, 'Giờ giấc tự do');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r20post, 'Nước nóng');
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r20house, 'Tiền điện', 'kWh', 3500, 'METERED');
SET @seed_r20hs0 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r20room, @seed_r20house, @seed_r20hs0);
SET @seed_r20rs0 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r20house, 'Tiền nước', 'm³', 20000, 'METERED');
SET @seed_r20hs1 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r20room, @seed_r20house, @seed_r20hs1);
SET @seed_r20rs1 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r20house, 'Internet', 'phòng/tháng', 100000, 'PER_ROOM');
SET @seed_r20hs2 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r20room, @seed_r20house, @seed_r20hs2);
SET @seed_r20rs2 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r20house, 'Vệ sinh khu chung', 'người/tháng', 30000, 'PER_PERSON');
SET @seed_r20hs3 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r20room, @seed_r20house, @seed_r20hs3);
SET @seed_r20rs3 = LAST_INSERT_ID();

-- Tin 22: https://phongtro123.com/cho-thue-phong-tro-sinh-vien-gia-re-2-5tr-thang-pr716080.html
INSERT INTO `rental_houses` (`landlord_id`, `name`, `address`, `province_code`, `area_label`, `notes`) VALUES
  (@seed_owner6, 'Nhà trọ Kiều Phụng', '168 Đường Kiều Phụng, Phường Hòa Xuân, Đà Nẵng', '48', 'Đà Nẵng', NULL);
SET @seed_r21house = LAST_INSERT_ID();
INSERT INTO `rooms` (`house_id`, `room_number`, `area`, `rent_price`, `deposit_amount`, `max_occupants`, `allow_additional_occupants`, `notes`) VALUES
  (@seed_r21house, 'P101', 40.0, 2500000, 2500000, 4, 1, 'Cọc dự kiến bằng một tháng tiền thuê. Sức chứa xét theo diện tích phòng.');
SET @seed_r21room = LAST_INSERT_ID();
INSERT INTO `files` (`owner_user_id`, `storage_key`, `original_name`, `mime_type`, `size_bytes`, `sha256`, `purpose`, `visibility`, `status`) VALUES
  (@seed_owner6, 'du-lieu-khoi-tao/nha-tro/kieu-phung.pdf', 'Ho-so-cho-thue-kieu-phung.pdf', 'application/pdf', 647, 'fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd', 'LANDLORD_PROOF', 'PRIVATE', 'ACTIVE');
SET @seed_r21proof = LAST_INSERT_ID();
INSERT INTO `rental_house_verifications` (`house_id`, `applicant_landlord_id`, `house_version`, `house_snapshot`, `right_type`, `scope_description`, `valid_from`, `status`) VALUES
  (@seed_r21house, @seed_owner6, 1, '{"name":"Nhà trọ Kiều Phụng","address":"168 Đường Kiều Phụng, Phường Hòa Xuân, Đà Nẵng","provinceCode":"48","localityCode":null,"latitude":null,"longitude":null}', 'OWNER', 'Quyền cho thuê phòng thuộc địa chỉ trong hồ sơ nhà trọ. Hồ sơ giả lập dùng trong môi trường kiểm thử.', @seed_today - INTERVAL 90 DAY, 'PENDING');
SET @seed_r21verification = LAST_INSERT_ID();
INSERT INTO `house_verification_documents` (`verification_id`, `file_id`, `document_type`) VALUES
  (@seed_r21verification, @seed_r21proof, 'OWNER_PROOF');
CALL _v5_validate_house_documents(@seed_r21verification);
UPDATE `rental_house_verifications` SET `status`='APPROVED', `reviewed_by_id`=@seed_admin, `reviewed_at`=@seed_now, `evidence_checked_at`=@seed_now WHERE id=@seed_r21verification;
INSERT INTO `posts` (`landlord_id`, `house_id`, `room_id`, `title`, `content`, `status`, `availability_status`, `availability_confirmed_at`, `availability_expires_at`, `published_at`, `reviewed_at`, `reviewed_by_id`) VALUES
  (@seed_owner6, @seed_r21house, @seed_r21room, 'CHO THUÊ PHÒNG TRỌ SINH VIÊN GIÁ RẺ 2.5TR/THÁNG', 'Chủ nhà nhận sinh viên và các cặp vợ chồng trẻ muốn ở khu Hòa Xuân.', 'APPROVED', 'OPEN', @seed_now, @seed_now + INTERVAL 30 DAY, @seed_now, @seed_now, @seed_admin);
SET @seed_r21post = LAST_INSERT_ID();
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r21post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/11/13/2-1761296754_1794542259.jpg', 0);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r21post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/11/13/3-1761296755_1794542259.jpg', 1);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r21post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/11/13/4-1761296755_1794542260.jpg', 2);
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r21post, 'Gác lửng');
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r21house, 'Tiền điện', 'kWh', 3500, 'METERED');
SET @seed_r21hs0 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r21room, @seed_r21house, @seed_r21hs0);
SET @seed_r21rs0 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r21house, 'Tiền nước', 'm³', 20000, 'METERED');
SET @seed_r21hs1 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r21room, @seed_r21house, @seed_r21hs1);
SET @seed_r21rs1 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r21house, 'Internet', 'phòng/tháng', 100000, 'PER_ROOM');
SET @seed_r21hs2 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r21room, @seed_r21house, @seed_r21hs2);
SET @seed_r21rs2 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r21house, 'Vệ sinh khu chung', 'người/tháng', 30000, 'PER_PERSON');
SET @seed_r21hs3 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r21room, @seed_r21house, @seed_r21hs3);
SET @seed_r21rs3 = LAST_INSERT_ID();

-- Tin 23: https://phongtro123.com/phong-tro-da-man-15-ngu-hanh-son-gia-re-day-du-noi-that-pr716070.html
INSERT INTO `rental_houses` (`landlord_id`, `name`, `address`, `province_code`, `area_label`, `notes`) VALUES
  (@seed_owner5, 'Nhà trọ Đa Mặn', 'Đường Đa Mặn 15, Phường Ngũ Hành Sơn, Đà Nẵng', '48', 'Đà Nẵng', NULL);
SET @seed_r22house = LAST_INSERT_ID();
INSERT INTO `rooms` (`house_id`, `room_number`, `area`, `rent_price`, `deposit_amount`, `max_occupants`, `allow_additional_occupants`, `notes`) VALUES
  (@seed_r22house, 'P101', 24.0, 3000000, 3000000, 2, 1, 'Cọc dự kiến bằng một tháng tiền thuê. Sức chứa xét theo diện tích phòng.');
SET @seed_r22room = LAST_INSERT_ID();
INSERT INTO `files` (`owner_user_id`, `storage_key`, `original_name`, `mime_type`, `size_bytes`, `sha256`, `purpose`, `visibility`, `status`) VALUES
  (@seed_owner5, 'du-lieu-khoi-tao/nha-tro/da-man.pdf', 'Ho-so-cho-thue-da-man.pdf', 'application/pdf', 647, 'fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd', 'LANDLORD_PROOF', 'PRIVATE', 'ACTIVE');
SET @seed_r22proof = LAST_INSERT_ID();
INSERT INTO `rental_house_verifications` (`house_id`, `applicant_landlord_id`, `house_version`, `house_snapshot`, `right_type`, `scope_description`, `valid_from`, `status`) VALUES
  (@seed_r22house, @seed_owner5, 1, '{"name":"Nhà trọ Đa Mặn","address":"Đường Đa Mặn 15, Phường Ngũ Hành Sơn, Đà Nẵng","provinceCode":"48","localityCode":null,"latitude":null,"longitude":null}', 'OWNER', 'Quyền cho thuê phòng thuộc địa chỉ trong hồ sơ nhà trọ. Hồ sơ giả lập dùng trong môi trường kiểm thử.', @seed_today - INTERVAL 90 DAY, 'PENDING');
SET @seed_r22verification = LAST_INSERT_ID();
INSERT INTO `house_verification_documents` (`verification_id`, `file_id`, `document_type`) VALUES
  (@seed_r22verification, @seed_r22proof, 'OWNER_PROOF');
CALL _v5_validate_house_documents(@seed_r22verification);
UPDATE `rental_house_verifications` SET `status`='APPROVED', `reviewed_by_id`=@seed_admin, `reviewed_at`=@seed_now, `evidence_checked_at`=@seed_now WHERE id=@seed_r22verification;
INSERT INTO `posts` (`landlord_id`, `house_id`, `room_id`, `title`, `content`, `status`, `availability_status`, `availability_confirmed_at`, `availability_expires_at`, `published_at`, `reviewed_at`, `reviewed_by_id`) VALUES
  (@seed_owner5, @seed_r22house, @seed_r22room, 'phòng trọ Đa Mặn 15, Ngũ Hành Sơn, giá rẻ, đầy đủ nội thất', 'Chỉ nhận nữ đã đi làm, không nuôi thú cưng. Không chung chủ, giờ giấc tự do. Khu ở yên tĩnh, gần chợ, trường học và bệnh viện.', 'APPROVED', 'OPEN', @seed_now, @seed_now + INTERVAL 30 DAY, @seed_now, @seed_now, @seed_admin);
SET @seed_r22post = LAST_INSERT_ID();
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r22post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/11/13/phongtrotruoc1_1794540449.jpg', 0);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r22post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/11/13/phongtrotruoc2_1794540449.jpg', 1);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r22post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/11/13/phongtrotruoc3_1794540450.jpg', 2);
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r22post, 'Wifi');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r22post, 'Gác lửng');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r22post, 'Giờ giấc tự do');
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r22house, 'Tiền điện', 'kWh', 3500, 'METERED');
SET @seed_r22hs0 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r22room, @seed_r22house, @seed_r22hs0);
SET @seed_r22rs0 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r22house, 'Tiền nước', 'm³', 20000, 'METERED');
SET @seed_r22hs1 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r22room, @seed_r22house, @seed_r22hs1);
SET @seed_r22rs1 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r22house, 'Internet', 'phòng/tháng', 100000, 'PER_ROOM');
SET @seed_r22hs2 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r22room, @seed_r22house, @seed_r22hs2);
SET @seed_r22rs2 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r22house, 'Vệ sinh khu chung', 'người/tháng', 30000, 'PER_PERSON');
SET @seed_r22hs3 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r22room, @seed_r22house, @seed_r22hs3);
SET @seed_r22rs3 = LAST_INSERT_ID();

-- Tin 24: https://phongtro123.com/phong-tro-25nha-minh-co-1-phong-tro-can-cho-thue-pr715703.html
INSERT INTO `rental_houses` (`landlord_id`, `name`, `address`, `province_code`, `area_label`, `notes`) VALUES
  (@seed_owner6, 'Nhà trọ Phạm Như Xương', '207/31 Đường Phạm Như Xương, Phường Hòa Khánh, Đà Nẵng', '48', 'Đà Nẵng', NULL);
SET @seed_r23house = LAST_INSERT_ID();
INSERT INTO `rooms` (`house_id`, `room_number`, `area`, `rent_price`, `deposit_amount`, `max_occupants`, `allow_additional_occupants`, `notes`) VALUES
  (@seed_r23house, 'P101', 20.0, 2500000, 2500000, 2, 1, 'Cọc dự kiến bằng một tháng tiền thuê. Sức chứa xét theo diện tích phòng.');
SET @seed_r23room = LAST_INSERT_ID();
INSERT INTO `files` (`owner_user_id`, `storage_key`, `original_name`, `mime_type`, `size_bytes`, `sha256`, `purpose`, `visibility`, `status`) VALUES
  (@seed_owner6, 'du-lieu-khoi-tao/nha-tro/pham-nhu-xuong.pdf', 'Ho-so-cho-thue-pham-nhu-xuong.pdf', 'application/pdf', 647, 'fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd', 'LANDLORD_PROOF', 'PRIVATE', 'ACTIVE');
SET @seed_r23proof = LAST_INSERT_ID();
INSERT INTO `rental_house_verifications` (`house_id`, `applicant_landlord_id`, `house_version`, `house_snapshot`, `right_type`, `scope_description`, `valid_from`, `status`) VALUES
  (@seed_r23house, @seed_owner6, 1, '{"name":"Nhà trọ Phạm Như Xương","address":"207/31 Đường Phạm Như Xương, Phường Hòa Khánh, Đà Nẵng","provinceCode":"48","localityCode":null,"latitude":null,"longitude":null}', 'OWNER', 'Quyền cho thuê phòng thuộc địa chỉ trong hồ sơ nhà trọ. Hồ sơ giả lập dùng trong môi trường kiểm thử.', @seed_today - INTERVAL 90 DAY, 'PENDING');
SET @seed_r23verification = LAST_INSERT_ID();
INSERT INTO `house_verification_documents` (`verification_id`, `file_id`, `document_type`) VALUES
  (@seed_r23verification, @seed_r23proof, 'OWNER_PROOF');
CALL _v5_validate_house_documents(@seed_r23verification);
UPDATE `rental_house_verifications` SET `status`='APPROVED', `reviewed_by_id`=@seed_admin, `reviewed_at`=@seed_now, `evidence_checked_at`=@seed_now WHERE id=@seed_r23verification;
INSERT INTO `posts` (`landlord_id`, `house_id`, `room_id`, `title`, `content`, `status`, `availability_status`, `availability_confirmed_at`, `availability_expires_at`, `published_at`, `reviewed_at`, `reviewed_by_id`) VALUES
  (@seed_owner6, @seed_r23house, @seed_r23room, 'Phòng trọ 20m2, có gác lửng, điều hòa, 2,5 triêu/tháng, wifi miễn phí, an ninh tốt', 'Thuận đường đi học ở Đại học Bách khoa và Đại học Sư phạm. Gần chợ và khu công nghiệp Hòa Khánh.', 'APPROVED', 'OPEN', @seed_now, @seed_now + INTERVAL 30 DAY, @seed_now, @seed_now, @seed_admin);
SET @seed_r23post = LAST_INSERT_ID();
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r23post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/11/06/1793544165455-63170911842998449-63170911842998449-6bf121d90948cfed3eb008592bfdddf8_1793942394.jpg', 0);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r23post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/11/06/1793544165464-63170911842998449-63170911842998449-3a673ff2dd0c2819b808526e7cd77920_1793942394.jpg', 1);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r23post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/11/06/1793544165461-63170911842998449-63170911842998449-f8f4395c97ba9e5439fd51ff1d0adccc_1793942396.jpg', 2);
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r23post, 'Máy lạnh');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r23post, 'Wifi');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r23post, 'Gác lửng');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r23post, 'WC riêng');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r23post, 'Chỗ để xe');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r23post, 'Bếp');
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r23house, 'Tiền điện', 'kWh', 3500, 'METERED');
SET @seed_r23hs0 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r23room, @seed_r23house, @seed_r23hs0);
SET @seed_r23rs0 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r23house, 'Tiền nước', 'm³', 20000, 'METERED');
SET @seed_r23hs1 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r23room, @seed_r23house, @seed_r23hs1);
SET @seed_r23rs1 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r23house, 'Internet', 'phòng/tháng', 100000, 'PER_ROOM');
SET @seed_r23hs2 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r23room, @seed_r23house, @seed_r23hs2);
SET @seed_r23rs2 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r23house, 'Vệ sinh khu chung', 'người/tháng', 30000, 'PER_PERSON');
SET @seed_r23hs3 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r23room, @seed_r23house, @seed_r23hs3);
SET @seed_r23rs3 = LAST_INSERT_ID();

-- Tin 25: https://phongtro123.com/phong-tro-day-du-noi-that-gan-fpt-plaza-pr715447.html
INSERT INTO `rental_houses` (`landlord_id`, `name`, `address`, `province_code`, `area_label`, `notes`) VALUES
  (@seed_owner5, 'Nhà trọ Huỳnh Bá Chánh', 'Lô 48- Vùng Trung 18 Đường Huỳnh Bá Chánh, Phường Ngũ Hành Sơn, Đà Nẵng', '48', 'Đà Nẵng', NULL);
SET @seed_r24house = LAST_INSERT_ID();
INSERT INTO `rooms` (`house_id`, `room_number`, `area`, `rent_price`, `deposit_amount`, `max_occupants`, `allow_additional_occupants`, `notes`) VALUES
  (@seed_r24house, 'P101', 30.0, 4500000, 4500000, 3, 1, 'Cọc dự kiến bằng một tháng tiền thuê. Sức chứa xét theo diện tích phòng.');
SET @seed_r24room = LAST_INSERT_ID();
INSERT INTO `files` (`owner_user_id`, `storage_key`, `original_name`, `mime_type`, `size_bytes`, `sha256`, `purpose`, `visibility`, `status`) VALUES
  (@seed_owner5, 'du-lieu-khoi-tao/nha-tro/huynh-ba-chanh.pdf', 'Ho-so-cho-thue-huynh-ba-chanh.pdf', 'application/pdf', 647, 'fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd', 'LANDLORD_PROOF', 'PRIVATE', 'ACTIVE');
SET @seed_r24proof = LAST_INSERT_ID();
INSERT INTO `rental_house_verifications` (`house_id`, `applicant_landlord_id`, `house_version`, `house_snapshot`, `right_type`, `scope_description`, `valid_from`, `status`) VALUES
  (@seed_r24house, @seed_owner5, 1, '{"name":"Nhà trọ Huỳnh Bá Chánh","address":"Lô 48- Vùng Trung 18 Đường Huỳnh Bá Chánh, Phường Ngũ Hành Sơn, Đà Nẵng","provinceCode":"48","localityCode":null,"latitude":null,"longitude":null}', 'OWNER', 'Quyền cho thuê phòng thuộc địa chỉ trong hồ sơ nhà trọ. Hồ sơ giả lập dùng trong môi trường kiểm thử.', @seed_today - INTERVAL 90 DAY, 'PENDING');
SET @seed_r24verification = LAST_INSERT_ID();
INSERT INTO `house_verification_documents` (`verification_id`, `file_id`, `document_type`) VALUES
  (@seed_r24verification, @seed_r24proof, 'OWNER_PROOF');
CALL _v5_validate_house_documents(@seed_r24verification);
UPDATE `rental_house_verifications` SET `status`='APPROVED', `reviewed_by_id`=@seed_admin, `reviewed_at`=@seed_now, `evidence_checked_at`=@seed_now WHERE id=@seed_r24verification;
INSERT INTO `posts` (`landlord_id`, `house_id`, `room_id`, `title`, `content`, `status`, `availability_status`, `availability_confirmed_at`, `availability_expires_at`, `published_at`, `reviewed_at`, `reviewed_by_id`) VALUES
  (@seed_owner5, @seed_r24house, @seed_r24room, 'PHÒNG TRỌ ĐẦY ĐỦ NỘI THẤT GẦN FPT PLAZA', 'Nằm trong khu đô thị Phú Mỹ An, gần FPT Plaza và làng đại học. Người thuê không ở chung với chủ nhà.', 'APPROVED', 'OPEN', @seed_now, @seed_now + INTERVAL 30 DAY, @seed_now, @seed_now, @seed_admin);
SET @seed_r24post = LAST_INSERT_ID();
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r24post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/11/01/img-5881_1793509102.jpg', 0);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r24post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/11/01/img-5897_1793509090.jpg', 1);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r24post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/11/01/img-5896_1793509090.jpg', 2);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r24post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/11/01/img-5892_1793509093.jpg', 3);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r24post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/11/01/img-5882_1793509094.jpg', 4);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r24post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/11/01/img-5886_1793509101.jpg', 5);
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r24post, 'Thang máy');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r24post, 'Chỗ để xe');
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r24house, 'Tiền điện', 'kWh', 3500, 'METERED');
SET @seed_r24hs0 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r24room, @seed_r24house, @seed_r24hs0);
SET @seed_r24rs0 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r24house, 'Tiền nước', 'm³', 20000, 'METERED');
SET @seed_r24hs1 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r24room, @seed_r24house, @seed_r24hs1);
SET @seed_r24rs1 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r24house, 'Internet', 'phòng/tháng', 100000, 'PER_ROOM');
SET @seed_r24hs2 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r24room, @seed_r24house, @seed_r24hs2);
SET @seed_r24rs2 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r24house, 'Vệ sinh khu chung', 'người/tháng', 30000, 'PER_PERSON');
SET @seed_r24hs3 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r24room, @seed_r24house, @seed_r24hs3);
SET @seed_r24rs3 = LAST_INSERT_ID();

-- Tin 26: https://phongtro123.com/phong-day-du-tro-day-du-tien-nghi-nam-trong-toa-nha-can-ho-co-thang-may-pr715408.html
INSERT INTO `rental_houses` (`landlord_id`, `name`, `address`, `province_code`, `area_label`, `notes`) VALUES
  (@seed_owner6, 'Nhà trọ Phước Tường', '12 Đường Phước Tường 10, Phường An Khê, Đà Nẵng', '48', 'Đà Nẵng', NULL);
SET @seed_r25house = LAST_INSERT_ID();
INSERT INTO `rooms` (`house_id`, `room_number`, `area`, `rent_price`, `deposit_amount`, `max_occupants`, `allow_additional_occupants`, `notes`) VALUES
  (@seed_r25house, 'P101', 24.0, 4200000, 4200000, 2, 1, 'Cọc dự kiến bằng một tháng tiền thuê. Sức chứa xét theo diện tích phòng.');
SET @seed_r25room = LAST_INSERT_ID();
INSERT INTO `files` (`owner_user_id`, `storage_key`, `original_name`, `mime_type`, `size_bytes`, `sha256`, `purpose`, `visibility`, `status`) VALUES
  (@seed_owner6, 'du-lieu-khoi-tao/nha-tro/phuoc-tuong.pdf', 'Ho-so-cho-thue-phuoc-tuong.pdf', 'application/pdf', 647, 'fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd', 'LANDLORD_PROOF', 'PRIVATE', 'ACTIVE');
SET @seed_r25proof = LAST_INSERT_ID();
INSERT INTO `rental_house_verifications` (`house_id`, `applicant_landlord_id`, `house_version`, `house_snapshot`, `right_type`, `scope_description`, `valid_from`, `status`) VALUES
  (@seed_r25house, @seed_owner6, 1, '{"name":"Nhà trọ Phước Tường","address":"12 Đường Phước Tường 10, Phường An Khê, Đà Nẵng","provinceCode":"48","localityCode":null,"latitude":null,"longitude":null}', 'OWNER', 'Quyền cho thuê phòng thuộc địa chỉ trong hồ sơ nhà trọ. Hồ sơ giả lập dùng trong môi trường kiểm thử.', @seed_today - INTERVAL 90 DAY, 'PENDING');
SET @seed_r25verification = LAST_INSERT_ID();
INSERT INTO `house_verification_documents` (`verification_id`, `file_id`, `document_type`) VALUES
  (@seed_r25verification, @seed_r25proof, 'OWNER_PROOF');
CALL _v5_validate_house_documents(@seed_r25verification);
UPDATE `rental_house_verifications` SET `status`='APPROVED', `reviewed_by_id`=@seed_admin, `reviewed_at`=@seed_now, `evidence_checked_at`=@seed_now WHERE id=@seed_r25verification;
INSERT INTO `posts` (`landlord_id`, `house_id`, `room_id`, `title`, `content`, `status`, `availability_status`, `availability_confirmed_at`, `availability_expires_at`, `published_at`, `reviewed_at`, `reviewed_by_id`) VALUES
  (@seed_owner6, @seed_r25house, @seed_r25room, 'Phòng đầy đủ trọ đầy đủ tiện nghi..nằm trông tòa nhà căn hô. Có thang máy...', 'Khi đến xem, tìm tòa nhà căn hộ số 12 trên đường Phước Tường 10.', 'APPROVED', 'OPEN', @seed_now, @seed_now + INTERVAL 30 DAY, @seed_now, @seed_now, @seed_admin);
SET @seed_r25post = LAST_INSERT_ID();
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r25post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/10/31/1793432482839-481093235249964449-5612045318695150317-2a29a28226781167b5c20b7b16c27a9d_1793432525.jpg', 0);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r25post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/10/31/1793432482772-481093235249964449-5612045318695150317-700d555b064870cc4ee64e19c998e8ec_1793432525.jpg', 1);
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r25post, 'Thang máy');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r25post, 'Chỗ để xe');
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r25house, 'Tiền điện', 'kWh', 3500, 'METERED');
SET @seed_r25hs0 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r25room, @seed_r25house, @seed_r25hs0);
SET @seed_r25rs0 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r25house, 'Tiền nước', 'm³', 20000, 'METERED');
SET @seed_r25hs1 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r25room, @seed_r25house, @seed_r25hs1);
SET @seed_r25rs1 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r25house, 'Internet', 'phòng/tháng', 100000, 'PER_ROOM');
SET @seed_r25hs2 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r25room, @seed_r25house, @seed_r25hs2);
SET @seed_r25rs2 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r25house, 'Vệ sinh khu chung', 'người/tháng', 30000, 'PER_PERSON');
SET @seed_r25hs3 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r25room, @seed_r25house, @seed_r25hs3);
SET @seed_r25rs3 = LAST_INSERT_ID();

-- Tin 27: https://phongtro123.com/cho-thue-phong-tro-gan-cau-vuot-nga-ba-hue-pr715158.html
INSERT INTO `rental_houses` (`landlord_id`, `name`, `address`, `province_code`, `area_label`, `notes`) VALUES
  (@seed_owner5, 'Nhà trọ An Khê', '192, Phường An Khê, Đà Nẵng', '48', 'Đà Nẵng', NULL);
SET @seed_r26house = LAST_INSERT_ID();
INSERT INTO `rooms` (`house_id`, `room_number`, `area`, `rent_price`, `deposit_amount`, `max_occupants`, `allow_additional_occupants`, `notes`) VALUES
  (@seed_r26house, 'P101', 25.0, 2500000, 2500000, 2, 1, 'Cọc dự kiến bằng một tháng tiền thuê. Sức chứa xét theo diện tích phòng.');
SET @seed_r26room = LAST_INSERT_ID();
INSERT INTO `files` (`owner_user_id`, `storage_key`, `original_name`, `mime_type`, `size_bytes`, `sha256`, `purpose`, `visibility`, `status`) VALUES
  (@seed_owner5, 'du-lieu-khoi-tao/nha-tro/an-khe.pdf', 'Ho-so-cho-thue-an-khe.pdf', 'application/pdf', 647, 'fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd', 'LANDLORD_PROOF', 'PRIVATE', 'ACTIVE');
SET @seed_r26proof = LAST_INSERT_ID();
INSERT INTO `rental_house_verifications` (`house_id`, `applicant_landlord_id`, `house_version`, `house_snapshot`, `right_type`, `scope_description`, `valid_from`, `status`) VALUES
  (@seed_r26house, @seed_owner5, 1, '{"name":"Nhà trọ An Khê","address":"192, Phường An Khê, Đà Nẵng","provinceCode":"48","localityCode":null,"latitude":null,"longitude":null}', 'OWNER', 'Quyền cho thuê phòng thuộc địa chỉ trong hồ sơ nhà trọ. Hồ sơ giả lập dùng trong môi trường kiểm thử.', @seed_today - INTERVAL 90 DAY, 'PENDING');
SET @seed_r26verification = LAST_INSERT_ID();
INSERT INTO `house_verification_documents` (`verification_id`, `file_id`, `document_type`) VALUES
  (@seed_r26verification, @seed_r26proof, 'OWNER_PROOF');
CALL _v5_validate_house_documents(@seed_r26verification);
UPDATE `rental_house_verifications` SET `status`='APPROVED', `reviewed_by_id`=@seed_admin, `reviewed_at`=@seed_now, `evidence_checked_at`=@seed_now WHERE id=@seed_r26verification;
INSERT INTO `posts` (`landlord_id`, `house_id`, `room_id`, `title`, `content`, `status`, `availability_status`, `availability_confirmed_at`, `availability_expires_at`, `published_at`, `reviewed_at`, `reviewed_by_id`) VALUES
  (@seed_owner5, @seed_r26house, @seed_r26room, 'Cho thuê phòng trọ gần cầu vượt ngã ba huế', 'Ngay khu vực cầu vượt Ngã Ba Huế, thuận tiện đi học ở Đại học Duy Tân và Đại học Sư phạm Đà Nẵng.', 'APPROVED', 'OPEN', @seed_now, @seed_now + INTERVAL 30 DAY, @seed_now, @seed_now, @seed_admin);
SET @seed_r26post = LAST_INSERT_ID();
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r26post, 'https://phongtro123.com/images/thumb_default.svg', 0);
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r26house, 'Tiền điện', 'kWh', 3500, 'METERED');
SET @seed_r26hs0 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r26room, @seed_r26house, @seed_r26hs0);
SET @seed_r26rs0 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r26house, 'Tiền nước', 'm³', 20000, 'METERED');
SET @seed_r26hs1 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r26room, @seed_r26house, @seed_r26hs1);
SET @seed_r26rs1 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r26house, 'Internet', 'phòng/tháng', 100000, 'PER_ROOM');
SET @seed_r26hs2 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r26room, @seed_r26house, @seed_r26hs2);
SET @seed_r26rs2 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r26house, 'Vệ sinh khu chung', 'người/tháng', 30000, 'PER_PERSON');
SET @seed_r26hs3 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r26room, @seed_r26house, @seed_r26hs3);
SET @seed_r26rs3 = LAST_INSERT_ID();

-- Tin 28: https://phongtro123.com/phong-tro-ket-hop-kinh-doanh-khu-vuc-trung-tam-hai-chau-pr715090.html
INSERT INTO `rental_houses` (`landlord_id`, `name`, `address`, `province_code`, `area_label`, `notes`) VALUES
  (@seed_owner6, 'Nhà trọ Hàn Thuyên', 'Đường Hàn Thuyên, Phường Hòa Cường, Đà Nẵng', '48', 'Đà Nẵng', NULL);
SET @seed_r27house = LAST_INSERT_ID();
INSERT INTO `rooms` (`house_id`, `room_number`, `area`, `rent_price`, `deposit_amount`, `max_occupants`, `allow_additional_occupants`, `notes`) VALUES
  (@seed_r27house, 'P101', 45.0, 7000000, 7000000, 4, 1, 'Cọc dự kiến bằng một tháng tiền thuê. Sức chứa xét theo diện tích phòng.');
SET @seed_r27room = LAST_INSERT_ID();
INSERT INTO `files` (`owner_user_id`, `storage_key`, `original_name`, `mime_type`, `size_bytes`, `sha256`, `purpose`, `visibility`, `status`) VALUES
  (@seed_owner6, 'du-lieu-khoi-tao/nha-tro/han-thuyen.pdf', 'Ho-so-cho-thue-han-thuyen.pdf', 'application/pdf', 647, 'fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd', 'LANDLORD_PROOF', 'PRIVATE', 'ACTIVE');
SET @seed_r27proof = LAST_INSERT_ID();
INSERT INTO `rental_house_verifications` (`house_id`, `applicant_landlord_id`, `house_version`, `house_snapshot`, `right_type`, `scope_description`, `valid_from`, `status`) VALUES
  (@seed_r27house, @seed_owner6, 1, '{"name":"Nhà trọ Hàn Thuyên","address":"Đường Hàn Thuyên, Phường Hòa Cường, Đà Nẵng","provinceCode":"48","localityCode":null,"latitude":null,"longitude":null}', 'OWNER', 'Quyền cho thuê phòng thuộc địa chỉ trong hồ sơ nhà trọ. Hồ sơ giả lập dùng trong môi trường kiểm thử.', @seed_today - INTERVAL 90 DAY, 'PENDING');
SET @seed_r27verification = LAST_INSERT_ID();
INSERT INTO `house_verification_documents` (`verification_id`, `file_id`, `document_type`) VALUES
  (@seed_r27verification, @seed_r27proof, 'OWNER_PROOF');
CALL _v5_validate_house_documents(@seed_r27verification);
UPDATE `rental_house_verifications` SET `status`='APPROVED', `reviewed_by_id`=@seed_admin, `reviewed_at`=@seed_now, `evidence_checked_at`=@seed_now WHERE id=@seed_r27verification;
INSERT INTO `posts` (`landlord_id`, `house_id`, `room_id`, `title`, `content`, `status`, `availability_status`, `availability_confirmed_at`, `availability_expires_at`, `published_at`, `reviewed_at`, `reviewed_by_id`) VALUES
  (@seed_owner6, @seed_r27house, @seed_r27room, 'Phòng trọ kết hợp kinh doanh khu vực trung tâm Hải Châu', 'Có thể vừa ở vừa kinh doanh tại đây. Khu trung tâm Hải Châu, gần trường học, chợ và bệnh viện.', 'APPROVED', 'OPEN', @seed_now, @seed_now + INTERVAL 30 DAY, @seed_now, @seed_now, @seed_admin);
SET @seed_r27post = LAST_INSERT_ID();
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r27post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/10/24/screenshot-20261021-142232-maps2_1792805497.jpg', 0);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r27post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/10/24/screenshot-20261021-142141-maps_1792805497.jpg', 1);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r27post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/10/24/screenshot-20261021-142141-maps2_1792805498.jpg', 2);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r27post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/10/24/screenshot-20261021-141916-maps_1792805499.jpg', 3);
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r27house, 'Tiền điện', 'kWh', 3500, 'METERED');
SET @seed_r27hs0 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r27room, @seed_r27house, @seed_r27hs0);
SET @seed_r27rs0 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r27house, 'Tiền nước', 'm³', 20000, 'METERED');
SET @seed_r27hs1 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r27room, @seed_r27house, @seed_r27hs1);
SET @seed_r27rs1 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r27house, 'Internet', 'phòng/tháng', 100000, 'PER_ROOM');
SET @seed_r27hs2 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r27room, @seed_r27house, @seed_r27hs2);
SET @seed_r27rs2 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r27house, 'Vệ sinh khu chung', 'người/tháng', 30000, 'PER_PERSON');
SET @seed_r27hs3 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r27room, @seed_r27house, @seed_r27hs3);
SET @seed_r27rs3 = LAST_INSERT_ID();

-- Tin 29: https://phongtro123.com/cho-thue-phong-mat-tien-tang-2-so-51-an-trung-dong-7-dia-chi-so-51-duong-an-trung-dong-7-pr714369.html
INSERT INTO `rental_houses` (`landlord_id`, `name`, `address`, `province_code`, `area_label`, `notes`) VALUES
  (@seed_owner5, 'Nhà trọ An Trung Đông', '51 Đường An Trung Đông 7, Phường An Hải, Đà Nẵng', '48', 'Đà Nẵng', NULL);
SET @seed_r28house = LAST_INSERT_ID();
INSERT INTO `rooms` (`house_id`, `room_number`, `area`, `rent_price`, `deposit_amount`, `max_occupants`, `allow_additional_occupants`, `notes`) VALUES
  (@seed_r28house, 'P101', 10.0, 4000000, 4000000, 2, 1, 'Cọc dự kiến bằng một tháng tiền thuê. Sức chứa xét theo diện tích phòng.');
SET @seed_r28room = LAST_INSERT_ID();
INSERT INTO `files` (`owner_user_id`, `storage_key`, `original_name`, `mime_type`, `size_bytes`, `sha256`, `purpose`, `visibility`, `status`) VALUES
  (@seed_owner5, 'du-lieu-khoi-tao/nha-tro/an-trung-dong.pdf', 'Ho-so-cho-thue-an-trung-dong.pdf', 'application/pdf', 647, 'fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd', 'LANDLORD_PROOF', 'PRIVATE', 'ACTIVE');
SET @seed_r28proof = LAST_INSERT_ID();
INSERT INTO `rental_house_verifications` (`house_id`, `applicant_landlord_id`, `house_version`, `house_snapshot`, `right_type`, `scope_description`, `valid_from`, `status`) VALUES
  (@seed_r28house, @seed_owner5, 1, '{"name":"Nhà trọ An Trung Đông","address":"51 Đường An Trung Đông 7, Phường An Hải, Đà Nẵng","provinceCode":"48","localityCode":null,"latitude":null,"longitude":null}', 'OWNER', 'Quyền cho thuê phòng thuộc địa chỉ trong hồ sơ nhà trọ. Hồ sơ giả lập dùng trong môi trường kiểm thử.', @seed_today - INTERVAL 90 DAY, 'PENDING');
SET @seed_r28verification = LAST_INSERT_ID();
INSERT INTO `house_verification_documents` (`verification_id`, `file_id`, `document_type`) VALUES
  (@seed_r28verification, @seed_r28proof, 'OWNER_PROOF');
CALL _v5_validate_house_documents(@seed_r28verification);
UPDATE `rental_house_verifications` SET `status`='APPROVED', `reviewed_by_id`=@seed_admin, `reviewed_at`=@seed_now, `evidence_checked_at`=@seed_now WHERE id=@seed_r28verification;
INSERT INTO `posts` (`landlord_id`, `house_id`, `room_id`, `title`, `content`, `status`, `availability_status`, `availability_confirmed_at`, `availability_expires_at`, `published_at`, `reviewed_at`, `reviewed_by_id`) VALUES
  (@seed_owner5, @seed_r28house, @seed_r28room, 'CHO THUÊ PHÒNG MẶT TIỀN TẦNG 2 — SỐ 51 AN TRUNG ĐÔNG 7 Địa chỉ: Số 51 đường An Trung Đông 7,', 'Nhà cách đường Võ Văn Kiệt khoảng 60 m. Phòng ở tầng 2, hướng ra mặt đường nhưng khá yên tĩnh. Người thuê ở cùng chủ nhà.', 'APPROVED', 'OPEN', @seed_now, @seed_now + INTERVAL 30 DAY, @seed_now, @seed_now, @seed_admin);
SET @seed_r28post = LAST_INSERT_ID();
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r28post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/10/10/1791596879890-6576793955391885385-6576793955391885385-de2fa5bb66be4cea22b453b5cf5adf4c_1791596949.jpg', 0);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r28post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/10/10/1791596879766-6576793955391885385-6576793955391885385-c1893c62a13a6bab9b423dc7fe15043d_1791596949.jpg', 1);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r28post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/10/10/1791596879660-6576793955391885385-6576793955391885385-abf702dfd78648fde7e180058f1bb2db_1791596950.jpg', 2);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r28post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/10/10/1791596879553-6576793955391885385-6576793955391885385-1f8ebf50f8d2e3fd852650f869bfd99c_1791596950.jpg', 3);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r28post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/10/10/1791596879430-6576793955391885385-6576793955391885385-9f8cc5d38f3274b58ecb5efb8134ac9d_1791596951.jpg', 4);
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r28post, 'Máy lạnh');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r28post, 'Wifi');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r28post, 'Ban công');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r28post, 'Cửa sổ');
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r28house, 'Tiền điện', 'kWh', 3500, 'METERED');
SET @seed_r28hs0 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r28room, @seed_r28house, @seed_r28hs0);
SET @seed_r28rs0 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r28house, 'Tiền nước', 'm³', 20000, 'METERED');
SET @seed_r28hs1 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r28room, @seed_r28house, @seed_r28hs1);
SET @seed_r28rs1 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r28house, 'Internet', 'phòng/tháng', 100000, 'PER_ROOM');
SET @seed_r28hs2 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r28room, @seed_r28house, @seed_r28hs2);
SET @seed_r28rs2 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r28house, 'Vệ sinh khu chung', 'người/tháng', 30000, 'PER_PERSON');
SET @seed_r28hs3 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r28room, @seed_r28house, @seed_r28hs3);
SET @seed_r28rs3 = LAST_INSERT_ID();

-- Tin 30: https://phongtro123.com/cho-thue-phong-tro-ban-cong-thoang-mat-pr713729.html
INSERT INTO `rental_houses` (`landlord_id`, `name`, `address`, `province_code`, `area_label`, `notes`) VALUES
  (@seed_owner6, 'Nhà trọ Võ Chí Công', '61 Đường Võ Chí Công, Phường Ngũ Hành Sơn, Đà Nẵng', '48', 'Đà Nẵng', NULL);
SET @seed_r29house = LAST_INSERT_ID();
INSERT INTO `rooms` (`house_id`, `room_number`, `area`, `rent_price`, `deposit_amount`, `max_occupants`, `allow_additional_occupants`, `notes`) VALUES
  (@seed_r29house, 'P101', 17.0, 4000000, 4000000, 2, 1, 'Cọc dự kiến bằng một tháng tiền thuê. Sức chứa xét theo diện tích phòng.');
SET @seed_r29room = LAST_INSERT_ID();
INSERT INTO `files` (`owner_user_id`, `storage_key`, `original_name`, `mime_type`, `size_bytes`, `sha256`, `purpose`, `visibility`, `status`) VALUES
  (@seed_owner6, 'du-lieu-khoi-tao/nha-tro/vo-chi-cong.pdf', 'Ho-so-cho-thue-vo-chi-cong.pdf', 'application/pdf', 647, 'fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd', 'LANDLORD_PROOF', 'PRIVATE', 'ACTIVE');
SET @seed_r29proof = LAST_INSERT_ID();
INSERT INTO `rental_house_verifications` (`house_id`, `applicant_landlord_id`, `house_version`, `house_snapshot`, `right_type`, `scope_description`, `valid_from`, `status`) VALUES
  (@seed_r29house, @seed_owner6, 1, '{"name":"Nhà trọ Võ Chí Công","address":"61 Đường Võ Chí Công, Phường Ngũ Hành Sơn, Đà Nẵng","provinceCode":"48","localityCode":null,"latitude":null,"longitude":null}', 'OWNER', 'Quyền cho thuê phòng thuộc địa chỉ trong hồ sơ nhà trọ. Hồ sơ giả lập dùng trong môi trường kiểm thử.', @seed_today - INTERVAL 90 DAY, 'PENDING');
SET @seed_r29verification = LAST_INSERT_ID();
INSERT INTO `house_verification_documents` (`verification_id`, `file_id`, `document_type`) VALUES
  (@seed_r29verification, @seed_r29proof, 'OWNER_PROOF');
CALL _v5_validate_house_documents(@seed_r29verification);
UPDATE `rental_house_verifications` SET `status`='APPROVED', `reviewed_by_id`=@seed_admin, `reviewed_at`=@seed_now, `evidence_checked_at`=@seed_now WHERE id=@seed_r29verification;
INSERT INTO `posts` (`landlord_id`, `house_id`, `room_id`, `title`, `content`, `status`, `availability_status`, `availability_confirmed_at`, `availability_expires_at`, `published_at`, `reviewed_at`, `reviewed_by_id`) VALUES
  (@seed_owner6, @seed_r29house, @seed_r29room, 'Cho thuê phòng trọ ban công thoáng mát', 'Phía hướng ra ban công thoáng gió, thích hợp để ngồi hóng mát.', 'APPROVED', 'OPEN', @seed_now, @seed_now + INTERVAL 30 DAY, @seed_now, @seed_now, @seed_admin);
SET @seed_r29post = LAST_INSERT_ID();
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r29post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/09/28/hinh-phong-ban-cong_1790563169.jpg', 0);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r29post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/09/28/phong-tam-va-bep_1790563169.jpg', 1);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r29post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/09/28/hinh-mat-tien_1790563172.jpg', 2);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r29post, 'https://pt123.cdn.static123.com/images/thumbs/900x600/fit/2026/09/28/img-1608_1790563172.jpg', 3);
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r29post, 'Máy lạnh');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r29post, 'Gác lửng');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r29post, 'Ban công');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r29post, 'Máy giặt');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r29post, 'Tủ lạnh');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r29post, 'Nước nóng');
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r29house, 'Tiền điện', 'kWh', 3500, 'METERED');
SET @seed_r29hs0 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r29room, @seed_r29house, @seed_r29hs0);
SET @seed_r29rs0 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r29house, 'Tiền nước', 'm³', 20000, 'METERED');
SET @seed_r29hs1 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r29room, @seed_r29house, @seed_r29hs1);
SET @seed_r29rs1 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r29house, 'Internet', 'phòng/tháng', 100000, 'PER_ROOM');
SET @seed_r29hs2 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r29room, @seed_r29house, @seed_r29hs2);
SET @seed_r29rs2 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r29house, 'Vệ sinh khu chung', 'người/tháng', 30000, 'PER_PERSON');
SET @seed_r29hs3 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r29room, @seed_r29house, @seed_r29hs3);
SET @seed_r29rs3 = LAST_INSERT_ID();

-- Tin 31: https://thuephongtro.com/cho-thue-phong-rong-rai-dep-co-may-lanh-gia-re-ngay-khu-trung-tam-q-tan-binh-118961.html
INSERT INTO `rental_houses` (`landlord_id`, `name`, `address`, `province_code`, `area_label`, `notes`) VALUES
  (@seed_owner1, 'Nhà trọ Nguyễn Thái Bình', 'Đường Nguyễn Thái Bình, Phường 4, Tân Bình, Hồ Chí Minh', '79', 'Hồ Chí Minh', NULL);
SET @seed_r30house = LAST_INSERT_ID();
INSERT INTO `rooms` (`house_id`, `room_number`, `area`, `rent_price`, `deposit_amount`, `max_occupants`, `allow_additional_occupants`, `notes`) VALUES
  (@seed_r30house, 'P101', 16.0, 2500000, 2500000, 2, 1, 'Cọc dự kiến bằng một tháng tiền thuê. Sức chứa xét theo diện tích phòng.');
SET @seed_r30room = LAST_INSERT_ID();
INSERT INTO `files` (`owner_user_id`, `storage_key`, `original_name`, `mime_type`, `size_bytes`, `sha256`, `purpose`, `visibility`, `status`) VALUES
  (@seed_owner1, 'du-lieu-khoi-tao/nha-tro/nguyen-thai-binh.pdf', 'Ho-so-cho-thue-nguyen-thai-binh.pdf', 'application/pdf', 647, 'fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd', 'LANDLORD_PROOF', 'PRIVATE', 'ACTIVE');
SET @seed_r30proof = LAST_INSERT_ID();
INSERT INTO `rental_house_verifications` (`house_id`, `applicant_landlord_id`, `house_version`, `house_snapshot`, `right_type`, `scope_description`, `valid_from`, `status`) VALUES
  (@seed_r30house, @seed_owner1, 1, '{"name":"Nhà trọ Nguyễn Thái Bình","address":"Đường Nguyễn Thái Bình, Phường 4, Tân Bình, Hồ Chí Minh","provinceCode":"79","localityCode":null,"latitude":null,"longitude":null}', 'OWNER', 'Quyền cho thuê phòng thuộc địa chỉ trong hồ sơ nhà trọ. Hồ sơ giả lập dùng trong môi trường kiểm thử.', @seed_today - INTERVAL 90 DAY, 'PENDING');
SET @seed_r30verification = LAST_INSERT_ID();
INSERT INTO `house_verification_documents` (`verification_id`, `file_id`, `document_type`) VALUES
  (@seed_r30verification, @seed_r30proof, 'OWNER_PROOF');
CALL _v5_validate_house_documents(@seed_r30verification);
UPDATE `rental_house_verifications` SET `status`='APPROVED', `reviewed_by_id`=@seed_admin, `reviewed_at`=@seed_now, `evidence_checked_at`=@seed_now WHERE id=@seed_r30verification;
INSERT INTO `posts` (`landlord_id`, `house_id`, `room_id`, `title`, `content`, `status`, `availability_status`, `availability_confirmed_at`, `availability_expires_at`, `published_at`, `reviewed_at`, `reviewed_by_id`) VALUES
  (@seed_owner1, @seed_r30house, @seed_r30room, 'CHO THUÊ PHÒNG RỘNG RÃI ĐẸP GIÁ RẺ NGAY KHU TRUNG TÂM Q.Tân Bình', 'Gần Lotte và VinMart Cộng Hòa. Không chung chủ nhưng cổng đóng lúc 23 giờ, sau giờ này không thể ra vào.', 'APPROVED', 'OPEN', @seed_now, @seed_now + INTERVAL 30 DAY, @seed_now, @seed_now, @seed_admin);
SET @seed_r30post = LAST_INSERT_ID();
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r30post, 'https://img.thuephongtro.com/images/large/2020/12/02/20201202154613-jv4av.jpg', 0);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r30post, 'https://img.thuephongtro.com/images/large/2021/05/28/20210528144419-r5wts.jpg', 1);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r30post, 'https://img.thuephongtro.com/images/large/2021/05/28/20210528144421-jond3.jpg', 2);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r30post, 'https://img.thuephongtro.com/images/large/2021/05/28/20210528144422-c5dza.jpg', 3);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r30post, 'https://img.thuephongtro.com/images/large/2021/05/28/20210528144424-xw25r.jpg', 4);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r30post, 'https://img.thuephongtro.com/images/large/2021/05/28/20210528144425-gcdjd.jpg', 5);
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r30post, 'Wifi');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r30post, 'Gác lửng');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r30post, 'WC riêng');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r30post, 'Chỗ để xe');
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r30house, 'Tiền điện', 'kWh', 3500, 'METERED');
SET @seed_r30hs0 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r30room, @seed_r30house, @seed_r30hs0);
SET @seed_r30rs0 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r30house, 'Tiền nước', 'm³', 20000, 'METERED');
SET @seed_r30hs1 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r30room, @seed_r30house, @seed_r30hs1);
SET @seed_r30rs1 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r30house, 'Internet', 'phòng/tháng', 100000, 'PER_ROOM');
SET @seed_r30hs2 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r30room, @seed_r30house, @seed_r30hs2);
SET @seed_r30rs2 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r30house, 'Vệ sinh khu chung', 'người/tháng', 30000, 'PER_PERSON');
SET @seed_r30hs3 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r30room, @seed_r30house, @seed_r30hs3);
SET @seed_r30rs3 = LAST_INSERT_ID();

-- Tin 32: https://thuephongtro.com/phong-tro-cho-1-hoac-2-ban-nu-khong-nau-an-tai-quan-10-170194.html
INSERT INTO `rental_houses` (`landlord_id`, `name`, `address`, `province_code`, `area_label`, `notes`) VALUES
  (@seed_owner2, 'Nhà trọ Lý Thường Kiệt – Chợ Tân Bình', 'Phố Lý Thường Kiệt, Phường 14, Quận 10, Hồ Chí Minh', '79', 'Hồ Chí Minh', NULL);
SET @seed_r31house = LAST_INSERT_ID();
INSERT INTO `rooms` (`house_id`, `room_number`, `area`, `rent_price`, `deposit_amount`, `max_occupants`, `allow_additional_occupants`, `notes`) VALUES
  (@seed_r31house, 'P101', 28.0, 3000000, 3000000, 2, 1, 'Cọc dự kiến bằng một tháng tiền thuê. Sức chứa xét theo diện tích phòng.');
SET @seed_r31room = LAST_INSERT_ID();
INSERT INTO `files` (`owner_user_id`, `storage_key`, `original_name`, `mime_type`, `size_bytes`, `sha256`, `purpose`, `visibility`, `status`) VALUES
  (@seed_owner2, 'du-lieu-khoi-tao/nha-tro/ly-thuong-kiet-cho-tan-binh.pdf', 'Ho-so-cho-thue-ly-thuong-kiet-cho-tan-binh.pdf', 'application/pdf', 647, 'fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd', 'LANDLORD_PROOF', 'PRIVATE', 'ACTIVE');
SET @seed_r31proof = LAST_INSERT_ID();
INSERT INTO `rental_house_verifications` (`house_id`, `applicant_landlord_id`, `house_version`, `house_snapshot`, `right_type`, `scope_description`, `valid_from`, `status`) VALUES
  (@seed_r31house, @seed_owner2, 1, '{"name":"Nhà trọ Lý Thường Kiệt – Chợ Tân Bình","address":"Phố Lý Thường Kiệt, Phường 14, Quận 10, Hồ Chí Minh","provinceCode":"79","localityCode":null,"latitude":null,"longitude":null}', 'OWNER', 'Quyền cho thuê phòng thuộc địa chỉ trong hồ sơ nhà trọ. Hồ sơ giả lập dùng trong môi trường kiểm thử.', @seed_today - INTERVAL 90 DAY, 'PENDING');
SET @seed_r31verification = LAST_INSERT_ID();
INSERT INTO `house_verification_documents` (`verification_id`, `file_id`, `document_type`) VALUES
  (@seed_r31verification, @seed_r31proof, 'OWNER_PROOF');
CALL _v5_validate_house_documents(@seed_r31verification);
UPDATE `rental_house_verifications` SET `status`='APPROVED', `reviewed_by_id`=@seed_admin, `reviewed_at`=@seed_now, `evidence_checked_at`=@seed_now WHERE id=@seed_r31verification;
INSERT INTO `posts` (`landlord_id`, `house_id`, `room_id`, `title`, `content`, `status`, `availability_status`, `availability_confirmed_at`, `availability_expires_at`, `published_at`, `reviewed_at`, `reviewed_by_id`) VALUES
  (@seed_owner2, @seed_r31house, @seed_r31room, 'PHÒNG TRỌ QUẬN 10 CHO 01 BẠN NỮ KHÔNG NẤU ĂN. Gần ĐH Bách Khoa, Kinh Tế, Y Dược, Huflit', 'Hẻm nằm giữa đường 3 Tháng 2 và Tô Hiến Thành, gần Đại học Bách khoa và HUFLIT. Chủ nhà không cho nấu ăn.', 'APPROVED', 'OPEN', @seed_now, @seed_now + INTERVAL 30 DAY, @seed_now, @seed_now, @seed_admin);
SET @seed_r31post = LAST_INSERT_ID();
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r31post, 'https://img.thuephongtro.com/images/large/2025/04/02/20250402101218-xbnsw.jpg', 0);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r31post, 'https://img.thuephongtro.com/images/large/2025/04/02/20250402101224-xaicx.jpg', 1);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r31post, 'https://img.thuephongtro.com/images/large/2025/04/02/20250402101236-cc1mk.jpg', 2);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r31post, 'https://img.thuephongtro.com/images/large/2025/04/02/20250402101241-hgoih.jpg', 3);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r31post, 'https://img.thuephongtro.com/images/large/2025/04/02/20250402101327-g3p4v.jpg', 4);
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r31post, 'Wifi');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r31post, 'Nước nóng');
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r31house, 'Tiền điện', 'kWh', 3500, 'METERED');
SET @seed_r31hs0 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r31room, @seed_r31house, @seed_r31hs0);
SET @seed_r31rs0 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r31house, 'Tiền nước', 'm³', 20000, 'METERED');
SET @seed_r31hs1 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r31room, @seed_r31house, @seed_r31hs1);
SET @seed_r31rs1 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r31house, 'Internet', 'phòng/tháng', 100000, 'PER_ROOM');
SET @seed_r31hs2 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r31room, @seed_r31house, @seed_r31hs2);
SET @seed_r31rs2 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r31house, 'Vệ sinh khu chung', 'người/tháng', 30000, 'PER_PERSON');
SET @seed_r31hs3 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r31room, @seed_r31house, @seed_r31hs3);
SET @seed_r31rs3 = LAST_INSERT_ID();

-- Tin 33: https://thuephongtro.com/cho-nu-thue-phong-1-nu-1-phong--169447.html
INSERT INTO `rental_houses` (`landlord_id`, `name`, `address`, `province_code`, `area_label`, `notes`) VALUES
  (@seed_owner1, 'Nhà trọ Lê Văn Sỹ', 'Đường Lê Văn Sỹ, Phường 12, Quận 3, Hồ Chí Minh', '79', 'Hồ Chí Minh', NULL);
SET @seed_r32house = LAST_INSERT_ID();
INSERT INTO `rooms` (`house_id`, `room_number`, `area`, `rent_price`, `deposit_amount`, `max_occupants`, `allow_additional_occupants`, `notes`) VALUES
  (@seed_r32house, 'P101', 18.0, 2500000, 2500000, 2, 1, 'Cọc dự kiến bằng một tháng tiền thuê. Sức chứa xét theo diện tích phòng.');
SET @seed_r32room = LAST_INSERT_ID();
INSERT INTO `files` (`owner_user_id`, `storage_key`, `original_name`, `mime_type`, `size_bytes`, `sha256`, `purpose`, `visibility`, `status`) VALUES
  (@seed_owner1, 'du-lieu-khoi-tao/nha-tro/le-van-sy.pdf', 'Ho-so-cho-thue-le-van-sy.pdf', 'application/pdf', 647, 'fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd', 'LANDLORD_PROOF', 'PRIVATE', 'ACTIVE');
SET @seed_r32proof = LAST_INSERT_ID();
INSERT INTO `rental_house_verifications` (`house_id`, `applicant_landlord_id`, `house_version`, `house_snapshot`, `right_type`, `scope_description`, `valid_from`, `status`) VALUES
  (@seed_r32house, @seed_owner1, 1, '{"name":"Nhà trọ Lê Văn Sỹ","address":"Đường Lê Văn Sỹ, Phường 12, Quận 3, Hồ Chí Minh","provinceCode":"79","localityCode":null,"latitude":null,"longitude":null}', 'OWNER', 'Quyền cho thuê phòng thuộc địa chỉ trong hồ sơ nhà trọ. Hồ sơ giả lập dùng trong môi trường kiểm thử.', @seed_today - INTERVAL 90 DAY, 'PENDING');
SET @seed_r32verification = LAST_INSERT_ID();
INSERT INTO `house_verification_documents` (`verification_id`, `file_id`, `document_type`) VALUES
  (@seed_r32verification, @seed_r32proof, 'OWNER_PROOF');
CALL _v5_validate_house_documents(@seed_r32verification);
UPDATE `rental_house_verifications` SET `status`='APPROVED', `reviewed_by_id`=@seed_admin, `reviewed_at`=@seed_now, `evidence_checked_at`=@seed_now WHERE id=@seed_r32verification;
INSERT INTO `posts` (`landlord_id`, `house_id`, `room_id`, `title`, `content`, `status`, `availability_status`, `availability_confirmed_at`, `availability_expires_at`, `published_at`, `reviewed_at`, `reviewed_by_id`) VALUES
  (@seed_owner1, @seed_r32house, @seed_r32room, 'Cho nữ thuê phòng (1 bạn nữ / 1 phòng / không ở ghép)', 'Chỉ nhận khách nữ ở riêng, không ở ghép. Giờ giấc tự do, gần chợ và siêu thị ở Quận 3.', 'APPROVED', 'OPEN', @seed_now, @seed_now + INTERVAL 30 DAY, @seed_now, @seed_now, @seed_admin);
SET @seed_r32post = LAST_INSERT_ID();
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r32post, 'https://img.thuephongtro.com/images/large/2023/09/17/20230917190603-l4agi.jpg', 0);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r32post, 'https://img.thuephongtro.com/images/large/2023/09/17/20230917190603-ipgyu.jpg', 1);
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r32post, 'Giờ giấc tự do');
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r32house, 'Tiền điện', 'kWh', 3500, 'METERED');
SET @seed_r32hs0 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r32room, @seed_r32house, @seed_r32hs0);
SET @seed_r32rs0 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r32house, 'Tiền nước', 'm³', 20000, 'METERED');
SET @seed_r32hs1 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r32room, @seed_r32house, @seed_r32hs1);
SET @seed_r32rs1 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r32house, 'Internet', 'phòng/tháng', 100000, 'PER_ROOM');
SET @seed_r32hs2 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r32room, @seed_r32house, @seed_r32hs2);
SET @seed_r32rs2 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r32house, 'Vệ sinh khu chung', 'người/tháng', 30000, 'PER_PERSON');
SET @seed_r32hs3 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r32room, @seed_r32house, @seed_r32hs3);
SET @seed_r32rs3 = LAST_INSERT_ID();

-- Tin 34: https://thuephongtro.com/cho-thue-phong-tro-sach-dep-khu-vuc-q7-171513.html
INSERT INTO `rental_houses` (`landlord_id`, `name`, `address`, `province_code`, `area_label`, `notes`) VALUES
  (@seed_owner2, 'Nhà trọ Phú Mỹ', 'Phường Phú Mỹ, Quận 7, Hồ Chí Minh', '79', 'Hồ Chí Minh', NULL);
SET @seed_r33house = LAST_INSERT_ID();
INSERT INTO `rooms` (`house_id`, `room_number`, `area`, `rent_price`, `deposit_amount`, `max_occupants`, `allow_additional_occupants`, `notes`) VALUES
  (@seed_r33house, 'P101', 22.0, 3700000, 3700000, 2, 1, 'Cọc dự kiến bằng một tháng tiền thuê. Sức chứa xét theo diện tích phòng.');
SET @seed_r33room = LAST_INSERT_ID();
INSERT INTO `files` (`owner_user_id`, `storage_key`, `original_name`, `mime_type`, `size_bytes`, `sha256`, `purpose`, `visibility`, `status`) VALUES
  (@seed_owner2, 'du-lieu-khoi-tao/nha-tro/phu-my.pdf', 'Ho-so-cho-thue-phu-my.pdf', 'application/pdf', 647, 'fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd', 'LANDLORD_PROOF', 'PRIVATE', 'ACTIVE');
SET @seed_r33proof = LAST_INSERT_ID();
INSERT INTO `rental_house_verifications` (`house_id`, `applicant_landlord_id`, `house_version`, `house_snapshot`, `right_type`, `scope_description`, `valid_from`, `status`) VALUES
  (@seed_r33house, @seed_owner2, 1, '{"name":"Nhà trọ Phú Mỹ","address":"Phường Phú Mỹ, Quận 7, Hồ Chí Minh","provinceCode":"79","localityCode":null,"latitude":null,"longitude":null}', 'OWNER', 'Quyền cho thuê phòng thuộc địa chỉ trong hồ sơ nhà trọ. Hồ sơ giả lập dùng trong môi trường kiểm thử.', @seed_today - INTERVAL 90 DAY, 'PENDING');
SET @seed_r33verification = LAST_INSERT_ID();
INSERT INTO `house_verification_documents` (`verification_id`, `file_id`, `document_type`) VALUES
  (@seed_r33verification, @seed_r33proof, 'OWNER_PROOF');
CALL _v5_validate_house_documents(@seed_r33verification);
UPDATE `rental_house_verifications` SET `status`='APPROVED', `reviewed_by_id`=@seed_admin, `reviewed_at`=@seed_now, `evidence_checked_at`=@seed_now WHERE id=@seed_r33verification;
INSERT INTO `posts` (`landlord_id`, `house_id`, `room_id`, `title`, `content`, `status`, `availability_status`, `availability_confirmed_at`, `availability_expires_at`, `published_at`, `reviewed_at`, `reviewed_by_id`) VALUES
  (@seed_owner2, @seed_r33house, @seed_r33room, 'Cho Thuê phòng trọ sạch đẹp Khu vực q7', 'Phòng nằm trên tầng 2. Nếu muốn mang thú cưng theo, vui lòng trao đổi trước với chủ nhà.', 'APPROVED', 'OPEN', @seed_now, @seed_now + INTERVAL 30 DAY, @seed_now, @seed_now, @seed_admin);
SET @seed_r33post = LAST_INSERT_ID();
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r33post, 'https://img.thuephongtro.com/images/large/2026/11/08/20261108122131-raf2i.jpg', 0);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r33post, 'https://img.thuephongtro.com/images/large/2026/11/08/20261108122131-kqdfg.jpg', 1);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r33post, 'https://img.thuephongtro.com/images/large/2026/11/08/20261108122132-quxkz.jpg', 2);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r33post, 'https://img.thuephongtro.com/images/large/2026/11/08/20261108122132-le1e0.jpg', 3);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r33post, 'https://img.thuephongtro.com/images/large/2026/11/08/20261108122132-2w5sv.jpg', 4);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r33post, 'https://img.thuephongtro.com/images/large/2026/11/08/20261108122132-y1tdy.jpg', 5);
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r33post, 'Máy lạnh');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r33post, 'Gác lửng');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r33post, 'Cửa sổ');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r33post, 'Máy giặt');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r33post, 'Chỗ để xe');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r33post, 'Bếp');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r33post, 'Nước nóng');
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r33house, 'Tiền điện', 'kWh', 3500, 'METERED');
SET @seed_r33hs0 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r33room, @seed_r33house, @seed_r33hs0);
SET @seed_r33rs0 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r33house, 'Tiền nước', 'm³', 20000, 'METERED');
SET @seed_r33hs1 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r33room, @seed_r33house, @seed_r33hs1);
SET @seed_r33rs1 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r33house, 'Internet', 'phòng/tháng', 100000, 'PER_ROOM');
SET @seed_r33hs2 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r33room, @seed_r33house, @seed_r33hs2);
SET @seed_r33rs2 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r33house, 'Vệ sinh khu chung', 'người/tháng', 30000, 'PER_PERSON');
SET @seed_r33hs3 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r33room, @seed_r33house, @seed_r33hs3);
SET @seed_r33rs3 = LAST_INSERT_ID();

-- Tin 35: https://thuephongtro.com/phong-cho-thue-dang-chung-cu-tai-binh-thanh-151722.html
INSERT INTO `rental_houses` (`landlord_id`, `name`, `address`, `province_code`, `area_label`, `notes`) VALUES
  (@seed_owner1, 'Nhà trọ Bùi Đình Túy', 'Đường Bùi Đình Túy, Phường 12, Bình Thạnh, Hồ Chí Minh', '79', 'Hồ Chí Minh', NULL);
SET @seed_r34house = LAST_INSERT_ID();
INSERT INTO `rooms` (`house_id`, `room_number`, `area`, `rent_price`, `deposit_amount`, `max_occupants`, `allow_additional_occupants`, `notes`) VALUES
  (@seed_r34house, 'P101', 19.0, 3500000, 3500000, 2, 1, 'Cọc dự kiến bằng một tháng tiền thuê. Sức chứa xét theo diện tích phòng.');
SET @seed_r34room = LAST_INSERT_ID();
INSERT INTO `files` (`owner_user_id`, `storage_key`, `original_name`, `mime_type`, `size_bytes`, `sha256`, `purpose`, `visibility`, `status`) VALUES
  (@seed_owner1, 'du-lieu-khoi-tao/nha-tro/bui-dinh-tuy.pdf', 'Ho-so-cho-thue-bui-dinh-tuy.pdf', 'application/pdf', 647, 'fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd', 'LANDLORD_PROOF', 'PRIVATE', 'ACTIVE');
SET @seed_r34proof = LAST_INSERT_ID();
INSERT INTO `rental_house_verifications` (`house_id`, `applicant_landlord_id`, `house_version`, `house_snapshot`, `right_type`, `scope_description`, `valid_from`, `status`) VALUES
  (@seed_r34house, @seed_owner1, 1, '{"name":"Nhà trọ Bùi Đình Túy","address":"Đường Bùi Đình Túy, Phường 12, Bình Thạnh, Hồ Chí Minh","provinceCode":"79","localityCode":null,"latitude":null,"longitude":null}', 'OWNER', 'Quyền cho thuê phòng thuộc địa chỉ trong hồ sơ nhà trọ. Hồ sơ giả lập dùng trong môi trường kiểm thử.', @seed_today - INTERVAL 90 DAY, 'PENDING');
SET @seed_r34verification = LAST_INSERT_ID();
INSERT INTO `house_verification_documents` (`verification_id`, `file_id`, `document_type`) VALUES
  (@seed_r34verification, @seed_r34proof, 'OWNER_PROOF');
CALL _v5_validate_house_documents(@seed_r34verification);
UPDATE `rental_house_verifications` SET `status`='APPROVED', `reviewed_by_id`=@seed_admin, `reviewed_at`=@seed_now, `evidence_checked_at`=@seed_now WHERE id=@seed_r34verification;
INSERT INTO `posts` (`landlord_id`, `house_id`, `room_id`, `title`, `content`, `status`, `availability_status`, `availability_confirmed_at`, `availability_expires_at`, `published_at`, `reviewed_at`, `reviewed_by_id`) VALUES
  (@seed_owner1, @seed_r34house, @seed_r34room, 'Phòng cho thuê dạng chung cư tại Bình Thạnh', 'Hẻm yên tĩnh, ô tô vào được. Gần chợ Long Vân Tự và ngã tư Hàng Xanh, tiện đi học ở HUTECH, Ngoại thương hoặc Giao thông Vận tải. Giờ giấc tự do.', 'APPROVED', 'OPEN', @seed_now, @seed_now + INTERVAL 30 DAY, @seed_now, @seed_now, @seed_admin);
SET @seed_r34post = LAST_INSERT_ID();
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r34post, 'https://img.thuephongtro.com/images/large/2019/01/06/20190106111138-20180730_114651.jpg', 0);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r34post, 'https://img.thuephongtro.com/images/large/2022/08/12/20220812150013-qdvmj.jpg', 1);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r34post, 'https://img.thuephongtro.com/images/large/2026/04/07/20260407182101-zhjz5.jpg', 2);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r34post, 'https://img.thuephongtro.com/images/large/2019/01/06/20190106111138-FB_IMG_1536280666175.jpg', 3);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r34post, 'https://img.thuephongtro.com/images/large/2019/01/06/20190106111138-FB_IMG_1536280669347.jpg', 4);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r34post, 'https://img.thuephongtro.com/images/large/2022/08/12/20220812150013-2dlny.jpg', 5);
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r34post, 'Wifi');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r34post, 'Cửa sổ');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r34post, 'Máy giặt');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r34post, 'Thang máy');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r34post, 'Chỗ để xe');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r34post, 'Giờ giấc tự do');
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r34house, 'Tiền điện', 'kWh', 3500, 'METERED');
SET @seed_r34hs0 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r34room, @seed_r34house, @seed_r34hs0);
SET @seed_r34rs0 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r34house, 'Tiền nước', 'm³', 20000, 'METERED');
SET @seed_r34hs1 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r34room, @seed_r34house, @seed_r34hs1);
SET @seed_r34rs1 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r34house, 'Internet', 'phòng/tháng', 100000, 'PER_ROOM');
SET @seed_r34hs2 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r34room, @seed_r34house, @seed_r34hs2);
SET @seed_r34rs2 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r34house, 'Vệ sinh khu chung', 'người/tháng', 30000, 'PER_PERSON');
SET @seed_r34hs3 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r34room, @seed_r34house, @seed_r34hs3);
SET @seed_r34rs3 = LAST_INSERT_ID();

-- Tin 36: https://thuephongtro.com/cho-thue-phong-tro-dep-xung-quanh-quan-12-171512.html
INSERT INTO `rental_houses` (`landlord_id`, `name`, `address`, `province_code`, `area_label`, `notes`) VALUES
  (@seed_owner2, 'Nhà trọ An Phú Đông', 'Phường An Phú Đông, Quận 12, Hồ Chí Minh', '79', 'Hồ Chí Minh', NULL);
SET @seed_r35house = LAST_INSERT_ID();
INSERT INTO `rooms` (`house_id`, `room_number`, `area`, `rent_price`, `deposit_amount`, `max_occupants`, `allow_additional_occupants`, `notes`) VALUES
  (@seed_r35house, 'P101', 22.0, 4000000, 4000000, 2, 1, 'Cọc dự kiến bằng một tháng tiền thuê. Sức chứa xét theo diện tích phòng.');
SET @seed_r35room = LAST_INSERT_ID();
INSERT INTO `files` (`owner_user_id`, `storage_key`, `original_name`, `mime_type`, `size_bytes`, `sha256`, `purpose`, `visibility`, `status`) VALUES
  (@seed_owner2, 'du-lieu-khoi-tao/nha-tro/an-phu-dong.pdf', 'Ho-so-cho-thue-an-phu-dong.pdf', 'application/pdf', 647, 'fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd', 'LANDLORD_PROOF', 'PRIVATE', 'ACTIVE');
SET @seed_r35proof = LAST_INSERT_ID();
INSERT INTO `rental_house_verifications` (`house_id`, `applicant_landlord_id`, `house_version`, `house_snapshot`, `right_type`, `scope_description`, `valid_from`, `status`) VALUES
  (@seed_r35house, @seed_owner2, 1, '{"name":"Nhà trọ An Phú Đông","address":"Phường An Phú Đông, Quận 12, Hồ Chí Minh","provinceCode":"79","localityCode":null,"latitude":null,"longitude":null}', 'OWNER', 'Quyền cho thuê phòng thuộc địa chỉ trong hồ sơ nhà trọ. Hồ sơ giả lập dùng trong môi trường kiểm thử.', @seed_today - INTERVAL 90 DAY, 'PENDING');
SET @seed_r35verification = LAST_INSERT_ID();
INSERT INTO `house_verification_documents` (`verification_id`, `file_id`, `document_type`) VALUES
  (@seed_r35verification, @seed_r35proof, 'OWNER_PROOF');
CALL _v5_validate_house_documents(@seed_r35verification);
UPDATE `rental_house_verifications` SET `status`='APPROVED', `reviewed_by_id`=@seed_admin, `reviewed_at`=@seed_now, `evidence_checked_at`=@seed_now WHERE id=@seed_r35verification;
INSERT INTO `posts` (`landlord_id`, `house_id`, `room_id`, `title`, `content`, `status`, `availability_status`, `availability_confirmed_at`, `availability_expires_at`, `published_at`, `reviewed_at`, `reviewed_by_id`) VALUES
  (@seed_owner2, @seed_r35house, @seed_r35room, 'Cho thuê phòng trọ đẹp xung quanh quận 12', 'Không ở chung với chủ nhà. Người thuê chủ động giờ ra vào, phù hợp với lịch làm việc linh hoạt.', 'APPROVED', 'OPEN', @seed_now, @seed_now + INTERVAL 30 DAY, @seed_now, @seed_now, @seed_admin);
SET @seed_r35post = LAST_INSERT_ID();
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r35post, 'https://img.thuephongtro.com/images/large/2026/11/04/20261104215819-vjdf0.jpg', 0);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r35post, 'https://img.thuephongtro.com/images/large/2026/11/04/20261104215819-nnf5w.jpg', 1);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r35post, 'https://img.thuephongtro.com/images/large/2026/11/04/20261104215819-rg1bh.jpg', 2);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r35post, 'https://img.thuephongtro.com/images/large/2026/11/04/20261104215820-1qwca.jpg', 3);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r35post, 'https://img.thuephongtro.com/images/large/2026/11/04/20261104215822-dxhmf.jpg', 4);
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r35post, 'Giờ giấc tự do');
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r35house, 'Tiền điện', 'kWh', 3500, 'METERED');
SET @seed_r35hs0 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r35room, @seed_r35house, @seed_r35hs0);
SET @seed_r35rs0 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r35house, 'Tiền nước', 'm³', 20000, 'METERED');
SET @seed_r35hs1 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r35room, @seed_r35house, @seed_r35hs1);
SET @seed_r35rs1 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r35house, 'Internet', 'phòng/tháng', 100000, 'PER_ROOM');
SET @seed_r35hs2 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r35room, @seed_r35house, @seed_r35hs2);
SET @seed_r35rs2 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r35house, 'Vệ sinh khu chung', 'người/tháng', 30000, 'PER_PERSON');
SET @seed_r35hs3 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r35room, @seed_r35house, @seed_r35hs3);
SET @seed_r35rs3 = LAST_INSERT_ID();

-- Tin 37: https://thuephongtro.com/chinh-chu-cho-thue-phong-40m2-full-nt-171510.html
INSERT INTO `rental_houses` (`landlord_id`, `name`, `address`, `province_code`, `area_label`, `notes`) VALUES
  (@seed_owner1, 'Nhà trọ Trần Quốc Hoàn', 'Phố Trần Quốc Hoàn, Phường 4, Tân Bình, Hồ Chí Minh', '79', 'Hồ Chí Minh', NULL);
SET @seed_r36house = LAST_INSERT_ID();
INSERT INTO `rooms` (`house_id`, `room_number`, `area`, `rent_price`, `deposit_amount`, `max_occupants`, `allow_additional_occupants`, `notes`) VALUES
  (@seed_r36house, 'P101', 40.0, 7000000, 7000000, 4, 1, 'Cọc dự kiến bằng một tháng tiền thuê. Sức chứa xét theo diện tích phòng.');
SET @seed_r36room = LAST_INSERT_ID();
INSERT INTO `files` (`owner_user_id`, `storage_key`, `original_name`, `mime_type`, `size_bytes`, `sha256`, `purpose`, `visibility`, `status`) VALUES
  (@seed_owner1, 'du-lieu-khoi-tao/nha-tro/tran-quoc-hoan.pdf', 'Ho-so-cho-thue-tran-quoc-hoan.pdf', 'application/pdf', 647, 'fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd', 'LANDLORD_PROOF', 'PRIVATE', 'ACTIVE');
SET @seed_r36proof = LAST_INSERT_ID();
INSERT INTO `rental_house_verifications` (`house_id`, `applicant_landlord_id`, `house_version`, `house_snapshot`, `right_type`, `scope_description`, `valid_from`, `status`) VALUES
  (@seed_r36house, @seed_owner1, 1, '{"name":"Nhà trọ Trần Quốc Hoàn","address":"Phố Trần Quốc Hoàn, Phường 4, Tân Bình, Hồ Chí Minh","provinceCode":"79","localityCode":null,"latitude":null,"longitude":null}', 'OWNER', 'Quyền cho thuê phòng thuộc địa chỉ trong hồ sơ nhà trọ. Hồ sơ giả lập dùng trong môi trường kiểm thử.', @seed_today - INTERVAL 90 DAY, 'PENDING');
SET @seed_r36verification = LAST_INSERT_ID();
INSERT INTO `house_verification_documents` (`verification_id`, `file_id`, `document_type`) VALUES
  (@seed_r36verification, @seed_r36proof, 'OWNER_PROOF');
CALL _v5_validate_house_documents(@seed_r36verification);
UPDATE `rental_house_verifications` SET `status`='APPROVED', `reviewed_by_id`=@seed_admin, `reviewed_at`=@seed_now, `evidence_checked_at`=@seed_now WHERE id=@seed_r36verification;
INSERT INTO `posts` (`landlord_id`, `house_id`, `room_id`, `title`, `content`, `status`, `availability_status`, `availability_confirmed_at`, `availability_expires_at`, `published_at`, `reviewed_at`, `reviewed_by_id`) VALUES
  (@seed_owner1, @seed_r36house, @seed_r36room, 'CHÍNH CHỦ CHO THUÊ PHÒNG 40m2 - FULL NT', 'Gần sân bay và công viên Hoàng Văn Thụ. Không chung chủ, có thể chủ động giờ đi về.', 'APPROVED', 'OPEN', @seed_now, @seed_now + INTERVAL 30 DAY, @seed_now, @seed_now, @seed_admin);
SET @seed_r36post = LAST_INSERT_ID();
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r36post, 'https://img.thuephongtro.com/images/large/2026/10/28/20261028102720-mwsfo.jpg', 0);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r36post, 'https://img.thuephongtro.com/images/large/2026/10/28/20261028102720-q2ze0.jpg', 1);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r36post, 'https://img.thuephongtro.com/images/large/2026/10/28/20261028102720-4g4vl.jpg', 2);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r36post, 'https://img.thuephongtro.com/images/large/2026/10/28/20261028102720-1itfn.jpg', 3);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r36post, 'https://img.thuephongtro.com/images/large/2026/10/28/20261028102720-p5qbo.jpg', 4);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r36post, 'https://img.thuephongtro.com/images/large/2026/10/28/20261028102720-sy3av.jpg', 5);
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r36post, 'Máy giặt');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r36post, 'Tủ lạnh');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r36post, 'Giờ giấc tự do');
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r36house, 'Tiền điện', 'kWh', 3500, 'METERED');
SET @seed_r36hs0 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r36room, @seed_r36house, @seed_r36hs0);
SET @seed_r36rs0 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r36house, 'Tiền nước', 'm³', 20000, 'METERED');
SET @seed_r36hs1 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r36room, @seed_r36house, @seed_r36hs1);
SET @seed_r36rs1 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r36house, 'Internet', 'phòng/tháng', 100000, 'PER_ROOM');
SET @seed_r36hs2 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r36room, @seed_r36house, @seed_r36hs2);
SET @seed_r36rs2 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r36house, 'Vệ sinh khu chung', 'người/tháng', 30000, 'PER_PERSON');
SET @seed_r36hs3 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r36room, @seed_r36house, @seed_r36hs3);
SET @seed_r36rs3 = LAST_INSERT_ID();

-- Tin 38: https://thuephongtro.com/phong-sach-dep-wc-va-loi-di-rieng-gia-4-000-000-thang-153311.html
INSERT INTO `rental_houses` (`landlord_id`, `name`, `address`, `province_code`, `area_label`, `notes`) VALUES
  (@seed_owner2, 'Nhà trọ Điện Biên Phủ', 'Đường Điện Biên Phủ, Phường 10, Quận 10, Hồ Chí Minh', '79', 'Hồ Chí Minh', NULL);
SET @seed_r37house = LAST_INSERT_ID();
INSERT INTO `rooms` (`house_id`, `room_number`, `area`, `rent_price`, `deposit_amount`, `max_occupants`, `allow_additional_occupants`, `notes`) VALUES
  (@seed_r37house, 'P101', 18.0, 3000000, 3000000, 2, 1, 'Cọc dự kiến bằng một tháng tiền thuê. Sức chứa xét theo diện tích phòng.');
SET @seed_r37room = LAST_INSERT_ID();
INSERT INTO `files` (`owner_user_id`, `storage_key`, `original_name`, `mime_type`, `size_bytes`, `sha256`, `purpose`, `visibility`, `status`) VALUES
  (@seed_owner2, 'du-lieu-khoi-tao/nha-tro/dien-bien-phu.pdf', 'Ho-so-cho-thue-dien-bien-phu.pdf', 'application/pdf', 647, 'fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd', 'LANDLORD_PROOF', 'PRIVATE', 'ACTIVE');
SET @seed_r37proof = LAST_INSERT_ID();
INSERT INTO `rental_house_verifications` (`house_id`, `applicant_landlord_id`, `house_version`, `house_snapshot`, `right_type`, `scope_description`, `valid_from`, `status`) VALUES
  (@seed_r37house, @seed_owner2, 1, '{"name":"Nhà trọ Điện Biên Phủ","address":"Đường Điện Biên Phủ, Phường 10, Quận 10, Hồ Chí Minh","provinceCode":"79","localityCode":null,"latitude":null,"longitude":null}', 'OWNER', 'Quyền cho thuê phòng thuộc địa chỉ trong hồ sơ nhà trọ. Hồ sơ giả lập dùng trong môi trường kiểm thử.', @seed_today - INTERVAL 90 DAY, 'PENDING');
SET @seed_r37verification = LAST_INSERT_ID();
INSERT INTO `house_verification_documents` (`verification_id`, `file_id`, `document_type`) VALUES
  (@seed_r37verification, @seed_r37proof, 'OWNER_PROOF');
CALL _v5_validate_house_documents(@seed_r37verification);
UPDATE `rental_house_verifications` SET `status`='APPROVED', `reviewed_by_id`=@seed_admin, `reviewed_at`=@seed_now, `evidence_checked_at`=@seed_now WHERE id=@seed_r37verification;
INSERT INTO `posts` (`landlord_id`, `house_id`, `room_id`, `title`, `content`, `status`, `availability_status`, `availability_confirmed_at`, `availability_expires_at`, `published_at`, `reviewed_at`, `reviewed_by_id`) VALUES
  (@seed_owner2, @seed_r37house, @seed_r37room, 'Phòng sạch đẹp, wc và lối đi riêng, giá 2.000.000 - 3.600.000/ tháng', 'Hẻm gần vòng xoay Ngã Bảy. Khu dân cư yên tĩnh, phù hợp với người thích có không gian riêng.', 'APPROVED', 'OPEN', @seed_now, @seed_now + INTERVAL 30 DAY, @seed_now, @seed_now, @seed_admin);
SET @seed_r37post = LAST_INSERT_ID();
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r37post, 'https://img.thuephongtro.com/images/large/2022/05/28/20220528133822-cr5u3.jpg', 0);
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r37house, 'Tiền điện', 'kWh', 3500, 'METERED');
SET @seed_r37hs0 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r37room, @seed_r37house, @seed_r37hs0);
SET @seed_r37rs0 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r37house, 'Tiền nước', 'm³', 20000, 'METERED');
SET @seed_r37hs1 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r37room, @seed_r37house, @seed_r37hs1);
SET @seed_r37rs1 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r37house, 'Internet', 'phòng/tháng', 100000, 'PER_ROOM');
SET @seed_r37hs2 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r37room, @seed_r37house, @seed_r37hs2);
SET @seed_r37rs2 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r37house, 'Vệ sinh khu chung', 'người/tháng', 30000, 'PER_PERSON');
SET @seed_r37hs3 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r37room, @seed_r37house, @seed_r37hs3);
SET @seed_r37rs3 = LAST_INSERT_ID();

-- Tin 39: https://thuephongtro.com/phong-tro-quan-thu-duc-moi-xay-165786.html
INSERT INTO `rental_houses` (`landlord_id`, `name`, `address`, `province_code`, `area_label`, `notes`) VALUES
  (@seed_owner1, 'Nhà trọ Hiệp Bình Phước', 'Phường Hiệp Bình Phước, Thủ Đức, Hồ Chí Minh', '79', 'Hồ Chí Minh', NULL);
SET @seed_r38house = LAST_INSERT_ID();
INSERT INTO `rooms` (`house_id`, `room_number`, `area`, `rent_price`, `deposit_amount`, `max_occupants`, `allow_additional_occupants`, `notes`) VALUES
  (@seed_r38house, 'P101', 25.0, 3000000, 3000000, 2, 1, 'Cọc dự kiến bằng một tháng tiền thuê. Sức chứa xét theo diện tích phòng.');
SET @seed_r38room = LAST_INSERT_ID();
INSERT INTO `files` (`owner_user_id`, `storage_key`, `original_name`, `mime_type`, `size_bytes`, `sha256`, `purpose`, `visibility`, `status`) VALUES
  (@seed_owner1, 'du-lieu-khoi-tao/nha-tro/hiep-binh-phuoc.pdf', 'Ho-so-cho-thue-hiep-binh-phuoc.pdf', 'application/pdf', 647, 'fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd', 'LANDLORD_PROOF', 'PRIVATE', 'ACTIVE');
SET @seed_r38proof = LAST_INSERT_ID();
INSERT INTO `rental_house_verifications` (`house_id`, `applicant_landlord_id`, `house_version`, `house_snapshot`, `right_type`, `scope_description`, `valid_from`, `status`) VALUES
  (@seed_r38house, @seed_owner1, 1, '{"name":"Nhà trọ Hiệp Bình Phước","address":"Phường Hiệp Bình Phước, Thủ Đức, Hồ Chí Minh","provinceCode":"79","localityCode":null,"latitude":null,"longitude":null}', 'OWNER', 'Quyền cho thuê phòng thuộc địa chỉ trong hồ sơ nhà trọ. Hồ sơ giả lập dùng trong môi trường kiểm thử.', @seed_today - INTERVAL 90 DAY, 'PENDING');
SET @seed_r38verification = LAST_INSERT_ID();
INSERT INTO `house_verification_documents` (`verification_id`, `file_id`, `document_type`) VALUES
  (@seed_r38verification, @seed_r38proof, 'OWNER_PROOF');
CALL _v5_validate_house_documents(@seed_r38verification);
UPDATE `rental_house_verifications` SET `status`='APPROVED', `reviewed_by_id`=@seed_admin, `reviewed_at`=@seed_now, `evidence_checked_at`=@seed_now WHERE id=@seed_r38verification;
INSERT INTO `posts` (`landlord_id`, `house_id`, `room_id`, `title`, `content`, `status`, `availability_status`, `availability_confirmed_at`, `availability_expires_at`, `published_at`, `reviewed_at`, `reviewed_by_id`) VALUES
  (@seed_owner1, @seed_r38house, @seed_r38room, 'PHÒNG TRỌ THÀNH PHỐ THỦ ĐỨC CẠNH KHU ĐÔ THỊ VẠN PHÚC, GIGAMALL', 'Từ đây dễ ra Quốc lộ 13, ngã tư Bình Phước và chợ đầu mối Thủ Đức. Gần khu đô thị Vạn Phúc.', 'APPROVED', 'OPEN', @seed_now, @seed_now + INTERVAL 30 DAY, @seed_now, @seed_now, @seed_admin);
SET @seed_r38post = LAST_INSERT_ID();
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r38post, 'https://img.thuephongtro.com/images/large/2020/11/21/20201121215514-dfwyh.jpg', 0);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r38post, 'https://img.thuephongtro.com/images/large/2020/11/21/20201121215546-szneq.jpg', 1);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r38post, 'https://img.thuephongtro.com/images/large/2020/11/21/20201121215602-mts2t.jpg', 2);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r38post, 'https://img.thuephongtro.com/images/large/2020/11/21/20201121215613-nlt33.jpg', 3);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r38post, 'https://img.thuephongtro.com/images/large/2020/11/21/20201121215627-qrxq1.jpg', 4);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r38post, 'https://img.thuephongtro.com/images/large/2020/11/21/20201121215638-ansvf.jpg', 5);
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r38post, 'Wifi');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r38post, 'Bếp');
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r38house, 'Tiền điện', 'kWh', 3500, 'METERED');
SET @seed_r38hs0 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r38room, @seed_r38house, @seed_r38hs0);
SET @seed_r38rs0 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r38house, 'Tiền nước', 'm³', 20000, 'METERED');
SET @seed_r38hs1 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r38room, @seed_r38house, @seed_r38hs1);
SET @seed_r38rs1 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r38house, 'Internet', 'phòng/tháng', 100000, 'PER_ROOM');
SET @seed_r38hs2 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r38room, @seed_r38house, @seed_r38hs2);
SET @seed_r38rs2 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r38house, 'Vệ sinh khu chung', 'người/tháng', 30000, 'PER_PERSON');
SET @seed_r38hs3 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r38room, @seed_r38house, @seed_r38hs3);
SET @seed_r38rs3 = LAST_INSERT_ID();

-- Tin 40: https://thuephongtro.com/cho-thue-phong-tro-cao-cap-gan-aeon-mall-tan-phu-xem-hinh-126575.html
INSERT INTO `rental_houses` (`landlord_id`, `name`, `address`, `province_code`, `area_label`, `notes`) VALUES
  (@seed_owner2, 'Nhà trọ Tân Phú', 'Tân Phú, Hồ Chí Minh', '79', 'Hồ Chí Minh', NULL);
SET @seed_r39house = LAST_INSERT_ID();
INSERT INTO `rooms` (`house_id`, `room_number`, `area`, `rent_price`, `deposit_amount`, `max_occupants`, `allow_additional_occupants`, `notes`) VALUES
  (@seed_r39house, 'P101', 28.0, 2700000, 2700000, 2, 1, 'Cọc dự kiến bằng một tháng tiền thuê. Sức chứa xét theo diện tích phòng.');
SET @seed_r39room = LAST_INSERT_ID();
INSERT INTO `files` (`owner_user_id`, `storage_key`, `original_name`, `mime_type`, `size_bytes`, `sha256`, `purpose`, `visibility`, `status`) VALUES
  (@seed_owner2, 'du-lieu-khoi-tao/nha-tro/tan-phu.pdf', 'Ho-so-cho-thue-tan-phu.pdf', 'application/pdf', 647, 'fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd', 'LANDLORD_PROOF', 'PRIVATE', 'ACTIVE');
SET @seed_r39proof = LAST_INSERT_ID();
INSERT INTO `rental_house_verifications` (`house_id`, `applicant_landlord_id`, `house_version`, `house_snapshot`, `right_type`, `scope_description`, `valid_from`, `status`) VALUES
  (@seed_r39house, @seed_owner2, 1, '{"name":"Nhà trọ Tân Phú","address":"Tân Phú, Hồ Chí Minh","provinceCode":"79","localityCode":null,"latitude":null,"longitude":null}', 'OWNER', 'Quyền cho thuê phòng thuộc địa chỉ trong hồ sơ nhà trọ. Hồ sơ giả lập dùng trong môi trường kiểm thử.', @seed_today - INTERVAL 90 DAY, 'PENDING');
SET @seed_r39verification = LAST_INSERT_ID();
INSERT INTO `house_verification_documents` (`verification_id`, `file_id`, `document_type`) VALUES
  (@seed_r39verification, @seed_r39proof, 'OWNER_PROOF');
CALL _v5_validate_house_documents(@seed_r39verification);
UPDATE `rental_house_verifications` SET `status`='APPROVED', `reviewed_by_id`=@seed_admin, `reviewed_at`=@seed_now, `evidence_checked_at`=@seed_now WHERE id=@seed_r39verification;
INSERT INTO `posts` (`landlord_id`, `house_id`, `room_id`, `title`, `content`, `status`, `availability_status`, `availability_confirmed_at`, `availability_expires_at`, `published_at`, `reviewed_at`, `reviewed_by_id`) VALUES
  (@seed_owner2, @seed_r39house, @seed_r39room, 'CHO THUÊ PHÒNG TRỌ CAO CẤP, GẦN AEON Mall Tân Phú, XEM HÌNH', 'Đối diện chung cư Celadon, cách AEON Mall Tân Phú khoảng 500 m. Không gian yên tĩnh, phù hợp với vợ chồng trẻ.', 'APPROVED', 'OPEN', @seed_now, @seed_now + INTERVAL 30 DAY, @seed_now, @seed_now, @seed_admin);
SET @seed_r39post = LAST_INSERT_ID();
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r39post, 'https://img.thuephongtro.com/images/large/2025/12/26/20251226201047-rfmjo.jpg', 0);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r39post, 'https://img.thuephongtro.com/images/large/2019/02/28/20190228051552-293E2DF9-4D1E-4F0E-ABF2-861F29ABD37F.jpeg', 1);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r39post, 'https://img.thuephongtro.com/images/large/2019/02/28/20190228051553-1CC77B5F-0843-4AEE-935F-EE41C99D0480.jpeg', 2);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r39post, 'https://img.thuephongtro.com/images/large/2026/04/17/20260417210022-zsb1k.jpg', 3);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r39post, 'https://img.thuephongtro.com/images/large/2019/02/28/20190228051555-BC0C634A-DAE6-4B75-A207-99F5B50A1C87.jpeg', 4);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r39post, 'https://img.thuephongtro.com/images/large/2026/04/17/20260417210022-3dboj.jpg', 5);
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r39post, 'Wifi');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r39post, 'Thang máy');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r39post, 'Chỗ để xe');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r39post, 'Nước nóng');
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r39house, 'Tiền điện', 'kWh', 3500, 'METERED');
SET @seed_r39hs0 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r39room, @seed_r39house, @seed_r39hs0);
SET @seed_r39rs0 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r39house, 'Tiền nước', 'm³', 20000, 'METERED');
SET @seed_r39hs1 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r39room, @seed_r39house, @seed_r39hs1);
SET @seed_r39rs1 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r39house, 'Internet', 'phòng/tháng', 100000, 'PER_ROOM');
SET @seed_r39hs2 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r39room, @seed_r39house, @seed_r39hs2);
SET @seed_r39rs2 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r39house, 'Vệ sinh khu chung', 'người/tháng', 30000, 'PER_PERSON');
SET @seed_r39hs3 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r39room, @seed_r39house, @seed_r39hs3);
SET @seed_r39rs3 = LAST_INSERT_ID();

-- Tin 41: https://thuephongtro.com/cho-thue-phong-full-do-tai-tran-khat-chan-gan-dai-hoc-bach-khoa-171511.html
INSERT INTO `rental_houses` (`landlord_id`, `name`, `address`, `province_code`, `area_label`, `notes`) VALUES
  (@seed_owner3, 'Nhà trọ Trần Khát Chân – Ngõ 272', 'Số 49, ngõ 272, Đường Trần Khát Chân, Phường Thanh Nhàn, Hai Bà Trưng, Hà Nội', '01', 'Hà Nội', NULL);
SET @seed_r40house = LAST_INSERT_ID();
INSERT INTO `rooms` (`house_id`, `room_number`, `area`, `rent_price`, `deposit_amount`, `max_occupants`, `allow_additional_occupants`, `notes`) VALUES
  (@seed_r40house, 'P101', 30.0, 4500000, 4500000, 3, 1, 'Cọc dự kiến bằng một tháng tiền thuê. Sức chứa xét theo diện tích phòng.');
SET @seed_r40room = LAST_INSERT_ID();
INSERT INTO `files` (`owner_user_id`, `storage_key`, `original_name`, `mime_type`, `size_bytes`, `sha256`, `purpose`, `visibility`, `status`) VALUES
  (@seed_owner3, 'du-lieu-khoi-tao/nha-tro/tran-khat-chan-ngo-272.pdf', 'Ho-so-cho-thue-tran-khat-chan-ngo-272.pdf', 'application/pdf', 647, 'fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd', 'LANDLORD_PROOF', 'PRIVATE', 'ACTIVE');
SET @seed_r40proof = LAST_INSERT_ID();
INSERT INTO `rental_house_verifications` (`house_id`, `applicant_landlord_id`, `house_version`, `house_snapshot`, `right_type`, `scope_description`, `valid_from`, `status`) VALUES
  (@seed_r40house, @seed_owner3, 1, '{"name":"Nhà trọ Trần Khát Chân – Ngõ 272","address":"Số 49, ngõ 272, Đường Trần Khát Chân, Phường Thanh Nhàn, Hai Bà Trưng, Hà Nội","provinceCode":"01","localityCode":null,"latitude":null,"longitude":null}', 'OWNER', 'Quyền cho thuê phòng thuộc địa chỉ trong hồ sơ nhà trọ. Hồ sơ giả lập dùng trong môi trường kiểm thử.', @seed_today - INTERVAL 90 DAY, 'PENDING');
SET @seed_r40verification = LAST_INSERT_ID();
INSERT INTO `house_verification_documents` (`verification_id`, `file_id`, `document_type`) VALUES
  (@seed_r40verification, @seed_r40proof, 'OWNER_PROOF');
CALL _v5_validate_house_documents(@seed_r40verification);
UPDATE `rental_house_verifications` SET `status`='APPROVED', `reviewed_by_id`=@seed_admin, `reviewed_at`=@seed_now, `evidence_checked_at`=@seed_now WHERE id=@seed_r40verification;
INSERT INTO `posts` (`landlord_id`, `house_id`, `room_id`, `title`, `content`, `status`, `availability_status`, `availability_confirmed_at`, `availability_expires_at`, `published_at`, `reviewed_at`, `reviewed_by_id`) VALUES
  (@seed_owner3, @seed_r40house, @seed_r40room, 'Cho thuê phòng Full đồ tại Trần Khát Chân, gần Đại học Bách Khoa', 'Gần Đại học Bách khoa Hà Nội. Không chung chủ, nhận cả gia đình có con nhỏ.', 'APPROVED', 'OPEN', @seed_now, @seed_now + INTERVAL 30 DAY, @seed_now, @seed_now, @seed_admin);
SET @seed_r40post = LAST_INSERT_ID();
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r40post, 'https://img.thuephongtro.com/images/large/2026/10/29/20261029091435-1faon.jpg', 0);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r40post, 'https://img.thuephongtro.com/images/large/2026/10/29/20261029091435-dsn3u.jpg', 1);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r40post, 'https://img.thuephongtro.com/images/large/2026/10/29/20261029091435-jlf0n.jpg', 2);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r40post, 'https://i3.ytimg.com/vi/rEnmRR3wJqo/maxresdefault.jpg', 3);
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r40post, 'Máy lạnh');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r40post, 'Gác lửng');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r40post, 'WC riêng');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r40post, 'Máy giặt');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r40post, 'Nước nóng');
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r40house, 'Tiền điện', 'kWh', 3500, 'METERED');
SET @seed_r40hs0 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r40room, @seed_r40house, @seed_r40hs0);
SET @seed_r40rs0 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r40house, 'Tiền nước', 'm³', 20000, 'METERED');
SET @seed_r40hs1 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r40room, @seed_r40house, @seed_r40hs1);
SET @seed_r40rs1 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r40house, 'Internet', 'phòng/tháng', 100000, 'PER_ROOM');
SET @seed_r40hs2 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r40room, @seed_r40house, @seed_r40hs2);
SET @seed_r40rs2 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r40house, 'Vệ sinh khu chung', 'người/tháng', 30000, 'PER_PERSON');
SET @seed_r40hs3 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r40room, @seed_r40house, @seed_r40hs3);
SET @seed_r40rs3 = LAST_INSERT_ID();

-- Tin 42: https://thuephongtro.com/chinh-chu-cho-thue-phong-tro-moi-xay-khep-kin-thiet-bi-moi-100--169038.html
INSERT INTO `rental_houses` (`landlord_id`, `name`, `address`, `province_code`, `area_label`, `notes`) VALUES
  (@seed_owner4, 'Nhà trọ Láng Hạ', 'Phố Láng Hạ, Phường Láng Hạ, Đống Đa, Hà Nội', '01', 'Hà Nội', NULL);
SET @seed_r41house = LAST_INSERT_ID();
INSERT INTO `rooms` (`house_id`, `room_number`, `area`, `rent_price`, `deposit_amount`, `max_occupants`, `allow_additional_occupants`, `notes`) VALUES
  (@seed_r41house, 'P101', 22.0, 5000000, 5000000, 2, 1, 'Cọc dự kiến bằng một tháng tiền thuê. Sức chứa xét theo diện tích phòng.');
SET @seed_r41room = LAST_INSERT_ID();
INSERT INTO `files` (`owner_user_id`, `storage_key`, `original_name`, `mime_type`, `size_bytes`, `sha256`, `purpose`, `visibility`, `status`) VALUES
  (@seed_owner4, 'du-lieu-khoi-tao/nha-tro/lang-ha.pdf', 'Ho-so-cho-thue-lang-ha.pdf', 'application/pdf', 647, 'fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd', 'LANDLORD_PROOF', 'PRIVATE', 'ACTIVE');
SET @seed_r41proof = LAST_INSERT_ID();
INSERT INTO `rental_house_verifications` (`house_id`, `applicant_landlord_id`, `house_version`, `house_snapshot`, `right_type`, `scope_description`, `valid_from`, `status`) VALUES
  (@seed_r41house, @seed_owner4, 1, '{"name":"Nhà trọ Láng Hạ","address":"Phố Láng Hạ, Phường Láng Hạ, Đống Đa, Hà Nội","provinceCode":"01","localityCode":null,"latitude":null,"longitude":null}', 'OWNER', 'Quyền cho thuê phòng thuộc địa chỉ trong hồ sơ nhà trọ. Hồ sơ giả lập dùng trong môi trường kiểm thử.', @seed_today - INTERVAL 90 DAY, 'PENDING');
SET @seed_r41verification = LAST_INSERT_ID();
INSERT INTO `house_verification_documents` (`verification_id`, `file_id`, `document_type`) VALUES
  (@seed_r41verification, @seed_r41proof, 'OWNER_PROOF');
CALL _v5_validate_house_documents(@seed_r41verification);
UPDATE `rental_house_verifications` SET `status`='APPROVED', `reviewed_by_id`=@seed_admin, `reviewed_at`=@seed_now, `evidence_checked_at`=@seed_now WHERE id=@seed_r41verification;
INSERT INTO `posts` (`landlord_id`, `house_id`, `room_id`, `title`, `content`, `status`, `availability_status`, `availability_confirmed_at`, `availability_expires_at`, `published_at`, `reviewed_at`, `reviewed_by_id`) VALUES
  (@seed_owner4, @seed_r41house, @seed_r41room, 'Chính chủ cho thuê phòng trọ mới xây khép kín, thiết bị mới 100%', 'Ngõ yên tĩnh gần chợ Láng Hạ và Đại học Luật. Ưu tiên khách muốn ở lâu dài, kể cả sinh viên và người đi làm.', 'APPROVED', 'OPEN', @seed_now, @seed_now + INTERVAL 30 DAY, @seed_now, @seed_now, @seed_admin);
SET @seed_r41post = LAST_INSERT_ID();
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r41post, 'https://img.thuephongtro.com/images/large/2022/10/07/20221007153048-zvst3.jpg', 0);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r41post, 'https://img.thuephongtro.com/images/large/2023/02/10/20230210155214-nphpo.jpg', 1);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r41post, 'https://img.thuephongtro.com/images/large/2023/02/10/20230210155223-dmzvn.jpg', 2);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r41post, 'https://img.thuephongtro.com/images/large/2023/02/10/20230210155230-4csfl.jpg', 3);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r41post, 'https://img.thuephongtro.com/images/large/2023/02/10/20230210155258-sy24z.jpg', 4);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r41post, 'https://img.thuephongtro.com/images/large/2023/02/10/20230210155319-s1nnm.jpg', 5);
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r41post, 'Máy lạnh');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r41post, 'Gác lửng');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r41post, 'WC riêng');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r41post, 'Nước nóng');
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r41house, 'Tiền điện', 'kWh', 3500, 'METERED');
SET @seed_r41hs0 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r41room, @seed_r41house, @seed_r41hs0);
SET @seed_r41rs0 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r41house, 'Tiền nước', 'm³', 20000, 'METERED');
SET @seed_r41hs1 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r41room, @seed_r41house, @seed_r41hs1);
SET @seed_r41rs1 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r41house, 'Internet', 'phòng/tháng', 100000, 'PER_ROOM');
SET @seed_r41hs2 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r41room, @seed_r41house, @seed_r41hs2);
SET @seed_r41rs2 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r41house, 'Vệ sinh khu chung', 'người/tháng', 30000, 'PER_PERSON');
SET @seed_r41hs3 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r41room, @seed_r41house, @seed_r41hs3);
SET @seed_r41rs3 = LAST_INSERT_ID();

-- Tin 43: https://thuephongtro.com/phong-moi-chi-2-5-trieu-thang-cau-dien-gan-tau-dien-buyt-cho--171497.html
INSERT INTO `rental_houses` (`landlord_id`, `name`, `address`, `province_code`, `area_label`, `notes`) VALUES
  (@seed_owner3, 'Nhà trọ Cầu Diễn', 'Đường Cầu Diễn, Phường Phú Diễn, Bắc Từ Liêm, Hà Nội', '01', 'Hà Nội', NULL);
SET @seed_r42house = LAST_INSERT_ID();
INSERT INTO `rooms` (`house_id`, `room_number`, `area`, `rent_price`, `deposit_amount`, `max_occupants`, `allow_additional_occupants`, `notes`) VALUES
  (@seed_r42house, 'P101', 18.5, 2500000, 2500000, 2, 1, 'Cọc dự kiến bằng một tháng tiền thuê. Sức chứa xét theo diện tích phòng.');
SET @seed_r42room = LAST_INSERT_ID();
INSERT INTO `files` (`owner_user_id`, `storage_key`, `original_name`, `mime_type`, `size_bytes`, `sha256`, `purpose`, `visibility`, `status`) VALUES
  (@seed_owner3, 'du-lieu-khoi-tao/nha-tro/cau-dien.pdf', 'Ho-so-cho-thue-cau-dien.pdf', 'application/pdf', 647, 'fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd', 'LANDLORD_PROOF', 'PRIVATE', 'ACTIVE');
SET @seed_r42proof = LAST_INSERT_ID();
INSERT INTO `rental_house_verifications` (`house_id`, `applicant_landlord_id`, `house_version`, `house_snapshot`, `right_type`, `scope_description`, `valid_from`, `status`) VALUES
  (@seed_r42house, @seed_owner3, 1, '{"name":"Nhà trọ Cầu Diễn","address":"Đường Cầu Diễn, Phường Phú Diễn, Bắc Từ Liêm, Hà Nội","provinceCode":"01","localityCode":null,"latitude":null,"longitude":null}', 'OWNER', 'Quyền cho thuê phòng thuộc địa chỉ trong hồ sơ nhà trọ. Hồ sơ giả lập dùng trong môi trường kiểm thử.', @seed_today - INTERVAL 90 DAY, 'PENDING');
SET @seed_r42verification = LAST_INSERT_ID();
INSERT INTO `house_verification_documents` (`verification_id`, `file_id`, `document_type`) VALUES
  (@seed_r42verification, @seed_r42proof, 'OWNER_PROOF');
CALL _v5_validate_house_documents(@seed_r42verification);
UPDATE `rental_house_verifications` SET `status`='APPROVED', `reviewed_by_id`=@seed_admin, `reviewed_at`=@seed_now, `evidence_checked_at`=@seed_now WHERE id=@seed_r42verification;
INSERT INTO `posts` (`landlord_id`, `house_id`, `room_id`, `title`, `content`, `status`, `availability_status`, `availability_confirmed_at`, `availability_expires_at`, `published_at`, `reviewed_at`, `reviewed_by_id`) VALUES
  (@seed_owner3, @seed_r42house, @seed_r42room, 'PHÒNG MỚI – CHỈ 2,5 TRIỆU/THÁNG – CẦU DIỄN (gần Tàu điện, Buýt, Chợ)', 'Từ ngõ ra bến xe buýt khoảng 30 m, ra chợ khoảng 40 m. Nếu đi tàu điện trên cao, ga cách nhà khoảng 300 m.', 'APPROVED', 'OPEN', @seed_now, @seed_now + INTERVAL 30 DAY, @seed_now, @seed_now, @seed_admin);
SET @seed_r42post = LAST_INSERT_ID();
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r42post, 'https://img.thuephongtro.com/images/large/2026/08/18/20260818200526-tpcah.jpg', 0);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r42post, 'https://img.thuephongtro.com/images/large/2026/08/18/20260818200527-xanvw.jpg', 1);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r42post, 'https://img.thuephongtro.com/images/large/2026/08/18/20260818200527-phv3m.jpg', 2);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r42post, 'https://img.thuephongtro.com/images/large/2026/08/18/20260818200527-n2gvm.jpg', 3);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r42post, 'https://img.thuephongtro.com/images/large/2026/08/18/20260818200528-xjgxy.jpg', 4);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r42post, 'https://img.thuephongtro.com/images/large/2026/08/18/20260818200528-pmklj.jpg', 5);
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r42post, 'Máy lạnh');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r42post, 'Gác lửng');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r42post, 'WC riêng');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r42post, 'Nước nóng');
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r42house, 'Tiền điện', 'kWh', 3500, 'METERED');
SET @seed_r42hs0 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r42room, @seed_r42house, @seed_r42hs0);
SET @seed_r42rs0 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r42house, 'Tiền nước', 'm³', 20000, 'METERED');
SET @seed_r42hs1 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r42room, @seed_r42house, @seed_r42hs1);
SET @seed_r42rs1 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r42house, 'Internet', 'phòng/tháng', 100000, 'PER_ROOM');
SET @seed_r42hs2 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r42room, @seed_r42house, @seed_r42hs2);
SET @seed_r42rs2 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r42house, 'Vệ sinh khu chung', 'người/tháng', 30000, 'PER_PERSON');
SET @seed_r42hs3 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r42room, @seed_r42house, @seed_r42hs3);
SET @seed_r42rs3 = LAST_INSERT_ID();

-- Tin 44: https://thuephongtro.com/cho-thue-phong-tro-khep-kin-moi-xay-ngo-quynh-thanh-nhan-2026-171488.html
INSERT INTO `rental_houses` (`landlord_id`, `name`, `address`, `province_code`, `area_label`, `notes`) VALUES
  (@seed_owner4, 'Nhà trọ Thanh Nhàn', 'Đường Thanh Nhàn, Phường Quỳnh Lôi, Hai Bà Trưng, Hà Nội', '01', 'Hà Nội', NULL);
SET @seed_r43house = LAST_INSERT_ID();
INSERT INTO `rooms` (`house_id`, `room_number`, `area`, `rent_price`, `deposit_amount`, `max_occupants`, `allow_additional_occupants`, `notes`) VALUES
  (@seed_r43house, 'P101', 16.0, 3300000, 3300000, 2, 1, 'Cọc dự kiến bằng một tháng tiền thuê. Sức chứa xét theo diện tích phòng.');
SET @seed_r43room = LAST_INSERT_ID();
INSERT INTO `files` (`owner_user_id`, `storage_key`, `original_name`, `mime_type`, `size_bytes`, `sha256`, `purpose`, `visibility`, `status`) VALUES
  (@seed_owner4, 'du-lieu-khoi-tao/nha-tro/thanh-nhan.pdf', 'Ho-so-cho-thue-thanh-nhan.pdf', 'application/pdf', 647, 'fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd', 'LANDLORD_PROOF', 'PRIVATE', 'ACTIVE');
SET @seed_r43proof = LAST_INSERT_ID();
INSERT INTO `rental_house_verifications` (`house_id`, `applicant_landlord_id`, `house_version`, `house_snapshot`, `right_type`, `scope_description`, `valid_from`, `status`) VALUES
  (@seed_r43house, @seed_owner4, 1, '{"name":"Nhà trọ Thanh Nhàn","address":"Đường Thanh Nhàn, Phường Quỳnh Lôi, Hai Bà Trưng, Hà Nội","provinceCode":"01","localityCode":null,"latitude":null,"longitude":null}', 'OWNER', 'Quyền cho thuê phòng thuộc địa chỉ trong hồ sơ nhà trọ. Hồ sơ giả lập dùng trong môi trường kiểm thử.', @seed_today - INTERVAL 90 DAY, 'PENDING');
SET @seed_r43verification = LAST_INSERT_ID();
INSERT INTO `house_verification_documents` (`verification_id`, `file_id`, `document_type`) VALUES
  (@seed_r43verification, @seed_r43proof, 'OWNER_PROOF');
CALL _v5_validate_house_documents(@seed_r43verification);
UPDATE `rental_house_verifications` SET `status`='APPROVED', `reviewed_by_id`=@seed_admin, `reviewed_at`=@seed_now, `evidence_checked_at`=@seed_now WHERE id=@seed_r43verification;
INSERT INTO `posts` (`landlord_id`, `house_id`, `room_id`, `title`, `content`, `status`, `availability_status`, `availability_confirmed_at`, `availability_expires_at`, `published_at`, `reviewed_at`, `reviewed_by_id`) VALUES
  (@seed_owner4, @seed_r43house, @seed_r43room, 'CHO THUÊ PHÒNG TRỌ KHÉP KÍN MỚI XÂY – NGÕ QUỲNH, THANH NHÀN 2026', 'Gần chợ và Bệnh viện Thanh Nhàn. Từ ngõ Quỳnh đi học ở Bách khoa, Kinh tế Quốc dân hoặc Xây dựng đều tiện.', 'APPROVED', 'OPEN', @seed_now, @seed_now + INTERVAL 30 DAY, @seed_now, @seed_now, @seed_admin);
SET @seed_r43post = LAST_INSERT_ID();
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r43post, 'https://img.thuephongtro.com/images/large/2026/07/21/20260721120013-lvryi.jpg', 0);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r43post, 'https://img.thuephongtro.com/images/large/2026/07/21/20260721120013-asbmr.jpg', 1);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r43post, 'https://img.thuephongtro.com/images/large/2026/07/21/20260721120014-ami4k.jpg', 2);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r43post, 'https://img.thuephongtro.com/images/large/2026/07/21/20260721120014-e04vl.jpg', 3);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r43post, 'https://img.thuephongtro.com/images/large/2026/07/21/20260721120014-fyk4u.jpg', 4);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r43post, 'https://img.thuephongtro.com/images/large/2026/07/21/20260721120014-0qrkh.jpg', 5);
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r43post, 'Máy lạnh');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r43post, 'Wifi');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r43post, 'Gác lửng');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r43post, 'WC riêng');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r43post, 'Máy giặt');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r43post, 'Nước nóng');
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r43house, 'Tiền điện', 'kWh', 3500, 'METERED');
SET @seed_r43hs0 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r43room, @seed_r43house, @seed_r43hs0);
SET @seed_r43rs0 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r43house, 'Tiền nước', 'm³', 20000, 'METERED');
SET @seed_r43hs1 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r43room, @seed_r43house, @seed_r43hs1);
SET @seed_r43rs1 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r43house, 'Internet', 'phòng/tháng', 100000, 'PER_ROOM');
SET @seed_r43hs2 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r43room, @seed_r43house, @seed_r43hs2);
SET @seed_r43rs2 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r43house, 'Vệ sinh khu chung', 'người/tháng', 30000, 'PER_PERSON');
SET @seed_r43hs3 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r43room, @seed_r43house, @seed_r43hs3);
SET @seed_r43rs3 = LAST_INSERT_ID();

-- Tin 45: https://thuephongtro.com/phong-co-wc-khep-kin-rong-thoang-linh-nam-thang-may-nong-lanh-dieu-hoa-169776.html
INSERT INTO `rental_houses` (`landlord_id`, `name`, `address`, `province_code`, `area_label`, `notes`) VALUES
  (@seed_owner3, 'Nhà trọ Lĩnh Nam', 'Đường Lĩnh Nam, Phường Lĩnh Nam, Hoàng Mai, Hà Nội', '01', 'Hà Nội', NULL);
SET @seed_r44house = LAST_INSERT_ID();
INSERT INTO `rooms` (`house_id`, `room_number`, `area`, `rent_price`, `deposit_amount`, `max_occupants`, `allow_additional_occupants`, `notes`) VALUES
  (@seed_r44house, 'P101', 21.0, 2500000, 2500000, 2, 1, 'Cọc dự kiến bằng một tháng tiền thuê. Sức chứa xét theo diện tích phòng.');
SET @seed_r44room = LAST_INSERT_ID();
INSERT INTO `files` (`owner_user_id`, `storage_key`, `original_name`, `mime_type`, `size_bytes`, `sha256`, `purpose`, `visibility`, `status`) VALUES
  (@seed_owner3, 'du-lieu-khoi-tao/nha-tro/linh-nam.pdf', 'Ho-so-cho-thue-linh-nam.pdf', 'application/pdf', 647, 'fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd', 'LANDLORD_PROOF', 'PRIVATE', 'ACTIVE');
SET @seed_r44proof = LAST_INSERT_ID();
INSERT INTO `rental_house_verifications` (`house_id`, `applicant_landlord_id`, `house_version`, `house_snapshot`, `right_type`, `scope_description`, `valid_from`, `status`) VALUES
  (@seed_r44house, @seed_owner3, 1, '{"name":"Nhà trọ Lĩnh Nam","address":"Đường Lĩnh Nam, Phường Lĩnh Nam, Hoàng Mai, Hà Nội","provinceCode":"01","localityCode":null,"latitude":null,"longitude":null}', 'OWNER', 'Quyền cho thuê phòng thuộc địa chỉ trong hồ sơ nhà trọ. Hồ sơ giả lập dùng trong môi trường kiểm thử.', @seed_today - INTERVAL 90 DAY, 'PENDING');
SET @seed_r44verification = LAST_INSERT_ID();
INSERT INTO `house_verification_documents` (`verification_id`, `file_id`, `document_type`) VALUES
  (@seed_r44verification, @seed_r44proof, 'OWNER_PROOF');
CALL _v5_validate_house_documents(@seed_r44verification);
UPDATE `rental_house_verifications` SET `status`='APPROVED', `reviewed_by_id`=@seed_admin, `reviewed_at`=@seed_now, `evidence_checked_at`=@seed_now WHERE id=@seed_r44verification;
INSERT INTO `posts` (`landlord_id`, `house_id`, `room_id`, `title`, `content`, `status`, `availability_status`, `availability_confirmed_at`, `availability_expires_at`, `published_at`, `reviewed_at`, `reviewed_by_id`) VALUES
  (@seed_owner3, @seed_r44house, @seed_r44room, 'Phòng có WC khép kín rộng thoáng Lĩnh Nam, thang máy, nóng lạnh, điều hòa', 'Đường vào rộng, khu dân cư yên tĩnh và nhiều cây xanh. Gần bến xe buýt, trạm y tế và chợ. Không chung chủ.', 'APPROVED', 'OPEN', @seed_now, @seed_now + INTERVAL 30 DAY, @seed_now, @seed_now, @seed_admin);
SET @seed_r44post = LAST_INSERT_ID();
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r44post, 'https://img.thuephongtro.com/images/large/2024/05/23/20240523062030-2sr5q.jpg', 0);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r44post, 'https://img.thuephongtro.com/images/large/2024/05/23/20240523062039-vf1wy.jpg', 1);
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r44post, 'Máy lạnh');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r44post, 'Cửa sổ');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r44post, 'WC riêng');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r44post, 'Máy giặt');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r44post, 'Thang máy');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r44post, 'Nước nóng');
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r44house, 'Tiền điện', 'kWh', 3500, 'METERED');
SET @seed_r44hs0 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r44room, @seed_r44house, @seed_r44hs0);
SET @seed_r44rs0 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r44house, 'Tiền nước', 'm³', 20000, 'METERED');
SET @seed_r44hs1 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r44room, @seed_r44house, @seed_r44hs1);
SET @seed_r44rs1 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r44house, 'Internet', 'phòng/tháng', 100000, 'PER_ROOM');
SET @seed_r44hs2 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r44room, @seed_r44house, @seed_r44hs2);
SET @seed_r44rs2 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r44house, 'Vệ sinh khu chung', 'người/tháng', 30000, 'PER_PERSON');
SET @seed_r44hs3 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r44room, @seed_r44house, @seed_r44hs3);
SET @seed_r44rs3 = LAST_INSERT_ID();

-- Tin 46: https://thuephongtro.com/pho-tran-nhan-tong-hbt-gia-phong-3-5tr-vskk-o-to-do-cua-view-thanh-pho-171485.html
INSERT INTO `rental_houses` (`landlord_id`, `name`, `address`, `province_code`, `area_label`, `notes`) VALUES
  (@seed_owner4, 'Nhà trọ Trần Nhân Tông', 'Đường Trần Nhân Tông, Phường Nguyễn Du, Hai Bà Trưng, Hà Nội', '01', 'Hà Nội', NULL);
SET @seed_r45house = LAST_INSERT_ID();
INSERT INTO `rooms` (`house_id`, `room_number`, `area`, `rent_price`, `deposit_amount`, `max_occupants`, `allow_additional_occupants`, `notes`) VALUES
  (@seed_r45house, 'P101', 20.0, 3500000, 3500000, 2, 1, 'Cọc dự kiến bằng một tháng tiền thuê. Sức chứa xét theo diện tích phòng.');
SET @seed_r45room = LAST_INSERT_ID();
INSERT INTO `files` (`owner_user_id`, `storage_key`, `original_name`, `mime_type`, `size_bytes`, `sha256`, `purpose`, `visibility`, `status`) VALUES
  (@seed_owner4, 'du-lieu-khoi-tao/nha-tro/tran-nhan-tong.pdf', 'Ho-so-cho-thue-tran-nhan-tong.pdf', 'application/pdf', 647, 'fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd', 'LANDLORD_PROOF', 'PRIVATE', 'ACTIVE');
SET @seed_r45proof = LAST_INSERT_ID();
INSERT INTO `rental_house_verifications` (`house_id`, `applicant_landlord_id`, `house_version`, `house_snapshot`, `right_type`, `scope_description`, `valid_from`, `status`) VALUES
  (@seed_r45house, @seed_owner4, 1, '{"name":"Nhà trọ Trần Nhân Tông","address":"Đường Trần Nhân Tông, Phường Nguyễn Du, Hai Bà Trưng, Hà Nội","provinceCode":"01","localityCode":null,"latitude":null,"longitude":null}', 'OWNER', 'Quyền cho thuê phòng thuộc địa chỉ trong hồ sơ nhà trọ. Hồ sơ giả lập dùng trong môi trường kiểm thử.', @seed_today - INTERVAL 90 DAY, 'PENDING');
SET @seed_r45verification = LAST_INSERT_ID();
INSERT INTO `house_verification_documents` (`verification_id`, `file_id`, `document_type`) VALUES
  (@seed_r45verification, @seed_r45proof, 'OWNER_PROOF');
CALL _v5_validate_house_documents(@seed_r45verification);
UPDATE `rental_house_verifications` SET `status`='APPROVED', `reviewed_by_id`=@seed_admin, `reviewed_at`=@seed_now, `evidence_checked_at`=@seed_now WHERE id=@seed_r45verification;
INSERT INTO `posts` (`landlord_id`, `house_id`, `room_id`, `title`, `content`, `status`, `availability_status`, `availability_confirmed_at`, `availability_expires_at`, `published_at`, `reviewed_at`, `reviewed_by_id`) VALUES
  (@seed_owner4, @seed_r45house, @seed_r45room, 'Phố Trần Nhân Tông - HBT. Giá phòng 3.5Tr - VSKK - Ô TÔ ĐỖ CỬA - VIEW THÀNH PHỐ', 'Từ phòng có thể nhìn ra thành phố. Cách cụm trường Bách khoa, Kinh tế Quốc dân và Xây dựng khoảng 1,7 km.', 'APPROVED', 'OPEN', @seed_now, @seed_now + INTERVAL 30 DAY, @seed_now, @seed_now, @seed_admin);
SET @seed_r45post = LAST_INSERT_ID();
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r45post, 'https://img.thuephongtro.com/images/large/2026/07/13/20260713231928-wi3ut.jpg', 0);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r45post, 'https://img.thuephongtro.com/images/large/2026/07/13/20260713231928-pkyl0.jpg', 1);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r45post, 'https://img.thuephongtro.com/images/large/2026/07/13/20260713232028-qj1t0.jpg', 2);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r45post, 'https://img.thuephongtro.com/images/large/2026/07/13/20260713232029-wfl1c.jpg', 3);
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r45post, 'Máy lạnh');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r45post, 'WC riêng');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r45post, 'Tủ lạnh');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r45post, 'Nước nóng');
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r45house, 'Tiền điện', 'kWh', 3500, 'METERED');
SET @seed_r45hs0 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r45room, @seed_r45house, @seed_r45hs0);
SET @seed_r45rs0 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r45house, 'Tiền nước', 'm³', 20000, 'METERED');
SET @seed_r45hs1 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r45room, @seed_r45house, @seed_r45hs1);
SET @seed_r45rs1 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r45house, 'Internet', 'phòng/tháng', 100000, 'PER_ROOM');
SET @seed_r45hs2 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r45room, @seed_r45house, @seed_r45hs2);
SET @seed_r45rs2 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r45house, 'Vệ sinh khu chung', 'người/tháng', 30000, 'PER_PERSON');
SET @seed_r45hs3 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r45room, @seed_r45house, @seed_r45hs3);
SET @seed_r45rs3 = LAST_INSERT_ID();

-- Tin 47: https://thuephongtro.com/-cho-thue-phong-studio-ngo-281-tran-khat-chan-hai-ba-trung-ha-noi-171482.html
INSERT INTO `rental_houses` (`landlord_id`, `name`, `address`, `province_code`, `area_label`, `notes`) VALUES
  (@seed_owner3, 'Nhà trọ Trần Khát Chân – Bạch Mai', 'Đường Trần Khát Chân, Phường Bạch Mai, Hai Bà Trưng, Hà Nội', '01', 'Hà Nội', NULL);
SET @seed_r46house = LAST_INSERT_ID();
INSERT INTO `rooms` (`house_id`, `room_number`, `area`, `rent_price`, `deposit_amount`, `max_occupants`, `allow_additional_occupants`, `notes`) VALUES
  (@seed_r46house, 'P101', 25.0, 4500000, 4500000, 2, 1, 'Cọc dự kiến bằng một tháng tiền thuê. Sức chứa xét theo diện tích phòng.');
SET @seed_r46room = LAST_INSERT_ID();
INSERT INTO `files` (`owner_user_id`, `storage_key`, `original_name`, `mime_type`, `size_bytes`, `sha256`, `purpose`, `visibility`, `status`) VALUES
  (@seed_owner3, 'du-lieu-khoi-tao/nha-tro/tran-khat-chan-bach-mai.pdf', 'Ho-so-cho-thue-tran-khat-chan-bach-mai.pdf', 'application/pdf', 647, 'fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd', 'LANDLORD_PROOF', 'PRIVATE', 'ACTIVE');
SET @seed_r46proof = LAST_INSERT_ID();
INSERT INTO `rental_house_verifications` (`house_id`, `applicant_landlord_id`, `house_version`, `house_snapshot`, `right_type`, `scope_description`, `valid_from`, `status`) VALUES
  (@seed_r46house, @seed_owner3, 1, '{"name":"Nhà trọ Trần Khát Chân – Bạch Mai","address":"Đường Trần Khát Chân, Phường Bạch Mai, Hai Bà Trưng, Hà Nội","provinceCode":"01","localityCode":null,"latitude":null,"longitude":null}', 'OWNER', 'Quyền cho thuê phòng thuộc địa chỉ trong hồ sơ nhà trọ. Hồ sơ giả lập dùng trong môi trường kiểm thử.', @seed_today - INTERVAL 90 DAY, 'PENDING');
SET @seed_r46verification = LAST_INSERT_ID();
INSERT INTO `house_verification_documents` (`verification_id`, `file_id`, `document_type`) VALUES
  (@seed_r46verification, @seed_r46proof, 'OWNER_PROOF');
CALL _v5_validate_house_documents(@seed_r46verification);
UPDATE `rental_house_verifications` SET `status`='APPROVED', `reviewed_by_id`=@seed_admin, `reviewed_at`=@seed_now, `evidence_checked_at`=@seed_now WHERE id=@seed_r46verification;
INSERT INTO `posts` (`landlord_id`, `house_id`, `room_id`, `title`, `content`, `status`, `availability_status`, `availability_confirmed_at`, `availability_expires_at`, `published_at`, `reviewed_at`, `reviewed_by_id`) VALUES
  (@seed_owner3, @seed_r46house, @seed_r46room, '🏡Cho thuê phòng studio ngõ 281 Trần Khát Chân, Hai BÀ Trưng, Hà Nội', 'Người thuê sinh hoạt độc lập, không ở chung với chủ nhà.', 'APPROVED', 'OPEN', @seed_now, @seed_now + INTERVAL 30 DAY, @seed_now, @seed_now, @seed_admin);
SET @seed_r46post = LAST_INSERT_ID();
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r46post, 'https://img.thuephongtro.com/images/large/2026/07/12/20260712100725-r12by.jpg', 0);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r46post, 'https://img.thuephongtro.com/images/large/2026/07/12/20260712100727-yeyqu.jpg', 1);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r46post, 'https://img.thuephongtro.com/images/large/2026/07/12/20260712100728-5twfx.jpg', 2);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r46post, 'https://img.thuephongtro.com/images/large/2026/07/12/20260712100730-dljaj.jpg', 3);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r46post, 'https://img.thuephongtro.com/images/large/2026/07/12/20260712100732-tf40w.jpg', 4);
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r46post, 'Wifi');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r46post, 'Máy giặt');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r46post, 'Thang máy');
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r46house, 'Tiền điện', 'kWh', 3500, 'METERED');
SET @seed_r46hs0 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r46room, @seed_r46house, @seed_r46hs0);
SET @seed_r46rs0 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r46house, 'Tiền nước', 'm³', 20000, 'METERED');
SET @seed_r46hs1 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r46room, @seed_r46house, @seed_r46hs1);
SET @seed_r46rs1 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r46house, 'Internet', 'phòng/tháng', 100000, 'PER_ROOM');
SET @seed_r46hs2 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r46room, @seed_r46house, @seed_r46hs2);
SET @seed_r46rs2 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r46house, 'Vệ sinh khu chung', 'người/tháng', 30000, 'PER_PERSON');
SET @seed_r46hs3 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r46room, @seed_r46house, @seed_r46hs3);
SET @seed_r46rs3 = LAST_INSERT_ID();

-- Tin 48: https://thuephongtro.com/cho-thue-phong-studio-ngo-195-tran-cung-cau-giay-ha-noi-171477.html
INSERT INTO `rental_houses` (`landlord_id`, `name`, `address`, `province_code`, `area_label`, `notes`) VALUES
  (@seed_owner4, 'Nhà trọ Trần Cung', 'Phố Trần Cung, Phường Cổ Nhuế 1, Bắc Từ Liêm, Hà Nội', '01', 'Hà Nội', NULL);
SET @seed_r47house = LAST_INSERT_ID();
INSERT INTO `rooms` (`house_id`, `room_number`, `area`, `rent_price`, `deposit_amount`, `max_occupants`, `allow_additional_occupants`, `notes`) VALUES
  (@seed_r47house, 'P101', 25.0, 4100000, 4100000, 2, 1, 'Cọc dự kiến bằng một tháng tiền thuê. Sức chứa xét theo diện tích phòng.');
SET @seed_r47room = LAST_INSERT_ID();
INSERT INTO `files` (`owner_user_id`, `storage_key`, `original_name`, `mime_type`, `size_bytes`, `sha256`, `purpose`, `visibility`, `status`) VALUES
  (@seed_owner4, 'du-lieu-khoi-tao/nha-tro/tran-cung.pdf', 'Ho-so-cho-thue-tran-cung.pdf', 'application/pdf', 647, 'fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd', 'LANDLORD_PROOF', 'PRIVATE', 'ACTIVE');
SET @seed_r47proof = LAST_INSERT_ID();
INSERT INTO `rental_house_verifications` (`house_id`, `applicant_landlord_id`, `house_version`, `house_snapshot`, `right_type`, `scope_description`, `valid_from`, `status`) VALUES
  (@seed_r47house, @seed_owner4, 1, '{"name":"Nhà trọ Trần Cung","address":"Phố Trần Cung, Phường Cổ Nhuế 1, Bắc Từ Liêm, Hà Nội","provinceCode":"01","localityCode":null,"latitude":null,"longitude":null}', 'OWNER', 'Quyền cho thuê phòng thuộc địa chỉ trong hồ sơ nhà trọ. Hồ sơ giả lập dùng trong môi trường kiểm thử.', @seed_today - INTERVAL 90 DAY, 'PENDING');
SET @seed_r47verification = LAST_INSERT_ID();
INSERT INTO `house_verification_documents` (`verification_id`, `file_id`, `document_type`) VALUES
  (@seed_r47verification, @seed_r47proof, 'OWNER_PROOF');
CALL _v5_validate_house_documents(@seed_r47verification);
UPDATE `rental_house_verifications` SET `status`='APPROVED', `reviewed_by_id`=@seed_admin, `reviewed_at`=@seed_now, `evidence_checked_at`=@seed_now WHERE id=@seed_r47verification;
INSERT INTO `posts` (`landlord_id`, `house_id`, `room_id`, `title`, `content`, `status`, `availability_status`, `availability_confirmed_at`, `availability_expires_at`, `published_at`, `reviewed_at`, `reviewed_by_id`) VALUES
  (@seed_owner4, @seed_r47house, @seed_r47room, 'Cho thuê phòng studio ngõ 195 Trần Cung, Cầu Giấy, Hà Nội', 'Phòng đón nhiều ánh sáng tự nhiên, không chung chủ. Nhà không nhận xe điện và không cho nuôi thú cưng.', 'APPROVED', 'OPEN', @seed_now, @seed_now + INTERVAL 30 DAY, @seed_now, @seed_now, @seed_admin);
SET @seed_r47post = LAST_INSERT_ID();
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r47post, 'https://img.thuephongtro.com/images/large/2026/07/11/20260711174436-4mb32.jpg', 0);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r47post, 'https://img.thuephongtro.com/images/large/2026/07/11/20260711174433-gp141.jpg', 1);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r47post, 'https://img.thuephongtro.com/images/large/2026/07/11/20260711174431-nu4tr.jpg', 2);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r47post, 'https://img.thuephongtro.com/images/large/2026/07/11/20260711174438-wmnbx.jpg', 3);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r47post, 'https://i3.ytimg.com/vi/share/maxresdefault.jpg', 4);
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r47post, 'Máy lạnh');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r47post, 'Cửa sổ');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r47post, 'Nước nóng');
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r47house, 'Tiền điện', 'kWh', 3500, 'METERED');
SET @seed_r47hs0 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r47room, @seed_r47house, @seed_r47hs0);
SET @seed_r47rs0 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r47house, 'Tiền nước', 'm³', 20000, 'METERED');
SET @seed_r47hs1 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r47room, @seed_r47house, @seed_r47hs1);
SET @seed_r47rs1 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r47house, 'Internet', 'phòng/tháng', 100000, 'PER_ROOM');
SET @seed_r47hs2 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r47room, @seed_r47house, @seed_r47hs2);
SET @seed_r47rs2 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r47house, 'Vệ sinh khu chung', 'người/tháng', 30000, 'PER_PERSON');
SET @seed_r47hs3 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r47room, @seed_r47house, @seed_r47hs3);
SET @seed_r47rs3 = LAST_INSERT_ID();

-- Tin 49: https://thuephongtro.com/-cho-thue-phong-studio-ngo-30-le-trong-tan-ha-dong-ha-noi-171478.html
INSERT INTO `rental_houses` (`landlord_id`, `name`, `address`, `province_code`, `area_label`, `notes`) VALUES
  (@seed_owner3, 'Nhà trọ Lê Trọng Tấn', 'Phố Lê Trọng Tấn, Phường La Khê, Hà Đông, Hà Nội', '01', 'Hà Nội', NULL);
SET @seed_r48house = LAST_INSERT_ID();
INSERT INTO `rooms` (`house_id`, `room_number`, `area`, `rent_price`, `deposit_amount`, `max_occupants`, `allow_additional_occupants`, `notes`) VALUES
  (@seed_r48house, 'P101', 25.0, 4100000, 4100000, 2, 1, 'Cọc dự kiến bằng một tháng tiền thuê. Sức chứa xét theo diện tích phòng.');
SET @seed_r48room = LAST_INSERT_ID();
INSERT INTO `files` (`owner_user_id`, `storage_key`, `original_name`, `mime_type`, `size_bytes`, `sha256`, `purpose`, `visibility`, `status`) VALUES
  (@seed_owner3, 'du-lieu-khoi-tao/nha-tro/le-trong-tan.pdf', 'Ho-so-cho-thue-le-trong-tan.pdf', 'application/pdf', 647, 'fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd', 'LANDLORD_PROOF', 'PRIVATE', 'ACTIVE');
SET @seed_r48proof = LAST_INSERT_ID();
INSERT INTO `rental_house_verifications` (`house_id`, `applicant_landlord_id`, `house_version`, `house_snapshot`, `right_type`, `scope_description`, `valid_from`, `status`) VALUES
  (@seed_r48house, @seed_owner3, 1, '{"name":"Nhà trọ Lê Trọng Tấn","address":"Phố Lê Trọng Tấn, Phường La Khê, Hà Đông, Hà Nội","provinceCode":"01","localityCode":null,"latitude":null,"longitude":null}', 'OWNER', 'Quyền cho thuê phòng thuộc địa chỉ trong hồ sơ nhà trọ. Hồ sơ giả lập dùng trong môi trường kiểm thử.', @seed_today - INTERVAL 90 DAY, 'PENDING');
SET @seed_r48verification = LAST_INSERT_ID();
INSERT INTO `house_verification_documents` (`verification_id`, `file_id`, `document_type`) VALUES
  (@seed_r48verification, @seed_r48proof, 'OWNER_PROOF');
CALL _v5_validate_house_documents(@seed_r48verification);
UPDATE `rental_house_verifications` SET `status`='APPROVED', `reviewed_by_id`=@seed_admin, `reviewed_at`=@seed_now, `evidence_checked_at`=@seed_now WHERE id=@seed_r48verification;
INSERT INTO `posts` (`landlord_id`, `house_id`, `room_id`, `title`, `content`, `status`, `availability_status`, `availability_confirmed_at`, `availability_expires_at`, `published_at`, `reviewed_at`, `reviewed_by_id`) VALUES
  (@seed_owner3, @seed_r48house, @seed_r48room, '🏡Cho thuê phòng studio Ngõ 30 Lê Trọng Tấn, Hà Đông, Hà Nội', 'Có thể mang thú cưng theo khi chuyển đến. Chủ nhà nhận cả khách sử dụng xe điện.', 'APPROVED', 'OPEN', @seed_now, @seed_now + INTERVAL 30 DAY, @seed_now, @seed_now, @seed_admin);
SET @seed_r48post = LAST_INSERT_ID();
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r48post, 'https://img.thuephongtro.com/images/large/2026/07/11/20260711181543-m4zy1.jpg', 0);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r48post, 'https://img.thuephongtro.com/images/large/2026/07/11/20260711181545-n2hwn.jpg', 1);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r48post, 'https://img.thuephongtro.com/images/large/2026/07/11/20260711181547-tdhy4.jpg', 2);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r48post, 'https://img.thuephongtro.com/images/large/2026/07/11/20260711181549-rzvxi.jpg', 3);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r48post, 'https://img.thuephongtro.com/images/large/2026/07/11/20260711181551-41avb.jpg', 4);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r48post, 'https://img.thuephongtro.com/images/large/2026/07/11/20260711181553-fqyoh.jpg', 5);
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r48post, 'Máy lạnh');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r48post, 'Máy giặt');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r48post, 'Tủ lạnh');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r48post, 'Thang máy');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r48post, 'Nước nóng');
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r48house, 'Tiền điện', 'kWh', 3500, 'METERED');
SET @seed_r48hs0 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r48room, @seed_r48house, @seed_r48hs0);
SET @seed_r48rs0 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r48house, 'Tiền nước', 'm³', 20000, 'METERED');
SET @seed_r48hs1 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r48room, @seed_r48house, @seed_r48hs1);
SET @seed_r48rs1 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r48house, 'Internet', 'phòng/tháng', 100000, 'PER_ROOM');
SET @seed_r48hs2 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r48room, @seed_r48house, @seed_r48hs2);
SET @seed_r48rs2 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r48house, 'Vệ sinh khu chung', 'người/tháng', 30000, 'PER_PERSON');
SET @seed_r48hs3 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r48room, @seed_r48house, @seed_r48hs3);
SET @seed_r48rs3 = LAST_INSERT_ID();

-- Tin 50: https://thuephongtro.com/-cho-thue-phong-studio-ngo-87-yen-xa-ha-dong-ha-noi-171479.html
INSERT INTO `rental_houses` (`landlord_id`, `name`, `address`, `province_code`, `area_label`, `notes`) VALUES
  (@seed_owner4, 'Nhà trọ Yên Xá', 'Đường Yên Xá, Xã Tân Triều, Thanh Trì, Hà Nội', '01', 'Hà Nội', NULL);
SET @seed_r49house = LAST_INSERT_ID();
INSERT INTO `rooms` (`house_id`, `room_number`, `area`, `rent_price`, `deposit_amount`, `max_occupants`, `allow_additional_occupants`, `notes`) VALUES
  (@seed_r49house, 'P101', 25.0, 3800000, 3800000, 2, 1, 'Cọc dự kiến bằng một tháng tiền thuê. Sức chứa xét theo diện tích phòng.');
SET @seed_r49room = LAST_INSERT_ID();
INSERT INTO `files` (`owner_user_id`, `storage_key`, `original_name`, `mime_type`, `size_bytes`, `sha256`, `purpose`, `visibility`, `status`) VALUES
  (@seed_owner4, 'du-lieu-khoi-tao/nha-tro/yen-xa.pdf', 'Ho-so-cho-thue-yen-xa.pdf', 'application/pdf', 647, 'fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd', 'LANDLORD_PROOF', 'PRIVATE', 'ACTIVE');
SET @seed_r49proof = LAST_INSERT_ID();
INSERT INTO `rental_house_verifications` (`house_id`, `applicant_landlord_id`, `house_version`, `house_snapshot`, `right_type`, `scope_description`, `valid_from`, `status`) VALUES
  (@seed_r49house, @seed_owner4, 1, '{"name":"Nhà trọ Yên Xá","address":"Đường Yên Xá, Xã Tân Triều, Thanh Trì, Hà Nội","provinceCode":"01","localityCode":null,"latitude":null,"longitude":null}', 'OWNER', 'Quyền cho thuê phòng thuộc địa chỉ trong hồ sơ nhà trọ. Hồ sơ giả lập dùng trong môi trường kiểm thử.', @seed_today - INTERVAL 90 DAY, 'PENDING');
SET @seed_r49verification = LAST_INSERT_ID();
INSERT INTO `house_verification_documents` (`verification_id`, `file_id`, `document_type`) VALUES
  (@seed_r49verification, @seed_r49proof, 'OWNER_PROOF');
CALL _v5_validate_house_documents(@seed_r49verification);
UPDATE `rental_house_verifications` SET `status`='APPROVED', `reviewed_by_id`=@seed_admin, `reviewed_at`=@seed_now, `evidence_checked_at`=@seed_now WHERE id=@seed_r49verification;
INSERT INTO `posts` (`landlord_id`, `house_id`, `room_id`, `title`, `content`, `status`, `availability_status`, `availability_confirmed_at`, `availability_expires_at`, `published_at`, `reviewed_at`, `reviewed_by_id`) VALUES
  (@seed_owner4, @seed_r49house, @seed_r49room, '🏡Cho thuê phòng studio Ngõ 87 Yên Xá, Hà Đông, Hà Nội', 'Nhận khách có thú cưng hoặc đi xe điện. Khách nước ngoài cần có người Việt Nam đứng tên hợp đồng.', 'APPROVED', 'OPEN', @seed_now, @seed_now + INTERVAL 30 DAY, @seed_now, @seed_now, @seed_admin);
SET @seed_r49post = LAST_INSERT_ID();
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r49post, 'https://img.thuephongtro.com/images/large/2026/07/11/20260711182614-3ebj1.jpg', 0);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r49post, 'https://img.thuephongtro.com/images/large/2026/07/11/20260711182616-ylm4y.jpg', 1);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r49post, 'https://img.thuephongtro.com/images/large/2026/07/11/20260711182618-w5l2o.jpg', 2);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r49post, 'https://img.thuephongtro.com/images/large/2026/07/11/20260711182619-52jym.jpg', 3);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r49post, 'https://img.thuephongtro.com/images/large/2026/07/11/20260711182621-i05ns.jpg', 4);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r49post, 'https://img.thuephongtro.com/images/large/2026/07/11/20260711182623-2ttyl.jpg', 5);
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r49post, 'Máy lạnh');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r49post, 'Máy giặt');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r49post, 'Tủ lạnh');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r49post, 'Thang máy');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r49post, 'Bếp');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r49post, 'Nước nóng');
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r49house, 'Tiền điện', 'kWh', 3500, 'METERED');
SET @seed_r49hs0 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r49room, @seed_r49house, @seed_r49hs0);
SET @seed_r49rs0 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r49house, 'Tiền nước', 'm³', 20000, 'METERED');
SET @seed_r49hs1 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r49room, @seed_r49house, @seed_r49hs1);
SET @seed_r49rs1 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r49house, 'Internet', 'phòng/tháng', 100000, 'PER_ROOM');
SET @seed_r49hs2 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r49room, @seed_r49house, @seed_r49hs2);
SET @seed_r49rs2 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r49house, 'Vệ sinh khu chung', 'người/tháng', 30000, 'PER_PERSON');
SET @seed_r49hs3 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r49room, @seed_r49house, @seed_r49hs3);
SET @seed_r49rs3 = LAST_INSERT_ID();

-- Tin 51: https://thuephongtro.com/phong-tro-gia-re-an-toan-gan-kcn-hoa-khanh-170117.html
INSERT INTO `rental_houses` (`landlord_id`, `name`, `address`, `province_code`, `area_label`, `notes`) VALUES
  (@seed_owner5, 'Nhà trọ Nguyễn Lương Bằng – Hòa Khánh', '393 Đường Nguyễn Lương Bằng, Phường Hòa Khánh Bắc, Liên Chiểu, Đà Nẵng', '48', 'Đà Nẵng', NULL);
SET @seed_r50house = LAST_INSERT_ID();
INSERT INTO `rooms` (`house_id`, `room_number`, `area`, `rent_price`, `deposit_amount`, `max_occupants`, `allow_additional_occupants`, `notes`) VALUES
  (@seed_r50house, 'P101', 12.0, 600000, 600000, 2, 1, 'Cọc dự kiến bằng một tháng tiền thuê. Sức chứa xét theo diện tích phòng.');
SET @seed_r50room = LAST_INSERT_ID();
INSERT INTO `files` (`owner_user_id`, `storage_key`, `original_name`, `mime_type`, `size_bytes`, `sha256`, `purpose`, `visibility`, `status`) VALUES
  (@seed_owner5, 'du-lieu-khoi-tao/nha-tro/nguyen-luong-bang-hoa-khanh.pdf', 'Ho-so-cho-thue-nguyen-luong-bang-hoa-khanh.pdf', 'application/pdf', 647, 'fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd', 'LANDLORD_PROOF', 'PRIVATE', 'ACTIVE');
SET @seed_r50proof = LAST_INSERT_ID();
INSERT INTO `rental_house_verifications` (`house_id`, `applicant_landlord_id`, `house_version`, `house_snapshot`, `right_type`, `scope_description`, `valid_from`, `status`) VALUES
  (@seed_r50house, @seed_owner5, 1, '{"name":"Nhà trọ Nguyễn Lương Bằng – Hòa Khánh","address":"393 Đường Nguyễn Lương Bằng, Phường Hòa Khánh Bắc, Liên Chiểu, Đà Nẵng","provinceCode":"48","localityCode":null,"latitude":null,"longitude":null}', 'OWNER', 'Quyền cho thuê phòng thuộc địa chỉ trong hồ sơ nhà trọ. Hồ sơ giả lập dùng trong môi trường kiểm thử.', @seed_today - INTERVAL 90 DAY, 'PENDING');
SET @seed_r50verification = LAST_INSERT_ID();
INSERT INTO `house_verification_documents` (`verification_id`, `file_id`, `document_type`) VALUES
  (@seed_r50verification, @seed_r50proof, 'OWNER_PROOF');
CALL _v5_validate_house_documents(@seed_r50verification);
UPDATE `rental_house_verifications` SET `status`='APPROVED', `reviewed_by_id`=@seed_admin, `reviewed_at`=@seed_now, `evidence_checked_at`=@seed_now WHERE id=@seed_r50verification;
INSERT INTO `posts` (`landlord_id`, `house_id`, `room_id`, `title`, `content`, `status`, `availability_status`, `availability_confirmed_at`, `availability_expires_at`, `published_at`, `reviewed_at`, `reviewed_by_id`) VALUES
  (@seed_owner5, @seed_r50house, @seed_r50room, 'Phòng Trọ giá rẻ, an toàn gần KCN Hòa Khánh', 'Dãy trọ nằm gần khu công nghiệp Hòa Khánh, thuận tiện cho người làm việc trong khu công nghiệp.', 'APPROVED', 'OPEN', @seed_now, @seed_now + INTERVAL 30 DAY, @seed_now, @seed_now, @seed_admin);
SET @seed_r50post = LAST_INSERT_ID();
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r50post, 'https://img.thuephongtro.com/images/large/2025/02/06/20250206113828-z4fkh.jpg', 0);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r50post, 'https://img.thuephongtro.com/images/large/2025/02/06/20250206113828-otlhz.jpg', 1);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r50post, 'https://img.thuephongtro.com/images/large/2025/02/06/20250206113828-rrjt0.jpg', 2);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r50post, 'https://img.thuephongtro.com/images/large/2025/02/06/20250206113828-m44pc.jpg', 3);
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r50house, 'Tiền điện', 'kWh', 3500, 'METERED');
SET @seed_r50hs0 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r50room, @seed_r50house, @seed_r50hs0);
SET @seed_r50rs0 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r50house, 'Tiền nước', 'm³', 20000, 'METERED');
SET @seed_r50hs1 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r50room, @seed_r50house, @seed_r50hs1);
SET @seed_r50rs1 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r50house, 'Internet', 'phòng/tháng', 100000, 'PER_ROOM');
SET @seed_r50hs2 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r50room, @seed_r50house, @seed_r50hs2);
SET @seed_r50rs2 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r50house, 'Vệ sinh khu chung', 'người/tháng', 30000, 'PER_PERSON');
SET @seed_r50hs3 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r50room, @seed_r50house, @seed_r50hs3);
SET @seed_r50rs3 = LAST_INSERT_ID();

-- Tin 52: https://thuephongtro.com/phong-tro-346-ngu-hanh-son-my-an-quan-ngu-hanh-son-da-nang-169521.html
INSERT INTO `rental_houses` (`landlord_id`, `name`, `address`, `province_code`, `area_label`, `notes`) VALUES
  (@seed_owner6, 'Nhà trọ Đường Ngũ Hành Sơn – Mỹ An', 'Đường Ngũ Hành Sơn, Phường Mỹ An, Ngũ Hành Sơn, Đà Nẵng', '48', 'Đà Nẵng', NULL);
SET @seed_r51house = LAST_INSERT_ID();
INSERT INTO `rooms` (`house_id`, `room_number`, `area`, `rent_price`, `deposit_amount`, `max_occupants`, `allow_additional_occupants`, `notes`) VALUES
  (@seed_r51house, 'P101', 32.0, 2700000, 2700000, 3, 1, 'Cọc dự kiến bằng một tháng tiền thuê. Sức chứa xét theo diện tích phòng.');
SET @seed_r51room = LAST_INSERT_ID();
INSERT INTO `files` (`owner_user_id`, `storage_key`, `original_name`, `mime_type`, `size_bytes`, `sha256`, `purpose`, `visibility`, `status`) VALUES
  (@seed_owner6, 'du-lieu-khoi-tao/nha-tro/duong-ngu-hanh-son-my-an.pdf', 'Ho-so-cho-thue-duong-ngu-hanh-son-my-an.pdf', 'application/pdf', 647, 'fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd', 'LANDLORD_PROOF', 'PRIVATE', 'ACTIVE');
SET @seed_r51proof = LAST_INSERT_ID();
INSERT INTO `rental_house_verifications` (`house_id`, `applicant_landlord_id`, `house_version`, `house_snapshot`, `right_type`, `scope_description`, `valid_from`, `status`) VALUES
  (@seed_r51house, @seed_owner6, 1, '{"name":"Nhà trọ Đường Ngũ Hành Sơn – Mỹ An","address":"Đường Ngũ Hành Sơn, Phường Mỹ An, Ngũ Hành Sơn, Đà Nẵng","provinceCode":"48","localityCode":null,"latitude":null,"longitude":null}', 'OWNER', 'Quyền cho thuê phòng thuộc địa chỉ trong hồ sơ nhà trọ. Hồ sơ giả lập dùng trong môi trường kiểm thử.', @seed_today - INTERVAL 90 DAY, 'PENDING');
SET @seed_r51verification = LAST_INSERT_ID();
INSERT INTO `house_verification_documents` (`verification_id`, `file_id`, `document_type`) VALUES
  (@seed_r51verification, @seed_r51proof, 'OWNER_PROOF');
CALL _v5_validate_house_documents(@seed_r51verification);
UPDATE `rental_house_verifications` SET `status`='APPROVED', `reviewed_by_id`=@seed_admin, `reviewed_at`=@seed_now, `evidence_checked_at`=@seed_now WHERE id=@seed_r51verification;
INSERT INTO `posts` (`landlord_id`, `house_id`, `room_id`, `title`, `content`, `status`, `availability_status`, `availability_confirmed_at`, `availability_expires_at`, `published_at`, `reviewed_at`, `reviewed_by_id`) VALUES
  (@seed_owner6, @seed_r51house, @seed_r51room, 'Phòng trọ 346 Ngũ Hành Sơn, Mỹ An, quận Ngũ Hành Sơn, Đà Nẵng', 'Từ đây đến chợ Mỹ An khoảng 100 m và đến Đại học Kinh tế Đà Nẵng khoảng 700 m. Phù hợp với sinh viên và người đi làm.', 'APPROVED', 'OPEN', @seed_now, @seed_now + INTERVAL 30 DAY, @seed_now, @seed_now, @seed_admin);
SET @seed_r51post = LAST_INSERT_ID();
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r51post, 'https://img.thuephongtro.com/images/large/2023/11/09/20231109190052-p1fkz.jpg', 0);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r51post, 'https://img.thuephongtro.com/images/large/2023/11/09/20231109190053-ydh33.jpg', 1);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r51post, 'https://img.thuephongtro.com/images/large/2023/11/09/20231109190053-xbjza.jpg', 2);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r51post, 'https://img.thuephongtro.com/images/large/2023/11/09/20231109190053-rjxqu.jpg', 3);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r51post, 'https://img.thuephongtro.com/images/large/2023/11/09/20231109190053-54bqh.jpg', 4);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r51post, 'https://img.thuephongtro.com/images/large/2023/11/09/20231109190355-drm0d.jpg', 5);
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r51post, 'WC riêng');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r51post, 'Thang máy');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r51post, 'Nước nóng');
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r51house, 'Tiền điện', 'kWh', 3500, 'METERED');
SET @seed_r51hs0 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r51room, @seed_r51house, @seed_r51hs0);
SET @seed_r51rs0 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r51house, 'Tiền nước', 'm³', 20000, 'METERED');
SET @seed_r51hs1 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r51room, @seed_r51house, @seed_r51hs1);
SET @seed_r51rs1 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r51house, 'Internet', 'phòng/tháng', 100000, 'PER_ROOM');
SET @seed_r51hs2 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r51room, @seed_r51house, @seed_r51hs2);
SET @seed_r51rs2 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r51house, 'Vệ sinh khu chung', 'người/tháng', 30000, 'PER_PERSON');
SET @seed_r51hs3 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r51room, @seed_r51house, @seed_r51hs3);
SET @seed_r51rs3 = LAST_INSERT_ID();

-- Tin 53: https://thuephongtro.com/phong-tro-346-ngu-hanh-son-my-an-quan-ngu-hanh-son-da-nang-169492.html
INSERT INTO `rental_houses` (`landlord_id`, `name`, `address`, `province_code`, `area_label`, `notes`) VALUES
  (@seed_owner5, 'Nhà trọ 346 Ngũ Hành Sơn', '346 Đường Ngũ Hành Sơn, Phường Mỹ An, Ngũ Hành Sơn, Đà Nẵng', '48', 'Đà Nẵng', NULL);
SET @seed_r52house = LAST_INSERT_ID();
INSERT INTO `rooms` (`house_id`, `room_number`, `area`, `rent_price`, `deposit_amount`, `max_occupants`, `allow_additional_occupants`, `notes`) VALUES
  (@seed_r52house, 'P101', 25.0, 3000000, 3000000, 2, 1, 'Cọc dự kiến bằng một tháng tiền thuê. Sức chứa xét theo diện tích phòng.');
SET @seed_r52room = LAST_INSERT_ID();
INSERT INTO `files` (`owner_user_id`, `storage_key`, `original_name`, `mime_type`, `size_bytes`, `sha256`, `purpose`, `visibility`, `status`) VALUES
  (@seed_owner5, 'du-lieu-khoi-tao/nha-tro/346-ngu-hanh-son.pdf', 'Ho-so-cho-thue-346-ngu-hanh-son.pdf', 'application/pdf', 647, 'fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd', 'LANDLORD_PROOF', 'PRIVATE', 'ACTIVE');
SET @seed_r52proof = LAST_INSERT_ID();
INSERT INTO `rental_house_verifications` (`house_id`, `applicant_landlord_id`, `house_version`, `house_snapshot`, `right_type`, `scope_description`, `valid_from`, `status`) VALUES
  (@seed_r52house, @seed_owner5, 1, '{"name":"Nhà trọ 346 Ngũ Hành Sơn","address":"346 Đường Ngũ Hành Sơn, Phường Mỹ An, Ngũ Hành Sơn, Đà Nẵng","provinceCode":"48","localityCode":null,"latitude":null,"longitude":null}', 'OWNER', 'Quyền cho thuê phòng thuộc địa chỉ trong hồ sơ nhà trọ. Hồ sơ giả lập dùng trong môi trường kiểm thử.', @seed_today - INTERVAL 90 DAY, 'PENDING');
SET @seed_r52verification = LAST_INSERT_ID();
INSERT INTO `house_verification_documents` (`verification_id`, `file_id`, `document_type`) VALUES
  (@seed_r52verification, @seed_r52proof, 'OWNER_PROOF');
CALL _v5_validate_house_documents(@seed_r52verification);
UPDATE `rental_house_verifications` SET `status`='APPROVED', `reviewed_by_id`=@seed_admin, `reviewed_at`=@seed_now, `evidence_checked_at`=@seed_now WHERE id=@seed_r52verification;
INSERT INTO `posts` (`landlord_id`, `house_id`, `room_id`, `title`, `content`, `status`, `availability_status`, `availability_confirmed_at`, `availability_expires_at`, `published_at`, `reviewed_at`, `reviewed_by_id`) VALUES
  (@seed_owner5, @seed_r52house, @seed_r52room, 'Phòng trọ 346 Ngũ Hành Sơn, Mỹ An, quận Ngũ Hành Sơn, Đà Nẵng', 'Khu ở thoáng, thích hợp cho gia đình trẻ. Có thể đi bộ ra chợ Mỹ An cách nhà khoảng 100 m.', 'APPROVED', 'OPEN', @seed_now, @seed_now + INTERVAL 30 DAY, @seed_now, @seed_now, @seed_admin);
SET @seed_r52post = LAST_INSERT_ID();
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r52post, 'https://img.thuephongtro.com/images/large/2023/10/24/20231024215629-b2bv3.jpg', 0);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r52post, 'https://img.thuephongtro.com/images/large/2023/10/24/20231024215629-fbl3u.jpg', 1);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r52post, 'https://img.thuephongtro.com/images/large/2023/10/24/20231024215630-5z0z3.jpg', 2);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r52post, 'https://img.thuephongtro.com/images/large/2023/10/24/20231024215630-aadww.jpg', 3);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r52post, 'https://img.thuephongtro.com/images/large/2023/10/24/20231024215631-bpgu3.jpg', 4);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r52post, 'https://img.thuephongtro.com/images/large/2023/10/24/20231024215631-zworl.jpg', 5);
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r52post, 'WC riêng');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r52post, 'Thang máy');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r52post, 'Nước nóng');
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r52house, 'Tiền điện', 'kWh', 3500, 'METERED');
SET @seed_r52hs0 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r52room, @seed_r52house, @seed_r52hs0);
SET @seed_r52rs0 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r52house, 'Tiền nước', 'm³', 20000, 'METERED');
SET @seed_r52hs1 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r52room, @seed_r52house, @seed_r52hs1);
SET @seed_r52rs1 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r52house, 'Internet', 'phòng/tháng', 100000, 'PER_ROOM');
SET @seed_r52hs2 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r52room, @seed_r52house, @seed_r52hs2);
SET @seed_r52rs2 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r52house, 'Vệ sinh khu chung', 'người/tháng', 30000, 'PER_PERSON');
SET @seed_r52hs3 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r52room, @seed_r52house, @seed_r52hs3);
SET @seed_r52rs3 = LAST_INSERT_ID();

-- Tin 54: https://thuephongtro.com/cho-thue-phong-khach-san-sat-bien-my-khue-tp-da-nang-168778.html
INSERT INTO `rental_houses` (`landlord_id`, `name`, `address`, `province_code`, `area_label`, `notes`) VALUES
  (@seed_owner6, 'Nhà trọ Lâm Hoành', '42B Đường Lâm Hoành, Phường Phước Mỹ, Sơn Trà, Đà Nẵng', '48', 'Đà Nẵng', NULL);
SET @seed_r53house = LAST_INSERT_ID();
INSERT INTO `rooms` (`house_id`, `room_number`, `area`, `rent_price`, `deposit_amount`, `max_occupants`, `allow_additional_occupants`, `notes`) VALUES
  (@seed_r53house, 'P101', 25.0, 2700000, 2700000, 2, 1, 'Cọc dự kiến bằng một tháng tiền thuê. Sức chứa xét theo diện tích phòng.');
SET @seed_r53room = LAST_INSERT_ID();
INSERT INTO `files` (`owner_user_id`, `storage_key`, `original_name`, `mime_type`, `size_bytes`, `sha256`, `purpose`, `visibility`, `status`) VALUES
  (@seed_owner6, 'du-lieu-khoi-tao/nha-tro/lam-hoanh.pdf', 'Ho-so-cho-thue-lam-hoanh.pdf', 'application/pdf', 647, 'fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd', 'LANDLORD_PROOF', 'PRIVATE', 'ACTIVE');
SET @seed_r53proof = LAST_INSERT_ID();
INSERT INTO `rental_house_verifications` (`house_id`, `applicant_landlord_id`, `house_version`, `house_snapshot`, `right_type`, `scope_description`, `valid_from`, `status`) VALUES
  (@seed_r53house, @seed_owner6, 1, '{"name":"Nhà trọ Lâm Hoành","address":"42B Đường Lâm Hoành, Phường Phước Mỹ, Sơn Trà, Đà Nẵng","provinceCode":"48","localityCode":null,"latitude":null,"longitude":null}', 'OWNER', 'Quyền cho thuê phòng thuộc địa chỉ trong hồ sơ nhà trọ. Hồ sơ giả lập dùng trong môi trường kiểm thử.', @seed_today - INTERVAL 90 DAY, 'PENDING');
SET @seed_r53verification = LAST_INSERT_ID();
INSERT INTO `house_verification_documents` (`verification_id`, `file_id`, `document_type`) VALUES
  (@seed_r53verification, @seed_r53proof, 'OWNER_PROOF');
CALL _v5_validate_house_documents(@seed_r53verification);
UPDATE `rental_house_verifications` SET `status`='APPROVED', `reviewed_by_id`=@seed_admin, `reviewed_at`=@seed_now, `evidence_checked_at`=@seed_now WHERE id=@seed_r53verification;
INSERT INTO `posts` (`landlord_id`, `house_id`, `room_id`, `title`, `content`, `status`, `availability_status`, `availability_confirmed_at`, `availability_expires_at`, `published_at`, `reviewed_at`, `reviewed_by_id`) VALUES
  (@seed_owner6, @seed_r53house, @seed_r53room, 'Cho thuê phòng khách sạn sát biển Mỹ Khuê TP Đà Nẵng', 'Cách bãi biển Mỹ Khê khoảng 100 m và cầu Rồng khoảng 1 km. Nhận khách du lịch ở ngắn ngày và khách lưu trú theo tháng.', 'APPROVED', 'OPEN', @seed_now, @seed_now + INTERVAL 30 DAY, @seed_now, @seed_now, @seed_admin);
SET @seed_r53post = LAST_INSERT_ID();
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r53post, 'https://img.thuephongtro.com/images/large/2022/04/25/20220425142301-hl2p1.jpg', 0);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r53post, 'https://img.thuephongtro.com/images/large/2022/04/25/20220425142301-bgfi0.jpg', 1);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r53post, 'https://img.thuephongtro.com/images/large/2022/04/25/20220425142301-qzmfn.jpg', 2);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r53post, 'https://img.thuephongtro.com/images/large/2022/04/25/20220425142301-g55vh.jpg', 3);
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r53post, 'Máy lạnh');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r53post, 'Wifi');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r53post, 'Tủ lạnh');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r53post, 'Nước nóng');
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r53house, 'Tiền điện', 'kWh', 3500, 'METERED');
SET @seed_r53hs0 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r53room, @seed_r53house, @seed_r53hs0);
SET @seed_r53rs0 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r53house, 'Tiền nước', 'm³', 20000, 'METERED');
SET @seed_r53hs1 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r53room, @seed_r53house, @seed_r53hs1);
SET @seed_r53rs1 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r53house, 'Internet', 'phòng/tháng', 100000, 'PER_ROOM');
SET @seed_r53hs2 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r53room, @seed_r53house, @seed_r53hs2);
SET @seed_r53rs2 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r53house, 'Vệ sinh khu chung', 'người/tháng', 30000, 'PER_PERSON');
SET @seed_r53hs3 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r53room, @seed_r53house, @seed_r53hs3);
SET @seed_r53rs3 = LAST_INSERT_ID();

-- Tin 55: https://thuephongtro.com/phong-tro-cho-thue-quan-hai-chau-da-nang-168144.html
INSERT INTO `rental_houses` (`landlord_id`, `name`, `address`, `province_code`, `area_label`, `notes`) VALUES
  (@seed_owner5, 'Nhà trọ Hải Sơn – Thanh Bình', '38 Đường Hải Sơn, Phường Thanh Bình, Hải Châu, Đà Nẵng', '48', 'Đà Nẵng', NULL);
SET @seed_r54house = LAST_INSERT_ID();
INSERT INTO `rooms` (`house_id`, `room_number`, `area`, `rent_price`, `deposit_amount`, `max_occupants`, `allow_additional_occupants`, `notes`) VALUES
  (@seed_r54house, 'P101', 20.0, 1000000, 1000000, 2, 1, 'Cọc dự kiến bằng một tháng tiền thuê. Sức chứa xét theo diện tích phòng.');
SET @seed_r54room = LAST_INSERT_ID();
INSERT INTO `files` (`owner_user_id`, `storage_key`, `original_name`, `mime_type`, `size_bytes`, `sha256`, `purpose`, `visibility`, `status`) VALUES
  (@seed_owner5, 'du-lieu-khoi-tao/nha-tro/hai-son-thanh-binh.pdf', 'Ho-so-cho-thue-hai-son-thanh-binh.pdf', 'application/pdf', 647, 'fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd', 'LANDLORD_PROOF', 'PRIVATE', 'ACTIVE');
SET @seed_r54proof = LAST_INSERT_ID();
INSERT INTO `rental_house_verifications` (`house_id`, `applicant_landlord_id`, `house_version`, `house_snapshot`, `right_type`, `scope_description`, `valid_from`, `status`) VALUES
  (@seed_r54house, @seed_owner5, 1, '{"name":"Nhà trọ Hải Sơn – Thanh Bình","address":"38 Đường Hải Sơn, Phường Thanh Bình, Hải Châu, Đà Nẵng","provinceCode":"48","localityCode":null,"latitude":null,"longitude":null}', 'OWNER', 'Quyền cho thuê phòng thuộc địa chỉ trong hồ sơ nhà trọ. Hồ sơ giả lập dùng trong môi trường kiểm thử.', @seed_today - INTERVAL 90 DAY, 'PENDING');
SET @seed_r54verification = LAST_INSERT_ID();
INSERT INTO `house_verification_documents` (`verification_id`, `file_id`, `document_type`) VALUES
  (@seed_r54verification, @seed_r54proof, 'OWNER_PROOF');
CALL _v5_validate_house_documents(@seed_r54verification);
UPDATE `rental_house_verifications` SET `status`='APPROVED', `reviewed_by_id`=@seed_admin, `reviewed_at`=@seed_now, `evidence_checked_at`=@seed_now WHERE id=@seed_r54verification;
INSERT INTO `posts` (`landlord_id`, `house_id`, `room_id`, `title`, `content`, `status`, `availability_status`, `availability_confirmed_at`, `availability_expires_at`, `published_at`, `reviewed_at`, `reviewed_by_id`) VALUES
  (@seed_owner5, @seed_r54house, @seed_r54room, 'Phòng trọ cho thuê quận hải Châu Đà nẵng', 'Khu ở yên tĩnh gần chợ Đống Đa, thuận đường vào trung tâm Đà Nẵng để đi học hoặc đi làm.', 'APPROVED', 'OPEN', @seed_now, @seed_now + INTERVAL 30 DAY, @seed_now, @seed_now, @seed_admin);
SET @seed_r54post = LAST_INSERT_ID();
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r54post, 'https://img.thuephongtro.com/images/large/2021/11/07/20211107155259-a440o.jpg', 0);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r54post, 'https://img.thuephongtro.com/images/large/2021/11/07/20211107155308-zrn1x.jpg', 1);
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r54house, 'Tiền điện', 'kWh', 3500, 'METERED');
SET @seed_r54hs0 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r54room, @seed_r54house, @seed_r54hs0);
SET @seed_r54rs0 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r54house, 'Tiền nước', 'm³', 20000, 'METERED');
SET @seed_r54hs1 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r54room, @seed_r54house, @seed_r54hs1);
SET @seed_r54rs1 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r54house, 'Internet', 'phòng/tháng', 100000, 'PER_ROOM');
SET @seed_r54hs2 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r54room, @seed_r54house, @seed_r54hs2);
SET @seed_r54rs2 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r54house, 'Vệ sinh khu chung', 'người/tháng', 30000, 'PER_PERSON');
SET @seed_r54hs3 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r54room, @seed_r54house, @seed_r54hs3);
SET @seed_r54rs3 = LAST_INSERT_ID();

-- Tin 56: https://thuephongtro.com/cho-thue-phong-tro-gia-re-trung-tam-thanh-pho-da-nang-167969.html
INSERT INTO `rental_houses` (`landlord_id`, `name`, `address`, `province_code`, `area_label`, `notes`) VALUES
  (@seed_owner6, 'Nhà trọ Nguyễn Hoàng', 'Đường Nguyễn Hoàng, Phường Vĩnh Trung, Thanh Khê, Đà Nẵng', '48', 'Đà Nẵng', NULL);
SET @seed_r55house = LAST_INSERT_ID();
INSERT INTO `rooms` (`house_id`, `room_number`, `area`, `rent_price`, `deposit_amount`, `max_occupants`, `allow_additional_occupants`, `notes`) VALUES
  (@seed_r55house, 'P101', 25.0, 1200000, 1200000, 2, 1, 'Cọc dự kiến bằng một tháng tiền thuê. Sức chứa xét theo diện tích phòng.');
SET @seed_r55room = LAST_INSERT_ID();
INSERT INTO `files` (`owner_user_id`, `storage_key`, `original_name`, `mime_type`, `size_bytes`, `sha256`, `purpose`, `visibility`, `status`) VALUES
  (@seed_owner6, 'du-lieu-khoi-tao/nha-tro/nguyen-hoang.pdf', 'Ho-so-cho-thue-nguyen-hoang.pdf', 'application/pdf', 647, 'fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd', 'LANDLORD_PROOF', 'PRIVATE', 'ACTIVE');
SET @seed_r55proof = LAST_INSERT_ID();
INSERT INTO `rental_house_verifications` (`house_id`, `applicant_landlord_id`, `house_version`, `house_snapshot`, `right_type`, `scope_description`, `valid_from`, `status`) VALUES
  (@seed_r55house, @seed_owner6, 1, '{"name":"Nhà trọ Nguyễn Hoàng","address":"Đường Nguyễn Hoàng, Phường Vĩnh Trung, Thanh Khê, Đà Nẵng","provinceCode":"48","localityCode":null,"latitude":null,"longitude":null}', 'OWNER', 'Quyền cho thuê phòng thuộc địa chỉ trong hồ sơ nhà trọ. Hồ sơ giả lập dùng trong môi trường kiểm thử.', @seed_today - INTERVAL 90 DAY, 'PENDING');
SET @seed_r55verification = LAST_INSERT_ID();
INSERT INTO `house_verification_documents` (`verification_id`, `file_id`, `document_type`) VALUES
  (@seed_r55verification, @seed_r55proof, 'OWNER_PROOF');
CALL _v5_validate_house_documents(@seed_r55verification);
UPDATE `rental_house_verifications` SET `status`='APPROVED', `reviewed_by_id`=@seed_admin, `reviewed_at`=@seed_now, `evidence_checked_at`=@seed_now WHERE id=@seed_r55verification;
INSERT INTO `posts` (`landlord_id`, `house_id`, `room_id`, `title`, `content`, `status`, `availability_status`, `availability_confirmed_at`, `availability_expires_at`, `published_at`, `reviewed_at`, `reviewed_by_id`) VALUES
  (@seed_owner6, @seed_r55house, @seed_r55room, 'Cho thuê phòng trọ giá rẻ,trung tâm thành phố đà nẵng', 'Ngay trung tâm Đà Nẵng, gần chợ và trường đại học. Không ở chung với chủ nhà, giờ giấc tự do.', 'APPROVED', 'OPEN', @seed_now, @seed_now + INTERVAL 30 DAY, @seed_now, @seed_now, @seed_admin);
SET @seed_r55post = LAST_INSERT_ID();
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r55post, 'WC riêng');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r55post, 'Giờ giấc tự do');
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r55house, 'Tiền điện', 'kWh', 3500, 'METERED');
SET @seed_r55hs0 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r55room, @seed_r55house, @seed_r55hs0);
SET @seed_r55rs0 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r55house, 'Tiền nước', 'm³', 20000, 'METERED');
SET @seed_r55hs1 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r55room, @seed_r55house, @seed_r55hs1);
SET @seed_r55rs1 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r55house, 'Internet', 'phòng/tháng', 100000, 'PER_ROOM');
SET @seed_r55hs2 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r55room, @seed_r55house, @seed_r55hs2);
SET @seed_r55rs2 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r55house, 'Vệ sinh khu chung', 'người/tháng', 30000, 'PER_PERSON');
SET @seed_r55hs3 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r55room, @seed_r55house, @seed_r55hs3);
SET @seed_r55rs3 = LAST_INSERT_ID();

-- Tin 57: https://thuephongtro.com/can-ho-co-ho-boi-bao-dien-nuoc-ngay-truong-dh-kinh-te-da-nang-chi-4-5tr-thang-167921.html
INSERT INTO `rental_houses` (`landlord_id`, `name`, `address`, `province_code`, `area_label`, `notes`) VALUES
  (@seed_owner5, 'Nhà trọ Hồ Xuân Hương – Mỹ An', 'Đường Hồ Xuân Hương, Phường Mỹ An, Ngũ Hành Sơn, Đà Nẵng', '48', 'Đà Nẵng', NULL);
SET @seed_r56house = LAST_INSERT_ID();
INSERT INTO `rooms` (`house_id`, `room_number`, `area`, `rent_price`, `deposit_amount`, `max_occupants`, `allow_additional_occupants`, `notes`) VALUES
  (@seed_r56house, 'P101', 45.0, 4500000, 4500000, 4, 1, 'Cọc dự kiến bằng một tháng tiền thuê. Sức chứa xét theo diện tích phòng.');
SET @seed_r56room = LAST_INSERT_ID();
INSERT INTO `files` (`owner_user_id`, `storage_key`, `original_name`, `mime_type`, `size_bytes`, `sha256`, `purpose`, `visibility`, `status`) VALUES
  (@seed_owner5, 'du-lieu-khoi-tao/nha-tro/ho-xuan-huong-my-an.pdf', 'Ho-so-cho-thue-ho-xuan-huong-my-an.pdf', 'application/pdf', 647, 'fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd', 'LANDLORD_PROOF', 'PRIVATE', 'ACTIVE');
SET @seed_r56proof = LAST_INSERT_ID();
INSERT INTO `rental_house_verifications` (`house_id`, `applicant_landlord_id`, `house_version`, `house_snapshot`, `right_type`, `scope_description`, `valid_from`, `status`) VALUES
  (@seed_r56house, @seed_owner5, 1, '{"name":"Nhà trọ Hồ Xuân Hương – Mỹ An","address":"Đường Hồ Xuân Hương, Phường Mỹ An, Ngũ Hành Sơn, Đà Nẵng","provinceCode":"48","localityCode":null,"latitude":null,"longitude":null}', 'OWNER', 'Quyền cho thuê phòng thuộc địa chỉ trong hồ sơ nhà trọ. Hồ sơ giả lập dùng trong môi trường kiểm thử.', @seed_today - INTERVAL 90 DAY, 'PENDING');
SET @seed_r56verification = LAST_INSERT_ID();
INSERT INTO `house_verification_documents` (`verification_id`, `file_id`, `document_type`) VALUES
  (@seed_r56verification, @seed_r56proof, 'OWNER_PROOF');
CALL _v5_validate_house_documents(@seed_r56verification);
UPDATE `rental_house_verifications` SET `status`='APPROVED', `reviewed_by_id`=@seed_admin, `reviewed_at`=@seed_now, `evidence_checked_at`=@seed_now WHERE id=@seed_r56verification;
INSERT INTO `posts` (`landlord_id`, `house_id`, `room_id`, `title`, `content`, `status`, `availability_status`, `availability_confirmed_at`, `availability_expires_at`, `published_at`, `reviewed_at`, `reviewed_by_id`) VALUES
  (@seed_owner5, @seed_r56house, @seed_r56room, 'Căn hộ Có Hồ Bơi Bao Điện Nước - Ngay Trường ĐH Kinh Tế Đà Nẵng - Chỉ 4.5tr/Tháng', 'Cách chợ Bắc Mỹ An khoảng 300 m, bãi biển 500 m và Đại học Kinh tế Đà Nẵng 1,5 km. Giờ giấc tự do.', 'APPROVED', 'OPEN', @seed_now, @seed_now + INTERVAL 30 DAY, @seed_now, @seed_now, @seed_admin);
SET @seed_r56post = LAST_INSERT_ID();
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r56post, 'https://img.thuephongtro.com/images/large/2021/09/28/20210928102641-ay3g4.jpg', 0);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r56post, 'https://img.thuephongtro.com/images/large/2021/09/28/20210928102721-tv240.jpg', 1);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r56post, 'https://img.thuephongtro.com/images/large/2021/09/28/20210928102722-bbtgx.jpg', 2);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r56post, 'https://img.thuephongtro.com/images/large/2021/09/28/20210928102722-cevh3.jpg', 3);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r56post, 'https://img.thuephongtro.com/images/large/2021/09/28/20210928102722-y32cs.jpg', 4);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r56post, 'https://img.thuephongtro.com/images/large/2021/09/28/20210928102722-va3mw.jpg', 5);
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r56post, 'Máy lạnh');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r56post, 'Wifi');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r56post, 'Máy giặt');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r56post, 'Tủ lạnh');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r56post, 'Chỗ để xe');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r56post, 'Giờ giấc tự do');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r56post, 'Nước nóng');
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r56house, 'Tiền điện', 'kWh', 3500, 'METERED');
SET @seed_r56hs0 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r56room, @seed_r56house, @seed_r56hs0);
SET @seed_r56rs0 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r56house, 'Tiền nước', 'm³', 20000, 'METERED');
SET @seed_r56hs1 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r56room, @seed_r56house, @seed_r56hs1);
SET @seed_r56rs1 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r56house, 'Internet', 'phòng/tháng', 100000, 'PER_ROOM');
SET @seed_r56hs2 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r56room, @seed_r56house, @seed_r56hs2);
SET @seed_r56rs2 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r56house, 'Vệ sinh khu chung', 'người/tháng', 30000, 'PER_PERSON');
SET @seed_r56hs3 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r56room, @seed_r56house, @seed_r56hs3);
SET @seed_r56rs3 = LAST_INSERT_ID();

-- Tin 58: https://thuephongtro.com/phong-tro-cho-thue-quan-hai-chau-da-nang-167920.html
INSERT INTO `rental_houses` (`landlord_id`, `name`, `address`, `province_code`, `area_label`, `notes`) VALUES
  (@seed_owner6, 'Nhà trọ Hải Sơn – Phòng có nội thất', '38 Đường Hải Sơn, Phường Thanh Bình, Hải Châu, Đà Nẵng', '48', 'Đà Nẵng', NULL);
SET @seed_r57house = LAST_INSERT_ID();
INSERT INTO `rooms` (`house_id`, `room_number`, `area`, `rent_price`, `deposit_amount`, `max_occupants`, `allow_additional_occupants`, `notes`) VALUES
  (@seed_r57house, 'P101', 20.0, 1500000, 1500000, 2, 1, 'Cọc dự kiến bằng một tháng tiền thuê. Sức chứa xét theo diện tích phòng.');
SET @seed_r57room = LAST_INSERT_ID();
INSERT INTO `files` (`owner_user_id`, `storage_key`, `original_name`, `mime_type`, `size_bytes`, `sha256`, `purpose`, `visibility`, `status`) VALUES
  (@seed_owner6, 'du-lieu-khoi-tao/nha-tro/hai-son-phong-co-noi-that.pdf', 'Ho-so-cho-thue-hai-son-phong-co-noi-that.pdf', 'application/pdf', 647, 'fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd', 'LANDLORD_PROOF', 'PRIVATE', 'ACTIVE');
SET @seed_r57proof = LAST_INSERT_ID();
INSERT INTO `rental_house_verifications` (`house_id`, `applicant_landlord_id`, `house_version`, `house_snapshot`, `right_type`, `scope_description`, `valid_from`, `status`) VALUES
  (@seed_r57house, @seed_owner6, 1, '{"name":"Nhà trọ Hải Sơn – Phòng có nội thất","address":"38 Đường Hải Sơn, Phường Thanh Bình, Hải Châu, Đà Nẵng","provinceCode":"48","localityCode":null,"latitude":null,"longitude":null}', 'OWNER', 'Quyền cho thuê phòng thuộc địa chỉ trong hồ sơ nhà trọ. Hồ sơ giả lập dùng trong môi trường kiểm thử.', @seed_today - INTERVAL 90 DAY, 'PENDING');
SET @seed_r57verification = LAST_INSERT_ID();
INSERT INTO `house_verification_documents` (`verification_id`, `file_id`, `document_type`) VALUES
  (@seed_r57verification, @seed_r57proof, 'OWNER_PROOF');
CALL _v5_validate_house_documents(@seed_r57verification);
UPDATE `rental_house_verifications` SET `status`='APPROVED', `reviewed_by_id`=@seed_admin, `reviewed_at`=@seed_now, `evidence_checked_at`=@seed_now WHERE id=@seed_r57verification;
INSERT INTO `posts` (`landlord_id`, `house_id`, `room_id`, `title`, `content`, `status`, `availability_status`, `availability_confirmed_at`, `availability_expires_at`, `published_at`, `reviewed_at`, `reviewed_by_id`) VALUES
  (@seed_owner6, @seed_r57house, @seed_r57room, 'Phòng trọ cho thuê quận hải Châu Đà nẵng', 'Gần chợ Đống Đa, thuận đường đến Đại học Duy Tân, Sư phạm Kỹ thuật và Ngoại ngữ. Được nấu ăn tại nhà, vui lòng giữ yên tĩnh sau 22 giờ.', 'APPROVED', 'OPEN', @seed_now, @seed_now + INTERVAL 30 DAY, @seed_now, @seed_now, @seed_admin);
SET @seed_r57post = LAST_INSERT_ID();
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r57post, 'https://img.thuephongtro.com/images/large/2021/09/28/20210928080112-qo5a2.jpg', 0);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r57post, 'https://img.thuephongtro.com/images/large/2021/09/28/20210928080122-adiey.jpg', 1);
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r57house, 'Tiền điện', 'kWh', 3500, 'METERED');
SET @seed_r57hs0 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r57room, @seed_r57house, @seed_r57hs0);
SET @seed_r57rs0 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r57house, 'Tiền nước', 'm³', 20000, 'METERED');
SET @seed_r57hs1 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r57room, @seed_r57house, @seed_r57hs1);
SET @seed_r57rs1 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r57house, 'Internet', 'phòng/tháng', 100000, 'PER_ROOM');
SET @seed_r57hs2 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r57room, @seed_r57house, @seed_r57hs2);
SET @seed_r57rs2 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r57house, 'Vệ sinh khu chung', 'người/tháng', 30000, 'PER_PERSON');
SET @seed_r57hs3 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r57room, @seed_r57house, @seed_r57hs3);
SET @seed_r57rs3 = LAST_INSERT_ID();

-- Tin 59: https://thuephongtro.com/phong-can-ho-cao-cap-gia-sinh-vien-q-ngu-hanh-son-chi-4-5-trieu-thang-mien-phi-dien-nuoc-wifi-167906.html
INSERT INTO `rental_houses` (`landlord_id`, `name`, `address`, `province_code`, `area_label`, `notes`) VALUES
  (@seed_owner5, 'Nhà trọ Hồ Xuân Hương – Căn hộ sinh viên', 'Đường Hồ Xuân Hương, Phường Mỹ An, Ngũ Hành Sơn, Đà Nẵng', '48', 'Đà Nẵng', NULL);
SET @seed_r58house = LAST_INSERT_ID();
INSERT INTO `rooms` (`house_id`, `room_number`, `area`, `rent_price`, `deposit_amount`, `max_occupants`, `allow_additional_occupants`, `notes`) VALUES
  (@seed_r58house, 'P101', 45.0, 4500000, 4500000, 4, 1, 'Cọc dự kiến bằng một tháng tiền thuê. Sức chứa xét theo diện tích phòng.');
SET @seed_r58room = LAST_INSERT_ID();
INSERT INTO `files` (`owner_user_id`, `storage_key`, `original_name`, `mime_type`, `size_bytes`, `sha256`, `purpose`, `visibility`, `status`) VALUES
  (@seed_owner5, 'du-lieu-khoi-tao/nha-tro/ho-xuan-huong-can-ho-sinh-vien.pdf', 'Ho-so-cho-thue-ho-xuan-huong-can-ho-sinh-vien.pdf', 'application/pdf', 647, 'fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd', 'LANDLORD_PROOF', 'PRIVATE', 'ACTIVE');
SET @seed_r58proof = LAST_INSERT_ID();
INSERT INTO `rental_house_verifications` (`house_id`, `applicant_landlord_id`, `house_version`, `house_snapshot`, `right_type`, `scope_description`, `valid_from`, `status`) VALUES
  (@seed_r58house, @seed_owner5, 1, '{"name":"Nhà trọ Hồ Xuân Hương – Căn hộ sinh viên","address":"Đường Hồ Xuân Hương, Phường Mỹ An, Ngũ Hành Sơn, Đà Nẵng","provinceCode":"48","localityCode":null,"latitude":null,"longitude":null}', 'OWNER', 'Quyền cho thuê phòng thuộc địa chỉ trong hồ sơ nhà trọ. Hồ sơ giả lập dùng trong môi trường kiểm thử.', @seed_today - INTERVAL 90 DAY, 'PENDING');
SET @seed_r58verification = LAST_INSERT_ID();
INSERT INTO `house_verification_documents` (`verification_id`, `file_id`, `document_type`) VALUES
  (@seed_r58verification, @seed_r58proof, 'OWNER_PROOF');
CALL _v5_validate_house_documents(@seed_r58verification);
UPDATE `rental_house_verifications` SET `status`='APPROVED', `reviewed_by_id`=@seed_admin, `reviewed_at`=@seed_now, `evidence_checked_at`=@seed_now WHERE id=@seed_r58verification;
INSERT INTO `posts` (`landlord_id`, `house_id`, `room_id`, `title`, `content`, `status`, `availability_status`, `availability_confirmed_at`, `availability_expires_at`, `published_at`, `reviewed_at`, `reviewed_by_id`) VALUES
  (@seed_owner5, @seed_r58house, @seed_r58room, 'Phòng Căn Hộ Cao Cấp Giá Sinh Viên - Q.Ngũ Hành Sơn- Chỉ 4.5 triệu/tháng- Miễn Phí Điện,Nước,Wifi', 'Ưu tiên khách muốn ở dài hạn. Tùy vị trí căn hộ, tầm nhìn có thể hướng ra biển hoặc về phía thành phố.', 'APPROVED', 'OPEN', @seed_now, @seed_now + INTERVAL 30 DAY, @seed_now, @seed_now, @seed_admin);
SET @seed_r58post = LAST_INSERT_ID();
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r58post, 'https://img.thuephongtro.com/images/large/2021/09/22/20210922211502-3shb0.jpg', 0);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r58post, 'https://img.thuephongtro.com/images/large/2021/09/22/20210922211515-3ni23.jpg', 1);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r58post, 'https://img.thuephongtro.com/images/large/2021/09/22/20210922211515-4gkwz.jpg', 2);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r58post, 'https://img.thuephongtro.com/images/large/2021/09/22/20210922211515-1azzy.jpg', 3);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r58post, 'https://img.thuephongtro.com/images/large/2021/09/22/20210922211516-0bumj.jpg', 4);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r58post, 'https://img.thuephongtro.com/images/large/2021/09/22/20210922211516-hx123.jpg', 5);
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r58post, 'Máy lạnh');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r58post, 'Wifi');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r58post, 'Máy giặt');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r58post, 'Thang máy');
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r58post, 'Chỗ để xe');
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r58house, 'Tiền điện', 'kWh', 3500, 'METERED');
SET @seed_r58hs0 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r58room, @seed_r58house, @seed_r58hs0);
SET @seed_r58rs0 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r58house, 'Tiền nước', 'm³', 20000, 'METERED');
SET @seed_r58hs1 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r58room, @seed_r58house, @seed_r58hs1);
SET @seed_r58rs1 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r58house, 'Internet', 'phòng/tháng', 100000, 'PER_ROOM');
SET @seed_r58hs2 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r58room, @seed_r58house, @seed_r58hs2);
SET @seed_r58rs2 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r58house, 'Vệ sinh khu chung', 'người/tháng', 30000, 'PER_PERSON');
SET @seed_r58hs3 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r58room, @seed_r58house, @seed_r58hs3);
SET @seed_r58rs3 = LAST_INSERT_ID();

-- Tin 60: https://thuephongtro.com/phong-tro-co-gac-tu-1-4tr-sach-se-binh-ky-dn-167813.html
INSERT INTO `rental_houses` (`landlord_id`, `name`, `address`, `province_code`, `area_label`, `notes`) VALUES
  (@seed_owner6, 'Nhà trọ Bình Kỳ', 'Đường Bình Kỳ, Phường Hòa Quý, Ngũ Hành Sơn, Đà Nẵng', '48', 'Đà Nẵng', NULL);
SET @seed_r59house = LAST_INSERT_ID();
INSERT INTO `rooms` (`house_id`, `room_number`, `area`, `rent_price`, `deposit_amount`, `max_occupants`, `allow_additional_occupants`, `notes`) VALUES
  (@seed_r59house, 'P101', 24.0, 1300000, 1300000, 2, 1, 'Cọc dự kiến bằng một tháng tiền thuê. Sức chứa xét theo diện tích phòng.');
SET @seed_r59room = LAST_INSERT_ID();
INSERT INTO `files` (`owner_user_id`, `storage_key`, `original_name`, `mime_type`, `size_bytes`, `sha256`, `purpose`, `visibility`, `status`) VALUES
  (@seed_owner6, 'du-lieu-khoi-tao/nha-tro/binh-ky.pdf', 'Ho-so-cho-thue-binh-ky.pdf', 'application/pdf', 647, 'fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd', 'LANDLORD_PROOF', 'PRIVATE', 'ACTIVE');
SET @seed_r59proof = LAST_INSERT_ID();
INSERT INTO `rental_house_verifications` (`house_id`, `applicant_landlord_id`, `house_version`, `house_snapshot`, `right_type`, `scope_description`, `valid_from`, `status`) VALUES
  (@seed_r59house, @seed_owner6, 1, '{"name":"Nhà trọ Bình Kỳ","address":"Đường Bình Kỳ, Phường Hòa Quý, Ngũ Hành Sơn, Đà Nẵng","provinceCode":"48","localityCode":null,"latitude":null,"longitude":null}', 'OWNER', 'Quyền cho thuê phòng thuộc địa chỉ trong hồ sơ nhà trọ. Hồ sơ giả lập dùng trong môi trường kiểm thử.', @seed_today - INTERVAL 90 DAY, 'PENDING');
SET @seed_r59verification = LAST_INSERT_ID();
INSERT INTO `house_verification_documents` (`verification_id`, `file_id`, `document_type`) VALUES
  (@seed_r59verification, @seed_r59proof, 'OWNER_PROOF');
CALL _v5_validate_house_documents(@seed_r59verification);
UPDATE `rental_house_verifications` SET `status`='APPROVED', `reviewed_by_id`=@seed_admin, `reviewed_at`=@seed_now, `evidence_checked_at`=@seed_now WHERE id=@seed_r59verification;
INSERT INTO `posts` (`landlord_id`, `house_id`, `room_id`, `title`, `content`, `status`, `availability_status`, `availability_confirmed_at`, `availability_expires_at`, `published_at`, `reviewed_at`, `reviewed_by_id`) VALUES
  (@seed_owner6, @seed_r59house, @seed_r59room, 'Phòng trọ có gác 1.3tr sạch sẽ Bình Kỳ ĐN', 'Dãy trọ nhỏ, khu vực xung quanh yên tĩnh. Vui lòng không tụ tập ăn nhậu gây ồn, tránh ảnh hưởng đến hàng xóm.', 'APPROVED', 'OPEN', @seed_now, @seed_now + INTERVAL 30 DAY, @seed_now, @seed_now, @seed_admin);
SET @seed_r59post = LAST_INSERT_ID();
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r59post, 'https://img.thuephongtro.com/images/large/2021/07/07/20210707164615-e2mak.jpg', 0);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r59post, 'https://img.thuephongtro.com/images/large/2021/07/07/20210707164615-xeji3.jpg', 1);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r59post, 'https://img.thuephongtro.com/images/large/2021/07/07/20210707164615-lfeqo.jpg', 2);
INSERT INTO `post_images` (`post_id`, `external_url`, `position`) VALUES
  (@seed_r59post, 'https://img.thuephongtro.com/images/large/2021/07/07/20210707164615-rlcdf.jpg', 3);
INSERT INTO `post_amenities` (`post_id`, `amenity`) VALUES
  (@seed_r59post, 'Gác lửng');
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r59house, 'Tiền điện', 'kWh', 3500, 'METERED');
SET @seed_r59hs0 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r59room, @seed_r59house, @seed_r59hs0);
SET @seed_r59rs0 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r59house, 'Tiền nước', 'm³', 20000, 'METERED');
SET @seed_r59hs1 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r59room, @seed_r59house, @seed_r59hs1);
SET @seed_r59rs1 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r59house, 'Internet', 'phòng/tháng', 100000, 'PER_ROOM');
SET @seed_r59hs2 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r59room, @seed_r59house, @seed_r59hs2);
SET @seed_r59rs2 = LAST_INSERT_ID();
INSERT INTO `house_services` (`house_id`, `name`, `unit`, `default_unit_price`, `default_calculation_method`) VALUES
  (@seed_r59house, 'Vệ sinh khu chung', 'người/tháng', 30000, 'PER_PERSON');
SET @seed_r59hs3 = LAST_INSERT_ID();
INSERT INTO `room_services` (`room_id`, `house_id`, `house_service_id`) VALUES
  (@seed_r59room, @seed_r59house, @seed_r59hs3);
SET @seed_r59rs3 = LAST_INSERT_ID();

-- Hợp đồng đang hiệu lực tại ba thành phố, gồm chi phí và lịch sử thanh toán.
INSERT INTO `files` (`owner_user_id`, `storage_key`, `original_name`, `mime_type`, `size_bytes`, `sha256`, `purpose`, `visibility`, `status`) VALUES
  (@seed_owner1, 'du-lieu-khoi-tao/hop-dong/HD-79-001.pdf', 'HD-79-001.pdf', 'application/pdf', 647, 'fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd', 'CONTRACT', 'PRIVATE', 'ACTIVE');
SET @seed_contract_doc = LAST_INSERT_ID();
INSERT INTO `contracts` (`contract_number`, `room_id`, `house_id`, `landlord_id`, `paper_document_file_id`, `source`, `start_date`, `end_date`, `rent_amount`, `deposit_amount`) VALUES
  ('HD-79-001', @seed_r0room, @seed_r0house, @seed_owner1, @seed_contract_doc, 'PAPER_IMPORT', CAST(DATE_FORMAT(@seed_today, '%Y-%m-01') AS DATE) - INTERVAL 2 MONTH, @seed_today + INTERVAL 125 DAY, 4500000, 4500000);
SET @seed_contract0 = LAST_INSERT_ID();
INSERT INTO `room_tenants` (`contract_id`, `room_id`, `tenant_id`, `full_name`, `intake_source`, `status`, `planned_move_in_date`) VALUES
  (@seed_contract0, @seed_r0room, @seed_tenant1, 'Nguyễn Minh An', 'PAPER_IMPORT', 'PLANNED', CAST(DATE_FORMAT(@seed_today, '%Y-%m-01') AS DATE) - INTERVAL 2 MONTH);
SET @seed_member0 = LAST_INSERT_ID();
INSERT INTO `contract_revisions` (`contract_id`, `revision_number`, `template_id`, `created_by_id`, `kind`, `status`, `start_date`, `end_date`, `effective_from`, `rent_amount`, `deposit_amount`, `content`, `members_snapshot`, `representative_room_tenant_id`, `document_file_id`) VALUES
  (@seed_contract0, 1, @seed_template, @seed_owner1, 'PAPER_IMPORT', 'IMPORTED', CAST(DATE_FORMAT(@seed_today, '%Y-%m-01') AS DATE) - INTERVAL 2 MONTH, @seed_today + INTERVAL 125 DAY, CAST(DATE_FORMAT(@seed_today, '%Y-%m-01') AS DATE) - INTERVAL 2 MONTH, 4500000, 4500000, 'HD-79-001 – Thuê phòng tại 43/3 Đường Thành Thái, Phường Diên Hồng, Hồ Chí Minh. Đại diện bên thuê: Nguyễn Minh An.
Tiền thuê 4.500.000 đồng/tháng, thanh toán trước ngày 10. Tiền cọc 4.500.000 đồng. Điện 3.500 đồng/kWh, nước 20.000 đồng/m³, internet 100.000 đồng/phòng và vệ sinh khu chung 30.000 đồng/người mỗi tháng.
Khi nhận phòng, hai bên ghi chỉ số công tơ và bàn giao chìa khóa. Khi trả phòng, hai bên đối chiếu tiền cọc, các khoản còn thiếu và tình trạng đồ đạc theo biên bản bàn giao.', JSON_ARRAY(JSON_OBJECT('id', @seed_member0, 'tenantId', @seed_tenant1, 'fullName', 'Nguyễn Minh An', 'representative', TRUE)), @seed_member0, @seed_contract_doc);
SET @seed_revision0 = LAST_INSERT_ID();
UPDATE `contracts` SET `representative_room_tenant_id` = @seed_member0, `current_revision_id` = @seed_revision0, `status` = 'CONFIRMED' WHERE id = @seed_contract0;
UPDATE `room_tenants` SET `status` = 'ACTIVE', `move_in_date` = CAST(DATE_FORMAT(@seed_today, '%Y-%m-01') AS DATE) - INTERVAL 2 MONTH, `move_in_confirmed_by_id` = @seed_owner1, `move_in_confirmed_at` = CAST(DATE_FORMAT(@seed_today, '%Y-%m-01') AS DATE) - INTERVAL 2 MONTH WHERE id = @seed_member0;
UPDATE `contracts` SET `status` = 'ACTIVE', `activated_at` = CAST(DATE_FORMAT(@seed_today, '%Y-%m-01') AS DATE) - INTERVAL 2 MONTH WHERE id = @seed_contract0;
UPDATE `rooms` SET `status` = 'OCCUPIED' WHERE id = @seed_r0room;
UPDATE `posts` SET `availability_status` = 'FULL' WHERE id = @seed_r0post;
INSERT INTO `reviews` (`reviewer_id`, `room_id`, `contract_id`, `room_tenant_id`, `rating`, `content`) VALUES
  (@seed_tenant1, @seed_r0room, @seed_contract0, @seed_member0, 4, 'Mình đi bộ ra Thành Thái rất tiện. Cửa sổ lấy sáng tốt, giờ cao điểm nghe tiếng xe ngoài đường.');
INSERT INTO `invoices` (`contract_id`, `room_id`, `contract_revision_id`, `payer_room_tenant_id`, `payer_snapshot`, `billing_period`, `due_date`, `occupant_count_at_billing`, `created_by_id`, `created_at`) VALUES
  (@seed_contract0, @seed_r0room, @seed_revision0, @seed_member0, '{"fullName":"Nguyễn Minh An"}', CAST(DATE_FORMAT(@seed_today, '%Y-%m-01') AS DATE) - INTERVAL 1 MONTH, (CAST(DATE_FORMAT(@seed_today, '%Y-%m-01') AS DATE) - INTERVAL 1 MONTH) + INTERVAL 9 DAY, 1, @seed_owner1, (CAST(DATE_FORMAT(@seed_today, '%Y-%m-01') AS DATE) - INTERVAL 1 MONTH) + INTERVAL 1 DAY);
SET @seed_invoice01 = LAST_INSERT_ID();
INSERT INTO `invoice_items` (`invoice_id`, `room_id`, `position`, `item_type`, `room_service_id`, `name_snapshot`, `unit_snapshot`, `calculation_method_snapshot`, `previous_reading`, `current_reading`, `quantity`, `unit_price_snapshot`, `amount`) VALUES
  (@seed_invoice01, @seed_r0room, 0, 'RENT', NULL, 'Tiền thuê tháng', 'tháng', NULL, NULL, NULL, 1, 4500000, 4500000),
  (@seed_invoice01, @seed_r0room, 1, 'SERVICE', @seed_r0rs0, 'Tiền điện', 'kWh', 'METERED', 128, 169, 41, 3500, 143500),
  (@seed_invoice01, @seed_r0room, 2, 'SERVICE', @seed_r0rs1, 'Tiền nước', 'm³', 'METERED', 54, 57, 3, 20000, 60000),
  (@seed_invoice01, @seed_r0room, 3, 'SERVICE', @seed_r0rs2, 'Internet', 'phòng/tháng', 'PER_ROOM', NULL, NULL, 1, 100000, 100000),
  (@seed_invoice01, @seed_r0room, 4, 'SERVICE', @seed_r0rs3, 'Vệ sinh khu chung', 'người/tháng', 'PER_PERSON', NULL, NULL, 1, 30000, 30000);
UPDATE `invoices` SET `status` = 'UNPAID' WHERE id = @seed_invoice01;
UPDATE `invoices` SET `status` = 'PAID', `paid_by_id` = @seed_owner1, `paid_at` = (CAST(DATE_FORMAT(@seed_today, '%Y-%m-01') AS DATE) - INTERVAL 1 MONTH) + INTERVAL 6 DAY WHERE id = @seed_invoice01;
INSERT INTO `invoices` (`contract_id`, `room_id`, `contract_revision_id`, `payer_room_tenant_id`, `payer_snapshot`, `billing_period`, `due_date`, `occupant_count_at_billing`, `created_by_id`, `created_at`) VALUES
  (@seed_contract0, @seed_r0room, @seed_revision0, @seed_member0, '{"fullName":"Nguyễn Minh An"}', CAST(DATE_FORMAT(@seed_today, '%Y-%m-01') AS DATE), (CAST(DATE_FORMAT(@seed_today, '%Y-%m-01') AS DATE)) + INTERVAL 9 DAY, 1, @seed_owner1, @seed_now);
SET @seed_invoice00 = LAST_INSERT_ID();
INSERT INTO `invoice_items` (`invoice_id`, `room_id`, `position`, `item_type`, `room_service_id`, `name_snapshot`, `unit_snapshot`, `calculation_method_snapshot`, `previous_reading`, `current_reading`, `quantity`, `unit_price_snapshot`, `amount`) VALUES
  (@seed_invoice00, @seed_r0room, 0, 'RENT', NULL, 'Tiền thuê tháng', 'tháng', NULL, NULL, NULL, 1, 4500000, 4500000),
  (@seed_invoice00, @seed_r0room, 1, 'SERVICE', @seed_r0rs0, 'Tiền điện', 'kWh', 'METERED', 169, 218, 49, 3500, 171500),
  (@seed_invoice00, @seed_r0room, 2, 'SERVICE', @seed_r0rs1, 'Tiền nước', 'm³', 'METERED', 57, 61, 4, 20000, 80000),
  (@seed_invoice00, @seed_r0room, 3, 'SERVICE', @seed_r0rs2, 'Internet', 'phòng/tháng', 'PER_ROOM', NULL, NULL, 1, 100000, 100000),
  (@seed_invoice00, @seed_r0room, 4, 'SERVICE', @seed_r0rs3, 'Vệ sinh khu chung', 'người/tháng', 'PER_PERSON', NULL, NULL, 1, 30000, 30000);
UPDATE `invoices` SET `status` = 'UNPAID' WHERE id = @seed_invoice00;
UPDATE `invoices` SET `status` = 'OVERDUE' WHERE id = @seed_invoice00 AND due_date < @seed_today;
INSERT INTO `files` (`owner_user_id`, `storage_key`, `original_name`, `mime_type`, `size_bytes`, `sha256`, `purpose`, `visibility`, `status`) VALUES
  (@seed_owner4, 'du-lieu-khoi-tao/hop-dong/HD-01-018.pdf', 'HD-01-018.pdf', 'application/pdf', 647, 'fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd', 'CONTRACT', 'PRIVATE', 'ACTIVE');
SET @seed_contract_doc = LAST_INSERT_ID();
INSERT INTO `contracts` (`contract_number`, `room_id`, `house_id`, `landlord_id`, `paper_document_file_id`, `source`, `start_date`, `end_date`, `rent_amount`, `deposit_amount`) VALUES
  ('HD-01-018', @seed_r17room, @seed_r17house, @seed_owner4, @seed_contract_doc, 'PAPER_IMPORT', CAST(DATE_FORMAT(@seed_today, '%Y-%m-01') AS DATE) - INTERVAL 2 MONTH, @seed_today + INTERVAL 45 DAY, 3500000, 3500000);
SET @seed_contract17 = LAST_INSERT_ID();
INSERT INTO `room_tenants` (`contract_id`, `room_id`, `tenant_id`, `full_name`, `intake_source`, `status`, `planned_move_in_date`) VALUES
  (@seed_contract17, @seed_r17room, @seed_tenant13, 'Võ Đức Thành', 'PAPER_IMPORT', 'PLANNED', CAST(DATE_FORMAT(@seed_today, '%Y-%m-01') AS DATE) - INTERVAL 2 MONTH);
SET @seed_member17 = LAST_INSERT_ID();
INSERT INTO `contract_revisions` (`contract_id`, `revision_number`, `template_id`, `created_by_id`, `kind`, `status`, `start_date`, `end_date`, `effective_from`, `rent_amount`, `deposit_amount`, `content`, `members_snapshot`, `representative_room_tenant_id`, `document_file_id`) VALUES
  (@seed_contract17, 1, @seed_template, @seed_owner4, 'PAPER_IMPORT', 'IMPORTED', CAST(DATE_FORMAT(@seed_today, '%Y-%m-01') AS DATE) - INTERVAL 2 MONTH, @seed_today + INTERVAL 45 DAY, CAST(DATE_FORMAT(@seed_today, '%Y-%m-01') AS DATE) - INTERVAL 2 MONTH, 3500000, 3500000, 'HD-01-018 – Thuê phòng tại 57/35 Đường Nguyễn An Ninh, Phường Tương Mai, Hà Nội. Đại diện bên thuê: Võ Đức Thành.
Tiền thuê 3.500.000 đồng/tháng, thanh toán trước ngày 10. Tiền cọc 3.500.000 đồng. Điện 3.500 đồng/kWh, nước 20.000 đồng/m³, internet 100.000 đồng/phòng và vệ sinh khu chung 30.000 đồng/người mỗi tháng.
Khi nhận phòng, hai bên ghi chỉ số công tơ và bàn giao chìa khóa. Khi trả phòng, hai bên đối chiếu tiền cọc, các khoản còn thiếu và tình trạng đồ đạc theo biên bản bàn giao.', JSON_ARRAY(JSON_OBJECT('id', @seed_member17, 'tenantId', @seed_tenant13, 'fullName', 'Võ Đức Thành', 'representative', TRUE)), @seed_member17, @seed_contract_doc);
SET @seed_revision17 = LAST_INSERT_ID();
UPDATE `contracts` SET `representative_room_tenant_id` = @seed_member17, `current_revision_id` = @seed_revision17, `status` = 'CONFIRMED' WHERE id = @seed_contract17;
UPDATE `room_tenants` SET `status` = 'ACTIVE', `move_in_date` = CAST(DATE_FORMAT(@seed_today, '%Y-%m-01') AS DATE) - INTERVAL 2 MONTH, `move_in_confirmed_by_id` = @seed_owner4, `move_in_confirmed_at` = CAST(DATE_FORMAT(@seed_today, '%Y-%m-01') AS DATE) - INTERVAL 2 MONTH WHERE id = @seed_member17;
UPDATE `contracts` SET `status` = 'ACTIVE', `activated_at` = CAST(DATE_FORMAT(@seed_today, '%Y-%m-01') AS DATE) - INTERVAL 2 MONTH WHERE id = @seed_contract17;
UPDATE `rooms` SET `status` = 'OCCUPIED' WHERE id = @seed_r17room;
UPDATE `posts` SET `availability_status` = 'FULL' WHERE id = @seed_r17post;
INSERT INTO `reviews` (`reviewer_id`, `room_id`, `contract_id`, `room_tenant_id`, `rating`, `content`) VALUES
  (@seed_tenant13, @seed_r17room, @seed_contract17, @seed_member17, 5, 'Phòng nhận đúng diện tích đã hẹn. Chủ trọ đối chiếu điện nước vào cuối tháng và gửi ảnh công tơ.');
INSERT INTO `invoices` (`contract_id`, `room_id`, `contract_revision_id`, `payer_room_tenant_id`, `payer_snapshot`, `billing_period`, `due_date`, `occupant_count_at_billing`, `created_by_id`, `created_at`) VALUES
  (@seed_contract17, @seed_r17room, @seed_revision17, @seed_member17, '{"fullName":"Võ Đức Thành"}', CAST(DATE_FORMAT(@seed_today, '%Y-%m-01') AS DATE) - INTERVAL 1 MONTH, (CAST(DATE_FORMAT(@seed_today, '%Y-%m-01') AS DATE) - INTERVAL 1 MONTH) + INTERVAL 9 DAY, 1, @seed_owner4, (CAST(DATE_FORMAT(@seed_today, '%Y-%m-01') AS DATE) - INTERVAL 1 MONTH) + INTERVAL 1 DAY);
SET @seed_invoice171 = LAST_INSERT_ID();
INSERT INTO `invoice_items` (`invoice_id`, `room_id`, `position`, `item_type`, `room_service_id`, `name_snapshot`, `unit_snapshot`, `calculation_method_snapshot`, `previous_reading`, `current_reading`, `quantity`, `unit_price_snapshot`, `amount`) VALUES
  (@seed_invoice171, @seed_r17room, 0, 'RENT', NULL, 'Tiền thuê tháng', 'tháng', NULL, NULL, NULL, 1, 3500000, 3500000),
  (@seed_invoice171, @seed_r17room, 1, 'SERVICE', @seed_r17rs0, 'Tiền điện', 'kWh', 'METERED', 247, 296, 49, 3500, 171500),
  (@seed_invoice171, @seed_r17room, 2, 'SERVICE', @seed_r17rs1, 'Tiền nước', 'm³', 'METERED', 88, 93, 5, 20000, 100000),
  (@seed_invoice171, @seed_r17room, 3, 'SERVICE', @seed_r17rs2, 'Internet', 'phòng/tháng', 'PER_ROOM', NULL, NULL, 1, 100000, 100000),
  (@seed_invoice171, @seed_r17room, 4, 'SERVICE', @seed_r17rs3, 'Vệ sinh khu chung', 'người/tháng', 'PER_PERSON', NULL, NULL, 1, 30000, 30000);
UPDATE `invoices` SET `status` = 'UNPAID' WHERE id = @seed_invoice171;
UPDATE `invoices` SET `status` = 'OVERDUE' WHERE id = @seed_invoice171 AND due_date < @seed_today;
INSERT INTO `invoices` (`contract_id`, `room_id`, `contract_revision_id`, `payer_room_tenant_id`, `payer_snapshot`, `billing_period`, `due_date`, `occupant_count_at_billing`, `created_by_id`, `created_at`) VALUES
  (@seed_contract17, @seed_r17room, @seed_revision17, @seed_member17, '{"fullName":"Võ Đức Thành"}', CAST(DATE_FORMAT(@seed_today, '%Y-%m-01') AS DATE), (CAST(DATE_FORMAT(@seed_today, '%Y-%m-01') AS DATE)) + INTERVAL 9 DAY, 1, @seed_owner4, @seed_now);
SET @seed_invoice170 = LAST_INSERT_ID();
INSERT INTO `invoice_items` (`invoice_id`, `room_id`, `position`, `item_type`, `room_service_id`, `name_snapshot`, `unit_snapshot`, `calculation_method_snapshot`, `previous_reading`, `current_reading`, `quantity`, `unit_price_snapshot`, `amount`) VALUES
  (@seed_invoice170, @seed_r17room, 0, 'RENT', NULL, 'Tiền thuê tháng', 'tháng', NULL, NULL, NULL, 1, 3500000, 3500000),
  (@seed_invoice170, @seed_r17room, 1, 'SERVICE', @seed_r17rs0, 'Tiền điện', 'kWh', 'METERED', 296, 346, 50, 3500, 175000),
  (@seed_invoice170, @seed_r17room, 2, 'SERVICE', @seed_r17rs1, 'Tiền nước', 'm³', 'METERED', 93, 99, 6, 20000, 120000),
  (@seed_invoice170, @seed_r17room, 3, 'SERVICE', @seed_r17rs2, 'Internet', 'phòng/tháng', 'PER_ROOM', NULL, NULL, 1, 100000, 100000),
  (@seed_invoice170, @seed_r17room, 4, 'SERVICE', @seed_r17rs3, 'Vệ sinh khu chung', 'người/tháng', 'PER_PERSON', NULL, NULL, 1, 30000, 30000);
UPDATE `invoices` SET `status` = 'UNPAID' WHERE id = @seed_invoice170;
UPDATE `invoices` SET `status` = 'OVERDUE' WHERE id = @seed_invoice170 AND due_date < @seed_today;
INSERT INTO `files` (`owner_user_id`, `storage_key`, `original_name`, `mime_type`, `size_bytes`, `sha256`, `purpose`, `visibility`, `status`) VALUES
  (@seed_owner6, 'du-lieu-khoi-tao/hop-dong/HD-48-024.pdf', 'HD-48-024.pdf', 'application/pdf', 647, 'fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd', 'CONTRACT', 'PRIVATE', 'ACTIVE');
SET @seed_contract_doc = LAST_INSERT_ID();
INSERT INTO `contracts` (`contract_number`, `room_id`, `house_id`, `landlord_id`, `paper_document_file_id`, `source`, `start_date`, `end_date`, `rent_amount`, `deposit_amount`) VALUES
  ('HD-48-024', @seed_r23room, @seed_r23house, @seed_owner6, @seed_contract_doc, 'PAPER_IMPORT', CAST(DATE_FORMAT(@seed_today, '%Y-%m-01') AS DATE) - INTERVAL 2 MONTH, @seed_today + INTERVAL 170 DAY, 2500000, 2500000);
SET @seed_contract23 = LAST_INSERT_ID();
INSERT INTO `room_tenants` (`contract_id`, `room_id`, `tenant_id`, `full_name`, `intake_source`, `status`, `planned_move_in_date`) VALUES
  (@seed_contract23, @seed_r23room, @seed_tenant25, 'Nguyễn Hải Yến', 'PAPER_IMPORT', 'PLANNED', CAST(DATE_FORMAT(@seed_today, '%Y-%m-01') AS DATE) - INTERVAL 2 MONTH);
SET @seed_member23 = LAST_INSERT_ID();
INSERT INTO `contract_revisions` (`contract_id`, `revision_number`, `template_id`, `created_by_id`, `kind`, `status`, `start_date`, `end_date`, `effective_from`, `rent_amount`, `deposit_amount`, `content`, `members_snapshot`, `representative_room_tenant_id`, `document_file_id`) VALUES
  (@seed_contract23, 1, @seed_template, @seed_owner6, 'PAPER_IMPORT', 'IMPORTED', CAST(DATE_FORMAT(@seed_today, '%Y-%m-01') AS DATE) - INTERVAL 2 MONTH, @seed_today + INTERVAL 170 DAY, CAST(DATE_FORMAT(@seed_today, '%Y-%m-01') AS DATE) - INTERVAL 2 MONTH, 2500000, 2500000, 'HD-48-024 – Thuê phòng tại 207/31 Đường Phạm Như Xương, Phường Hòa Khánh, Đà Nẵng. Đại diện bên thuê: Nguyễn Hải Yến.
Tiền thuê 2.500.000 đồng/tháng, thanh toán trước ngày 10. Tiền cọc 2.500.000 đồng. Điện 3.500 đồng/kWh, nước 20.000 đồng/m³, internet 100.000 đồng/phòng và vệ sinh khu chung 30.000 đồng/người mỗi tháng.
Khi nhận phòng, hai bên ghi chỉ số công tơ và bàn giao chìa khóa. Khi trả phòng, hai bên đối chiếu tiền cọc, các khoản còn thiếu và tình trạng đồ đạc theo biên bản bàn giao.', JSON_ARRAY(JSON_OBJECT('id', @seed_member23, 'tenantId', @seed_tenant25, 'fullName', 'Nguyễn Hải Yến', 'representative', TRUE)), @seed_member23, @seed_contract_doc);
SET @seed_revision23 = LAST_INSERT_ID();
UPDATE `contracts` SET `representative_room_tenant_id` = @seed_member23, `current_revision_id` = @seed_revision23, `status` = 'CONFIRMED' WHERE id = @seed_contract23;
UPDATE `room_tenants` SET `status` = 'ACTIVE', `move_in_date` = CAST(DATE_FORMAT(@seed_today, '%Y-%m-01') AS DATE) - INTERVAL 2 MONTH, `move_in_confirmed_by_id` = @seed_owner6, `move_in_confirmed_at` = CAST(DATE_FORMAT(@seed_today, '%Y-%m-01') AS DATE) - INTERVAL 2 MONTH WHERE id = @seed_member23;
UPDATE `contracts` SET `status` = 'ACTIVE', `activated_at` = CAST(DATE_FORMAT(@seed_today, '%Y-%m-01') AS DATE) - INTERVAL 2 MONTH WHERE id = @seed_contract23;
UPDATE `rooms` SET `status` = 'OCCUPIED' WHERE id = @seed_r23room;
UPDATE `posts` SET `availability_status` = 'FULL' WHERE id = @seed_r23post;
INSERT INTO `reviews` (`reviewer_id`, `room_id`, `contract_id`, `room_tenant_id`, `rating`, `content`) VALUES
  (@seed_tenant25, @seed_r23room, @seed_contract23, @seed_member23, 4, 'Phòng gần đường Phạm Như Xương, tiện mua đồ ăn. Sân để xe vừa đủ, trời mưa cần mang áo mưa khi dắt xe.');
INSERT INTO `invoices` (`contract_id`, `room_id`, `contract_revision_id`, `payer_room_tenant_id`, `payer_snapshot`, `billing_period`, `due_date`, `occupant_count_at_billing`, `created_by_id`, `created_at`) VALUES
  (@seed_contract23, @seed_r23room, @seed_revision23, @seed_member23, '{"fullName":"Nguyễn Hải Yến"}', CAST(DATE_FORMAT(@seed_today, '%Y-%m-01') AS DATE) - INTERVAL 1 MONTH, (CAST(DATE_FORMAT(@seed_today, '%Y-%m-01') AS DATE) - INTERVAL 1 MONTH) + INTERVAL 9 DAY, 1, @seed_owner6, (CAST(DATE_FORMAT(@seed_today, '%Y-%m-01') AS DATE) - INTERVAL 1 MONTH) + INTERVAL 1 DAY);
SET @seed_invoice231 = LAST_INSERT_ID();
INSERT INTO `invoice_items` (`invoice_id`, `room_id`, `position`, `item_type`, `room_service_id`, `name_snapshot`, `unit_snapshot`, `calculation_method_snapshot`, `previous_reading`, `current_reading`, `quantity`, `unit_price_snapshot`, `amount`) VALUES
  (@seed_invoice231, @seed_r23room, 0, 'RENT', NULL, 'Tiền thuê tháng', 'tháng', NULL, NULL, NULL, 1, 2500000, 2500000),
  (@seed_invoice231, @seed_r23room, 1, 'SERVICE', @seed_r23rs0, 'Tiền điện', 'kWh', 'METERED', 289, 335, 46, 3500, 161000),
  (@seed_invoice231, @seed_r23room, 2, 'SERVICE', @seed_r23rs1, 'Tiền nước', 'm³', 'METERED', 100, 105, 5, 20000, 100000),
  (@seed_invoice231, @seed_r23room, 3, 'SERVICE', @seed_r23rs2, 'Internet', 'phòng/tháng', 'PER_ROOM', NULL, NULL, 1, 100000, 100000),
  (@seed_invoice231, @seed_r23room, 4, 'SERVICE', @seed_r23rs3, 'Vệ sinh khu chung', 'người/tháng', 'PER_PERSON', NULL, NULL, 1, 30000, 30000);
UPDATE `invoices` SET `status` = 'UNPAID' WHERE id = @seed_invoice231;
UPDATE `invoices` SET `status` = 'PAID', `paid_by_id` = @seed_owner6, `paid_at` = (CAST(DATE_FORMAT(@seed_today, '%Y-%m-01') AS DATE) - INTERVAL 1 MONTH) + INTERVAL 6 DAY WHERE id = @seed_invoice231;
INSERT INTO `invoices` (`contract_id`, `room_id`, `contract_revision_id`, `payer_room_tenant_id`, `payer_snapshot`, `billing_period`, `due_date`, `occupant_count_at_billing`, `created_by_id`, `created_at`) VALUES
  (@seed_contract23, @seed_r23room, @seed_revision23, @seed_member23, '{"fullName":"Nguyễn Hải Yến"}', CAST(DATE_FORMAT(@seed_today, '%Y-%m-01') AS DATE), (CAST(DATE_FORMAT(@seed_today, '%Y-%m-01') AS DATE)) + INTERVAL 9 DAY, 1, @seed_owner6, @seed_now);
SET @seed_invoice230 = LAST_INSERT_ID();
INSERT INTO `invoice_items` (`invoice_id`, `room_id`, `position`, `item_type`, `room_service_id`, `name_snapshot`, `unit_snapshot`, `calculation_method_snapshot`, `previous_reading`, `current_reading`, `quantity`, `unit_price_snapshot`, `amount`) VALUES
  (@seed_invoice230, @seed_r23room, 0, 'RENT', NULL, 'Tiền thuê tháng', 'tháng', NULL, NULL, NULL, 1, 2500000, 2500000),
  (@seed_invoice230, @seed_r23room, 1, 'SERVICE', @seed_r23rs0, 'Tiền điện', 'kWh', 'METERED', 335, 391, 56, 3500, 196000),
  (@seed_invoice230, @seed_r23room, 2, 'SERVICE', @seed_r23rs1, 'Tiền nước', 'm³', 'METERED', 105, 111, 6, 20000, 120000),
  (@seed_invoice230, @seed_r23room, 3, 'SERVICE', @seed_r23rs2, 'Internet', 'phòng/tháng', 'PER_ROOM', NULL, NULL, 1, 100000, 100000),
  (@seed_invoice230, @seed_r23room, 4, 'SERVICE', @seed_r23rs3, 'Vệ sinh khu chung', 'người/tháng', 'PER_PERSON', NULL, NULL, 1, 30000, 30000);
-- Đơn giá ghi trên ba hợp đồng giấy mẫu trùng với bảng giá vừa khởi tạo.
UPDATE contract_revisions r JOIN contracts c ON r.contract_id=c.id
SET r.service_terms_snapshot=(
  SELECT JSON_ARRAYAGG(JSON_OBJECT(
    'roomServiceId', room_service_id, 'houseServiceId', house_service_id,
    'name', name, 'unit', unit, 'calculationMethod', calculation_method,
    'unitPrice', CAST(unit_price AS CHAR)
  )) FROM active_room_services WHERE room_id=c.room_id
)
WHERE r.id IN (@seed_revision0, @seed_revision17, @seed_revision23) AND r.service_terms_snapshot IS NULL;

INSERT INTO `contract_change_requests` (`contract_id`, `requested_by_id`, `representative_room_tenant_id`, `base_revision_id`, `type`, `requested_effective_date`, `proposal_snapshot`, `message`) VALUES
  (@seed_contract17, @seed_tenant13, @seed_member17, @seed_revision17, 'RENEWAL', @seed_today + INTERVAL 46 DAY, JSON_OBJECT('reason', 'Mình muốn gia hạn thêm sáu tháng để tiếp tục đi làm ở khu Tương Mai. Đề nghị giữ nguyên ngày đóng tiền phòng.', 'newEndDate', DATE_FORMAT(@seed_today + INTERVAL 45 DAY + INTERVAL 6 MONTH, '%Y-%m-%d')), 'Mình muốn gia hạn thêm sáu tháng để tiếp tục đi làm ở khu Tương Mai. Đề nghị giữ nguyên ngày đóng tiền phòng.');
SET @seed_renewal = LAST_INSERT_ID();

-- Tiêu chí ở ghép và hồ sơ đã Việt hóa. Mã dòng nguồn nằm trong requirements_snapshot.
INSERT INTO `lifestyle_criteria` (`code`, `name`, `category`, `value_type`, `allowed_values`) VALUES
  ('SLEEP_SCHEDULE', 'Giờ giấc sinh hoạt', 'Nếp sinh hoạt', 'CATEGORY', '["Ngủ sớm","Ngủ muộn","Linh hoạt"]');
SET @seed_sleep_schedule = LAST_INSERT_ID();
INSERT INTO `lifestyle_criteria` (`code`, `name`, `category`, `value_type`, `allowed_values`) VALUES
  ('SMOKING', 'Hút thuốc', 'Quy tắc ở chung', 'CATEGORY', '["Không hút","Thỉnh thoảng","Thường xuyên"]');
SET @seed_smoking = LAST_INSERT_ID();
INSERT INTO `lifestyle_criteria` (`code`, `name`, `category`, `value_type`, `allowed_values`) VALUES
  ('CLEANLINESS', 'Mức độ gọn gàng (1–5)', 'Nếp sinh hoạt', 'NUMBER', NULL);
SET @seed_cleanliness = LAST_INSERT_ID();
INSERT INTO `lifestyle_criteria` (`code`, `name`, `category`, `value_type`, `allowed_values`) VALUES
  ('NOISE_LEVEL', 'Mức độ tiếng ồn (1 yên tĩnh, 5 náo nhiệt)', 'Nếp sinh hoạt', 'NUMBER', NULL);
SET @seed_noise_level = LAST_INSERT_ID();
INSERT INTO `lifestyle_criteria` (`code`, `name`, `category`, `value_type`, `allowed_values`) VALUES
  ('GUESTS', 'Tần suất có khách ghé', 'Quy tắc ở chung', 'CATEGORY', '["Hiếm khi","Thỉnh thoảng","Thường xuyên"]');
SET @seed_guests = LAST_INSERT_ID();
INSERT INTO `lifestyle_criteria` (`code`, `name`, `category`, `value_type`, `allowed_values`) VALUES
  ('PETS', 'Nuôi thú cưng', 'Quy tắc ở chung', 'BOOLEAN', NULL);
SET @seed_pets = LAST_INSERT_ID();
INSERT INTO lifestyle_criteria (code, name, category, value_type, allowed_values) VALUES
 ('SLEEP_TIME', 'Giờ ngủ thường ngày', 'Nếp sinh hoạt', 'TIME', NULL),
 ('PRIVACY', 'Cần không gian riêng', 'Quy tắc ở chung', 'BOOLEAN', NULL);
INSERT INTO `roommate_profiles` (`tenant_id`, `housing_status`, `current_room_tenant_id`, `external_context`, `available_from`, `budget_min`, `budget_max`, `preferred_location`, `preferred_area_code`, `preferred_gender`, `requirements_snapshot`, `active`) VALUES
  (@seed_tenant1, 'IN_SYSTEM', @seed_member0, NULL, @seed_today + INTERVAL 3 DAY, 1900000, 2400000, 'Diên Hồng, TP. Hồ Chí Minh', '27169', 'ANY', '{"sourceUserId":109331,"sourceAge":22}', TRUE);
SET @seed_profile1 = LAST_INSERT_ID();
INSERT INTO `profile_lifestyles` (`profile_id`, `criterion_id`, `self_value`, `preferred_value`, `is_mandatory`, `importance`) VALUES
  (@seed_profile1, @seed_sleep_schedule, '"Ngủ sớm"', '"Ngủ sớm"', FALSE, 3),
  (@seed_profile1, @seed_smoking, '"Không hút"', '"Không hút"', FALSE, 5),
  (@seed_profile1, @seed_cleanliness, '3', '3', FALSE, 4),
  (@seed_profile1, @seed_noise_level, '4', '3', FALSE, 3),
  (@seed_profile1, @seed_guests, '"Thường xuyên"', '"Thường xuyên"', FALSE, 2),
  (@seed_profile1, @seed_pets, 'false', NULL, FALSE, 3);
INSERT INTO `favorite_posts` (`user_id`, `post_id`) VALUES
  (@seed_tenant1, @seed_r0post),
  (@seed_tenant1, @seed_r31post);
INSERT INTO `roommate_profiles` (`tenant_id`, `housing_status`, `current_room_tenant_id`, `external_context`, `available_from`, `budget_min`, `budget_max`, `preferred_location`, `preferred_area_code`, `preferred_gender`, `requirements_snapshot`, `active`) VALUES
  (@seed_tenant2, 'NO_ACCOMMODATION', NULL, NULL, @seed_today + INTERVAL 5 DAY, 1500000, 2000000, 'Diên Hồng, TP. Hồ Chí Minh', '27169', 'ANY', '{"sourceUserId":106738,"sourceAge":24}', TRUE);
SET @seed_profile2 = LAST_INSERT_ID();
INSERT INTO `profile_lifestyles` (`profile_id`, `criterion_id`, `self_value`, `preferred_value`, `is_mandatory`, `importance`) VALUES
  (@seed_profile2, @seed_sleep_schedule, '"Linh hoạt"', NULL, FALSE, 3),
  (@seed_profile2, @seed_smoking, '"Thường xuyên"', NULL, FALSE, 5),
  (@seed_profile2, @seed_cleanliness, '4', '4', FALSE, 4),
  (@seed_profile2, @seed_noise_level, '2', '2', FALSE, 3),
  (@seed_profile2, @seed_guests, '"Hiếm khi"', '"Hiếm khi"', FALSE, 2),
  (@seed_profile2, @seed_pets, 'false', NULL, FALSE, 3);
INSERT INTO `favorite_posts` (`user_id`, `post_id`) VALUES
  (@seed_tenant2, @seed_r5post);
INSERT INTO `room_search_profiles` (`tenant_id`, `details`) VALUES
  (@seed_tenant2, '{"title":"Phòng ở ghép quanh Diên Hồng","address":"Diên Hồng, TP. Hồ Chí Minh","areaLabel":"Hồ Chí Minh","provinceCode":"79","minArea":15,"maxArea":35,"minRent":3000000,"maxRent":4000000,"minCapacity":2,"amenities":[],"description":"Mình học ở Đại học Bách khoa, bạn cùng phòng học HUFLIT. Muốn ở trong hẻm trên đường Lý Thường Kiệt, đoạn giữa đường 3 Tháng 2 và Tô Hiến Thành. Tụi mình ăn ở trường nên không cần nấu ăn tại nhà."}');
INSERT INTO `roommate_profiles` (`tenant_id`, `housing_status`, `current_room_tenant_id`, `external_context`, `available_from`, `budget_min`, `budget_max`, `preferred_location`, `preferred_area_code`, `preferred_gender`, `requirements_snapshot`, `active`) VALUES
  (@seed_tenant3, 'NO_ACCOMMODATION', NULL, NULL, @seed_today + INTERVAL 7 DAY, 1200000, 2100000, 'Diên Hồng, TP. Hồ Chí Minh', '27169', 'ANY', '{"sourceUserId":101862,"sourceAge":21}', TRUE);
SET @seed_profile3 = LAST_INSERT_ID();
INSERT INTO `profile_lifestyles` (`profile_id`, `criterion_id`, `self_value`, `preferred_value`, `is_mandatory`, `importance`) VALUES
  (@seed_profile3, @seed_sleep_schedule, '"Ngủ muộn"', '"Ngủ muộn"', FALSE, 3),
  (@seed_profile3, @seed_smoking, '"Không hút"', '"Không hút"', FALSE, 5),
  (@seed_profile3, @seed_cleanliness, '2', '3', FALSE, 4),
  (@seed_profile3, @seed_noise_level, '5', '3', FALSE, 3),
  (@seed_profile3, @seed_guests, '"Thường xuyên"', '"Thường xuyên"', FALSE, 2),
  (@seed_profile3, @seed_pets, 'false', NULL, FALSE, 3);
INSERT INTO `favorite_posts` (`user_id`, `post_id`) VALUES
  (@seed_tenant3, @seed_r31post);
INSERT INTO `room_search_profiles` (`tenant_id`, `details`) VALUES
  (@seed_tenant3, '{"title":"Phòng ở ghép quanh Diên Hồng","address":"Diên Hồng, TP. Hồ Chí Minh","areaLabel":"Hồ Chí Minh","provinceCode":"79","minArea":15,"maxArea":35,"minRent":2400000,"maxRent":4200000,"minCapacity":2,"amenities":[],"description":"Hai đứa mình muốn ở gần đường Thành Thái. Mình tự nấu ăn nên thích phòng có bếp riêng, chỗ để xe, nhà vệ sinh trong phòng và có nắng buổi sáng."}');
INSERT INTO `roommate_profiles` (`tenant_id`, `housing_status`, `current_room_tenant_id`, `external_context`, `available_from`, `budget_min`, `budget_max`, `preferred_location`, `preferred_area_code`, `preferred_gender`, `requirements_snapshot`, `active`) VALUES
  (@seed_tenant4, 'NO_ACCOMMODATION', NULL, NULL, @seed_today + INTERVAL 6 DAY, 600000, 1800000, 'Tân Phú, TP. Hồ Chí Minh', '27031', 'ANY', '{"sourceUserId":100952,"sourceAge":24}', TRUE);
SET @seed_profile4 = LAST_INSERT_ID();
INSERT INTO `profile_lifestyles` (`profile_id`, `criterion_id`, `self_value`, `preferred_value`, `is_mandatory`, `importance`) VALUES
  (@seed_profile4, @seed_sleep_schedule, '"Ngủ muộn"', '"Ngủ muộn"', FALSE, 3),
  (@seed_profile4, @seed_smoking, '"Không hút"', '"Không hút"', TRUE, 5),
  (@seed_profile4, @seed_cleanliness, '3', '3', FALSE, 4),
  (@seed_profile4, @seed_noise_level, '2', '2', FALSE, 3),
  (@seed_profile4, @seed_guests, '"Thường xuyên"', '"Thường xuyên"', FALSE, 2),
  (@seed_profile4, @seed_pets, 'true', NULL, FALSE, 3);
INSERT INTO `favorite_posts` (`user_id`, `post_id`) VALUES
  (@seed_tenant4, @seed_r3post),
  (@seed_tenant4, @seed_r39post);
INSERT INTO `room_search_profiles` (`tenant_id`, `details`) VALUES
  (@seed_tenant4, '{"title":"Phòng ở ghép quanh Tân Phú","address":"Tân Phú, TP. Hồ Chí Minh","areaLabel":"Hồ Chí Minh","provinceCode":"79","minArea":15,"maxArea":35,"minRent":1200000,"maxRent":3600000,"minCapacity":2,"amenities":[],"description":"Hai vợ chồng mình làm gần AEON Mall Tân Phú, muốn đi bộ từ nhà đến chỗ làm. Ưu tiên khu yên tĩnh đối diện Celadon, có thang máy và chỗ để xe."}');
INSERT INTO `room_saved_searches` (`tenant_id`, `details`) VALUES
  (@seed_tenant4, '{"q":"Tân Phú","provinceCode":"79","maxRent":3600000,"minArea":15,"amenities":""}');
INSERT INTO `roommate_profiles` (`tenant_id`, `housing_status`, `current_room_tenant_id`, `external_context`, `available_from`, `budget_min`, `budget_max`, `preferred_location`, `preferred_area_code`, `preferred_gender`, `requirements_snapshot`, `active`) VALUES
  (@seed_tenant5, 'NO_ACCOMMODATION', NULL, NULL, @seed_today + INTERVAL 8 DAY, 800000, 1700000, 'Tân Phú, TP. Hồ Chí Minh', '27031', 'FEMALE', '{"sourceUserId":103535,"sourceAge":25}', TRUE);
SET @seed_profile5 = LAST_INSERT_ID();
INSERT INTO `profile_lifestyles` (`profile_id`, `criterion_id`, `self_value`, `preferred_value`, `is_mandatory`, `importance`) VALUES
  (@seed_profile5, @seed_sleep_schedule, '"Ngủ muộn"', '"Ngủ muộn"', FALSE, 3),
  (@seed_profile5, @seed_smoking, '"Không hút"', '"Không hút"', FALSE, 5),
  (@seed_profile5, @seed_cleanliness, '2', '3', FALSE, 4),
  (@seed_profile5, @seed_noise_level, '4', '3', FALSE, 3),
  (@seed_profile5, @seed_guests, '"Thường xuyên"', '"Thường xuyên"', FALSE, 2),
  (@seed_profile5, @seed_pets, 'false', NULL, FALSE, 3);
INSERT INTO `favorite_posts` (`user_id`, `post_id`) VALUES
  (@seed_tenant5, @seed_r39post);
INSERT INTO `room_search_profiles` (`tenant_id`, `details`) VALUES
  (@seed_tenant5, '{"title":"Phòng ở ghép quanh Tân Phú","address":"Tân Phú, TP. Hồ Chí Minh","areaLabel":"Hồ Chí Minh","provinceCode":"79","minArea":15,"maxArea":35,"minRent":1600000,"maxRent":3400000,"minCapacity":2,"amenities":[],"description":"Mình làm việc trên đường Tân Hương, cần một góc đặt bàn cạnh cửa kính. Thích ban công đón nắng buổi sáng, có chỗ để xe và Wi-Fi để làm việc tại nhà."}');
INSERT INTO `roommate_profiles` (`tenant_id`, `housing_status`, `current_room_tenant_id`, `external_context`, `available_from`, `budget_min`, `budget_max`, `preferred_location`, `preferred_area_code`, `preferred_gender`, `requirements_snapshot`, `active`) VALUES
  (@seed_tenant6, 'NO_ACCOMMODATION', NULL, NULL, @seed_today + INTERVAL 10 DAY, 600000, 1400000, 'Tân Phú, TP. Hồ Chí Minh', '27031', 'ANY', '{"sourceUserId":100878,"sourceAge":21}', TRUE);
SET @seed_profile6 = LAST_INSERT_ID();
INSERT INTO `profile_lifestyles` (`profile_id`, `criterion_id`, `self_value`, `preferred_value`, `is_mandatory`, `importance`) VALUES
  (@seed_profile6, @seed_sleep_schedule, '"Linh hoạt"', NULL, FALSE, 3),
  (@seed_profile6, @seed_smoking, '"Không hút"', '"Không hút"', FALSE, 5),
  (@seed_profile6, @seed_cleanliness, '3', '3', FALSE, 4),
  (@seed_profile6, @seed_noise_level, '2', '2', FALSE, 3),
  (@seed_profile6, @seed_guests, '"Thường xuyên"', '"Thường xuyên"', FALSE, 2),
  (@seed_profile6, @seed_pets, 'false', 'false', FALSE, 3);
INSERT INTO `favorite_posts` (`user_id`, `post_id`) VALUES
  (@seed_tenant6, @seed_r3post),
  (@seed_tenant6, @seed_r39post);
INSERT INTO `room_search_profiles` (`tenant_id`, `details`) VALUES
  (@seed_tenant6, '{"title":"Phòng ở ghép quanh Tân Phú","address":"Tân Phú, TP. Hồ Chí Minh","areaLabel":"Hồ Chí Minh","provinceCode":"79","minArea":15,"maxArea":35,"minRent":1200000,"maxRent":2800000,"minCapacity":2,"amenities":[],"description":"Hai bạn sinh viên tìm chỗ ở quanh Đầm Sen. Muốn phòng có gác lửng, được nấu ăn và tự do giờ giấc. Ưu tiên hẻm rộng, dễ đi chợ."}');
INSERT INTO `room_saved_searches` (`tenant_id`, `details`) VALUES
  (@seed_tenant6, '{"q":"Tân Phú","provinceCode":"79","maxRent":2800000,"minArea":15,"amenities":""}');
INSERT INTO `roommate_profiles` (`tenant_id`, `housing_status`, `current_room_tenant_id`, `external_context`, `available_from`, `budget_min`, `budget_max`, `preferred_location`, `preferred_area_code`, `preferred_gender`, `requirements_snapshot`, `active`) VALUES
  (@seed_tenant7, 'EXTERNAL', NULL, 'Đang thuê ngoài Trọday tại Bình Thạnh, TP. Hồ Chí Minh. Có thể bàn giao thêm một chìa khóa nếu hai bên thống nhất chi phí và nội quy.', @seed_today + INTERVAL 9 DAY, 1500000, 2000000, 'Bình Thạnh, TP. Hồ Chí Minh', '26929', 'MALE', '{"sourceUserId":105030,"sourceAge":18}', TRUE);
SET @seed_profile7 = LAST_INSERT_ID();
INSERT INTO `profile_lifestyles` (`profile_id`, `criterion_id`, `self_value`, `preferred_value`, `is_mandatory`, `importance`) VALUES
  (@seed_profile7, @seed_sleep_schedule, '"Linh hoạt"', NULL, FALSE, 3),
  (@seed_profile7, @seed_smoking, '"Thường xuyên"', NULL, FALSE, 5),
  (@seed_profile7, @seed_cleanliness, '5', '5', FALSE, 4),
  (@seed_profile7, @seed_noise_level, '2', '2', FALSE, 3),
  (@seed_profile7, @seed_guests, '"Thường xuyên"', '"Thường xuyên"', FALSE, 2),
  (@seed_profile7, @seed_pets, 'false', NULL, FALSE, 3);
INSERT INTO `favorite_posts` (`user_id`, `post_id`) VALUES
  (@seed_tenant7, @seed_r34post);
INSERT INTO `roommate_profiles` (`tenant_id`, `housing_status`, `current_room_tenant_id`, `external_context`, `available_from`, `budget_min`, `budget_max`, `preferred_location`, `preferred_area_code`, `preferred_gender`, `requirements_snapshot`, `active`) VALUES
  (@seed_tenant8, 'NO_ACCOMMODATION', NULL, NULL, @seed_today + INTERVAL 11 DAY, 1100000, 2300000, 'Bình Thạnh, TP. Hồ Chí Minh', '26929', 'MALE', '{"sourceUserId":100646,"sourceAge":28}', TRUE);
SET @seed_profile8 = LAST_INSERT_ID();
INSERT INTO `profile_lifestyles` (`profile_id`, `criterion_id`, `self_value`, `preferred_value`, `is_mandatory`, `importance`) VALUES
  (@seed_profile8, @seed_sleep_schedule, '"Ngủ muộn"', '"Ngủ muộn"', FALSE, 3),
  (@seed_profile8, @seed_smoking, '"Không hút"', '"Không hút"', TRUE, 5),
  (@seed_profile8, @seed_cleanliness, '4', '4', FALSE, 4),
  (@seed_profile8, @seed_noise_level, '3', '3', FALSE, 3),
  (@seed_profile8, @seed_guests, '"Thường xuyên"', '"Thường xuyên"', FALSE, 2),
  (@seed_profile8, @seed_pets, 'false', NULL, FALSE, 3);
INSERT INTO `favorite_posts` (`user_id`, `post_id`) VALUES
  (@seed_tenant8, @seed_r9post);
INSERT INTO `room_search_profiles` (`tenant_id`, `details`) VALUES
  (@seed_tenant8, '{"title":"Phòng ở ghép quanh Bình Thạnh","address":"Bình Thạnh, TP. Hồ Chí Minh","areaLabel":"Hồ Chí Minh","provinceCode":"79","minArea":15,"maxArea":35,"minRent":2200000,"maxRent":4600000,"minCapacity":2,"amenities":[],"description":"Mình học Ngoại thương, bạn cùng phòng học Giao thông Vận tải. Muốn ở gần ngã tư Hàng Xanh, thuận đường đến trường, ưu tiên hẻm yên tĩnh ở Bùi Đình Túy và giờ giấc tự do."}');
INSERT INTO `roommate_profiles` (`tenant_id`, `housing_status`, `current_room_tenant_id`, `external_context`, `available_from`, `budget_min`, `budget_max`, `preferred_location`, `preferred_area_code`, `preferred_gender`, `requirements_snapshot`, `active`) VALUES
  (@seed_tenant9, 'NO_ACCOMMODATION', NULL, NULL, @seed_today + INTERVAL 13 DAY, 1600000, 2300000, 'Bình Thạnh, TP. Hồ Chí Minh', '26929', 'FEMALE', '{"sourceUserId":107265,"sourceAge":24}', TRUE);
SET @seed_profile9 = LAST_INSERT_ID();
INSERT INTO `profile_lifestyles` (`profile_id`, `criterion_id`, `self_value`, `preferred_value`, `is_mandatory`, `importance`) VALUES
  (@seed_profile9, @seed_sleep_schedule, '"Ngủ muộn"', '"Ngủ muộn"', FALSE, 3),
  (@seed_profile9, @seed_smoking, '"Không hút"', '"Không hút"', FALSE, 5),
  (@seed_profile9, @seed_cleanliness, '4', '4', FALSE, 4),
  (@seed_profile9, @seed_noise_level, '2', '2', FALSE, 3),
  (@seed_profile9, @seed_guests, '"Hiếm khi"', '"Hiếm khi"', FALSE, 2),
  (@seed_profile9, @seed_pets, 'false', 'false', FALSE, 3);
INSERT INTO `favorite_posts` (`user_id`, `post_id`) VALUES
  (@seed_tenant9, @seed_r2post),
  (@seed_tenant9, @seed_r34post);
INSERT INTO `room_search_profiles` (`tenant_id`, `details`) VALUES
  (@seed_tenant9, '{"title":"Phòng ở ghép quanh Bình Thạnh","address":"Bình Thạnh, TP. Hồ Chí Minh","areaLabel":"Hồ Chí Minh","provinceCode":"79","minArea":15,"maxArea":35,"minRent":3200000,"maxRent":4600000,"minCapacity":2,"amenities":[],"description":"Mình thường kết thúc ca muộn nên cần ra vào tự do. Muốn ở gần Hàng Xanh hoặc chợ Long Vân Tự, trong hẻm ô tô vào được, có chỗ để xe và máy giặt."}');
INSERT INTO `room_saved_searches` (`tenant_id`, `details`) VALUES
  (@seed_tenant9, '{"q":"Bình Thạnh","provinceCode":"79","maxRent":4600000,"minArea":15,"amenities":""}');
INSERT INTO `roommate_profiles` (`tenant_id`, `housing_status`, `current_room_tenant_id`, `external_context`, `available_from`, `budget_min`, `budget_max`, `preferred_location`, `preferred_area_code`, `preferred_gender`, `requirements_snapshot`, `active`) VALUES
  (@seed_tenant10, 'NO_ACCOMMODATION', NULL, NULL, @seed_today + INTERVAL 12 DAY, 1400000, 2400000, 'Tân Mỹ, TP. Hồ Chí Minh', '27487', 'MALE', '{"sourceUserId":107454,"sourceAge":27}', TRUE);
SET @seed_profile10 = LAST_INSERT_ID();
INSERT INTO `profile_lifestyles` (`profile_id`, `criterion_id`, `self_value`, `preferred_value`, `is_mandatory`, `importance`) VALUES
  (@seed_profile10, @seed_sleep_schedule, '"Linh hoạt"', NULL, FALSE, 3),
  (@seed_profile10, @seed_smoking, '"Thỉnh thoảng"', NULL, FALSE, 5),
  (@seed_profile10, @seed_cleanliness, '3', '3', FALSE, 4),
  (@seed_profile10, @seed_noise_level, '2', '2', FALSE, 3),
  (@seed_profile10, @seed_guests, '"Thỉnh thoảng"', '"Thỉnh thoảng"', FALSE, 2),
  (@seed_profile10, @seed_pets, 'false', NULL, FALSE, 3);
INSERT INTO `favorite_posts` (`user_id`, `post_id`) VALUES
  (@seed_tenant10, @seed_r1post),
  (@seed_tenant10, @seed_r33post);
INSERT INTO `room_search_profiles` (`tenant_id`, `details`) VALUES
  (@seed_tenant10, '{"title":"Phòng ở ghép quanh Tân Mỹ","address":"Tân Mỹ, TP. Hồ Chí Minh","areaLabel":"Hồ Chí Minh","provinceCode":"79","minArea":15,"maxArea":35,"minRent":2800000,"maxRent":4800000,"minCapacity":2,"amenities":[],"description":"Mình muốn thuê phòng trong chung cư khu Nguyễn Lương Bằng, ưu tiên Era Town Đức Khải. Thích khuôn viên nhiều cây xanh để chạy bộ, có bếp và tủ lạnh để tự nấu ăn."}');
INSERT INTO `roommate_profiles` (`tenant_id`, `housing_status`, `current_room_tenant_id`, `external_context`, `available_from`, `budget_min`, `budget_max`, `preferred_location`, `preferred_area_code`, `preferred_gender`, `requirements_snapshot`, `active`) VALUES
  (@seed_tenant11, 'NO_ACCOMMODATION', NULL, NULL, @seed_today + INTERVAL 14 DAY, 1300000, 2200000, 'Tân Mỹ, TP. Hồ Chí Minh', '27487', 'ANY', '{"sourceUserId":108200,"sourceAge":18}', TRUE);
SET @seed_profile11 = LAST_INSERT_ID();
INSERT INTO `profile_lifestyles` (`profile_id`, `criterion_id`, `self_value`, `preferred_value`, `is_mandatory`, `importance`) VALUES
  (@seed_profile11, @seed_sleep_schedule, '"Linh hoạt"', NULL, FALSE, 3),
  (@seed_profile11, @seed_smoking, '"Thường xuyên"', NULL, FALSE, 5),
  (@seed_profile11, @seed_cleanliness, '4', '4', FALSE, 4),
  (@seed_profile11, @seed_noise_level, '3', '3', FALSE, 3),
  (@seed_profile11, @seed_guests, '"Hiếm khi"', '"Hiếm khi"', FALSE, 2),
  (@seed_profile11, @seed_pets, 'false', NULL, FALSE, 3);
INSERT INTO `favorite_posts` (`user_id`, `post_id`) VALUES
  (@seed_tenant11, @seed_r33post);
INSERT INTO `room_search_profiles` (`tenant_id`, `details`) VALUES
  (@seed_tenant11, '{"title":"Phòng ở ghép quanh Tân Mỹ","address":"Tân Mỹ, TP. Hồ Chí Minh","areaLabel":"Hồ Chí Minh","provinceCode":"79","minArea":15,"maxArea":35,"minRent":2600000,"maxRent":4400000,"minCapacity":2,"amenities":[],"description":"Mình cần phòng trên đường Huỳnh Tấn Phát, phường Phú Mỹ, Quận 7. Mong có khu bếp và cửa sổ, chỗ để xe. Mình muốn hỏi trước chủ nhà xem có cho nuôi thú cưng không."}');
INSERT INTO `roommate_profiles` (`tenant_id`, `housing_status`, `current_room_tenant_id`, `external_context`, `available_from`, `budget_min`, `budget_max`, `preferred_location`, `preferred_area_code`, `preferred_gender`, `requirements_snapshot`, `active`) VALUES
  (@seed_tenant12, 'EXTERNAL', NULL, 'Đang thuê ngoài Trọday tại Tân Mỹ, TP. Hồ Chí Minh. Có thể bàn giao thêm một chìa khóa nếu hai bên thống nhất chi phí và nội quy.', @seed_today + INTERVAL 16 DAY, 1300000, 2100000, 'Tân Mỹ, TP. Hồ Chí Minh', '27487', 'MALE', '{"sourceUserId":100398,"sourceAge":19}', TRUE);
SET @seed_profile12 = LAST_INSERT_ID();
INSERT INTO `profile_lifestyles` (`profile_id`, `criterion_id`, `self_value`, `preferred_value`, `is_mandatory`, `importance`) VALUES
  (@seed_profile12, @seed_sleep_schedule, '"Ngủ muộn"', '"Ngủ muộn"', FALSE, 3),
  (@seed_profile12, @seed_smoking, '"Không hút"', '"Không hút"', FALSE, 5),
  (@seed_profile12, @seed_cleanliness, '3', '3', FALSE, 4),
  (@seed_profile12, @seed_noise_level, '2', '2', FALSE, 3),
  (@seed_profile12, @seed_guests, '"Thỉnh thoảng"', '"Thỉnh thoảng"', FALSE, 2),
  (@seed_profile12, @seed_pets, 'false', NULL, FALSE, 3);
INSERT INTO `favorite_posts` (`user_id`, `post_id`) VALUES
  (@seed_tenant12, @seed_r1post),
  (@seed_tenant12, @seed_r33post);
INSERT INTO `roommate_profiles` (`tenant_id`, `housing_status`, `current_room_tenant_id`, `external_context`, `available_from`, `budget_min`, `budget_max`, `preferred_location`, `preferred_area_code`, `preferred_gender`, `requirements_snapshot`, `active`) VALUES
  (@seed_tenant13, 'IN_SYSTEM', @seed_member17, NULL, @seed_today + INTERVAL 15 DAY, 1400000, 2400000, 'Tương Mai, Hà Nội', '00322', 'ANY', '{"sourceUserId":104319,"sourceAge":25}', TRUE);
SET @seed_profile13 = LAST_INSERT_ID();
INSERT INTO `profile_lifestyles` (`profile_id`, `criterion_id`, `self_value`, `preferred_value`, `is_mandatory`, `importance`) VALUES
  (@seed_profile13, @seed_sleep_schedule, '"Ngủ muộn"', '"Ngủ muộn"', FALSE, 3),
  (@seed_profile13, @seed_smoking, '"Không hút"', '"Không hút"', FALSE, 5),
  (@seed_profile13, @seed_cleanliness, '5', '5', FALSE, 4),
  (@seed_profile13, @seed_noise_level, '2', '2', FALSE, 3),
  (@seed_profile13, @seed_guests, '"Hiếm khi"', '"Hiếm khi"', FALSE, 2),
  (@seed_profile13, @seed_pets, 'true', NULL, FALSE, 3);
INSERT INTO `favorite_posts` (`user_id`, `post_id`) VALUES
  (@seed_tenant13, @seed_r16post),
  (@seed_tenant13, @seed_r44post);
INSERT INTO `roommate_profiles` (`tenant_id`, `housing_status`, `current_room_tenant_id`, `external_context`, `available_from`, `budget_min`, `budget_max`, `preferred_location`, `preferred_area_code`, `preferred_gender`, `requirements_snapshot`, `active`) VALUES
  (@seed_tenant14, 'NO_ACCOMMODATION', NULL, NULL, @seed_today + INTERVAL 17 DAY, 600000, 1400000, 'Tương Mai, Hà Nội', '00322', 'MALE', '{"sourceUserId":104688,"sourceAge":23}', TRUE);
SET @seed_profile14 = LAST_INSERT_ID();
INSERT INTO `profile_lifestyles` (`profile_id`, `criterion_id`, `self_value`, `preferred_value`, `is_mandatory`, `importance`) VALUES
  (@seed_profile14, @seed_sleep_schedule, '"Ngủ sớm"', '"Ngủ sớm"', FALSE, 3),
  (@seed_profile14, @seed_smoking, '"Thỉnh thoảng"', NULL, FALSE, 5),
  (@seed_profile14, @seed_cleanliness, '4', '4', FALSE, 4),
  (@seed_profile14, @seed_noise_level, '3', '3', FALSE, 3),
  (@seed_profile14, @seed_guests, '"Thỉnh thoảng"', '"Thỉnh thoảng"', FALSE, 2),
  (@seed_profile14, @seed_pets, 'false', NULL, FALSE, 3);
INSERT INTO `favorite_posts` (`user_id`, `post_id`) VALUES
  (@seed_tenant14, @seed_r16post),
  (@seed_tenant14, @seed_r44post);
INSERT INTO `room_search_profiles` (`tenant_id`, `details`) VALUES
  (@seed_tenant14, '{"title":"Phòng ở ghép quanh Tương Mai","address":"Tương Mai, Hà Nội","areaLabel":"Hà Nội","provinceCode":"01","minArea":15,"maxArea":35,"minRent":1200000,"maxRent":2800000,"minCapacity":2,"amenities":[],"description":"Mình cần phòng cho nữ, đi học thuận tiện tới Bách khoa và Kinh tế Quốc dân. Thích ở gần hồ Đền Lừ, có cửa sổ và không chung chủ để chủ động giờ về."}');
INSERT INTO `roommate_profiles` (`tenant_id`, `housing_status`, `current_room_tenant_id`, `external_context`, `available_from`, `budget_min`, `budget_max`, `preferred_location`, `preferred_area_code`, `preferred_gender`, `requirements_snapshot`, `active`) VALUES
  (@seed_tenant15, 'NO_ACCOMMODATION', NULL, NULL, @seed_today + INTERVAL 19 DAY, 1500000, 2200000, 'Tương Mai, Hà Nội', '00322', 'MALE', '{"sourceUserId":102747,"sourceAge":29}', TRUE);
SET @seed_profile15 = LAST_INSERT_ID();
INSERT INTO `profile_lifestyles` (`profile_id`, `criterion_id`, `self_value`, `preferred_value`, `is_mandatory`, `importance`) VALUES
  (@seed_profile15, @seed_sleep_schedule, '"Ngủ muộn"', '"Ngủ muộn"', FALSE, 3),
  (@seed_profile15, @seed_smoking, '"Thỉnh thoảng"', NULL, FALSE, 5),
  (@seed_profile15, @seed_cleanliness, '3', '3', FALSE, 4),
  (@seed_profile15, @seed_noise_level, '3', '3', FALSE, 3),
  (@seed_profile15, @seed_guests, '"Hiếm khi"', '"Hiếm khi"', FALSE, 2),
  (@seed_profile15, @seed_pets, 'true', NULL, FALSE, 3);
INSERT INTO `favorite_posts` (`user_id`, `post_id`) VALUES
  (@seed_tenant15, @seed_r17post),
  (@seed_tenant15, @seed_r16post);
INSERT INTO `room_search_profiles` (`tenant_id`, `details`) VALUES
  (@seed_tenant15, '{"title":"Phòng ở ghép quanh Tương Mai","address":"Tương Mai, Hà Nội","areaLabel":"Hà Nội","provinceCode":"01","minArea":15,"maxArea":35,"minRent":3000000,"maxRent":4400000,"minCapacity":2,"amenities":[],"description":"Mình hay trực ở Bệnh viện Thanh Nhàn, muốn tìm phòng gần ngõ Quỳnh, đi bộ ra chợ được. Ưu tiên có gác để đồ, máy giặt và nước nóng."}');
INSERT INTO `roommate_profiles` (`tenant_id`, `housing_status`, `current_room_tenant_id`, `external_context`, `available_from`, `budget_min`, `budget_max`, `preferred_location`, `preferred_area_code`, `preferred_gender`, `requirements_snapshot`, `active`) VALUES
  (@seed_tenant16, 'NO_ACCOMMODATION', NULL, NULL, @seed_today + INTERVAL 4 DAY, 1900000, 2500000, 'Hai Bà Trưng, Hà Nội', '00256', 'ANY', '{"sourceUserId":109177,"sourceAge":20}', TRUE);
SET @seed_profile16 = LAST_INSERT_ID();
INSERT INTO `profile_lifestyles` (`profile_id`, `criterion_id`, `self_value`, `preferred_value`, `is_mandatory`, `importance`) VALUES
  (@seed_profile16, @seed_sleep_schedule, '"Ngủ muộn"', '"Ngủ muộn"', FALSE, 3),
  (@seed_profile16, @seed_smoking, '"Không hút"', '"Không hút"', TRUE, 5),
  (@seed_profile16, @seed_cleanliness, '3', '3', FALSE, 4),
  (@seed_profile16, @seed_noise_level, '3', '3', FALSE, 3),
  (@seed_profile16, @seed_guests, '"Hiếm khi"', '"Hiếm khi"', FALSE, 2),
  (@seed_profile16, @seed_pets, 'false', NULL, FALSE, 3);
INSERT INTO `favorite_posts` (`user_id`, `post_id`) VALUES
  (@seed_tenant16, @seed_r40post);
INSERT INTO `room_search_profiles` (`tenant_id`, `details`) VALUES
  (@seed_tenant16, '{"title":"Phòng ở ghép quanh Hai Bà Trưng","address":"Hai Bà Trưng, Hà Nội","areaLabel":"Hà Nội","provinceCode":"01","minArea":15,"maxArea":35,"minRent":3800000,"maxRent":5000000,"minCapacity":2,"amenities":[],"description":"Vợ chồng mình có con nhỏ, cần chỗ ở ổn định gần Đại học Bách khoa Hà Nội. Mong chủ nhà nhận gia đình có trẻ nhỏ, không ở chung chủ và có gác xép."}');
INSERT INTO `room_saved_searches` (`tenant_id`, `details`) VALUES
  (@seed_tenant16, '{"q":"Hai Bà Trưng","provinceCode":"01","maxRent":5000000,"minArea":15,"amenities":""}');
INSERT INTO `roommate_profiles` (`tenant_id`, `housing_status`, `current_room_tenant_id`, `external_context`, `available_from`, `budget_min`, `budget_max`, `preferred_location`, `preferred_area_code`, `preferred_gender`, `requirements_snapshot`, `active`) VALUES
  (@seed_tenant17, 'NO_ACCOMMODATION', NULL, NULL, @seed_today + INTERVAL 6 DAY, 1900000, 2600000, 'Hai Bà Trưng, Hà Nội', '00256', 'ANY', '{"sourceUserId":106616,"sourceAge":18}', TRUE);
SET @seed_profile17 = LAST_INSERT_ID();
INSERT INTO `profile_lifestyles` (`profile_id`, `criterion_id`, `self_value`, `preferred_value`, `is_mandatory`, `importance`) VALUES
  (@seed_profile17, @seed_sleep_schedule, '"Ngủ sớm"', '"Ngủ sớm"', FALSE, 3),
  (@seed_profile17, @seed_smoking, '"Không hút"', '"Không hút"', FALSE, 5),
  (@seed_profile17, @seed_cleanliness, '2', '3', FALSE, 4),
  (@seed_profile17, @seed_noise_level, '4', '3', FALSE, 3),
  (@seed_profile17, @seed_guests, '"Thường xuyên"', '"Thường xuyên"', FALSE, 2),
  (@seed_profile17, @seed_pets, 'true', NULL, FALSE, 3);
INSERT INTO `favorite_posts` (`user_id`, `post_id`) VALUES
  (@seed_tenant17, @seed_r46post);
INSERT INTO `room_search_profiles` (`tenant_id`, `details`) VALUES
  (@seed_tenant17, '{"title":"Phòng ở ghép quanh Hai Bà Trưng","address":"Hai Bà Trưng, Hà Nội","areaLabel":"Hà Nội","provinceCode":"01","minArea":15,"maxArea":35,"minRent":3800000,"maxRent":5200000,"minCapacity":2,"amenities":[],"description":"Mình muốn thuê studio khép kín trong ngõ Trần Khát Chân. Ưu tiên sinh hoạt độc lập, không chung chủ, có máy giặt và thang máy để tiện chuyển đồ."}');
INSERT INTO `roommate_profiles` (`tenant_id`, `housing_status`, `current_room_tenant_id`, `external_context`, `available_from`, `budget_min`, `budget_max`, `preferred_location`, `preferred_area_code`, `preferred_gender`, `requirements_snapshot`, `active`) VALUES
  (@seed_tenant18, 'NO_ACCOMMODATION', NULL, NULL, @seed_today + INTERVAL 8 DAY, 600000, 2300000, 'Hai Bà Trưng, Hà Nội', '00256', 'FEMALE', '{"sourceUserId":100647,"sourceAge":32}', TRUE);
SET @seed_profile18 = LAST_INSERT_ID();
INSERT INTO `profile_lifestyles` (`profile_id`, `criterion_id`, `self_value`, `preferred_value`, `is_mandatory`, `importance`) VALUES
  (@seed_profile18, @seed_sleep_schedule, '"Ngủ muộn"', '"Ngủ muộn"', FALSE, 3),
  (@seed_profile18, @seed_smoking, '"Thỉnh thoảng"', NULL, FALSE, 5),
  (@seed_profile18, @seed_cleanliness, '5', '5', FALSE, 4),
  (@seed_profile18, @seed_noise_level, '1', '1', FALSE, 3),
  (@seed_profile18, @seed_guests, '"Hiếm khi"', '"Hiếm khi"', FALSE, 2),
  (@seed_profile18, @seed_pets, 'false', NULL, FALSE, 3);
INSERT INTO `favorite_posts` (`user_id`, `post_id`) VALUES
  (@seed_tenant18, @seed_r43post);
INSERT INTO `room_search_profiles` (`tenant_id`, `details`) VALUES
  (@seed_tenant18, '{"title":"Phòng ở ghép quanh Hai Bà Trưng","address":"Hai Bà Trưng, Hà Nội","areaLabel":"Hà Nội","provinceCode":"01","minArea":15,"maxArea":35,"minRent":1200000,"maxRent":4600000,"minCapacity":2,"amenities":[],"description":"Mình đi học quanh cụm trường Bách khoa, Kinh tế Quốc dân và Xây dựng. Muốn ở phố Trần Nhân Tông, có tầm nhìn ra thành phố, máy lạnh và tủ lạnh riêng."}');
INSERT INTO `roommate_profiles` (`tenant_id`, `housing_status`, `current_room_tenant_id`, `external_context`, `available_from`, `budget_min`, `budget_max`, `preferred_location`, `preferred_area_code`, `preferred_gender`, `requirements_snapshot`, `active`) VALUES
  (@seed_tenant19, 'NO_ACCOMMODATION', NULL, NULL, @seed_today + INTERVAL 7 DAY, 800000, 1600000, 'Cầu Giấy, Hà Nội', '00166', 'NON_BINARY', '{"sourceUserId":104637,"sourceAge":22}', TRUE);
SET @seed_profile19 = LAST_INSERT_ID();
INSERT INTO `profile_lifestyles` (`profile_id`, `criterion_id`, `self_value`, `preferred_value`, `is_mandatory`, `importance`) VALUES
  (@seed_profile19, @seed_sleep_schedule, '"Ngủ muộn"', '"Ngủ muộn"', FALSE, 3),
  (@seed_profile19, @seed_smoking, '"Không hút"', '"Không hút"', FALSE, 5),
  (@seed_profile19, @seed_cleanliness, '4', '4', FALSE, 4),
  (@seed_profile19, @seed_noise_level, '3', '3', FALSE, 3),
  (@seed_profile19, @seed_guests, '"Thường xuyên"', '"Thường xuyên"', FALSE, 2),
  (@seed_profile19, @seed_pets, 'false', NULL, FALSE, 3);
INSERT INTO `favorite_posts` (`user_id`, `post_id`) VALUES
  (@seed_tenant19, @seed_r42post);
INSERT INTO `room_search_profiles` (`tenant_id`, `details`) VALUES
  (@seed_tenant19, '{"title":"Phòng ở ghép quanh Cầu Diễn","address":"Cầu Diễn, Hà Nội","areaLabel":"Hà Nội","provinceCode":"01","minArea":15,"maxArea":35,"minRent":1600000,"maxRent":3200000,"minCapacity":2,"amenities":[],"description":"Mình đi làm bằng tàu điện trên cao mỗi ngày. Muốn từ nhà đi bộ ra ga Cầu Diễn và bến xe buýt trong vài phút, gần chợ, có gác xép để cất đồ."}');
INSERT INTO `room_saved_searches` (`tenant_id`, `details`) VALUES
  (@seed_tenant19, '{"q":"Cầu Diễn","provinceCode":"01","maxRent":3200000,"minArea":15,"amenities":""}');
INSERT INTO `roommate_profiles` (`tenant_id`, `housing_status`, `current_room_tenant_id`, `external_context`, `available_from`, `budget_min`, `budget_max`, `preferred_location`, `preferred_area_code`, `preferred_gender`, `requirements_snapshot`, `active`) VALUES
  (@seed_tenant20, 'NO_ACCOMMODATION', NULL, NULL, @seed_today + INTERVAL 9 DAY, 1100000, 1800000, 'Cầu Giấy, Hà Nội', '00166', 'ANY', '{"sourceUserId":101188,"sourceAge":20}', TRUE);
SET @seed_profile20 = LAST_INSERT_ID();
INSERT INTO `profile_lifestyles` (`profile_id`, `criterion_id`, `self_value`, `preferred_value`, `is_mandatory`, `importance`) VALUES
  (@seed_profile20, @seed_sleep_schedule, '"Linh hoạt"', NULL, FALSE, 3),
  (@seed_profile20, @seed_smoking, '"Thỉnh thoảng"', NULL, FALSE, 5),
  (@seed_profile20, @seed_cleanliness, '3', '3', FALSE, 4),
  (@seed_profile20, @seed_noise_level, '3', '3', FALSE, 3),
  (@seed_profile20, @seed_guests, '"Thường xuyên"', '"Thường xuyên"', FALSE, 2),
  (@seed_profile20, @seed_pets, 'false', NULL, FALSE, 3);
INSERT INTO `favorite_posts` (`user_id`, `post_id`) VALUES
  (@seed_tenant20, @seed_r11post);
INSERT INTO `room_search_profiles` (`tenant_id`, `details`) VALUES
  (@seed_tenant20, '{"title":"Phòng ở ghép quanh Cầu Diễn","address":"Cầu Diễn, Hà Nội","areaLabel":"Hà Nội","provinceCode":"01","minArea":15,"maxArea":36.0,"minRent":2200000,"maxRent":3600000,"minCapacity":2,"amenities":[],"description":"Mình cần phòng khép kín rộng cho nhóm sinh viên Đại học Công nghiệp và Đại học Đông Á ở Xuân Phương. Muốn ở gần ga Nhổn, có máy giặt, ưu tiên thuê lâu dài từ một năm trở lên."}');
INSERT INTO `roommate_profiles` (`tenant_id`, `housing_status`, `current_room_tenant_id`, `external_context`, `available_from`, `budget_min`, `budget_max`, `preferred_location`, `preferred_area_code`, `preferred_gender`, `requirements_snapshot`, `active`) VALUES
  (@seed_tenant21, 'NO_ACCOMMODATION', NULL, NULL, @seed_today + INTERVAL 11 DAY, 1500000, 2300000, 'Cầu Giấy, Hà Nội', '00166', 'MALE', '{"sourceUserId":105011,"sourceAge":22}', TRUE);
SET @seed_profile21 = LAST_INSERT_ID();
INSERT INTO `profile_lifestyles` (`profile_id`, `criterion_id`, `self_value`, `preferred_value`, `is_mandatory`, `importance`) VALUES
  (@seed_profile21, @seed_sleep_schedule, '"Ngủ sớm"', '"Ngủ sớm"', FALSE, 3),
  (@seed_profile21, @seed_smoking, '"Không hút"', '"Không hút"', FALSE, 5),
  (@seed_profile21, @seed_cleanliness, '1', '3', FALSE, 4),
  (@seed_profile21, @seed_noise_level, '4', '3', FALSE, 3),
  (@seed_profile21, @seed_guests, '"Thỉnh thoảng"', '"Thỉnh thoảng"', FALSE, 2),
  (@seed_profile21, @seed_pets, 'false', NULL, FALSE, 3);
INSERT INTO `favorite_posts` (`user_id`, `post_id`) VALUES
  (@seed_tenant21, @seed_r47post);
INSERT INTO `room_search_profiles` (`tenant_id`, `details`) VALUES
  (@seed_tenant21, '{"title":"Phòng ở ghép quanh Cầu Diễn","address":"Cầu Diễn, Hà Nội","areaLabel":"Hà Nội","provinceCode":"01","minArea":15,"maxArea":35,"minRent":3000000,"maxRent":4600000,"minCapacity":2,"amenities":[],"description":"Mình làm việc ở khu Trần Cung, muốn thuê studio nhiều ánh sáng tự nhiên, có cửa sổ lớn và không chung chủ. Mình không nuôi thú cưng và đi xe buýt."}');
INSERT INTO `roommate_profiles` (`tenant_id`, `housing_status`, `current_room_tenant_id`, `external_context`, `available_from`, `budget_min`, `budget_max`, `preferred_location`, `preferred_area_code`, `preferred_gender`, `requirements_snapshot`, `active`) VALUES
  (@seed_tenant22, 'EXTERNAL', NULL, 'Đang thuê ngoài Trọday tại Tây Hồ, Hà Nội. Có thể bàn giao thêm một chìa khóa nếu hai bên thống nhất chi phí và nội quy.', @seed_today + INTERVAL 10 DAY, 900000, 2400000, 'Tây Hồ, Hà Nội', '00103', 'NON_BINARY', '{"sourceUserId":105642,"sourceAge":31}', TRUE);
SET @seed_profile22 = LAST_INSERT_ID();
INSERT INTO `profile_lifestyles` (`profile_id`, `criterion_id`, `self_value`, `preferred_value`, `is_mandatory`, `importance`) VALUES
  (@seed_profile22, @seed_sleep_schedule, '"Ngủ muộn"', '"Ngủ muộn"', FALSE, 3),
  (@seed_profile22, @seed_smoking, '"Không hút"', '"Không hút"', FALSE, 5),
  (@seed_profile22, @seed_cleanliness, '3', '3', FALSE, 4),
  (@seed_profile22, @seed_noise_level, '3', '3', FALSE, 3),
  (@seed_profile22, @seed_guests, '"Thường xuyên"', '"Thường xuyên"', FALSE, 2),
  (@seed_profile22, @seed_pets, 'false', NULL, FALSE, 3);
INSERT INTO `favorite_posts` (`user_id`, `post_id`) VALUES
  (@seed_tenant22, @seed_r13post);
INSERT INTO `roommate_profiles` (`tenant_id`, `housing_status`, `current_room_tenant_id`, `external_context`, `available_from`, `budget_min`, `budget_max`, `preferred_location`, `preferred_area_code`, `preferred_gender`, `requirements_snapshot`, `active`) VALUES
  (@seed_tenant23, 'NO_ACCOMMODATION', NULL, NULL, @seed_today + INTERVAL 12 DAY, 900000, 1700000, 'Tây Hồ, Hà Nội', '00103', 'FEMALE', '{"sourceUserId":109914,"sourceAge":28}', TRUE);
SET @seed_profile23 = LAST_INSERT_ID();
INSERT INTO `profile_lifestyles` (`profile_id`, `criterion_id`, `self_value`, `preferred_value`, `is_mandatory`, `importance`) VALUES
  (@seed_profile23, @seed_sleep_schedule, '"Ngủ sớm"', '"Ngủ sớm"', FALSE, 3),
  (@seed_profile23, @seed_smoking, '"Không hút"', '"Không hút"', FALSE, 5),
  (@seed_profile23, @seed_cleanliness, '5', '5', FALSE, 4),
  (@seed_profile23, @seed_noise_level, '1', '1', FALSE, 3),
  (@seed_profile23, @seed_guests, '"Hiếm khi"', '"Hiếm khi"', FALSE, 2),
  (@seed_profile23, @seed_pets, 'false', NULL, FALSE, 3);
INSERT INTO `favorite_posts` (`user_id`, `post_id`) VALUES
  (@seed_tenant23, @seed_r19post);
INSERT INTO `room_search_profiles` (`tenant_id`, `details`) VALUES
  (@seed_tenant23, '{"title":"Phòng ở ghép quanh Tây Hồ","address":"Tây Hồ, Hà Nội","areaLabel":"Hà Nội","provinceCode":"01","minArea":15,"maxArea":35,"minRent":1800000,"maxRent":3400000,"minCapacity":2,"amenities":[],"description":"Gia đình mình cần thuê lâu dài gần chợ Nhật Tân và vườn hoa Lạc Long Quân. Muốn có gác xép để tách chỗ ngủ với chỗ sinh hoạt, ưu tiên đường Âu Cơ."}');
INSERT INTO `roommate_profiles` (`tenant_id`, `housing_status`, `current_room_tenant_id`, `external_context`, `available_from`, `budget_min`, `budget_max`, `preferred_location`, `preferred_area_code`, `preferred_gender`, `requirements_snapshot`, `active`) VALUES
  (@seed_tenant24, 'NO_ACCOMMODATION', NULL, NULL, @seed_today + INTERVAL 14 DAY, 900000, 1400000, 'Tây Hồ, Hà Nội', '00103', 'MALE', '{"sourceUserId":101956,"sourceAge":23}', TRUE);
SET @seed_profile24 = LAST_INSERT_ID();
INSERT INTO `profile_lifestyles` (`profile_id`, `criterion_id`, `self_value`, `preferred_value`, `is_mandatory`, `importance`) VALUES
  (@seed_profile24, @seed_sleep_schedule, '"Linh hoạt"', NULL, FALSE, 3),
  (@seed_profile24, @seed_smoking, '"Không hút"', '"Không hút"', FALSE, 5),
  (@seed_profile24, @seed_cleanliness, '2', '3', FALSE, 4),
  (@seed_profile24, @seed_noise_level, '3', '3', FALSE, 3),
  (@seed_profile24, @seed_guests, '"Thường xuyên"', '"Thường xuyên"', FALSE, 2),
  (@seed_profile24, @seed_pets, 'true', NULL, FALSE, 3);
INSERT INTO `favorite_posts` (`user_id`, `post_id`) VALUES
  (@seed_tenant24, @seed_r14post);
INSERT INTO `room_search_profiles` (`tenant_id`, `details`) VALUES
  (@seed_tenant24, '{"title":"Phòng ở ghép quanh Tây Hồ","address":"Tây Hồ, Hà Nội","areaLabel":"Hà Nội","provinceCode":"01","minArea":15,"maxArea":35,"minRent":1800000,"maxRent":2800000,"minCapacity":2,"amenities":[],"description":"Mình hay chạy bộ ven Hồ Tây buổi sáng. Muốn đi bộ ra hồ từ khu Thụy Khuê, gần chợ Bưởi, có ban công và cửa sổ để phòng thoáng."}');
INSERT INTO `roommate_profiles` (`tenant_id`, `housing_status`, `current_room_tenant_id`, `external_context`, `available_from`, `budget_min`, `budget_max`, `preferred_location`, `preferred_area_code`, `preferred_gender`, `requirements_snapshot`, `active`) VALUES
  (@seed_tenant25, 'IN_SYSTEM', @seed_member23, NULL, @seed_today + INTERVAL 13 DAY, 700000, 1900000, 'Hòa Khánh, Đà Nẵng', '20200', 'ANY', '{"sourceUserId":106017,"sourceAge":22}', TRUE);
SET @seed_profile25 = LAST_INSERT_ID();
INSERT INTO `profile_lifestyles` (`profile_id`, `criterion_id`, `self_value`, `preferred_value`, `is_mandatory`, `importance`) VALUES
  (@seed_profile25, @seed_sleep_schedule, '"Ngủ sớm"', '"Ngủ sớm"', FALSE, 3),
  (@seed_profile25, @seed_smoking, '"Không hút"', '"Không hút"', TRUE, 5),
  (@seed_profile25, @seed_cleanliness, '2', '3', FALSE, 4),
  (@seed_profile25, @seed_noise_level, '5', '3', FALSE, 3),
  (@seed_profile25, @seed_guests, '"Thỉnh thoảng"', '"Thỉnh thoảng"', FALSE, 2),
  (@seed_profile25, @seed_pets, 'false', NULL, FALSE, 3);
INSERT INTO `favorite_posts` (`user_id`, `post_id`) VALUES
  (@seed_tenant25, @seed_r50post),
  (@seed_tenant25, @seed_r26post);
INSERT INTO `roommate_profiles` (`tenant_id`, `housing_status`, `current_room_tenant_id`, `external_context`, `available_from`, `budget_min`, `budget_max`, `preferred_location`, `preferred_area_code`, `preferred_gender`, `requirements_snapshot`, `active`) VALUES
  (@seed_tenant26, 'NO_ACCOMMODATION', NULL, NULL, @seed_today + INTERVAL 15 DAY, 600000, 1000000, 'Hòa Khánh, Đà Nẵng', '20200', 'FEMALE', '{"sourceUserId":109063,"sourceAge":24}', TRUE);
SET @seed_profile26 = LAST_INSERT_ID();
INSERT INTO `profile_lifestyles` (`profile_id`, `criterion_id`, `self_value`, `preferred_value`, `is_mandatory`, `importance`) VALUES
  (@seed_profile26, @seed_sleep_schedule, '"Ngủ muộn"', '"Ngủ muộn"', FALSE, 3),
  (@seed_profile26, @seed_smoking, '"Không hút"', '"Không hút"', FALSE, 5),
  (@seed_profile26, @seed_cleanliness, '3', '3', FALSE, 4),
  (@seed_profile26, @seed_noise_level, '4', '3', FALSE, 3),
  (@seed_profile26, @seed_guests, '"Hiếm khi"', '"Hiếm khi"', FALSE, 2),
  (@seed_profile26, @seed_pets, 'false', NULL, FALSE, 3);
INSERT INTO `favorite_posts` (`user_id`, `post_id`) VALUES
  (@seed_tenant26, @seed_r50post),
  (@seed_tenant26, @seed_r26post);
INSERT INTO `room_search_profiles` (`tenant_id`, `details`) VALUES
  (@seed_tenant26, '{"title":"Phòng ở ghép quanh Hòa Khánh","address":"Hòa Khánh, Đà Nẵng","areaLabel":"Đà Nẵng","provinceCode":"48","minArea":12,"maxArea":35,"minRent":600000,"maxRent":2000000,"minCapacity":2,"amenities":[],"description":"Mình làm ca ở khu công nghiệp Hòa Khánh, cần phòng bình dân trên đường Nguyễn Lương Bằng để đi làm gần, ưu tiên dãy trọ nhỏ và tiết kiệm chi phí."}');
INSERT INTO `roommate_profiles` (`tenant_id`, `housing_status`, `current_room_tenant_id`, `external_context`, `available_from`, `budget_min`, `budget_max`, `preferred_location`, `preferred_area_code`, `preferred_gender`, `requirements_snapshot`, `active`) VALUES
  (@seed_tenant27, 'NO_ACCOMMODATION', NULL, NULL, @seed_today + INTERVAL 17 DAY, 700000, 1800000, 'Hòa Khánh, Đà Nẵng', '20200', 'ANY', '{"sourceUserId":107413,"sourceAge":23}', TRUE);
SET @seed_profile27 = LAST_INSERT_ID();
INSERT INTO `profile_lifestyles` (`profile_id`, `criterion_id`, `self_value`, `preferred_value`, `is_mandatory`, `importance`) VALUES
  (@seed_profile27, @seed_sleep_schedule, '"Ngủ muộn"', '"Ngủ muộn"', FALSE, 3),
  (@seed_profile27, @seed_smoking, '"Không hút"', '"Không hút"', FALSE, 5),
  (@seed_profile27, @seed_cleanliness, '4', '4', FALSE, 4),
  (@seed_profile27, @seed_noise_level, '2', '2', FALSE, 3),
  (@seed_profile27, @seed_guests, '"Thỉnh thoảng"', '"Thỉnh thoảng"', FALSE, 2),
  (@seed_profile27, @seed_pets, 'false', NULL, FALSE, 3);
INSERT INTO `favorite_posts` (`user_id`, `post_id`) VALUES
  (@seed_tenant27, @seed_r23post);
INSERT INTO `room_search_profiles` (`tenant_id`, `details`) VALUES
  (@seed_tenant27, '{"title":"Phòng ở ghép quanh Hòa Khánh","address":"Hòa Khánh, Đà Nẵng","areaLabel":"Đà Nẵng","provinceCode":"48","minArea":15,"maxArea":35,"minRent":1400000,"maxRent":3600000,"minCapacity":2,"amenities":[],"description":"Mình học ở Đại học Duy Tân, bạn ở cùng học Đại học Sư phạm Đà Nẵng. Muốn tìm chỗ quanh cầu vượt Ngã Ba Huế để cả hai đi học thuận tiện."}');
INSERT INTO `roommate_profiles` (`tenant_id`, `housing_status`, `current_room_tenant_id`, `external_context`, `available_from`, `budget_min`, `budget_max`, `preferred_location`, `preferred_area_code`, `preferred_gender`, `requirements_snapshot`, `active`) VALUES
  (@seed_tenant28, 'NO_ACCOMMODATION', NULL, NULL, @seed_today + INTERVAL 16 DAY, 1100000, 2100000, 'Ngũ Hành Sơn, Đà Nẵng', '20285', 'ANY', '{"sourceUserId":106885,"sourceAge":23}', TRUE);
SET @seed_profile28 = LAST_INSERT_ID();
INSERT INTO `profile_lifestyles` (`profile_id`, `criterion_id`, `self_value`, `preferred_value`, `is_mandatory`, `importance`) VALUES
  (@seed_profile28, @seed_sleep_schedule, '"Linh hoạt"', NULL, FALSE, 3),
  (@seed_profile28, @seed_smoking, '"Không hút"', '"Không hút"', FALSE, 5),
  (@seed_profile28, @seed_cleanliness, '3', '3', FALSE, 4),
  (@seed_profile28, @seed_noise_level, '1', '1', FALSE, 3),
  (@seed_profile28, @seed_guests, '"Thỉnh thoảng"', '"Thỉnh thoảng"', FALSE, 2),
  (@seed_profile28, @seed_pets, 'false', NULL, FALSE, 3);
INSERT INTO `favorite_posts` (`user_id`, `post_id`) VALUES
  (@seed_tenant28, @seed_r22post);
INSERT INTO `room_search_profiles` (`tenant_id`, `details`) VALUES
  (@seed_tenant28, '{"title":"Phòng ở ghép quanh Ngũ Hành Sơn","address":"Ngũ Hành Sơn, Đà Nẵng","areaLabel":"Đà Nẵng","provinceCode":"48","minArea":15,"maxArea":35,"minRent":2200000,"maxRent":4200000,"minCapacity":2,"amenities":[],"description":"Mình muốn từ nhà đi bộ vài phút là ra biển Mỹ Khê để chạy bộ mỗi sáng. Ưu tiên đường Võ Nguyên Giáp, gần Đại học Kinh tế Đà Nẵng, không chung chủ và giờ giấc tự do."}');
INSERT INTO `room_saved_searches` (`tenant_id`, `details`) VALUES
  (@seed_tenant28, '{"q":"Ngũ Hành Sơn","provinceCode":"48","maxRent":4200000,"minArea":15,"amenities":""}');
INSERT INTO `roommate_profiles` (`tenant_id`, `housing_status`, `current_room_tenant_id`, `external_context`, `available_from`, `budget_min`, `budget_max`, `preferred_location`, `preferred_area_code`, `preferred_gender`, `requirements_snapshot`, `active`) VALUES
  (@seed_tenant29, 'NO_ACCOMMODATION', NULL, NULL, @seed_today + INTERVAL 18 DAY, 1200000, 1800000, 'Ngũ Hành Sơn, Đà Nẵng', '20285', 'MALE', '{"sourceUserId":100744,"sourceAge":23}', TRUE);
SET @seed_profile29 = LAST_INSERT_ID();
INSERT INTO `profile_lifestyles` (`profile_id`, `criterion_id`, `self_value`, `preferred_value`, `is_mandatory`, `importance`) VALUES
  (@seed_profile29, @seed_sleep_schedule, '"Ngủ sớm"', '"Ngủ sớm"', FALSE, 3),
  (@seed_profile29, @seed_smoking, '"Không hút"', '"Không hút"', FALSE, 5),
  (@seed_profile29, @seed_cleanliness, '4', '4', FALSE, 4),
  (@seed_profile29, @seed_noise_level, '1', '1', FALSE, 3),
  (@seed_profile29, @seed_guests, '"Thỉnh thoảng"', '"Thỉnh thoảng"', FALSE, 2),
  (@seed_profile29, @seed_pets, 'false', NULL, FALSE, 3);
INSERT INTO `favorite_posts` (`user_id`, `post_id`) VALUES
  (@seed_tenant29, @seed_r52post);
INSERT INTO `room_search_profiles` (`tenant_id`, `details`) VALUES
  (@seed_tenant29, '{"title":"Phòng ở ghép quanh Ngũ Hành Sơn","address":"Ngũ Hành Sơn, Đà Nẵng","areaLabel":"Đà Nẵng","provinceCode":"48","minArea":15,"maxArea":35,"minRent":2400000,"maxRent":3600000,"minCapacity":2,"amenities":[],"description":"Nhóm mình học Đại học Kinh tế Đà Nẵng, muốn ở gần chợ Mỹ An để mua đồ ăn sau giờ học. Cần phòng rộng cho nhóm nhỏ, có thang máy và nhà vệ sinh riêng."}');
INSERT INTO `roommate_profiles` (`tenant_id`, `housing_status`, `current_room_tenant_id`, `external_context`, `available_from`, `budget_min`, `budget_max`, `preferred_location`, `preferred_area_code`, `preferred_gender`, `requirements_snapshot`, `active`) VALUES
  (@seed_tenant30, 'NO_ACCOMMODATION', NULL, NULL, @seed_today + INTERVAL 20 DAY, 1700000, 2900000, 'Ngũ Hành Sơn, Đà Nẵng', '20285', 'ANY', '{"sourceUserId":102284,"sourceAge":18}', TRUE);
SET @seed_profile30 = LAST_INSERT_ID();
INSERT INTO `profile_lifestyles` (`profile_id`, `criterion_id`, `self_value`, `preferred_value`, `is_mandatory`, `importance`) VALUES
  (@seed_profile30, @seed_sleep_schedule, '"Ngủ muộn"', '"Ngủ muộn"', FALSE, 3),
  (@seed_profile30, @seed_smoking, '"Không hút"', '"Không hút"', FALSE, 5),
  (@seed_profile30, @seed_cleanliness, '4', '4', FALSE, 4),
  (@seed_profile30, @seed_noise_level, '4', '3', FALSE, 3),
  (@seed_profile30, @seed_guests, '"Thường xuyên"', '"Thường xuyên"', FALSE, 2),
  (@seed_profile30, @seed_pets, 'false', NULL, FALSE, 3);
INSERT INTO `favorite_posts` (`user_id`, `post_id`) VALUES
  (@seed_tenant30, @seed_r24post);
INSERT INTO `room_search_profiles` (`tenant_id`, `details`) VALUES
  (@seed_tenant30, '{"title":"Phòng ở ghép quanh Ngũ Hành Sơn","address":"Ngũ Hành Sơn, Đà Nẵng","areaLabel":"Đà Nẵng","provinceCode":"48","minArea":15,"maxArea":35,"minRent":3400000,"maxRent":5800000,"minCapacity":2,"amenities":[],"description":"Mình đi làm ở FPT Plaza, muốn ở trong khu đô thị Phú Mỹ An gần làng đại học. Cần chỗ để xe, có thang máy và không chung chủ."}');
INSERT INTO `roommate_profiles` (`tenant_id`, `housing_status`, `current_room_tenant_id`, `external_context`, `available_from`, `budget_min`, `budget_max`, `preferred_location`, `preferred_area_code`, `preferred_gender`, `requirements_snapshot`, `active`) VALUES
  (@seed_tenant31, 'NO_ACCOMMODATION', NULL, NULL, @seed_today + INTERVAL 5 DAY, 1000000, 1800000, 'Sơn Trà, Đà Nẵng', '20263', 'ANY', '{"sourceUserId":104238,"sourceAge":30}', TRUE);
SET @seed_profile31 = LAST_INSERT_ID();
INSERT INTO `profile_lifestyles` (`profile_id`, `criterion_id`, `self_value`, `preferred_value`, `is_mandatory`, `importance`) VALUES
  (@seed_profile31, @seed_sleep_schedule, '"Ngủ muộn"', '"Ngủ muộn"', FALSE, 3),
  (@seed_profile31, @seed_smoking, '"Thỉnh thoảng"', NULL, FALSE, 5),
  (@seed_profile31, @seed_cleanliness, '2', '3', FALSE, 4),
  (@seed_profile31, @seed_noise_level, '2', '2', FALSE, 3),
  (@seed_profile31, @seed_guests, '"Thường xuyên"', '"Thường xuyên"', FALSE, 2),
  (@seed_profile31, @seed_pets, 'false', NULL, FALSE, 3);
INSERT INTO `favorite_posts` (`user_id`, `post_id`) VALUES
  (@seed_tenant31, @seed_r53post),
  (@seed_tenant31, @seed_r28post);
INSERT INTO `room_search_profiles` (`tenant_id`, `details`) VALUES
  (@seed_tenant31, '{"title":"Phòng ở ghép quanh Sơn Trà","address":"Sơn Trà, Đà Nẵng","areaLabel":"Đà Nẵng","provinceCode":"48","minArea":15,"maxArea":35,"minRent":2000000,"maxRent":3600000,"minCapacity":2,"amenities":[],"description":"Mình công tác ở Đà Nẵng vài tuần, cần chỗ lưu trú ngắn ngày gần biển Mỹ Khê và cầu Rồng. Ưu tiên đường Lâm Hoành, có máy lạnh và tủ lạnh."}');
INSERT INTO `room_saved_searches` (`tenant_id`, `details`) VALUES
  (@seed_tenant31, '{"q":"Sơn Trà","provinceCode":"48","maxRent":3600000,"minArea":15,"amenities":""}');
INSERT INTO `roommate_profiles` (`tenant_id`, `housing_status`, `current_room_tenant_id`, `external_context`, `available_from`, `budget_min`, `budget_max`, `preferred_location`, `preferred_area_code`, `preferred_gender`, `requirements_snapshot`, `active`) VALUES
  (@seed_tenant32, 'EXTERNAL', NULL, 'Đang thuê ngoài Trọday tại Sơn Trà, Đà Nẵng. Có thể bàn giao thêm một chìa khóa nếu hai bên thống nhất chi phí và nội quy.', @seed_today + INTERVAL 7 DAY, 1700000, 2400000, 'Sơn Trà, Đà Nẵng', '20263', 'ANY', '{"sourceUserId":102502,"sourceAge":24}', TRUE);
SET @seed_profile32 = LAST_INSERT_ID();
INSERT INTO `profile_lifestyles` (`profile_id`, `criterion_id`, `self_value`, `preferred_value`, `is_mandatory`, `importance`) VALUES
  (@seed_profile32, @seed_sleep_schedule, '"Ngủ sớm"', '"Ngủ sớm"', FALSE, 3),
  (@seed_profile32, @seed_smoking, '"Không hút"', '"Không hút"', FALSE, 5),
  (@seed_profile32, @seed_cleanliness, '3', '3', FALSE, 4),
  (@seed_profile32, @seed_noise_level, '3', '3', FALSE, 3),
  (@seed_profile32, @seed_guests, '"Thường xuyên"', '"Thường xuyên"', FALSE, 2),
  (@seed_profile32, @seed_pets, 'false', NULL, FALSE, 3);
INSERT INTO `favorite_posts` (`user_id`, `post_id`) VALUES
  (@seed_tenant32, @seed_r28post);
INSERT INTO `roommate_profiles` (`tenant_id`, `housing_status`, `current_room_tenant_id`, `external_context`, `available_from`, `budget_min`, `budget_max`, `preferred_location`, `preferred_area_code`, `preferred_gender`, `requirements_snapshot`, `active`) VALUES
  (@seed_tenant33, 'NO_ACCOMMODATION', NULL, NULL, @seed_today + INTERVAL 9 DAY, 1100000, 1900000, 'Sơn Trà, Đà Nẵng', '20263', 'FEMALE', '{"sourceUserId":102720,"sourceAge":30}', TRUE);
SET @seed_profile33 = LAST_INSERT_ID();
INSERT INTO `profile_lifestyles` (`profile_id`, `criterion_id`, `self_value`, `preferred_value`, `is_mandatory`, `importance`) VALUES
  (@seed_profile33, @seed_sleep_schedule, '"Ngủ sớm"', '"Ngủ sớm"', FALSE, 3),
  (@seed_profile33, @seed_smoking, '"Không hút"', '"Không hút"', FALSE, 5),
  (@seed_profile33, @seed_cleanliness, '3', '3', FALSE, 4),
  (@seed_profile33, @seed_noise_level, '4', '3', FALSE, 3),
  (@seed_profile33, @seed_guests, '"Hiếm khi"', '"Hiếm khi"', FALSE, 2),
  (@seed_profile33, @seed_pets, 'false', 'false', FALSE, 3);
INSERT INTO `favorite_posts` (`user_id`, `post_id`) VALUES
  (@seed_tenant33, @seed_r53post),
  (@seed_tenant33, @seed_r28post);
INSERT INTO `room_search_profiles` (`tenant_id`, `details`) VALUES
  (@seed_tenant33, '{"title":"Phòng ở ghép quanh Sơn Trà","address":"Sơn Trà, Đà Nẵng","areaLabel":"Đà Nẵng","provinceCode":"48","minArea":15,"maxArea":35,"minRent":2200000,"maxRent":3800000,"minCapacity":2,"amenities":[],"description":"Vợ chồng trẻ tìm phòng thoáng, có thể đi bộ ra chợ Mỹ An mua đồ ăn mỗi sáng. Muốn ở đường Ngũ Hành Sơn, có thang máy và nhà vệ sinh riêng."}');
INSERT INTO `roommate_profiles` (`tenant_id`, `housing_status`, `current_room_tenant_id`, `external_context`, `available_from`, `budget_min`, `budget_max`, `preferred_location`, `preferred_area_code`, `preferred_gender`, `requirements_snapshot`, `active`) VALUES
  (@seed_tenant34, 'NO_ACCOMMODATION', NULL, NULL, @seed_today + INTERVAL 8 DAY, 600000, 1000000, 'Hải Châu, Đà Nẵng', '20242', 'ANY', '{"sourceUserId":107031,"sourceAge":24}', TRUE);
SET @seed_profile34 = LAST_INSERT_ID();
INSERT INTO `profile_lifestyles` (`profile_id`, `criterion_id`, `self_value`, `preferred_value`, `is_mandatory`, `importance`) VALUES
  (@seed_profile34, @seed_sleep_schedule, '"Linh hoạt"', NULL, FALSE, 3),
  (@seed_profile34, @seed_smoking, '"Không hút"', '"Không hút"', FALSE, 5),
  (@seed_profile34, @seed_cleanliness, '2', '3', FALSE, 4),
  (@seed_profile34, @seed_noise_level, '4', '3', FALSE, 3),
  (@seed_profile34, @seed_guests, '"Hiếm khi"', '"Hiếm khi"', FALSE, 2),
  (@seed_profile34, @seed_pets, 'false', NULL, FALSE, 3);
INSERT INTO `favorite_posts` (`user_id`, `post_id`) VALUES
  (@seed_tenant34, @seed_r54post);
INSERT INTO `room_search_profiles` (`tenant_id`, `details`) VALUES
  (@seed_tenant34, '{"title":"Phòng ở ghép quanh Hải Châu","address":"Hải Châu, Đà Nẵng","areaLabel":"Đà Nẵng","provinceCode":"48","minArea":15,"maxArea":35,"minRent":1000000,"maxRent":2000000,"minCapacity":2,"amenities":[],"description":"Mình muốn ở gần chợ Đống Đa và trung tâm Đà Nẵng, ưu tiên đường Hải Sơn. Tìm khu yên tĩnh, thoáng mát, tiện đi học và đi siêu thị."}');
INSERT INTO `room_saved_searches` (`tenant_id`, `details`) VALUES
  (@seed_tenant34, '{"q":"Hải Châu","provinceCode":"48","maxRent":2000000,"minArea":15,"amenities":""}');
INSERT INTO `roommate_profiles` (`tenant_id`, `housing_status`, `current_room_tenant_id`, `external_context`, `available_from`, `budget_min`, `budget_max`, `preferred_location`, `preferred_area_code`, `preferred_gender`, `requirements_snapshot`, `active`) VALUES
  (@seed_tenant35, 'NO_ACCOMMODATION', NULL, NULL, @seed_today + INTERVAL 10 DAY, 600000, 1000000, 'Hải Châu, Đà Nẵng', '20242', 'ANY', '{"sourceUserId":107433,"sourceAge":18}', TRUE);
SET @seed_profile35 = LAST_INSERT_ID();
INSERT INTO `profile_lifestyles` (`profile_id`, `criterion_id`, `self_value`, `preferred_value`, `is_mandatory`, `importance`) VALUES
  (@seed_profile35, @seed_sleep_schedule, '"Linh hoạt"', NULL, FALSE, 3),
  (@seed_profile35, @seed_smoking, '"Không hút"', '"Không hút"', FALSE, 5),
  (@seed_profile35, @seed_cleanliness, '3', '3', FALSE, 4),
  (@seed_profile35, @seed_noise_level, '3', '3', FALSE, 3),
  (@seed_profile35, @seed_guests, '"Hiếm khi"', '"Hiếm khi"', FALSE, 2),
  (@seed_profile35, @seed_pets, 'false', NULL, FALSE, 3);
INSERT INTO `favorite_posts` (`user_id`, `post_id`) VALUES
  (@seed_tenant35, @seed_r57post);
INSERT INTO `room_search_profiles` (`tenant_id`, `details`) VALUES
  (@seed_tenant35, '{"title":"Phòng ở ghép quanh Hải Châu","address":"Hải Châu, Đà Nẵng","areaLabel":"Đà Nẵng","provinceCode":"48","minArea":15,"maxArea":35,"minRent":1200000,"maxRent":2000000,"minCapacity":2,"amenities":[],"description":"Mình học Đại học Sư phạm Kỹ thuật, muốn ở gần chợ Đống Đa trên đường Hải Sơn. Cần chỗ cho nấu ăn, buổi tối yên tĩnh sau 10 giờ để học bài."}');
INSERT INTO `roommate_profiles` (`tenant_id`, `housing_status`, `current_room_tenant_id`, `external_context`, `available_from`, `budget_min`, `budget_max`, `preferred_location`, `preferred_area_code`, `preferred_gender`, `requirements_snapshot`, `active`) VALUES
  (@seed_tenant36, 'NO_ACCOMMODATION', NULL, NULL, @seed_today + INTERVAL 12 DAY, 2000000, 4400000, 'Hải Châu, Đà Nẵng', '20242', 'MALE', '{"sourceUserId":105407,"sourceAge":25}', TRUE);
SET @seed_profile36 = LAST_INSERT_ID();
INSERT INTO `profile_lifestyles` (`profile_id`, `criterion_id`, `self_value`, `preferred_value`, `is_mandatory`, `importance`) VALUES
  (@seed_profile36, @seed_sleep_schedule, '"Ngủ sớm"', '"Ngủ sớm"', FALSE, 3),
  (@seed_profile36, @seed_smoking, '"Không hút"', '"Không hút"', FALSE, 5),
  (@seed_profile36, @seed_cleanliness, '2', '3', FALSE, 4),
  (@seed_profile36, @seed_noise_level, '5', '3', FALSE, 3),
  (@seed_profile36, @seed_guests, '"Thường xuyên"', '"Thường xuyên"', FALSE, 2),
  (@seed_profile36, @seed_pets, 'false', NULL, FALSE, 3);
INSERT INTO `favorite_posts` (`user_id`, `post_id`) VALUES
  (@seed_tenant36, @seed_r27post);
INSERT INTO `room_search_profiles` (`tenant_id`, `details`) VALUES
  (@seed_tenant36, '{"title":"Phòng ở ghép quanh Hải Châu","address":"Hải Châu, Đà Nẵng","areaLabel":"Đà Nẵng","provinceCode":"48","minArea":15,"maxArea":45.0,"minRent":4000000,"maxRent":8800000,"minCapacity":2,"amenities":[],"description":"Mình muốn vừa ở vừa mở tiệm nhỏ ở trung tâm Hải Châu. Cần mặt bằng đường Hàn Thuyên, gần trường học và chợ, chủ nhà cho phép kinh doanh."}');

-- Lời mời ở ghép, yêu cầu thêm người và trao đổi xem phòng.
INSERT INTO `roommate_requests` (`sender_id`, `receiver_id`, `scenario`, `target_contract_id`, `status`, `message`, `created_at`, `responded_at`) VALUES
  (@seed_tenant4, @seed_tenant6, 'SEARCH_TOGETHER', NULL, 'ACCEPTED', 'Mình cũng tìm phòng quanh Lương Thế Vinh. Nếu bạn rảnh chiều thứ Bảy, mình muốn xem căn 20 m² cùng bạn.', @seed_now - INTERVAL 2 DAY, @seed_now - INTERVAL 1 DAY);
SET @seed_invite_tan_phu = LAST_INSERT_ID();
INSERT INTO `roommate_requests` (`sender_id`, `receiver_id`, `scenario`, `target_contract_id`, `status`, `message`, `created_at`, `responded_at`) VALUES
  (@seed_tenant25, @seed_tenant27, 'JOIN_SYSTEM_ROOM', @seed_contract23, 'ACCEPTED', 'Phòng mình gần Phạm Như Xương có thể ở hai người. Bạn muốn xem phòng và trao đổi về cách chia tiền điện nước không?', @seed_now - INTERVAL 2 DAY, @seed_now - INTERVAL 1 DAY);
SET @seed_invite_hoa_khanh = LAST_INSERT_ID();
INSERT INTO `roommate_requests` (`sender_id`, `receiver_id`, `scenario`, `target_contract_id`, `status`, `message`, `created_at`, `responded_at`) VALUES
  (@seed_tenant16, @seed_tenant17, 'SEARCH_TOGETHER', NULL, 'PENDING', 'Mình định xem một phòng 25 m² ở Trần Khát Chân. Nếu bạn còn tìm phòng, mình có thể đặt lịch xem chung.', @seed_now - INTERVAL 2 DAY, NULL);
SET @seed_invite_ha_noi = LAST_INSERT_ID();
INSERT INTO `roommate_requests` (`sender_id`, `receiver_id`, `scenario`, `target_contract_id`, `status`, `message`, `created_at`, `responded_at`) VALUES
  (@seed_tenant9, @seed_tenant7, 'JOIN_EXTERNAL_HOME', NULL, 'PENDING', 'Mình hay đi qua Ung Văn Khiêm. Bạn còn tìm bạn ở cùng không? Mình có thể ghé xem sau 18 giờ.', @seed_now - INTERVAL 2 DAY, NULL);
SET @seed_invite_binh_thanh = LAST_INSERT_ID();
INSERT INTO `roommate_requests` (`sender_id`, `receiver_id`, `scenario`, `target_contract_id`, `status`, `message`, `created_at`, `responded_at`) VALUES
  (@seed_tenant19, @seed_tenant21, 'SEARCH_TOGETHER', NULL, 'REJECTED', 'Bạn muốn xem phòng gần ga Cầu Diễn trong tuần này không? Mình rảnh sau 18 giờ thứ Năm.', @seed_now - INTERVAL 2 DAY, @seed_now - INTERVAL 1 DAY);
SET @seed_invite_cau_dien = LAST_INSERT_ID();
INSERT INTO `occupant_join_requests` (`contract_id`, `source_roommate_request_id`, `applicant_id`, `requested_by_id`, `representative_room_tenant_id`, `planned_move_in_date`, `status`, `representative_consented_by_id`, `representative_consented_at`, `applicant_consented_by_id`, `applicant_consented_at`, `message`) VALUES
  (@seed_contract23, @seed_invite_hoa_khanh, @seed_tenant27, @seed_tenant25, @seed_member23, @seed_today + INTERVAL 14 DAY, 'PENDING_LANDLORD', @seed_tenant25, @seed_now - INTERVAL 1 DAY, @seed_tenant27, @seed_now, 'Hải Yến và Ngọc Ánh đã thống nhất chia tiền thuê và luân phiên dọn phòng. Xin chủ trọ xác nhận ngày nhận chìa khóa.');
SET @seed_join_request = LAST_INSERT_ID();
INSERT INTO `conversations` (`type`, `roommate_request_id`, `created_at`) VALUES
  ('ROOMMATE', @seed_invite_tan_phu, @seed_now - INTERVAL 1 DAY);
SET @seed_chat_tan_phu = LAST_INSERT_ID();
INSERT INTO `conversation_participants` (`conversation_id`, `user_id`, `joined_at`, `last_read_at`) VALUES
  (@seed_chat_tan_phu, @seed_tenant4, @seed_now - INTERVAL 1 DAY, NULL),
  (@seed_chat_tan_phu, @seed_tenant6, @seed_now - INTERVAL 1 DAY, @seed_now - INTERVAL 20 MINUTE);
INSERT INTO `chat_messages` (`conversation_id`, `sender_id`, `client_message_key`, `message_type`, `content`, `sent_at`) VALUES
  (@seed_chat_tan_phu, @seed_tenant4, UUID(), 'TEXT', 'Mình sẽ qua Lương Thế Vinh lúc 16 giờ. Bạn muốn gặp ở đầu hẻm không?', @seed_now - INTERVAL 20 MINUTE);
SET @seed_message = LAST_INSERT_ID();
INSERT INTO `api_conversation_read_cursors` (`conversation_id`, `user_id`, `last_message_id`) VALUES
  (@seed_chat_tan_phu, @seed_tenant6, @seed_message);
INSERT INTO `chat_messages` (`conversation_id`, `sender_id`, `client_message_key`, `message_type`, `content`, `sent_at`) VALUES
  (@seed_chat_tan_phu, @seed_tenant6, UUID(), 'TEXT', 'Được nhé. Mình sẽ hỏi thêm về cọc, đồng hồ điện và chỗ để hai xe trước khi chốt.', @seed_now - INTERVAL 10 MINUTE);
SET @seed_message = LAST_INSERT_ID();
UPDATE `conversations` SET `last_message_id` = @seed_message, `last_message_at` = @seed_now - INTERVAL 10 MINUTE WHERE id = @seed_chat_tan_phu;
INSERT INTO `conversations` (`type`, `roommate_request_id`, `created_at`) VALUES
  ('ROOMMATE', @seed_invite_hoa_khanh, @seed_now - INTERVAL 1 DAY);
SET @seed_chat_hoa_khanh = LAST_INSERT_ID();
INSERT INTO `conversation_participants` (`conversation_id`, `user_id`, `joined_at`, `last_read_at`) VALUES
  (@seed_chat_hoa_khanh, @seed_tenant25, @seed_now - INTERVAL 1 DAY, NULL),
  (@seed_chat_hoa_khanh, @seed_tenant27, @seed_now - INTERVAL 1 DAY, @seed_now - INTERVAL 20 MINUTE);
INSERT INTO `chat_messages` (`conversation_id`, `sender_id`, `client_message_key`, `message_type`, `content`, `sent_at`) VALUES
  (@seed_chat_hoa_khanh, @seed_tenant25, UUID(), 'TEXT', 'Mình đã dọn một ngăn tủ và có thể gửi bạn ảnh chỗ đặt bàn học.', @seed_now - INTERVAL 20 MINUTE);
SET @seed_message = LAST_INSERT_ID();
INSERT INTO `api_conversation_read_cursors` (`conversation_id`, `user_id`, `last_message_id`) VALUES
  (@seed_chat_hoa_khanh, @seed_tenant27, @seed_message);
INSERT INTO `chat_messages` (`conversation_id`, `sender_id`, `client_message_key`, `message_type`, `content`, `sent_at`) VALUES
  (@seed_chat_hoa_khanh, @seed_tenant27, UUID(), 'TEXT', 'Cảm ơn bạn. Mình đồng ý chia đôi tiền thuê và có thể chuyển đồ vào cuối tuần sau.', @seed_now - INTERVAL 10 MINUTE);
SET @seed_message = LAST_INSERT_ID();
UPDATE `conversations` SET `last_message_id` = @seed_message, `last_message_at` = @seed_now - INTERVAL 10 MINUTE WHERE id = @seed_chat_hoa_khanh;
INSERT INTO `conversations` (`type`, `room_id`, `post_id`, `created_at`) VALUES
  ('ROOM_INQUIRY', @seed_r3room, @seed_r3post, @seed_now - INTERVAL 1 DAY);
SET @seed_inquiry0 = LAST_INSERT_ID();
INSERT INTO `api_room_inquiries` (`post_id`, `tenant_id`, `landlord_id`, `conversation_id`) VALUES
  (@seed_r3post, @seed_tenant4, @seed_owner2, @seed_inquiry0);
INSERT INTO `conversation_participants` (`conversation_id`, `user_id`, `joined_at`, `last_read_at`) VALUES
  (@seed_inquiry0, @seed_tenant4, @seed_now - INTERVAL 1 DAY, NULL),
  (@seed_inquiry0, @seed_owner2, @seed_now - INTERVAL 1 DAY, @seed_now - INTERVAL 20 MINUTE);
INSERT INTO `chat_messages` (`conversation_id`, `sender_id`, `client_message_key`, `message_type`, `content`, `sent_at`) VALUES
  (@seed_inquiry0, @seed_tenant4, UUID(), 'TEXT', 'Mình muốn xem phòng 20 m² ở Lương Thế Vinh và kiểm tra lối để hai xe máy.', @seed_now - INTERVAL 20 MINUTE);
SET @seed_message = LAST_INSERT_ID();
INSERT INTO `api_conversation_read_cursors` (`conversation_id`, `user_id`, `last_message_id`) VALUES
  (@seed_inquiry0, @seed_owner2, @seed_message);
INSERT INTO `chat_messages` (`conversation_id`, `sender_id`, `client_message_key`, `message_type`, `content`, `sent_at`) VALUES
  (@seed_inquiry0, @seed_owner2, UUID(), 'TEXT', 'Bạn đến lúc 16 giờ, mình đợi ở đầu hẻm 48 để dẫn vào.', @seed_now - INTERVAL 10 MINUTE);
SET @seed_message = LAST_INSERT_ID();
UPDATE `conversations` SET `last_message_id` = @seed_message, `last_message_at` = @seed_now - INTERVAL 10 MINUTE WHERE id = @seed_inquiry0;
INSERT INTO `room_viewing_requests` (`room_id`, `house_id`, `conversation_id`, `tenant_id`, `created_by_id`, `starts_at`, `ends_at`, `notes`) VALUES
  (@seed_r3room, @seed_r3house, @seed_inquiry0, @seed_tenant4, @seed_owner2, TIMESTAMP(@seed_today + INTERVAL 1 DAY, '09:00:00'), TIMESTAMP(@seed_today + INTERVAL 1 DAY, '09:00:00') + INTERVAL 30 MINUTE, 'Hẹn ở đầu hẻm 48 Lương Thế Vinh, xem chỗ để xe và khu vệ sinh.');
SET @seed_viewing0 = LAST_INSERT_ID();
INSERT INTO `conversations` (`type`, `room_id`, `post_id`, `created_at`) VALUES
  ('ROOM_INQUIRY', @seed_r40room, @seed_r40post, @seed_now - INTERVAL 1 DAY);
SET @seed_inquiry1 = LAST_INSERT_ID();
INSERT INTO `api_room_inquiries` (`post_id`, `tenant_id`, `landlord_id`, `conversation_id`) VALUES
  (@seed_r40post, @seed_tenant16, @seed_owner3, @seed_inquiry1);
INSERT INTO `conversation_participants` (`conversation_id`, `user_id`, `joined_at`, `last_read_at`) VALUES
  (@seed_inquiry1, @seed_tenant16, @seed_now - INTERVAL 1 DAY, NULL),
  (@seed_inquiry1, @seed_owner3, @seed_now - INTERVAL 1 DAY, @seed_now - INTERVAL 20 MINUTE);
INSERT INTO `chat_messages` (`conversation_id`, `sender_id`, `client_message_key`, `message_type`, `content`, `sent_at`) VALUES
  (@seed_inquiry1, @seed_tenant16, UUID(), 'TEXT', 'Cho mình hỏi phòng ở ngõ 272 Trần Khát Chân có thể xem sau giờ làm không?', @seed_now - INTERVAL 20 MINUTE);
SET @seed_message = LAST_INSERT_ID();
INSERT INTO `api_conversation_read_cursors` (`conversation_id`, `user_id`, `last_message_id`) VALUES
  (@seed_inquiry1, @seed_owner3, @seed_message);
INSERT INTO `chat_messages` (`conversation_id`, `sender_id`, `client_message_key`, `message_type`, `content`, `sent_at`) VALUES
  (@seed_inquiry1, @seed_owner3, UUID(), 'TEXT', 'Được bạn nhé. Khi đến ngõ 272, bạn nhắn mình để mình mở cửa.', @seed_now - INTERVAL 10 MINUTE);
SET @seed_message = LAST_INSERT_ID();
UPDATE `conversations` SET `last_message_id` = @seed_message, `last_message_at` = @seed_now - INTERVAL 10 MINUTE WHERE id = @seed_inquiry1;
INSERT INTO `room_viewing_proposals` (`room_id`, `house_id`, `conversation_id`, `tenant_id`, `landlord_id`, `client_request_key`, `starts_at`, `ends_at`, `notes`) VALUES
  (@seed_r40room, @seed_r40house, @seed_inquiry1, @seed_tenant16, @seed_owner3, UUID(), TIMESTAMP(@seed_today + INTERVAL 3 DAY, '09:00:00'), TIMESTAMP(@seed_today + INTERVAL 3 DAY, '09:00:00') + INTERVAL 30 MINUTE, 'Xin xem phòng ở ngõ 272 Trần Khát Chân, cần kiểm tra bếp và chỗ phơi.');
SET @seed_viewing_proposal1 = LAST_INSERT_ID();
INSERT INTO `conversations` (`type`, `room_id`, `post_id`, `created_at`) VALUES
  ('ROOM_INQUIRY', @seed_r22room, @seed_r22post, @seed_now - INTERVAL 1 DAY);
SET @seed_inquiry2 = LAST_INSERT_ID();
INSERT INTO `api_room_inquiries` (`post_id`, `tenant_id`, `landlord_id`, `conversation_id`) VALUES
  (@seed_r22post, @seed_tenant28, @seed_owner5, @seed_inquiry2);
INSERT INTO `conversation_participants` (`conversation_id`, `user_id`, `joined_at`, `last_read_at`) VALUES
  (@seed_inquiry2, @seed_tenant28, @seed_now - INTERVAL 1 DAY, NULL),
  (@seed_inquiry2, @seed_owner5, @seed_now - INTERVAL 1 DAY, @seed_now - INTERVAL 20 MINUTE);
INSERT INTO `chat_messages` (`conversation_id`, `sender_id`, `client_message_key`, `message_type`, `content`, `sent_at`) VALUES
  (@seed_inquiry2, @seed_tenant28, UUID(), 'TEXT', 'Phòng đường Đa Mặn có chỗ để xe máy trong sân không ạ?', @seed_now - INTERVAL 20 MINUTE);
SET @seed_message = LAST_INSERT_ID();
INSERT INTO `api_conversation_read_cursors` (`conversation_id`, `user_id`, `last_message_id`) VALUES
  (@seed_inquiry2, @seed_owner5, @seed_message);
INSERT INTO `chat_messages` (`conversation_id`, `sender_id`, `client_message_key`, `message_type`, `content`, `sent_at`) VALUES
  (@seed_inquiry2, @seed_owner5, UUID(), 'TEXT', 'Có chỗ trong sân. Mình có thể dẫn bạn xem cả phòng và lối khóa cổng.', @seed_now - INTERVAL 10 MINUTE);
SET @seed_message = LAST_INSERT_ID();
UPDATE `conversations` SET `last_message_id` = @seed_message, `last_message_at` = @seed_now - INTERVAL 10 MINUTE WHERE id = @seed_inquiry2;
INSERT INTO `room_viewing_requests` (`room_id`, `house_id`, `conversation_id`, `tenant_id`, `created_by_id`, `starts_at`, `ends_at`, `notes`) VALUES
  (@seed_r22room, @seed_r22house, @seed_inquiry2, @seed_tenant28, @seed_owner5, TIMESTAMP(@seed_today + INTERVAL 4 DAY, '09:00:00'), TIMESTAMP(@seed_today + INTERVAL 4 DAY, '09:00:00') + INTERVAL 30 MINUTE, 'Xem chỗ để xe và thử khóa cổng tại nhà đường Đa Mặn.');
SET @seed_viewing2 = LAST_INSERT_ID();
INSERT INTO `conversations` (`type`, `room_id`, `post_id`, `created_at`) VALUES
  ('ROOM_INQUIRY', @seed_r42room, @seed_r42post, @seed_now - INTERVAL 1 DAY);
SET @seed_inquiry3 = LAST_INSERT_ID();
INSERT INTO `api_room_inquiries` (`post_id`, `tenant_id`, `landlord_id`, `conversation_id`) VALUES
  (@seed_r42post, @seed_tenant19, @seed_owner3, @seed_inquiry3);
INSERT INTO `conversation_participants` (`conversation_id`, `user_id`, `joined_at`, `last_read_at`) VALUES
  (@seed_inquiry3, @seed_tenant19, @seed_now - INTERVAL 1 DAY, NULL),
  (@seed_inquiry3, @seed_owner3, @seed_now - INTERVAL 1 DAY, @seed_now - INTERVAL 20 MINUTE);
INSERT INTO `chat_messages` (`conversation_id`, `sender_id`, `client_message_key`, `message_type`, `content`, `sent_at`) VALUES
  (@seed_inquiry3, @seed_tenant19, UUID(), 'TEXT', 'Cho mình đặt lịch xem phòng Cầu Diễn. Mình muốn thử đi bộ từ ga đến phòng.', @seed_now - INTERVAL 20 MINUTE);
SET @seed_message = LAST_INSERT_ID();
INSERT INTO `api_conversation_read_cursors` (`conversation_id`, `user_id`, `last_message_id`) VALUES
  (@seed_inquiry3, @seed_owner3, @seed_message);
INSERT INTO `chat_messages` (`conversation_id`, `sender_id`, `client_message_key`, `message_type`, `content`, `sent_at`) VALUES
  (@seed_inquiry3, @seed_owner3, UUID(), 'TEXT', 'Bạn cứ gửi khung giờ tiện. Lối vào gần điểm dừng xe buýt, mình sẽ chỉ khi bạn đến.', @seed_now - INTERVAL 10 MINUTE);
SET @seed_message = LAST_INSERT_ID();
UPDATE `conversations` SET `last_message_id` = @seed_message, `last_message_at` = @seed_now - INTERVAL 10 MINUTE WHERE id = @seed_inquiry3;
INSERT INTO `room_viewing_proposals` (`room_id`, `house_id`, `conversation_id`, `tenant_id`, `landlord_id`, `client_request_key`, `starts_at`, `ends_at`, `notes`) VALUES
  (@seed_r42room, @seed_r42house, @seed_inquiry3, @seed_tenant19, @seed_owner3, UUID(), TIMESTAMP(@seed_today + INTERVAL 5 DAY, '09:00:00'), TIMESTAMP(@seed_today + INTERVAL 5 DAY, '09:00:00') + INTERVAL 30 MINUTE, 'Xem phòng Cầu Diễn, kiểm tra chỗ để xe đạp và đường đi bộ ra ga.');
SET @seed_viewing_proposal3 = LAST_INSERT_ID();

-- Tin chờ duyệt, bản nháp, báo cáo và thông báo gắn với nghiệp vụ.
INSERT INTO `posts` (`landlord_id`, `house_id`, `room_id`, `title`, `content`, `status`) VALUES
  (@seed_owner5, @seed_r58house, @seed_r58room, 'Căn hộ gần đường Hồ Xuân Hương, 45 m²', 'Nhắn trước giờ muốn đến xem để chủ nhà sắp xếp và xác nhận hướng nhìn của căn hộ.', 'PENDING_REVIEW');
INSERT INTO `posts` (`landlord_id`, `house_id`, `room_id`, `title`, `content`, `status`) VALUES
  (@seed_owner6, @seed_r59house, @seed_r59room, 'Phòng có gác gần đường Bình Kỳ, 24 m²', 'Dãy trọ ít phòng, phù hợp với người thích yên tĩnh. Mong người thuê hạn chế tụ tập gây ồn.', 'DRAFT');
INSERT INTO `reports` (`reporter_id`, `reported_post_id`, `type`, `reason`, `status`) VALUES
  (@seed_tenant10, @seed_r33post, 'VIOLATION', 'Bảng dịch vụ chưa ghi rõ phí gửi xe. Chủ trọ báo thu riêng khi mình hỏi trước lúc xem, mong tin cập nhật khoản này.', 'PENDING');
INSERT INTO `reports` (`reporter_id`, `reported_post_id`, `type`, `reason`, `status`, `resolution`, `handled_by_id`, `handled_at`, `created_at`) VALUES
  (@seed_tenant28, @seed_r22post, 'VIOLATION', 'Tin chưa ghi internet có trong tiền thuê hay thu thêm. Mình cần thông tin để dự trù chi phí ở ghép.', 'RESOLVED', 'Đã đối chiếu bảng dịch vụ của nhà trọ và hướng dẫn người thuê xem mục Dịch vụ áp dụng.', @seed_admin, @seed_now, @seed_now - INTERVAL 2 DAY);
SET @seed_resolved_report = LAST_INSERT_ID();
INSERT INTO `moderation_actions` (`actor_user_id`, `target_report_id`, `action`, `reason`, `before_snapshot`, `after_snapshot`, `occurred_at`) VALUES
  (@seed_admin, @seed_resolved_report, 'REPORT_RESOLVE', 'Đã đối chiếu bảng dịch vụ của nhà trọ và hướng dẫn người thuê xem mục Dịch vụ áp dụng.', '{"status":"INVESTIGATING"}', '{"status":"RESOLVED"}', @seed_now);
INSERT INTO `notifications` (`user_id`, `type`, `title`, `content`, `resource_type`, `resource_id`, `event_key`) VALUES
  (@seed_tenant4, 'VIEWING_SCHEDULED', 'Đã hẹn xem phòng Lương Thế Vinh', 'Chủ trọ sẽ chờ ở đầu hẻm 48 lúc 16 giờ. Bạn có thể nhắn lại nếu đến muộn.', 'ROOM_VIEWING', @seed_viewing0, CONCAT('khoi-tao:', 'VIEWING_SCHEDULED', ':', @seed_viewing0));
INSERT INTO `notifications` (`user_id`, `type`, `title`, `content`, `resource_type`, `resource_id`, `event_key`) VALUES
  (@seed_owner3, 'VIEWING_REQUESTED', 'Đề nghị xem phòng Trần Khát Chân', 'Quỳnh Anh xin xem phòng và kiểm tra khu bếp. Mở lịch xem để phản hồi.', 'ROOM_VIEWING_PROPOSAL', @seed_viewing_proposal1, CONCAT('khoi-tao:', 'VIEWING_REQUESTED', ':', @seed_viewing_proposal1));
INSERT INTO `notifications` (`user_id`, `type`, `title`, `content`, `resource_type`, `resource_id`, `event_key`) VALUES
  (@seed_tenant28, 'VIEWING_SCHEDULED', 'Đã hẹn xem phòng Đa Mặn', 'Lịch xem phòng đã được chốt. Chủ trọ sẽ chỉ chỗ để xe và lối mở cổng.', 'ROOM_VIEWING', @seed_viewing2, CONCAT('khoi-tao:', 'VIEWING_SCHEDULED', ':', @seed_viewing2));
INSERT INTO `notifications` (`user_id`, `type`, `title`, `content`, `resource_type`, `resource_id`, `event_key`) VALUES
  (@seed_owner3, 'VIEWING_REQUESTED', 'Đề nghị xem phòng Cầu Diễn', 'Phương Thảo muốn xem phòng và chỗ để xe đạp.', 'ROOM_VIEWING_PROPOSAL', @seed_viewing_proposal3, CONCAT('khoi-tao:', 'VIEWING_REQUESTED', ':', @seed_viewing_proposal3));
INSERT INTO `notifications` (`user_id`, `type`, `title`, `content`, `resource_type`, `resource_id`, `event_key`) VALUES
  (@seed_owner6, 'OCCUPANT_JOIN_REQUESTED', 'Yêu cầu bổ sung người ở tại Phạm Như Xương', 'Hải Yến và Ngọc Ánh đã xác nhận đồng ý ở chung. Yêu cầu chờ chủ trọ xem xét.', 'OCCUPANT_JOIN_REQUEST', @seed_join_request, CONCAT('khoi-tao:', 'OCCUPANT_JOIN_REQUESTED', ':', @seed_join_request));
INSERT INTO `notifications` (`user_id`, `type`, `title`, `content`, `resource_type`, `resource_id`, `event_key`) VALUES
  (@seed_owner4, 'CONTRACT_CHANGE_REQUESTED', 'Đề nghị gia hạn hợp đồng ở Tương Mai', 'Đức Thành muốn gia hạn thêm sáu tháng để tiếp tục đi làm ở khu vực này.', 'CONTRACT_CHANGE_REQUEST', @seed_renewal, CONCAT('khoi-tao:', 'CONTRACT_CHANGE_REQUESTED', ':', @seed_renewal));
INSERT INTO `notifications` (`user_id`, `type`, `title`, `content`, `resource_type`, `resource_id`, `event_key`) VALUES
  (@seed_tenant25, 'INVOICE_PAID', 'Đã ghi nhận thanh toán tiền phòng Phạm Như Xương', 'Chủ trọ đã xác nhận thanh toán tiền thuê, điện, nước, internet và vệ sinh khu chung của kỳ trước.', 'INVOICE', @seed_invoice231, CONCAT('khoi-tao:', 'INVOICE_PAID', ':', @seed_invoice231));

-- BEGIN TENANT01 WORKFLOW DATA
-- Kịch bản Nguyễn Minh An: thuê tại Thành Thái, đang tìm bạn ở cùng và khảo sát chỗ ở khác.
-- Khối này dùng được riêng trong một giao dịch. Định danh ổn định để không tạo bản trùng khi nạp lại.
-- Workbench có thể bật Safe Updates; chỉ tắt trong khối này rồi trả về giá trị ban đầu.
SET @t1_old_safe_updates = @@SESSION.sql_safe_updates;
SET SESSION sql_safe_updates = 0;
SET @t1_now = UTC_TIMESTAMP(6), @t1_today = DATE(UTC_TIMESTAMP() + INTERVAL 7 HOUR);
SET @t1_id = (SELECT u.id FROM users u JOIN tenants t ON t.id = u.id
              WHERE u.email = 'tenant01@troday.example' AND u.status = 'ACTIVE');
SELECT id INTO @t1_id FROM users WHERE id = @t1_id FOR UPDATE;
SET @t1_home = (SELECT c.id FROM contracts c JOIN room_tenants rt ON rt.id = c.representative_room_tenant_id
                WHERE c.contract_number = 'HD-79-001' AND c.status = 'ACTIVE' AND rt.tenant_id = @t1_id AND rt.status = 'ACTIVE');
SET @t1_roommate = (SELECT id FROM users WHERE email = 'tenant03@troday.example' AND status = 'ACTIVE');
SET @t1_incoming = (SELECT id FROM users WHERE email = 'tenant02@troday.example' AND status = 'ACTIVE');
SET @t1_outgoing = (SELECT id FROM users WHERE email = 'tenant11@troday.example' AND status = 'ACTIVE');

INSERT INTO roommate_requests (sender_id, receiver_id, scenario, target_contract_id, status, message, created_at, responded_at)
SELECT r.sender_id, r.receiver_id, 'JOIN_SYSTEM_ROOM', @t1_home, r.status, r.message, @t1_now - INTERVAL 7 DAY,
       CASE WHEN r.status = 'ACCEPTED' THEN @t1_now - INTERVAL 6 DAY END
FROM (
    SELECT @t1_incoming AS sender_id, @t1_id AS receiver_id, 'PENDING' AS status,
           'Mình làm gần đường Ba Tháng Hai và muốn chuyển về Diên Hồng. Phòng Thành Thái còn chỗ cho một người không bạn?' AS message
    UNION ALL SELECT @t1_id, @t1_outgoing, 'PENDING',
           'Mình đang ở đường Thành Thái và muốn chia phòng với một người. Nếu bạn đi làm thuận đường, mình có thể gửi ảnh góc bàn và lối để xe.'
    UNION ALL SELECT @t1_id, @t1_roommate, 'ACCEPTED',
           'Phòng mình ở Thành Thái còn một chỗ. Mình thường về trước 22 giờ, hai đứa có thể trao đổi cách chia phí sinh hoạt trước khi quyết định.'
) r
WHERE @t1_home IS NOT NULL AND r.sender_id IS NOT NULL AND r.receiver_id IS NOT NULL
  AND NOT EXISTS (
      SELECT 1 FROM roommate_requests existing
      WHERE existing.pair_low_id = LEAST(r.sender_id, r.receiver_id)
        AND existing.pair_high_id = GREATEST(r.sender_id, r.receiver_id)
        AND (existing.open_pair_key = 1 OR existing.message = r.message)
  );

SET @t1_connection = (SELECT id FROM roommate_requests
    WHERE pair_low_id = LEAST(@t1_id, @t1_roommate) AND pair_high_id = GREATEST(@t1_id, @t1_roommate)
      AND status = 'ACCEPTED' AND ended_at IS NULL AND target_contract_id = @t1_home LIMIT 1);
INSERT INTO conversations (type, roommate_request_id, created_at)
SELECT 'ROOMMATE', @t1_connection, @t1_now - INTERVAL 6 DAY
WHERE @t1_connection IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM conversations WHERE roommate_request_id = @t1_connection);

CREATE TEMPORARY TABLE seed_tenant01_contexts (
    scenario VARCHAR(24) PRIMARY KEY,
    post_id BIGINT,
    room_id BIGINT,
    house_id BIGINT,
    room_status VARCHAR(40),
    rent_amount DECIMAL(15,2),
    deposit_amount DECIMAL(15,2),
    peer_id BIGINT NOT NULL,
    conversation_id BIGINT,
    asked VARCHAR(500) NOT NULL,
    answered VARCHAR(500) NOT NULL,
    viewing_note VARCHAR(500)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO seed_tenant01_contexts (scenario, post_id, room_id, house_id, room_status, rent_amount, deposit_amount,
    peer_id, asked, answered, viewing_note)
SELECT s.scenario, p.id, p.room_id, p.house_id, r.status, r.rent_price, r.deposit_amount,
       p.landlord_id, s.asked, s.answered, s.viewing_note
FROM (
    SELECT 'scheduled' AS scenario, '224/36 Phố Lý Thường Kiệt, Phường Diên Hồng, Hồ Chí Minh' AS address,
           'Em muốn ghé xem phòng sau giờ làm và hỏi thêm về chỗ để xe. Em tới khoảng 17 giờ 30 được không ạ?' AS asked,
           'Được em. Chị sẽ chờ ở đầu hẻm 224. Em nhắn chị khi tới để chị dẫn vào xem phòng và chỗ gửi xe.' AS answered,
           'Gặp ở đầu hẻm 224 Lý Thường Kiệt, xem phòng và lối để xe máy.' AS viewing_note
    UNION ALL SELECT 'proposal', '48/13 Đường Lương Thế Vinh, Phường Tân Phú, Hồ Chí Minh',
           'Chị cho em hỏi buổi chiều em có thể xem gian bếp và chỗ phơi đồ ở phòng Lương Thế Vinh không ạ?',
           'Em gửi đề nghị giờ xem trong ứng dụng nhé. Chị kiểm tra lịch trước khi xác nhận.',
           'Xin xem căn phòng Lương Thế Vinh, kiểm tra bếp và chỗ phơi đồ chung.'
    UNION ALL SELECT 'decision', '320 Đường Trường Chinh, Phường Tân Bình, Hồ Chí Minh',
           'Em muốn ghé xem phòng Trường Chinh vào buổi sáng để xem ánh sáng và hỏi thêm về phí dịch vụ.',
           'Anh đã ghi nhận em tới xem. Khi nào cân nhắc xong, em cập nhật quyết định thuê giúp anh nhé.',
           'Đã xem phòng Trường Chinh và trao đổi về tiền cọc. Người thuê đang cân nhắc.'
    UNION ALL SELECT 'contract', '97/13 Đường Ung Văn Khiêm, Phường Thạnh Mỹ Tây, Hồ Chí Minh',
           'Em đã xem phòng và muốn chuyển đến sau khi trả chỗ ở hiện tại. Anh gửi giúp em hợp đồng để em xem điều khoản nhé.',
           'Anh gửi hợp đồng để em kiểm tra ngày nhận phòng và tiền cọc trước khi xác nhận.',
           'Đã xem phòng Ung Văn Khiêm và đồng ý thuê từ ngày nhận phòng ghi trên hợp đồng.'
) s
JOIN rental_houses h ON h.address = s.address
JOIN posts p ON p.id = (SELECT MIN(candidate.id) FROM posts candidate
                        WHERE candidate.house_id = h.id AND candidate.status = 'APPROVED')
JOIN rooms r ON r.id = p.room_id
WHERE @t1_id IS NOT NULL;

UPDATE seed_tenant01_contexts t
JOIN api_room_inquiries q ON q.post_id = t.post_id AND q.tenant_id = @t1_id AND q.landlord_id = t.peer_id
SET t.conversation_id = q.conversation_id;
INSERT INTO conversations (type, room_id, post_id, created_at)
SELECT 'ROOM_INQUIRY', t.room_id, t.post_id, @t1_now - INTERVAL 6 DAY
FROM seed_tenant01_contexts t WHERE t.conversation_id IS NULL;
INSERT INTO api_room_inquiries (post_id, tenant_id, landlord_id, conversation_id)
SELECT t.post_id, @t1_id, t.peer_id, c.id
FROM seed_tenant01_contexts t JOIN conversations c ON c.post_id = t.post_id AND c.room_id = t.room_id
  AND c.type = 'ROOM_INQUIRY' AND c.created_at = @t1_now - INTERVAL 6 DAY
WHERE t.conversation_id IS NULL;
UPDATE seed_tenant01_contexts t
JOIN api_room_inquiries q ON q.post_id = t.post_id AND q.tenant_id = @t1_id AND q.landlord_id = t.peer_id
SET t.conversation_id = q.conversation_id;

INSERT INTO seed_tenant01_contexts (scenario, peer_id, conversation_id, asked, answered)
SELECT 'roommate', @t1_roommate, c.id,
       'Mình có thể gặp bạn ở đầu hẻm Thành Thái sau 18 giờ. Mình sẽ gửi thêm một tin gần đó để bạn tiện so sánh.',
       'Mình rảnh sau 18 giờ 30. Mình sẽ qua xem chỗ để xe và mang theo danh sách các khoản cần chia để hai đứa tiện bàn.'
FROM conversations c WHERE c.roommate_request_id = @t1_connection;

INSERT INTO conversation_participants (conversation_id, user_id, joined_at)
SELECT c.id, IF(p.is_tenant, @t1_id, t.peer_id), c.created_at
FROM seed_tenant01_contexts t
JOIN conversations c ON c.id = t.conversation_id AND c.created_at = @t1_now - INTERVAL 6 DAY
CROSS JOIN (SELECT TRUE AS is_tenant UNION ALL SELECT FALSE) p;

INSERT INTO chat_messages (conversation_id, sender_id, client_message_key, message_type, content, sent_at)
SELECT c.id, IF(p.is_tenant, @t1_id, t.peer_id),
       CONCAT('c10a9185-bf8f-4673-b925-', LEFT(SHA2(CONCAT(t.scenario, ':', p.is_tenant), 256), 12)),
       'TEXT', IF(p.is_tenant, t.asked, t.answered),
       GREATEST(c.created_at, @t1_now - INTERVAL IF(t.scenario IN ('decision','contract'), 5, 1) DAY)
           + INTERVAL IF(p.is_tenant, 0, 5) MINUTE
FROM seed_tenant01_contexts t JOIN conversations c ON c.id = t.conversation_id
CROSS JOIN (SELECT TRUE AS is_tenant UNION ALL SELECT FALSE) p
WHERE (SELECT COUNT(*) FROM conversation_participants cp WHERE cp.conversation_id = c.id) = 2
  AND (SELECT COUNT(*) FROM conversation_participants cp WHERE cp.conversation_id = c.id
       AND cp.user_id IN (@t1_id, t.peer_id) AND cp.left_at IS NULL AND cp.deleted = FALSE) = 2
  AND NOT EXISTS (SELECT 1 FROM chat_messages m WHERE m.sender_id = IF(p.is_tenant, @t1_id, t.peer_id)
                  AND m.client_message_key = CONCAT('c10a9185-bf8f-4673-b925-', LEFT(SHA2(CONCAT(t.scenario, ':', p.is_tenant), 256), 12)));

SET @t1_nearby_post = (SELECT post_id FROM seed_tenant01_contexts WHERE scenario = 'scheduled');
INSERT INTO chat_messages (conversation_id, sender_id, client_message_key, message_type, shared_post_id, sent_at)
SELECT t.conversation_id, @t1_id, 'c10a9185-bf8f-4673-b925-000000000001', 'POST_SHARE', @t1_nearby_post, @t1_now - INTERVAL 20 HOUR
FROM seed_tenant01_contexts t
WHERE t.scenario = 'roommate' AND @t1_nearby_post IS NOT NULL
  AND EXISTS (SELECT 1 FROM conversation_participants cp WHERE cp.conversation_id = t.conversation_id
              AND cp.user_id = @t1_id AND cp.left_at IS NULL AND cp.deleted = FALSE)
  AND NOT EXISTS (SELECT 1 FROM chat_messages WHERE sender_id = @t1_id AND client_message_key = 'c10a9185-bf8f-4673-b925-000000000001');

UPDATE conversations c JOIN seed_tenant01_contexts t ON t.conversation_id = c.id
JOIN chat_messages m ON m.id = (SELECT latest.id FROM chat_messages latest
    WHERE latest.conversation_id = c.id ORDER BY latest.sent_at DESC, latest.id DESC LIMIT 1)
SET c.last_message_id = m.id, c.last_message_at = m.sent_at
WHERE NOT (c.last_message_id <=> m.id);

-- Ngày giờ lưu theo UTC. Lịch sắp tới ưu tiên 17:30 giờ Việt Nam và tránh lịch đã tồn tại.
SET @t1_scheduled = GREATEST(TIMESTAMP(@t1_today + INTERVAL 3 DAY, '10:30:00'),
    COALESCE((SELECT MAX(v.ends_at) + INTERVAL 30 MINUTE FROM room_viewing_requests v
              JOIN seed_tenant01_contexts t ON t.room_id = v.room_id
              WHERE t.scenario = 'scheduled' AND v.status = 'SCHEDULED'), @t1_now));
SET @t1_proposed = GREATEST(TIMESTAMP(@t1_today + INTERVAL 5 DAY, '10:30:00'),
    COALESCE((SELECT MAX(v.ends_at) + INTERVAL 30 MINUTE FROM room_viewing_requests v
              JOIN seed_tenant01_contexts t ON t.room_id = v.room_id
              WHERE t.scenario = 'proposal' AND v.status = 'SCHEDULED'), @t1_now));

INSERT INTO room_viewing_requests (room_id, house_id, conversation_id, tenant_id, created_by_id, starts_at, ends_at, notes)
SELECT t.room_id, t.house_id, t.conversation_id, @t1_id, t.peer_id, @t1_scheduled, @t1_scheduled + INTERVAL 30 MINUTE, t.viewing_note
FROM seed_tenant01_contexts t
WHERE t.scenario = 'scheduled' AND t.room_status = 'AVAILABLE'
  AND (SELECT COUNT(*) FROM conversation_participants cp WHERE cp.conversation_id = t.conversation_id
       AND cp.user_id IN (@t1_id, t.peer_id) AND cp.left_at IS NULL AND cp.deleted = FALSE) = 2
  AND NOT EXISTS (SELECT 1 FROM room_viewing_requests v WHERE v.conversation_id = t.conversation_id AND (v.notes = t.viewing_note OR v.status = 'SCHEDULED'));

INSERT INTO room_viewing_proposals (room_id, house_id, conversation_id, tenant_id, landlord_id, client_request_key, starts_at, ends_at, notes)
SELECT t.room_id, t.house_id, t.conversation_id, @t1_id, t.peer_id,
       'c10a9185-bf8f-4673-b925-000000000002', @t1_proposed, @t1_proposed + INTERVAL 30 MINUTE, t.viewing_note
FROM seed_tenant01_contexts t
WHERE t.scenario = 'proposal' AND t.room_status = 'AVAILABLE'
  AND (SELECT COUNT(*) FROM conversation_participants cp WHERE cp.conversation_id = t.conversation_id
       AND cp.user_id IN (@t1_id, t.peer_id) AND cp.left_at IS NULL AND cp.deleted = FALSE) = 2
  AND NOT EXISTS (SELECT 1 FROM room_viewing_proposals p WHERE p.tenant_id = @t1_id
                  AND (p.client_request_key = 'c10a9185-bf8f-4673-b925-000000000002'
                       OR (p.room_id = t.room_id AND p.status = 'PENDING')));

INSERT INTO room_viewing_requests (room_id, house_id, conversation_id, tenant_id, created_by_id, starts_at, ends_at,
    notes, status, attendance_confirmed_by_id, attendance_confirmed_at, rental_decision, rental_decided_by_id, rental_decided_at)
SELECT t.room_id, t.house_id, t.conversation_id, @t1_id, t.peer_id, @t1_now - INTERVAL 3 DAY,
       (@t1_now - INTERVAL 3 DAY) + INTERVAL 30 MINUTE, t.viewing_note, 'COMPLETED', t.peer_id, @t1_now - INTERVAL 2 DAY,
       IF(t.scenario = 'contract', 'AGREED', 'WAITING'), IF(t.scenario = 'contract', @t1_id, NULL),
       IF(t.scenario = 'contract', @t1_now - INTERVAL 1 DAY, NULL)
FROM seed_tenant01_contexts t
WHERE t.scenario IN ('decision','contract')
  AND (SELECT COUNT(*) FROM conversation_participants cp WHERE cp.conversation_id = t.conversation_id
       AND cp.user_id IN (@t1_id, t.peer_id) AND cp.left_at IS NULL) = 2
  AND NOT EXISTS (SELECT 1 FROM room_viewing_requests v WHERE v.conversation_id = t.conversation_id AND v.notes = t.viewing_note);

-- Hợp đồng mới bắt đầu sau thời gian dự kiến rời phòng hiện tại, có sẵn bản chờ người thuê phản hồi.
INSERT INTO contracts (contract_number, room_id, house_id, landlord_id, viewing_id, viewing_tenant_id,
    source, start_date, end_date, rent_amount, deposit_amount, created_at)
SELECT 'HD-79-UVK-001', t.room_id, t.house_id, t.peer_id, v.id, @t1_id, 'NEW_RENTAL',
       GREATEST(CAST(@t1_today AS DATE) + INTERVAL 30 DAY, COALESCE(home.end_date + INTERVAL 1 DAY, CAST(@t1_today AS DATE))),
       GREATEST(CAST(@t1_today AS DATE) + INTERVAL 30 DAY, COALESCE(home.end_date + INTERVAL 1 DAY, CAST(@t1_today AS DATE))) + INTERVAL 6 MONTH,
       t.rent_amount, t.deposit_amount, @t1_now
FROM seed_tenant01_contexts t
JOIN room_viewing_requests v ON v.conversation_id = t.conversation_id AND v.notes = t.viewing_note
LEFT JOIN contracts home ON home.id = @t1_home
WHERE t.scenario = 'contract' AND t.room_status = 'AVAILABLE' AND v.status = 'COMPLETED' AND v.rental_decision = 'AGREED'
  AND NOT EXISTS (SELECT 1 FROM contracts c WHERE c.contract_number = 'HD-79-UVK-001' OR c.live_room_id = t.room_id)
  AND NOT EXISTS (SELECT 1 FROM room_viewing_requests x WHERE x.room_id = t.room_id AND x.status = 'SCHEDULED')
  AND NOT EXISTS (SELECT 1 FROM room_viewing_proposals p WHERE p.room_id = t.room_id AND p.status = 'PENDING');
SET @t1_new_contract = (SELECT id FROM contracts WHERE contract_number = 'HD-79-UVK-001' AND created_at = @t1_now);
INSERT INTO room_tenants (contract_id, room_id, tenant_id, full_name, status, intake_source, planned_move_in_date)
SELECT c.id, c.room_id, u.id, u.full_name, 'PLANNED', 'INITIAL_CONTRACT', c.start_date
FROM contracts c JOIN users u ON u.id = @t1_id WHERE c.id = @t1_new_contract;
INSERT INTO contract_revisions (contract_id, revision_number, created_by_id, kind, status, start_date, end_date, effective_from,
    rent_amount, deposit_amount, content, members_snapshot, representative_room_tenant_id, landlord_confirmed_by_id, landlord_confirmed_at, sent_at)
SELECT c.id, 1, c.landlord_id, 'INITIAL', 'PENDING_CONFIRMATION', c.start_date, c.end_date, c.start_date,
       c.rent_amount, c.deposit_amount,
       CONCAT('Thuê phòng tại 97/13 Đường Ung Văn Khiêm. Bên thuê nhận chìa khóa và ghi chỉ số công tơ cùng chủ trọ vào ngày bắt đầu. ',
              'Tiền thuê ', c.rent_amount, ' đồng/tháng, thanh toán trước ngày 10. Tiền cọc ', c.deposit_amount,
              ' đồng. Hai bên đối chiếu các khoản điện, nước và cọc theo biên bản khi trả phòng.'),
       JSON_ARRAY(JSON_OBJECT('room_tenant_id', rt.id, 'tenant_id', rt.tenant_id, 'full_name', rt.full_name)),
       rt.id, c.landlord_id, @t1_now, @t1_now
FROM contracts c JOIN room_tenants rt ON rt.contract_id = c.id AND rt.tenant_id = @t1_id WHERE c.id = @t1_new_contract;
UPDATE contracts c JOIN contract_revisions rv ON rv.contract_id = c.id AND rv.revision_number = 1
SET c.representative_room_tenant_id = rv.representative_room_tenant_id, c.current_revision_id = rv.id, c.status = 'PENDING_CONFIRMATION'
WHERE c.id = @t1_new_contract;
UPDATE rooms r JOIN contracts c ON c.id = @t1_new_contract AND c.room_id = r.id
SET r.status = 'RESERVED';

INSERT INTO occupant_join_requests (contract_id, source_roommate_request_id, applicant_id, requested_by_id,
    representative_room_tenant_id, planned_move_in_date, representative_consented_by_id, representative_consented_at, message)
SELECT c.id, @t1_connection, @t1_roommate, @t1_id, c.representative_room_tenant_id, @t1_today + INTERVAL 14 DAY, @t1_id, @t1_now,
       'Hoàng Nam đã trao đổi với Minh An về chỗ để xe và cách chia phí sinh hoạt. Dự kiến chuyển vào phòng Thành Thái sau hai tuần.'
FROM contracts c
WHERE c.id = @t1_home AND @t1_connection IS NOT NULL AND @t1_today + INTERVAL 14 DAY BETWEEN c.start_date AND c.end_date
  AND NOT EXISTS (SELECT 1 FROM room_tenants rt WHERE rt.tenant_id = @t1_roommate AND rt.status = 'ACTIVE')
  AND NOT EXISTS (SELECT 1 FROM occupant_join_requests j WHERE j.contract_id = c.id AND j.applicant_id = @t1_roommate);

INSERT INTO favorite_posts (user_id, post_id)
SELECT @t1_id, t.post_id FROM seed_tenant01_contexts t
WHERE t.scenario IN ('scheduled','proposal') AND NOT EXISTS (
  SELECT 1 FROM favorite_posts f WHERE f.user_id = @t1_id AND f.post_id = t.post_id);
INSERT INTO room_search_profiles (tenant_id, details)
SELECT @t1_id, JSON_OBJECT('title','Phòng ở ghép gần Thành Thái','areaLabel','Diên Hồng, Hồ Chí Minh','provinceCode','79',
    'minArea',18,'maxRent',4600000,'minCapacity',2,'amenities',JSON_ARRAY(),
    'description','Mình đi xe buýt tới văn phòng eTown ở Trường Chinh. Tìm phòng ở lâu dài cho hai người đi làm, gần chợ Hoàng Hoa Thám, có ban công, cửa sổ, thang máy, máy giặt, máy lạnh và tủ lạnh.')
WHERE @t1_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM room_search_profiles WHERE tenant_id = @t1_id);
INSERT INTO room_saved_searches (tenant_id, details)
SELECT @t1_id, JSON_OBJECT('q','','provinceCode','79','maxRent',4600000,'minArea',15,'amenities','')
WHERE @t1_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM room_saved_searches WHERE tenant_id = @t1_id);

SET @t1_report_reason = 'Phần mô tả chưa ghi rõ phí giữ xe và cách tính tiền nước. Mong chủ trọ bổ sung để mình chuẩn bị ngân sách.';
INSERT INTO reports (reporter_id, reported_post_id, type, reason, status)
SELECT @t1_id, t.post_id, 'VIOLATION', @t1_report_reason, 'PENDING' FROM seed_tenant01_contexts t
WHERE t.scenario = 'decision' AND NOT EXISTS (
    SELECT 1 FROM reports r WHERE r.reporter_id = @t1_id AND r.reported_post_id = t.post_id AND r.reason = @t1_report_reason);

INSERT INTO notifications (user_id, type, title, content, resource_type, resource_id, event_key)
SELECT @t1_id, n.type, n.title, n.content, n.resource_type, n.resource_id, CONCAT('seed-tenant01:', n.type, ':', n.resource_id)
FROM (
    SELECT 'ROOMMATE_REQUESTED' AS type, 'Trần Ngọc Mai muốn kết nối ở ghép' AS title,
           'Mai muốn hỏi về chỗ ở tại Thành Thái. Bạn có thể phản hồi trong mục lời mời.' AS content,
           'ROOMMATE_REQUEST' AS resource_type, r.id AS resource_id
    FROM roommate_requests r WHERE r.sender_id = @t1_incoming AND r.receiver_id = @t1_id AND r.status = 'PENDING'
    UNION ALL SELECT 'NEW_MESSAGE', 'Hoàng Nam đã nhắn về việc ở ghép',
           'Hai bạn có thể tiếp tục trao đổi trong hội thoại và chia sẻ tin phòng.', 'CONVERSATION', t.conversation_id
    FROM seed_tenant01_contexts t WHERE t.scenario = 'roommate'
    UNION ALL SELECT 'VIEWING_SCHEDULED', 'Đã hẹn xem phòng Lý Thường Kiệt',
           'Chủ trọ hẹn gặp tại đầu hẻm 224. Mở lịch xem để kiểm tra giờ hẹn.', 'ROOM_VIEWING', v.id
    FROM room_viewing_requests v WHERE v.tenant_id = @t1_id AND v.status = 'SCHEDULED'
      AND v.notes = 'Gặp ở đầu hẻm 224 Lý Thường Kiệt, xem phòng và lối để xe máy.'
    UNION ALL SELECT 'CONTRACT_SENT', 'Hợp đồng phòng Ung Văn Khiêm chờ xác nhận',
           'Bạn có thể đọc điều khoản, xác nhận hoặc gửi góp ý cho chủ trọ.', 'CONTRACT', @t1_new_contract
) n
WHERE n.resource_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM notifications existing WHERE existing.user_id = @t1_id
      AND existing.event_key = CONCAT('seed-tenant01:', n.type, ':', n.resource_id));

DROP TEMPORARY TABLE seed_tenant01_contexts;
SET SESSION sql_safe_updates = @t1_old_safe_updates;
-- END TENANT01 WORKFLOW DATA

-- BEGIN AN NHIEN DEMO
-- Kịch bản nhà nhiều phòng. Chỉ nạp một lần sau bộ mẫu gốc, cùng giao dịch.
-- Tra khóa theo email, mã hợp đồng và số phòng để dùng được cả khi ID đã thay đổi.
SET @an_safe = @@SESSION.sql_safe_updates, @an_now = UTC_TIMESTAMP(6);
SET SESSION sql_safe_updates = 0;
SET @an_today = DATE(@an_now + INTERVAL 7 HOUR);
SET @an_month = CAST(DATE_FORMAT(@an_today,'%Y-%m-01') AS DATE);
SET @an_admin = (SELECT a.id FROM admins a JOIN users u ON u.id=a.id WHERE u.email='admin@troday.example');
SET @an_owner = (SELECT l.id FROM landlords l JOIN users u ON u.id=l.id WHERE u.email='landlord01@troday.example');

CREATE TEMPORARY TABLE seed_an_people (
    n INT PRIMARY KEY, full_name VARCHAR(100), gender VARCHAR(10), occupation VARCHAR(100),
    bio VARCHAR(500), user_id BIGINT
) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
INSERT INTO seed_an_people(n,full_name,gender,occupation,bio) VALUES
 (37,'Ngô Quỳnh Chi','FEMALE','Kỹ thuật viên xét nghiệm','Mình chuyển đi để tiện làm ca đêm, đã bàn giao việc nhận hóa đơn A101 cho Hân.'),
 (38,'Trần Gia Hân','FEMALE','Nhân viên kế toán','Mình theo dõi chỉ số công tơ và chia tiền phòng A101 với Liên mỗi tháng.'),
 (39,'Bùi Thanh Tùng','MALE','Kỹ sư thiết kế','Mình làm việc tại nhà ba ngày mỗi tuần, đang cần chỗ đặt bàn vẽ.'),
 (40,'Phan Khánh Ly','FEMALE','Giáo viên tiếng Anh','Sắp chuyển công tác nên mình cần hẹn ngày trả phòng và bàn giao chìa khóa.'),
 (41,'Lý Hữu Phát','MALE','Nhân viên kho','Mình đã thuê hết kỳ, đang thu xếp xe chuyển đồ và hẹn chủ nhà kiểm kê.'),
 (42,'Võ Bảo Ngân','FEMALE','Dược sĩ','Mình đã ký hợp đồng và sẽ nhận phòng gần nơi làm việc.'),
 (43,'Đinh Hoàng Duy','MALE','Sinh viên kiến trúc','Mình cần bạn ở ghép biết giữ yên tĩnh khi làm đồ án và chia lịch dọn bếp.'),
 (44,'Mai Minh Khoa','MALE','Sinh viên xây dựng','Mình đi học bằng xe đạp, muốn chia đôi tiền thuê và tự nấu bữa tối.'),
 (45,'Hồ Thanh Trúc','FEMALE','Biên tập viên','Mình cần phòng gần đường Thành Thái, ưu tiên cửa sổ thoáng và có chỗ phơi đồ.'),
 (46,'Phạm Ngọc Yên','FEMALE','Chuyên viên thiết kế','Đã bàn giao phòng cũ, đang tìm chỗ ở gần văn phòng mới.'),
 (47,'Lê Đình Khôi','MALE','Quản lý nhà cho thuê','Mình vừa tiếp quản nhà của gia đình và đang chờ xét hồ sơ chủ trọ.'),
 (48,'Châu Minh Vũ','MALE','Cộng tác viên quảng cáo','Tài khoản mẫu dùng để kiểm tra quy trình mở khóa sau khi xử lý báo cáo.'),
 (49,'Nguyễn Ngọc Liên','FEMALE','Nhân viên hành chính','Mình đang hoàn thiện giấy tờ để cho thuê phòng trống ở quê trong thời gian ở cùng Hân.');
INSERT INTO users(email,password_hash,full_name,role,created_at)
SELECT CONCAT('tenant',n,'@troday.example'),SHA2('123456',256),full_name,'TENANT',@an_month - INTERVAL 7 MONTH
FROM seed_an_people ORDER BY n;
UPDATE seed_an_people p JOIN users u ON u.email=CONCAT('tenant',p.n,'@troday.example') SET p.user_id=u.id;
INSERT INTO tenants(id) SELECT user_id FROM seed_an_people;
INSERT INTO personal_profiles(user_id,gender,occupation,bio)
SELECT user_id,gender,occupation,bio FROM seed_an_people;
UPDATE users u JOIN seed_an_people p ON p.user_id=u.id AND p.n=48
SET u.status='LOCKED',u.locked_at=@an_now - INTERVAL 1 DAY,u.locked_by_id=@an_admin,
    u.lock_reason='Gửi nhiều lời mời quảng cáo trùng lặp sau khi đã được nhắc nhở.';

-- Giấy tờ chỉ dùng PDF giả lập, không chứa số định danh hay chứng từ thật.
SET @an_pdf_hash='fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd';
INSERT INTO files(owner_user_id,storage_key,original_name,mime_type,size_bytes,sha256,purpose,status)
SELECT user_id,CONCAT('du-lieu-khoi-tao/an-nhien/HS-',n,'.pdf'),CONCAT('Ho-so-',n,'.pdf'),
       'application/pdf',647,@an_pdf_hash,'IDENTITY','ACTIVE'
FROM seed_an_people WHERE n IN (38,43,44,45,47,49);
INSERT INTO landlord_verifications(applicant_user_id,identity_number,identity_file_id,status,reviewed_by_id,reviewed_at,rejection_reason)
SELECT p.user_id,CONCAT('HS-CT-0',p.n),f.id,IF(n=47,'PENDING','REJECTED'),
       IF(n=49,@an_admin,NULL),IF(n=49,@an_now,NULL),IF(n=49,'Bản chụp bị lóa, vui lòng gửi lại trang có họ tên và ngày cấp.',NULL)
FROM seed_an_people p JOIN files f ON f.storage_key=CONCAT('du-lieu-khoi-tao/an-nhien/HS-',n,'.pdf') WHERE n IN (47,49);
INSERT INTO tenant_identity_verifications(tenant_id,identity_number,identity_file_id,status,reviewed_by_id,reviewed_at)
SELECT p.user_id,CONCAT('HS-NT-0',p.n),f.id,IF(n=45,'PENDING','APPROVED'),
       IF(n=45,NULL,@an_admin),IF(n=45,NULL,@an_now)
FROM seed_an_people p JOIN files f ON f.storage_key=CONCAT('du-lieu-khoi-tao/an-nhien/HS-',n,'.pdf') WHERE n IN (38,43,44,45);

INSERT INTO rental_houses(landlord_id,name,address,province_code,locality_code,area_label,creation_key,created_at) VALUES
 (@an_owner,'Nhà trọ An Nhiên','18/6 Thành Thái, phường Diên Hồng, TP. Hồ Chí Minh','79','27169','Diên Hồng','demo-an-nhien',@an_month - INTERVAL 7 MONTH),
 (@an_owner,'Nhà trọ Vườn Nắng','24/8 Lũy Bán Bích, phường Tân Phú, TP. Hồ Chí Minh','79','27031','Tân Phú','demo-vuon-nang',@an_now - INTERVAL 3 DAY),
 (@an_owner,'Nhà trọ Bờ Tre','15/2 đường số 8, phường Bình Thạnh, TP. Hồ Chí Minh','79','26929','Bình Thạnh','demo-bo-tre',@an_now - INTERVAL 4 DAY);
SET @an_house=(SELECT id FROM rental_houses WHERE landlord_id=@an_owner AND creation_key='demo-an-nhien');
INSERT INTO files(owner_user_id,storage_key,original_name,mime_type,size_bytes,sha256,purpose,status)
SELECT @an_owner,CONCAT('du-lieu-khoi-tao/an-nhien/',creation_key,'.pdf'),CONCAT(creation_key,'.pdf'),
       'application/pdf',647,@an_pdf_hash,'LANDLORD_PROOF','ACTIVE'
FROM rental_houses WHERE landlord_id=@an_owner AND creation_key IN ('demo-an-nhien','demo-vuon-nang','demo-bo-tre');
INSERT INTO rental_house_verifications(house_id,applicant_landlord_id,house_version,house_snapshot,right_type,scope_description,valid_from,submitted_at)
SELECT id,@an_owner,verification_version,JSON_OBJECT('name',name,'address',address,'provinceCode',province_code,
       'localityCode',locality_code,'latitude',latitude,'longitude',longitude),'OWNER',
       CONCAT('Cho thuê và quản lý toàn bộ các phòng tại ',name,'.'),DATE(created_at),created_at
FROM rental_houses WHERE landlord_id=@an_owner AND creation_key IN ('demo-an-nhien','demo-vuon-nang','demo-bo-tre');
INSERT INTO house_verification_documents(verification_id,file_id,document_type)
SELECT v.id,f.id,'OWNER_PROOF' FROM rental_house_verifications v JOIN rental_houses h ON h.id=v.house_id
JOIN files f ON f.storage_key=CONCAT('du-lieu-khoi-tao/an-nhien/',h.creation_key,'.pdf')
WHERE h.landlord_id=@an_owner AND h.creation_key IN ('demo-an-nhien','demo-vuon-nang','demo-bo-tre');
SET @an_proof=(SELECT id FROM rental_house_verifications WHERE house_id=@an_house);
CALL _v5_validate_house_documents(@an_proof);
UPDATE rental_house_verifications SET status='APPROVED',reviewed_by_id=@an_admin,reviewed_at=@an_month - INTERVAL 6 MONTH,
       evidence_checked_at=@an_month - INTERVAL 6 MONTH WHERE id=@an_proof;
UPDATE rental_house_verifications v JOIN rental_houses h ON h.id=v.house_id
SET v.status='REJECTED',v.reviewed_by_id=@an_admin,v.reviewed_at=@an_now,v.rejection_reason='Địa chỉ trên hồ sơ thiếu số hẻm, vui lòng bổ sung trang địa chỉ đầy đủ.'
WHERE h.landlord_id=@an_owner AND h.creation_key='demo-bo-tre';

INSERT INTO rooms(house_id,room_number,area,rent_price,deposit_amount,max_occupants,allow_additional_occupants,status,notes) VALUES
 (@an_house,'A101',30,4200000,4200000,3,1,'AVAILABLE','Hai người đang ở, cửa sổ nhìn ra sân trong.'),
 (@an_house,'A102',22,3200000,3200000,2,1,'AVAILABLE','Tầng trệt, có lối đi riêng.'),
 (@an_house,'A103',20,3100000,3100000,2,0,'AVAILABLE','Phòng đơn cạnh khu giặt.'),
 (@an_house,'A201',24,3600000,3600000,2,0,'AVAILABLE','Chờ bàn giao chìa khóa sau kỳ thuê.'),
 (@an_house,'A202',26,3800000,3800000,2,1,'AVAILABLE','Đã vệ sinh và kiểm tra công tơ.'),
 (@an_house,'A203',28,4000000,3800000,2,1,'AVAILABLE','Đủ chỗ cho hai bàn học, có kệ bếp.'),
 (@an_house,'A301',32,4500000,4500000,3,1,'AVAILABLE','Có ban công và góc làm việc rộng.'),
 (@an_house,'A302',25,3600000,3600000,2,0,'MAINTENANCE','Đang thay đường ống cấp nước, tạm ngừng nhận khách.'),
 (@an_house,'A303',24,3500000,3500000,2,1,'AVAILABLE','Cửa sổ hướng Đông, bếp riêng và sân phơi chung.'),
 (@an_house,'A304',27,3900000,3900000,2,1,'AVAILABLE','Đã kiểm kê sau khi khách trả phòng, chờ xác nhận lại tin.');
INSERT INTO house_services(house_id,name,unit,default_unit_price,default_calculation_method,is_active) VALUES
 (@an_house,'Tiền điện','kWh',3500,'METERED',1),(@an_house,'Tiền nước','m³',18000,'METERED',1),
 (@an_house,'Internet','phòng/tháng',90000,'PER_ROOM',1),(@an_house,'Vệ sinh khu chung','người/tháng',25000,'PER_PERSON',1),
 (@an_house,'Giặt sấy','phòng/tháng',120000,'PER_ROOM',0);
INSERT INTO room_services(room_id,house_id,house_service_id,unit_price_override,is_active)
SELECT r.id,r.house_id,h.id,CASE WHEN h.name='Internet' AND r.room_number='A301' THEN 0
    WHEN h.name='Internet' AND r.room_number='A203' THEN 70000 END,
    NOT (r.room_number='A302' AND h.name='Internet')
FROM rooms r JOIN house_services h ON h.house_id=r.house_id WHERE r.house_id=@an_house ORDER BY r.id,h.id;

-- Bảy hợp đồng giấy có ngày tương đối. A203 gia hạn từ đầu tháng, A202 chờ nhận phòng.
CREATE TEMPORARY TABLE seed_an_leases (
    code VARCHAR(10) PRIMARY KEY, person INT, starts DATE, ends DATE, room_id BIGINT,
    rent DECIMAL(15,2), deposit DECIMAL(15,2), contract_id BIGINT, member_id BIGINT,
    rev_id BIGINT, terms JSON
) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
INSERT INTO seed_an_leases(code,person,starts,ends) VALUES
 ('A101',37,@an_month - INTERVAL 5 MONTH,@an_month + INTERVAL 7 MONTH - INTERVAL 1 DAY),
 ('A102',39,@an_month - INTERVAL 4 MONTH,@an_month + INTERVAL 8 MONTH - INTERVAL 1 DAY),
 ('A103',40,@an_month - INTERVAL 3 MONTH,@an_month + INTERVAL 3 MONTH - INTERVAL 1 DAY),
 ('A201',41,@an_month - INTERVAL 5 MONTH,@an_today - INTERVAL 1 DAY),
 ('A202',42,@an_today,@an_today + INTERVAL 6 MONTH - INTERVAL 1 DAY),
 ('A203',43,@an_month - INTERVAL 5 MONTH,@an_month - INTERVAL 1 DAY),
 ('A304',46,@an_month - INTERVAL 3 MONTH,@an_month + INTERVAL 3 MONTH - INTERVAL 1 DAY);
UPDATE seed_an_leases l JOIN rooms r ON r.house_id=@an_house AND r.room_number=l.code
SET l.room_id=r.id,l.rent=IF(l.code='A203',3800000,r.rent_price),l.deposit=r.deposit_amount;
-- Lưu bảng giá trước khi áp dụng ưu đãi Internet ở kỳ gia hạn.
UPDATE seed_an_leases l SET terms=(
    SELECT JSON_ARRAYAGG(JSON_OBJECT('roomServiceId',s.room_service_id,'houseServiceId',s.house_service_id,
           'name',s.name,'unit',s.unit,'calculationMethod',s.calculation_method,
           'unitPrice',CAST(IF(l.code='A203' AND s.name='Internet',90000,s.unit_price) AS CHAR)))
    FROM active_room_services s WHERE s.room_id=l.room_id);
INSERT INTO files(owner_user_id,storage_key,original_name,mime_type,size_bytes,sha256,purpose,status)
SELECT @an_owner,CONCAT('du-lieu-khoi-tao/an-nhien/HD-AN-',code,'.pdf'),CONCAT('HD-AN-',code,'.pdf'),
       'application/pdf',647,@an_pdf_hash,'CONTRACT','ACTIVE' FROM seed_an_leases;
INSERT INTO contracts(contract_number,room_id,house_id,landlord_id,paper_document_file_id,source,start_date,end_date,rent_amount,deposit_amount,created_at)
SELECT CONCAT('HD-AN-',code),room_id,@an_house,@an_owner,f.id,'PAPER_IMPORT',starts,ends,rent,deposit,starts - INTERVAL 2 DAY
FROM seed_an_leases l JOIN files f ON f.storage_key=CONCAT('du-lieu-khoi-tao/an-nhien/HD-AN-',code,'.pdf') ORDER BY code;
UPDATE seed_an_leases l JOIN contracts c ON c.contract_number=CONCAT('HD-AN-',l.code) SET l.contract_id=c.id;
INSERT INTO room_tenants(contract_id,room_id,tenant_id,full_name,gender,intake_source,status,planned_move_in_date,created_at)
SELECT l.contract_id,l.room_id,p.user_id,p.full_name,p.gender,'PAPER_IMPORT','PLANNED',l.starts,l.starts - INTERVAL 2 DAY
FROM seed_an_leases l JOIN seed_an_people p ON p.n=l.person OR (l.code='A101' AND p.n IN (38,49));
UPDATE seed_an_leases l JOIN seed_an_people p ON p.n=l.person
JOIN room_tenants t ON t.contract_id=l.contract_id AND t.tenant_id=p.user_id SET l.member_id=t.id;
INSERT INTO contract_revisions(contract_id,revision_number,created_by_id,kind,status,start_date,end_date,effective_from,
    rent_amount,deposit_amount,content,members_snapshot,service_terms_snapshot,representative_room_tenant_id,document_file_id,created_at)
SELECT l.contract_id,1,@an_owner,'PAPER_IMPORT','IMPORTED',l.starts,l.ends,l.starts,l.rent,l.deposit,
       CONCAT('Thuê phòng ',l.code,' tại nhà trọ An Nhiên. Đại diện bên thuê là ',p.full_name,
              '. Tiền thuê ',CAST(l.rent AS UNSIGNED),' đồng/tháng, cọc ',CAST(l.deposit AS UNSIGNED),
              ' đồng. Điện 3.500 đồng/kWh, nước 18.000 đồng/m³, Internet 90.000 đồng/phòng và vệ sinh 25.000 đồng/người mỗi tháng. ',
              'Hai bên chốt chỉ số công tơ cuối kỳ và đối chiếu tiền cọc khi trả chìa khóa.'),
       (SELECT JSON_ARRAYAGG(JSON_OBJECT('id',t.id,'tenantId',t.tenant_id,'fullName',t.full_name,'representative',t.id=l.member_id))
        FROM room_tenants t WHERE t.contract_id=l.contract_id),
       l.terms,l.member_id,c.paper_document_file_id,c.created_at
FROM seed_an_leases l JOIN seed_an_people p ON p.n=l.person JOIN contracts c ON c.id=l.contract_id;
UPDATE seed_an_leases l JOIN contract_revisions v ON v.contract_id=l.contract_id SET l.rev_id=v.id;
UPDATE contracts c JOIN seed_an_leases l ON c.id=l.contract_id
SET c.representative_room_tenant_id=l.member_id,c.current_revision_id=l.rev_id,c.status='CONFIRMED';
UPDATE room_tenants t JOIN seed_an_leases l ON l.contract_id=t.contract_id
SET t.status='ACTIVE',t.move_in_date=l.starts,t.move_in_confirmed_by_id=@an_owner,t.move_in_confirmed_at=l.starts
WHERE l.code<>'A202';
UPDATE contracts c JOIN seed_an_leases l ON c.id=l.contract_id
SET c.status='ACTIVE',c.activated_at=l.starts WHERE l.code<>'A202';
UPDATE rooms r JOIN seed_an_leases l ON r.id=l.room_id SET r.status=IF(l.code='A202','RESERVED','OCCUPIED');

-- A101 chuyển đại diện cho Hân khi Chi rời phòng. Lịch sử cũ và mới tiếp nối nhau.
SET @an_c101=(SELECT contract_id FROM seed_an_leases WHERE code='A101');
SET @an_handover=UTC_TIMESTAMP(6);
SET @an_old_history=(SELECT id FROM contract_representative_history WHERE contract_id=@an_c101 AND is_current);
SET @an_han=(SELECT user_id FROM seed_an_people WHERE n=38);
SET @an_new_rep=(SELECT id FROM room_tenants WHERE contract_id=@an_c101 AND tenant_id=@an_han);
UPDATE contract_representative_history SET is_current=FALSE,ended_at=@an_handover,ended_by_id=@an_owner,
    end_reason='Chi chuyển chỗ ở để thuận tiện làm ca đêm.' WHERE id=@an_old_history;
INSERT INTO contract_representative_history(contract_id,room_tenant_id,tenant_id,name_snapshot,event_type,previous_history_id,
    previous_room_tenant_id,basis_revision_id,started_at,recorded_by_id,reason,consent_method,consent_recorded_by_id,consent_recorded_at)
SELECT contract_id,@an_new_rep,@an_han,'Trần Gia Hân','HANDOVER',@an_old_history,member_id,rev_id,@an_handover,@an_owner,
       'Hân nhận bàn giao công tơ và theo dõi hóa đơn từ kỳ này.','LANDLORD_RECORDED',@an_owner,@an_handover
FROM seed_an_leases WHERE code='A101';
UPDATE contracts SET representative_room_tenant_id=@an_new_rep WHERE id=@an_c101;
UPDATE room_tenants t JOIN seed_an_leases l ON t.id=l.member_id AND l.code IN ('A101','A304')
SET t.status='LEFT',t.move_out_date=@an_today,t.move_out_confirmed_by_id=@an_owner,t.move_out_confirmed_at=@an_handover;
-- A304 đã tất toán và trả phòng. A201 hết hạn nhưng chưa trả, phải giữ OCCUPIED.
UPDATE contracts c JOIN seed_an_leases l ON l.contract_id=c.id AND l.code IN ('A201','A304')
SET c.status=IF(l.code='A201','EXPIRED','TERMINATED'),c.closed_at=UTC_TIMESTAMP(6),
    c.closure_reason=IF(l.code='A201','Hết kỳ thuê, chờ kiểm kê tài sản.','Hai bên đã đối chiếu công tơ, hoàn cọc và nhận lại chìa khóa.');
UPDATE rooms SET status='AVAILABLE' WHERE house_id=@an_house AND room_number='A304';

-- A203 có hai phiên bản. Giá mới bắt đầu trọn tháng, giữ nguyên cọc và giá đã phát hành.
SET @an_c203=(SELECT contract_id FROM seed_an_leases WHERE code='A203');
SET @an_duy=(SELECT user_id FROM seed_an_people WHERE n=43);
SET @an_renew_end=@an_month + INTERVAL 6 MONTH - INTERVAL 1 DAY;
INSERT INTO contract_revisions(contract_id,revision_number,created_by_id,kind,status,start_date,end_date,effective_from,
    rent_amount,deposit_amount,content,members_snapshot,service_terms_snapshot,representative_room_tenant_id,
    landlord_confirmed_by_id,tenant_confirmed_by_id,landlord_confirmed_at,tenant_confirmed_at,sent_at,applied_at,created_at)
SELECT l.contract_id,2,@an_owner,'RENEWAL','CONFIRMED',l.starts,@an_renew_end,@an_month - INTERVAL 1 DAY,
       4000000,l.deposit,CONCAT('Gia hạn sáu tháng từ ',DATE_FORMAT(@an_month,'%d/%m/%Y'),
       '. Giá thuê 4.000.000 đồng/tháng, Internet 70.000 đồng/phòng/tháng. Giữ nguyên cọc và các khoản khác.'),
       v.members_snapshot,
       (SELECT JSON_ARRAYAGG(JSON_OBJECT('roomServiceId',s.room_service_id,'houseServiceId',s.house_service_id,
        'name',s.name,'unit',s.unit,'calculationMethod',s.calculation_method,'unitPrice',CAST(s.unit_price AS CHAR)))
        FROM active_room_services s WHERE s.room_id=l.room_id),
       l.member_id,@an_owner,@an_duy,@an_month - INTERVAL 3 DAY,@an_month - INTERVAL 2 DAY,
       @an_month - INTERVAL 3 DAY,@an_month - INTERVAL 1 DAY,@an_month - INTERVAL 3 DAY
FROM seed_an_leases l JOIN contract_revisions v ON v.id=l.rev_id WHERE l.code='A203';
SET @an_renew=LAST_INSERT_ID();
INSERT INTO contract_change_requests(contract_id,requested_by_id,representative_room_tenant_id,base_revision_id,proposed_revision_id,
    type,status,requested_effective_date,proposal_snapshot,message,reviewed_by_id,tenant_confirmed_by_id,applied_by_id,
    reviewed_at,tenant_confirmed_at,applied_at,created_at)
SELECT l.contract_id,@an_duy,l.member_id,l.rev_id,@an_renew,'RENEWAL','COMPLETED',v.effective_from,
       JSON_OBJECT('reason','Ở thêm một học kỳ.','newEndDate',DATE_FORMAT(v.end_date,'%Y-%m-%d'),
         'priceFrom',DATE_FORMAT(@an_month,'%Y-%m-%d'),'rent_amount','4000000.00','deposit_amount','3800000.00','serviceTerms',v.service_terms_snapshot),
       'Ở thêm một học kỳ.',@an_owner,@an_duy,@an_owner,v.landlord_confirmed_at,v.tenant_confirmed_at,v.applied_at,@an_month - INTERVAL 5 DAY
FROM seed_an_leases l JOIN contract_revisions v ON v.id=@an_renew WHERE l.code='A203';
UPDATE contract_revisions SET status='SUPERSEDED' WHERE contract_id=@an_c203 AND revision_number=1;
UPDATE contracts SET end_date=@an_renew_end,rent_amount=4000000,current_revision_id=@an_renew WHERE id=@an_c203;

-- Chủ trọ có thể áp dụng chuyển phòng ngay. Internet A301 đã gồm trong giá thuê.
SET @an_target=(SELECT id FROM rooms WHERE house_id=@an_house AND room_number='A301');
INSERT INTO contract_change_requests(contract_id,requested_by_id,representative_room_tenant_id,base_revision_id,target_room_id,
    type,status,requested_effective_date,proposal_snapshot,message,reviewed_by_id,reviewed_at,tenant_confirmed_by_id,tenant_confirmed_at,created_at)
SELECT l.contract_id,p.user_id,l.member_id,l.rev_id,@an_target,'TRANSFER','READY_TO_APPLY',@an_today,
       JSON_OBJECT('reason','Cần thêm diện tích đặt bàn vẽ.','content','Chuyển sang A301, bù chênh lệch tiền cọc khi nhận chìa khóa. Internet đã gồm trong giá thuê.',
         'end_date',DATE_FORMAT(l.ends,'%Y-%m-%d'),'rent_amount','4500000.00','deposit_amount','4500000.00',
         'serviceTerms',(SELECT JSON_ARRAYAGG(JSON_OBJECT('roomServiceId',s.room_service_id,'houseServiceId',s.house_service_id,
           'name',s.name,'unit',s.unit,'calculationMethod',s.calculation_method,'unitPrice',CAST(s.unit_price AS CHAR)))
           FROM active_room_services s WHERE s.room_id=@an_target)),
       'Cần thêm diện tích đặt bàn vẽ.',@an_owner,@an_now - INTERVAL 1 DAY,p.user_id,@an_now,@an_now - INTERVAL 2 DAY
FROM seed_an_leases l JOIN seed_an_people p ON p.n=l.person WHERE l.code='A102';
SET @an_transfer=LAST_INSERT_ID();
INSERT INTO contract_change_requests(contract_id,requested_by_id,representative_room_tenant_id,base_revision_id,type,status,
    requested_effective_date,proposal_snapshot,message,reviewed_by_id,reviewed_at,expires_at,created_at)
SELECT l.contract_id,p.user_id,l.member_id,l.rev_id,'TERMINATION','APPROVED_WAITING_CONFIRMATION',
       @an_today + INTERVAL 10 DAY,JSON_OBJECT('reason','Chuyển công tác, xin trả phòng sớm.'),
       'Chuyển công tác, xin trả phòng sớm.',@an_owner,@an_now - INTERVAL 12 HOUR,@an_now + INTERVAL 36 HOUR,@an_now - INTERVAL 1 DAY
FROM seed_an_leases l JOIN seed_an_people p ON p.n=l.person WHERE l.code='A103';
SET @an_termination=LAST_INSERT_ID();

-- Hóa đơn nối tiếp chỉ số. Mỗi dòng lấy giá từ đúng phiên bản, không lấy lại giá niêm yết.
CREATE TEMPORARY TABLE seed_an_bills (
    code VARCHAR(10), months_ago INT, people INT, state VARCHAR(12), kwh_start INT, kwh_end INT,
    water_start INT, water_end INT, invoice_id BIGINT, PRIMARY KEY(code,months_ago)
) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
INSERT INTO seed_an_bills(code,months_ago,people,state,kwh_start,kwh_end,water_start,water_end) VALUES
 ('A101',2,3,'PAID',730,818,120,129), ('A101',1,3,'PAID',818,901,129,137),
 ('A101',0,2,'CANCELLED',901,998,137,143),
 ('A102',1,1,'PAID',124,168,63,66), ('A103',1,1,'OVERDUE',252,308,41,45),
 ('A103',0,1,'DRAFT',308,353,45,49),
 ('A203',1,1,'PAID',566,625,78,82), ('A203',0,1,'UNPAID',625,676,82,87);
INSERT INTO invoices(contract_id,room_id,contract_revision_id,payer_room_tenant_id,payer_snapshot,
    billing_period,due_date,occupant_count_at_billing,created_by_id,created_at)
SELECT l.contract_id,l.room_id,IF(b.months_ago=0,c.current_revision_id,l.rev_id),t.id,
       JSON_OBJECT('fullName',t.full_name,'tenantId',t.tenant_id,'roomTenantId',t.id),
       DATE_SUB(@an_month,INTERVAL b.months_ago MONTH),
       IF(b.months_ago=0,@an_today + INTERVAL 7 DAY,DATE_SUB(@an_month,INTERVAL b.months_ago MONTH) + INTERVAL 9 DAY),
       b.people,@an_owner,IF(b.months_ago=0,UTC_TIMESTAMP(6),DATE_SUB(@an_month,INTERVAL b.months_ago MONTH) + INTERVAL 1 DAY)
FROM seed_an_bills b JOIN seed_an_leases l ON l.code=b.code JOIN contracts c ON c.id=l.contract_id
JOIN room_tenants t ON t.id=IF(b.months_ago=0,c.representative_room_tenant_id,l.member_id)
ORDER BY b.months_ago DESC,b.code;
UPDATE seed_an_bills b JOIN seed_an_leases l ON l.code=b.code JOIN invoices i ON i.contract_id=l.contract_id
    AND i.billing_period=DATE_SUB(@an_month,INTERVAL b.months_ago MONTH) SET b.invoice_id=i.id;
INSERT INTO invoice_items(invoice_id,room_id,position,item_type,name_snapshot,unit_snapshot,quantity,unit_price_snapshot,amount)
SELECT i.id,i.room_id,0,'RENT','Tiền thuê tháng','tháng',1,v.rent_amount,v.rent_amount FROM seed_an_bills b
JOIN invoices i ON i.id=b.invoice_id JOIN contract_revisions v ON v.id=i.contract_revision_id;
INSERT INTO invoice_items(invoice_id,room_id,position,item_type,room_service_id,name_snapshot,unit_snapshot,
    calculation_method_snapshot,previous_reading,current_reading,quantity,unit_price_snapshot,amount)
SELECT invoice_id,room_id,pos,'SERVICE',service_id,service_name,unit,method,prev,cur,qty,price,qty*price
FROM (
    SELECT i.id AS invoice_id,i.room_id,s.*,
        CASE s.service_name WHEN 'Tiền điện' THEN b.kwh_start WHEN 'Tiền nước' THEN b.water_start END AS prev,
        CASE s.service_name WHEN 'Tiền điện' THEN b.kwh_end WHEN 'Tiền nước' THEN b.water_end END AS cur,
        CASE s.method WHEN 'PER_PERSON' THEN b.people WHEN 'PER_ROOM' THEN 1
             WHEN 'METERED' THEN IF(s.unit='kWh',b.kwh_end-b.kwh_start,b.water_end-b.water_start) END AS qty
    FROM seed_an_bills b JOIN invoices i ON i.id=b.invoice_id JOIN contract_revisions v ON v.id=i.contract_revision_id
    JOIN JSON_TABLE(v.service_terms_snapshot,'$[*]' COLUMNS(
        pos FOR ORDINALITY,service_id BIGINT PATH '$.roomServiceId',service_name VARCHAR(100) PATH '$.name',
        unit VARCHAR(30) PATH '$.unit',method VARCHAR(40) PATH '$.calculationMethod',price DECIMAL(15,2) PATH '$.unitPrice'
    )) s ON TRUE
) lines_by_contract;
INSERT INTO invoice_items(invoice_id,room_id,position,item_type,name_snapshot,unit_snapshot,quantity,unit_price_snapshot,amount)
SELECT i.id,i.room_id,5,'DISCOUNT','Hỗ trợ khi sửa đường nước','lần',1,100000,100000
FROM seed_an_bills b JOIN invoices i ON i.id=b.invoice_id WHERE b.code='A203' AND b.months_ago=0;
INSERT INTO invoice_items(invoice_id,room_id,position,item_type,name_snapshot,unit_snapshot,quantity,unit_price_snapshot,amount)
SELECT i.id,i.room_id,5,'OTHER','Làm thêm chìa khóa theo yêu cầu','chiếc',1,30000,30000
FROM seed_an_bills b JOIN invoices i ON i.id=b.invoice_id WHERE b.code='A103' AND b.months_ago=0;
UPDATE invoices i JOIN seed_an_bills b ON b.invoice_id=i.id SET i.status='UNPAID' WHERE b.state<>'DRAFT';
UPDATE invoices i JOIN seed_an_bills b ON b.invoice_id=i.id
SET i.status='PAID',i.paid_by_id=@an_owner,i.paid_at=i.billing_period + INTERVAL 6 DAY WHERE b.state='PAID';
UPDATE invoices i JOIN seed_an_bills b ON b.invoice_id=i.id SET i.status='OVERDUE' WHERE b.state='OVERDUE';

-- A101 chủ nhà đọc nhầm 968 thành 998. Giữ bản bị hủy, lập lại đúng chỉ số.
SET @an_wrong=(SELECT invoice_id FROM seed_an_bills WHERE state='CANCELLED');
UPDATE invoices SET status='CANCELLED',cancelled_by_id=@an_owner,cancelled_at=UTC_TIMESTAMP(6),
       cancellation_reason='Đối chiếu công tơ thấy chỉ số điện cuối kỳ là 968 kWh, không phải 998 kWh.' WHERE id=@an_wrong;
INSERT INTO invoices(contract_id,room_id,contract_revision_id,payer_room_tenant_id,payer_snapshot,billing_period,
    due_date,occupant_count_at_billing,created_by_id,replacement_of_id)
SELECT contract_id,room_id,contract_revision_id,payer_room_tenant_id,payer_snapshot,billing_period,
       due_date,occupant_count_at_billing,created_by_id,id FROM invoices WHERE id=@an_wrong;
SET @an_correct=LAST_INSERT_ID();
INSERT INTO invoice_items(invoice_id,room_id,position,item_type,room_service_id,name_snapshot,unit_snapshot,
    calculation_method_snapshot,previous_reading,current_reading,quantity,unit_price_snapshot,amount)
SELECT @an_correct,room_id,position,item_type,room_service_id,name_snapshot,unit_snapshot,calculation_method_snapshot,
       previous_reading,IF(unit_snapshot='kWh',968,current_reading),IF(unit_snapshot='kWh',968-previous_reading,quantity),
       unit_price_snapshot,IF(unit_snapshot='kWh',968-previous_reading,quantity)*unit_price_snapshot
FROM invoice_items WHERE invoice_id=@an_wrong;
UPDATE invoices SET status='UNPAID' WHERE id=@an_correct;

-- Phòng trống, tin chờ duyệt lại, tin bị từ chối, tin tạm ẩn và tin cần xác nhận tình trạng.
SET @an_room=(SELECT id FROM rooms WHERE house_id=@an_house AND room_number='A303');
INSERT INTO posts(landlord_id,house_id,room_id,title,content,status,availability_status,availability_confirmed_at,
    availability_expires_at,published_at,reviewed_at,reviewed_by_id,created_at)
VALUES (@an_owner,@an_house,@an_room,'Phòng 24 m² có bếp riêng gần Thành Thái, phường Diên Hồng',
    'Nắng sáng chiếu vào từ phía Đông. Nếu muốn xem ánh sáng tự nhiên trong phòng, bạn có thể hẹn vào buổi sáng. Ảnh chỉ mang tính minh họa.',
    'APPROVED','OPEN',@an_now,@an_now + INTERVAL 30 DAY,@an_now - INTERVAL 7 DAY,@an_now - INTERVAL 7 DAY,@an_admin,@an_now - INTERVAL 8 DAY);
SET @an_post=LAST_INSERT_ID();
INSERT INTO post_amenities(post_id,amenity) VALUES
 (@an_post,'Bếp'),(@an_post,'WC riêng'),(@an_post,'Chỗ để xe'),(@an_post,'Wifi');
-- Dùng ảnh minh họa từ tin Thành Thái của bộ mẫu gốc.
INSERT INTO post_images(post_id,external_url,position)
SELECT @an_post,i.external_url,i.position FROM post_images i JOIN posts p ON p.id=i.post_id JOIN contracts c ON c.room_id=p.room_id
WHERE c.contract_number='HD-79-001' AND i.position<2 AND i.external_url IS NOT NULL
    AND p.id=(SELECT MIN(id) FROM posts WHERE room_id=c.room_id);
INSERT INTO posts(landlord_id,house_id,room_id,title,content,status,reviewed_at,reviewed_by_id,rejection_reason)
VALUES (@an_owner,@an_house,@an_room,'Phòng cho hai người, gần Thành Thái','Thuận đường đến khu Thành Thái và Vạn Hạnh Mall. Các bạn muốn ở ghép có thể hẹn đến xem cùng nhau.',
    'REJECTED',@an_now,@an_admin,'Vui lòng kiểm tra giá thuê của phòng và cập nhật bảng dịch vụ trước khi gửi duyệt lại.');
SET @an_rejected=LAST_INSERT_ID();
INSERT INTO posts(landlord_id,house_id,room_id,title,content,status,reviewed_at,reviewed_by_id,published_at,hidden_by_id,hidden_at,hidden_reason)
SELECT @an_owner,@an_house,id,'Phòng A302 gần sân phơi, diện tích 25 m²','Phòng ở gần cuối lối đi ra sân phơi. Vui lòng hẹn trước để chủ nhà hướng dẫn đường lên.',
       'HIDDEN',@an_now - INTERVAL 5 DAY,@an_admin,@an_now - INTERVAL 5 DAY,@an_owner,@an_now,'Tạm ngừng cho thuê để thay đường ống cấp nước.'
FROM rooms WHERE house_id=@an_house AND room_number='A302';
SET @an_hidden=LAST_INSERT_ID();
INSERT INTO posts(landlord_id,house_id,room_id,title,content,status,availability_status,availability_confirmed_at,
    availability_expires_at,published_at,reviewed_at,reviewed_by_id,created_at)
SELECT @an_owner,@an_house,room_id,'Phòng A304 có khu giặt riêng, 27 m²','Chủ nhà đang kiểm tra lại phòng sau khi khách cũ chuyển đi. Vui lòng nhắn trước để thống nhất ngày xem.',
       'APPROVED','STALE',@an_now - INTERVAL 31 DAY,@an_now - INTERVAL 1 DAY,@an_now - INTERVAL 31 DAY,
       @an_now - INTERVAL 31 DAY,@an_admin,@an_now - INTERVAL 32 DAY FROM seed_an_leases WHERE code='A304';
INSERT INTO posts(landlord_id,house_id,room_id,title,content,status)
SELECT @an_owner,@an_house,room_id,'Phòng 27 m² tại An Nhiên, nhận tối đa hai người','Phòng đã được dọn sạch sau khi bàn giao. Bạn có thể nhắn ngày dự kiến chuyển đến để sắp xếp lịch xem.','PENDING_REVIEW'
FROM seed_an_leases WHERE code='A304';

-- Trúc lưu bộ lọc, nhắn hỏi chủ nhà, đổi giờ và được xác nhận lịch lúc 17:30 giờ Việt Nam.
SET @an_truc=(SELECT user_id FROM seed_an_people WHERE n=45);
SET @an_yen=(SELECT user_id FROM seed_an_people WHERE n=46);
INSERT INTO favorite_posts(user_id,post_id) VALUES (@an_truc,@an_post),(@an_yen,@an_post);
INSERT INTO room_search_profiles(tenant_id,details) VALUES
 (@an_truc,JSON_OBJECT('title','Phòng có bếp gần Thành Thái','areaLabel','Diên Hồng','provinceCode','79','minArea',20,
    'maxRent',3800000,'minCapacity',2,'amenities',JSON_ARRAY('Bếp','WC riêng'),'description','Mình muốn tìm phòng gần Thành Thái có nắng sớm. Mình thường tự nấu bữa sáng nên cần bếp riêng, có chỗ để xe và muốn đến xem vào buổi sáng.')),
 (@an_yen,JSON_OBJECT('title','Tìm phòng ở ghép tại Diên Hồng','provinceCode','79','minArea',22,'maxRent',4000000,
    'minCapacity',2,'amenities',JSON_ARRAY('Wifi'),'description','Mình và bạn cùng phòng đều làm việc từ xa. Cần Wi-Fi, chỗ ngồi đón nắng phía Đông và bếp riêng để nấu bữa trưa. Ưu tiên đường Thành Thái.'));
INSERT INTO room_saved_searches(tenant_id,details) VALUES
 (@an_truc,JSON_OBJECT('q','Thành Thái','minArea',20,'maxRent',3800000,'provinceCode','79','amenities','Bếp'));
INSERT INTO conversations(type,room_id,post_id,created_at) VALUES ('ROOM_INQUIRY',@an_room,@an_post,@an_now - INTERVAL 2 DAY);
SET @an_chat=LAST_INSERT_ID();
INSERT INTO api_room_inquiries(post_id,tenant_id,landlord_id,conversation_id) VALUES (@an_post,@an_truc,@an_owner,@an_chat);
INSERT INTO conversation_participants(conversation_id,user_id,joined_at,last_read_at) VALUES
 (@an_chat,@an_truc,@an_now - INTERVAL 2 DAY,@an_now - INTERVAL 45 MINUTE),
 (@an_chat,@an_owner,@an_now - INTERVAL 2 DAY,@an_now - INTERVAL 30 MINUTE);
INSERT INTO chat_messages(conversation_id,sender_id,client_message_key,message_type,content,sent_at) VALUES
 (@an_chat,@an_truc,UUID(),'TEXT','Chú ơi, cháu vừa đổi ca làm. Cháu chuyển giờ xem A303 từ 16 giờ sang 17 giờ 30 được không ạ?',@an_now - INTERVAL 45 MINUTE);
SET @an_msg=LAST_INSERT_ID();
INSERT INTO api_conversation_read_cursors(conversation_id,user_id,last_message_id) VALUES (@an_chat,@an_owner,@an_msg);
INSERT INTO chat_messages(conversation_id,sender_id,client_message_key,message_type,content,sent_at) VALUES
 (@an_chat,@an_owner,UUID(),'TEXT','Được cháu nhé. Chú sẽ đợi ở cổng lúc 17 giờ 30, cháu cứ chạy xe vào sân.',@an_now - INTERVAL 15 MINUTE);
SET @an_reply=LAST_INSERT_ID();
UPDATE conversations SET last_message_id=@an_reply,last_message_at=@an_now - INTERVAL 15 MINUTE WHERE id=@an_chat;
SET @an_visit=TIMESTAMP(@an_today + INTERVAL 2 DAY,'10:30:00');
INSERT INTO room_viewing_proposals(room_id,house_id,conversation_id,tenant_id,landlord_id,client_request_key,starts_at,ends_at,notes,created_at)
VALUES (@an_room,@an_house,@an_chat,@an_truc,@an_owner,UUID(),@an_visit - INTERVAL 90 MINUTE,@an_visit - INTERVAL 60 MINUTE,
        'Xem bếp và khu phơi đồ.',@an_now - INTERVAL 1 DAY);
SET @an_old_prop=LAST_INSERT_ID();
UPDATE room_viewing_proposals SET status='WITHDRAWN',withdrawn_by_id=@an_truc,withdrawn_at=@an_now - INTERVAL 44 MINUTE WHERE id=@an_old_prop;
INSERT INTO room_viewing_proposals(room_id,house_id,conversation_id,tenant_id,landlord_id,client_request_key,starts_at,ends_at,notes,created_at)
VALUES (@an_room,@an_house,@an_chat,@an_truc,@an_owner,UUID(),@an_visit,@an_visit + INTERVAL 30 MINUTE,
        'Gặp chủ nhà ở cổng sau giờ làm.',@an_now - INTERVAL 40 MINUTE);
SET @an_prop=LAST_INSERT_ID();
INSERT INTO room_viewing_requests(room_id,house_id,conversation_id,tenant_id,created_by_id,starts_at,ends_at,notes)
VALUES (@an_room,@an_house,@an_chat,@an_truc,@an_owner,@an_visit,@an_visit + INTERVAL 30 MINUTE,'Hẹn Trúc xem bếp và sân phơi phòng A303.');
SET @an_viewing=LAST_INSERT_ID();
UPDATE room_viewing_proposals SET status='ACCEPTED',reviewed_by_id=@an_owner,reviewed_at=UTC_TIMESTAMP(6),scheduled_viewing_id=@an_viewing WHERE id=@an_prop;

-- Duy và Khoa đã đồng ý ở chung, chủ trọ còn bước xác nhận chuyển vào.
SET @an_khoa=(SELECT user_id FROM seed_an_people WHERE n=44);
SET @an_rep203=(SELECT member_id FROM seed_an_leases WHERE code='A203');
INSERT INTO roommate_profiles(tenant_id,housing_status,current_room_tenant_id,available_from,budget_min,budget_max,
    preferred_location,preferred_area_code,preferred_gender,active)
SELECT user_id,IF(n=43,'IN_SYSTEM','NO_ACCOMMODATION'),IF(n=43,@an_rep203,NULL),@an_today,
       IF(n IN (43,44),1800000,1600000),IF(n IN (43,44),2300000,2100000),'Diên Hồng, TP. Hồ Chí Minh','27169',
       IF(n IN (43,44),'MALE','FEMALE'),TRUE FROM seed_an_people WHERE n IN (43,44,45,46);
INSERT INTO profile_lifestyles(profile_id,criterion_id,self_value,preferred_value,is_mandatory,importance)
SELECT r.id,c.id,
    CAST(CASE c.code WHEN 'SLEEP_SCHEDULE' THEN IF(p.n IN (43,45),'"Linh hoạt"','"Ngủ sớm"')
        WHEN 'SMOKING' THEN '"Không hút"' WHEN 'CLEANLINESS' THEN IF(p.n=45,'5','4')
        WHEN 'NOISE_LEVEL' THEN IF(p.n=43,'3','2') WHEN 'GUESTS' THEN '"Hiếm khi"' WHEN 'PETS' THEN 'false' END AS JSON),
    CAST(CASE c.code WHEN 'SLEEP_SCHEDULE' THEN '"Linh hoạt"' WHEN 'SMOKING' THEN '"Không hút"'
        WHEN 'CLEANLINESS' THEN '4' WHEN 'NOISE_LEVEL' THEN '2' WHEN 'GUESTS' THEN '"Thỉnh thoảng"' WHEN 'PETS' THEN 'false' END AS JSON),
    c.code='SMOKING',IF(c.code IN ('SMOKING','NOISE_LEVEL'),5,3)
FROM seed_an_people p JOIN roommate_profiles r ON r.tenant_id=p.user_id
JOIN lifestyle_criteria c ON c.code IN ('SLEEP_SCHEDULE','SMOKING','CLEANLINESS','NOISE_LEVEL','GUESTS','PETS');
INSERT INTO roommate_requests(sender_id,receiver_id,scenario,target_contract_id,status,message,created_at,responded_at)
VALUES (@an_duy,@an_khoa,'JOIN_SYSTEM_ROOM',@an_c203,'ACCEPTED','Phòng A203 có hai bàn học, mỗi người 2 triệu tiền thuê. Bạn ghé xem phòng nhé?',
        @an_now - INTERVAL 4 DAY,@an_now - INTERVAL 3 DAY);
SET @an_pair=LAST_INSERT_ID();
INSERT INTO conversations(type,roommate_request_id,created_at) VALUES ('ROOMMATE',@an_pair,@an_now - INTERVAL 3 DAY);
SET @an_pair_chat=LAST_INSERT_ID();
INSERT INTO conversation_participants(conversation_id,user_id,joined_at) VALUES
 (@an_pair_chat,@an_khoa,@an_now - INTERVAL 3 DAY),(@an_pair_chat,@an_duy,@an_now - INTERVAL 3 DAY);
INSERT INTO chat_messages(conversation_id,sender_id,client_message_key,content,sent_at) VALUES
 (@an_pair_chat,@an_khoa,UUID(),'Mình sẽ mang xe đạp và một thùng sách. Mình chia đôi tiền thuê và thay phiên vệ sinh bếp nhé.',@an_now - INTERVAL 2 DAY);
SET @an_pair_msg=LAST_INSERT_ID();
UPDATE conversations SET last_message_id=@an_pair_msg,last_message_at=@an_now - INTERVAL 2 DAY WHERE id=@an_pair_chat;
INSERT INTO occupant_join_requests(contract_id,source_roommate_request_id,applicant_id,requested_by_id,representative_room_tenant_id,
    planned_move_in_date,status,representative_consented_by_id,representative_consented_at,applicant_consented_by_id,applicant_consented_at,message,created_at)
VALUES (@an_c203,@an_pair,@an_khoa,@an_duy,@an_rep203,@an_today,'PENDING_LANDLORD',@an_duy,@an_now - INTERVAL 2 DAY,
        @an_khoa,@an_now - INTERVAL 1 DAY,'Khoa đã ghé xem phòng và thống nhất chia tiền với Duy.',@an_now - INTERVAL 2 DAY);
SET @an_join=LAST_INSERT_ID();
UPDATE occupant_join_requests SET status='APPROVED',reviewed_by_id=@an_owner,reviewed_at=@an_now,hold_expires_at=@an_now + INTERVAL 2 DAY
WHERE id=@an_join;
INSERT INTO roommate_requests(sender_id,receiver_id,scenario,status,message)
VALUES (@an_yen,@an_truc,'SEARCH_TOGETHER','PENDING','Bạn muốn cùng mình xem phòng ở Diên Hồng không? Mình có thể chia 1,8 triệu mỗi tháng.');

-- Yên đã xem và đồng ý thuê. Chủ nhà có thể lập hợp đồng từ lịch này.
INSERT INTO conversations(type,room_id,post_id,created_at) VALUES ('ROOM_INQUIRY',@an_room,@an_post,@an_now - INTERVAL 5 DAY);
SET @an_agreed_chat=LAST_INSERT_ID();
INSERT INTO api_room_inquiries(post_id,tenant_id,landlord_id,conversation_id) VALUES (@an_post,@an_yen,@an_owner,@an_agreed_chat);
INSERT INTO conversation_participants(conversation_id,user_id,joined_at) VALUES
 (@an_agreed_chat,@an_yen,@an_now - INTERVAL 5 DAY),(@an_agreed_chat,@an_owner,@an_now - INTERVAL 5 DAY);
INSERT INTO chat_messages(conversation_id,sender_id,client_message_key,content,sent_at)
VALUES (@an_agreed_chat,@an_yen,UUID(),'Cháu muốn chuyển từ A304 sang A303 để tiết kiệm tiền thuê. Cháu đã xem phòng, nhờ chú gửi hợp đồng mới giúp cháu.',@an_now);
SET @an_agreed_msg=LAST_INSERT_ID();
UPDATE conversations SET last_message_id=@an_agreed_msg,last_message_at=@an_now WHERE id=@an_agreed_chat;
SET @an_past_visit=TIMESTAMP(@an_today - INTERVAL 2 DAY,'09:00:00');
INSERT INTO room_viewing_requests(room_id,house_id,conversation_id,tenant_id,created_by_id,starts_at,ends_at,notes,status,
    attendance_confirmed_by_id,attendance_confirmed_at,rental_decision,rental_decided_by_id,rental_decided_at,created_at)
VALUES (@an_room,@an_house,@an_agreed_chat,@an_yen,@an_owner,@an_past_visit,@an_past_visit + INTERVAL 30 MINUTE,
        'Yên xem A303 sau khi báo sẽ trả A304.','COMPLETED',@an_owner,@an_past_visit + INTERVAL 30 MINUTE,
        'AGREED',@an_yen,@an_now,@an_now - INTERVAL 4 DAY);
SET @an_agreed=LAST_INSERT_ID();

-- Minh An gửi đề nghị mới sau khi khung giờ đầu bị từ chối.
-- Khi lập hợp đồng cho Yên, hệ thống sẽ đóng cả đề nghị này và lịch sắp tới của Trúc.
SET @an_minh=(SELECT id FROM users WHERE email='tenant01@troday.example');
INSERT INTO conversations(type,room_id,post_id,created_at) VALUES ('ROOM_INQUIRY',@an_room,@an_post,@an_now - INTERVAL 1 DAY);
SET @an_minh_chat=LAST_INSERT_ID();
INSERT INTO api_room_inquiries(post_id,tenant_id,landlord_id,conversation_id) VALUES (@an_post,@an_minh,@an_owner,@an_minh_chat);
INSERT INTO conversation_participants(conversation_id,user_id,joined_at) VALUES
 (@an_minh_chat,@an_minh,@an_now - INTERVAL 1 DAY),(@an_minh_chat,@an_owner,@an_now - INTERVAL 1 DAY);
INSERT INTO chat_messages(conversation_id,sender_id,client_message_key,content,sent_at)
VALUES (@an_minh_chat,@an_minh,UUID(),'Cháu đang tìm phòng nhỏ hơn gần Thành Thái. Nếu buổi sáng chú bận, cháu có thể ghé lúc 15 giờ không ạ?',@an_now);
SET @an_minh_msg=LAST_INSERT_ID();
UPDATE conversations SET last_message_id=@an_minh_msg,last_message_at=@an_now WHERE id=@an_minh_chat;
SET @an_minh_visit=TIMESTAMP(@an_today + INTERVAL 4 DAY,'08:00:00');
INSERT INTO room_viewing_proposals(room_id,house_id,conversation_id,tenant_id,landlord_id,client_request_key,starts_at,ends_at,notes,created_at)
VALUES (@an_room,@an_house,@an_minh_chat,@an_minh,@an_owner,UUID(),@an_minh_visit - INTERVAL 5 HOUR,
        @an_minh_visit - INTERVAL 270 MINUTE,'Xem phòng vào buổi sáng.',@an_now - INTERVAL 1 DAY);
SET @an_declined=LAST_INSERT_ID();
UPDATE room_viewing_proposals SET status='REJECTED',reviewed_by_id=@an_owner,reviewed_at=@an_now - INTERVAL 2 HOUR,
    rejection_reason='Buổi sáng chủ nhà bận kiểm tra hệ thống nước. Vui lòng hẹn sau 14 giờ.' WHERE id=@an_declined;
INSERT INTO room_viewing_proposals(room_id,house_id,conversation_id,tenant_id,landlord_id,client_request_key,starts_at,ends_at,notes)
VALUES (@an_room,@an_house,@an_minh_chat,@an_minh,@an_owner,UUID(),@an_minh_visit,@an_minh_visit + INTERVAL 30 MINUTE,'Hẹn lại lúc 15 giờ để xem A303.');
SET @an_pending=LAST_INSERT_ID();

-- Phản hồi sau khi ở, tranh chấp phí dịch vụ, kiểm duyệt và thông báo theo vai trò.
INSERT INTO reviews(reviewer_id,room_id,contract_id,room_tenant_id,rating,content)
SELECT p.user_id,l.room_id,l.contract_id,l.member_id,IF(l.code='A304',5,4),
    IF(l.code='A304','Chủ nhà chốt chỉ số và hoàn cọc ngay khi nhận phòng. Mình chuyển sang phòng nhỏ hơn cùng nhà.',
       'Cửa sổ nhìn ra sân nên khá thoáng, buổi tối nên đóng cửa sớm để tránh tiếng xe.')
FROM seed_an_leases l JOIN seed_an_people p ON p.n=l.person WHERE l.code IN ('A304','A101');
INSERT INTO reviews(reviewer_id,room_id,contract_id,room_tenant_id,rating,content,status,hidden_by_id,hidden_reason,hidden_at)
SELECT p.user_id,l.room_id,l.contract_id,l.member_id,3,'Mình muốn nhượng lại kệ sách khi chuyển đi, ai cần hãy nhắn mình.',
       'HIDDEN',@an_admin,'Nội dung rao bán đồ cá nhân, chưa đánh giá trải nghiệm thuê phòng.',@an_now
FROM seed_an_leases l JOIN seed_an_people p ON p.n=l.person WHERE l.code='A103';
INSERT INTO reports(reporter_id,contract_id,type,reason,status,resolution,handled_by_id,handled_at,created_at)
SELECT p.user_id,l.contract_id,'DISPUTE','Chủ nhà báo sẽ thu 30.000 đồng tiền làm chìa khóa. Tôi đã trả trực tiếp khi nhận chìa, nhờ kiểm tra trước khi phát hành.',
       'INVESTIGATING','Đang chờ chủ nhà đối chiếu biên nhận với người thuê.',@an_admin,UTC_TIMESTAMP(6),UTC_TIMESTAMP(6)
FROM seed_an_leases l JOIN seed_an_people p ON p.n=l.person WHERE l.code='A103';
SET @an_report=LAST_INSERT_ID();
INSERT INTO files(owner_user_id,storage_key,original_name,mime_type,size_bytes,sha256,purpose,status,report_id)
SELECT user_id,'du-lieu-khoi-tao/an-nhien/bien-nhan-A103.pdf','Bien-nhan-chia-khoa-A103.pdf',
       'application/pdf',647,@an_pdf_hash,'REPORT_EVIDENCE','ACTIVE',@an_report FROM seed_an_people WHERE n=40;
SET @an_locked=(SELECT user_id FROM seed_an_people WHERE n=48);
INSERT INTO reports(reporter_id,reported_user_id,type,reason,status,resolution,handled_by_id,handled_at,created_at)
VALUES (@an_truc,@an_locked,'VIOLATION','Tài khoản liên tục gửi quảng cáo sau khi tôi đã yêu cầu dừng.',
        'RESOLVED','Đã đối chiếu phản ánh và khóa tài khoản gửi quảng cáo.',@an_admin,@an_now - INTERVAL 1 DAY,@an_now - INTERVAL 2 DAY);
SET @an_spam=LAST_INSERT_ID();
INSERT INTO moderation_actions(actor_user_id,target_user_id,related_report_id,action,reason,before_snapshot,after_snapshot,occurred_at)
SELECT @an_admin,id,@an_spam,'USER_LOCK',lock_reason,JSON_OBJECT('status','ACTIVE'),JSON_OBJECT('status','LOCKED'),locked_at FROM users WHERE id=@an_locked;
INSERT INTO moderation_actions(actor_user_id,target_post_id,action,reason,before_snapshot,after_snapshot,occurred_at) VALUES
 (@an_admin,@an_rejected,'POST_REJECT','Thiếu tổng giá thuê cả phòng và phụ phí.',JSON_OBJECT('status','PENDING_REVIEW'),JSON_OBJECT('status','REJECTED'),@an_now),
 (@an_owner,@an_hidden,'POST_HIDE','Tạm ngừng cho thuê để sửa đường ống.',JSON_OBJECT('status','APPROVED'),JSON_OBJECT('status','HIDDEN'),@an_now);
INSERT INTO moderation_actions(actor_user_id,target_report_id,action,reason,before_snapshot,after_snapshot,occurred_at)
SELECT @an_admin,id,IF(id=@an_report,'REPORT_INVESTIGATE','REPORT_RESOLVE'),resolution,JSON_OBJECT('status','PENDING'),
       JSON_OBJECT('status',status),handled_at FROM reports WHERE id IN (@an_report,@an_spam);
INSERT INTO notifications(user_id,type,title,content,resource_type,resource_id,event_key) VALUES
 (@an_han,'REPRESENTATIVE_CHANGED','Bàn giao phòng A101','Bạn là đại diện mới của A101 và sẽ nhận hóa đơn từ kỳ này.','CONTRACT',@an_c101,'an-nhien:handover'),
 (@an_han,'INVOICE_ISSUED','Đã điều chỉnh tiền điện A101','Chỉ số cuối kỳ đã sửa về 968 kWh. Vui lòng kiểm tra hóa đơn thay thế.','INVOICE',@an_correct,'an-nhien:invoice'),
 (@an_owner,'CONTRACT_CHANGE_REQUESTED','Chuyển từ A102 sang A301','Tùng đã xác nhận giá mới và ngày chuyển phòng. Có thể áp dụng thay đổi.','CONTRACT_CHANGE_REQUEST',@an_transfer,'an-nhien:transfer'),
 (@an_owner,'VIEWING_COMPLETED','Yên đồng ý thuê A303','Yên đã xem và đồng ý thuê phòng. Bạn có thể lập hợp đồng từ lịch xem.','ROOM_VIEWING',@an_agreed,'an-nhien:agreed'),
 (@an_owner,'VIEWING_REQUESTED','Minh An hẹn xem A303','Minh An đề xuất xem phòng lúc 15 giờ thay cho lịch buổi sáng.','ROOM_VIEWING_PROPOSAL',@an_pending,'an-nhien:pending'),
 (@an_truc,'VIEWING_SCHEDULED','Đã chốt giờ xem phòng A303','Chú Tấn sẽ đợi bạn tại cổng nhà An Nhiên lúc 17 giờ 30.','ROOM_VIEWING',@an_viewing,'an-nhien:viewing'),
 (@an_khoa,'OCCUPANT_JOIN_APPROVED','Đã giữ chỗ tại A203','Chủ nhà đã đồng ý. Hãy gặp Duy để nhận chìa khóa và xác nhận chuyển vào.','OCCUPANT_JOIN_REQUEST',@an_join,'an-nhien:join'),
 (@an_duy,'INVOICE_ISSUED','Hóa đơn kỳ đầu sau gia hạn','Đã áp dụng giá Internet mới và trừ 100.000 đồng hỗ trợ sửa đường nước.','INVOICE',
    (SELECT invoice_id FROM seed_an_bills WHERE code='A203' AND months_ago=0),'an-nhien:renewed-invoice');
INSERT INTO notifications(user_id,type,title,content,resource_type,resource_id,event_key)
SELECT p.user_id,'CONTRACT_CHANGE_APPROVED','Xác nhận ngày trả phòng A103','Chủ trọ đồng ý cho bạn trả phòng sớm. Hãy kiểm tra ngày bàn giao trước khi xác nhận.',
       'CONTRACT_CHANGE_REQUEST',@an_termination,'an-nhien:termination' FROM seed_an_people p WHERE n=40;
INSERT INTO notifications(user_id,type,title,content,resource_type,resource_id,event_key,is_read,read_at)
SELECT p.user_id,'CONTRACT_EXPIRED','Hợp đồng A201 đã hết hạn','Vui lòng hẹn ngày bàn giao phòng và xác nhận chuyển đi với chủ trọ.',
       'CONTRACT',l.contract_id,'an-nhien:expired',TRUE,@an_now
FROM seed_an_leases l JOIN seed_an_people p ON p.n=l.person WHERE l.code='A201';
DROP TEMPORARY TABLE seed_an_bills,seed_an_leases,seed_an_people;
SET SESSION sql_safe_updates=@an_safe;
-- END AN NHIEN DEMO

-- BEGIN FOUR HOUSES DEMO
-- Nạp một lần sau An Nhiên. Chỉ thêm dữ liệu mới. Không dựa vào ID tự tăng của bộ cũ.
-- Mỗi nhà có 20 tài khoản mẫu, phòng 101–203 cho thuê, 204 chờ nhận, 301–402 để xem và 403 bảo trì.
SET @fh_safe=@@SESSION.sql_safe_updates, @fh_now=UTC_TIMESTAMP(6);
SET SESSION sql_safe_updates=0;
SET @fh_today=DATE(@fh_now + INTERVAL 7 HOUR);
SET @fh_month=DATE_SUB(@fh_today,INTERVAL DAYOFMONTH(@fh_today)-1 DAY);
SET @fh_admin=(SELECT a.id FROM admins a JOIN users u ON u.id=a.id WHERE u.email='admin@troday.example');
SET @fh_pdf='fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd';

CREATE TEMPORARY TABLE fh_houses (
    code CHAR(2) PRIMARY KEY, first_tenant INT, owner_no CHAR(2), name VARCHAR(100), address VARCHAR(180),
    province CHAR(2), ward CHAR(5), area_label VARCHAR(50), base_price INT, water INT, internet INT,
    owner_id BIGINT NOT NULL DEFAULT 0, house_id BIGINT NOT NULL DEFAULT 0
) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
INSERT INTO fh_houses(code,first_tenant,owner_no,name,address,province,ward,area_label,base_price,water,internet) VALUES
 ('ML',50,'01','Nhà trọ Mộc Lan','16/4 Nguyễn Gia Trí, phường Bình Thạnh, TP. Hồ Chí Minh','79','26929','Bình Thạnh',3500000,18000,90000),
 ('BM',70,'01','Nhà trọ Ban Mai','28/9 Tân Hương, phường Tân Phú, TP. Hồ Chí Minh','79','27031','Tân Phú',3000000,16000,80000),
 ('ST',90,'03','Nhà trọ Sân Trong','42/5 Trần Thái Tông, phường Cầu Giấy, Hà Nội','01','00166','Cầu Giấy',3800000,20000,100000),
 ('GM',110,'05','Nhà trọ Gió Mát','32/7 Hải Phòng, phường Hải Châu, Đà Nẵng','48','20242','Hải Châu',2700000,14000,70000);
UPDATE fh_houses h JOIN users u ON u.email=CONCAT('landlord',h.owner_no,'@troday.example') SET h.owner_id=u.id;
INSERT INTO rental_houses(landlord_id,name,address,province_code,locality_code,area_label,creation_key,created_at)
SELECT owner_id,name,address,province,ward,area_label,CONCAT('demo-four-',code),@fh_month - INTERVAL 12 MONTH FROM fh_houses;
UPDATE fh_houses h JOIN rental_houses r ON r.creation_key=CONCAT('demo-four-',h.code) AND r.landlord_id=h.owner_id SET h.house_id=r.id;
INSERT INTO files(owner_user_id,storage_key,original_name,mime_type,size_bytes,sha256,purpose,status)
SELECT owner_id,CONCAT('du-lieu-khoi-tao/bon-nha/',code,'.pdf'),CONCAT('So-huu-',code,'.pdf'),
    'application/pdf',647,@fh_pdf,'LANDLORD_PROOF','ACTIVE' FROM fh_houses;
INSERT INTO rental_house_verifications(house_id,applicant_landlord_id,house_version,house_snapshot,right_type,scope_description,valid_from,submitted_at)
SELECT r.id,r.landlord_id,r.verification_version,JSON_OBJECT('name',r.name,'address',r.address,'provinceCode',r.province_code,
    'localityCode',r.locality_code,'latitude',r.latitude,'longitude',r.longitude),'OWNER',
    CONCAT('Quản lý và cho thuê các phòng tại ',r.name,'.'),DATE(r.created_at),r.created_at
FROM rental_houses r JOIN fh_houses h ON h.house_id=r.id;
INSERT INTO house_verification_documents(verification_id,file_id,document_type)
SELECT v.id,f.id,'OWNER_PROOF' FROM rental_house_verifications v JOIN fh_houses h ON h.house_id=v.house_id
JOIN files f ON f.storage_key=CONCAT('du-lieu-khoi-tao/bon-nha/',h.code,'.pdf');
UPDATE rental_house_verifications v JOIN fh_houses h ON h.house_id=v.house_id
SET v.status='APPROVED',v.reviewed_by_id=@fh_admin,v.reviewed_at=v.submitted_at + INTERVAL 2 DAY,
    v.evidence_checked_at=v.submitted_at + INTERVAL 2 DAY;

-- Thứ tự trong mỗi nhóm là vai trò trong kịch bản. Số liên hệ 000… chỉ phục vụ xuất danh sách.
CREATE TEMPORARY TABLE fh_people (
    n INT PRIMARY KEY, house_code CHAR(2), slot INT, full_name VARCHAR(100), gender VARCHAR(10),
    occupation VARCHAR(100), bio VARCHAR(255), user_id BIGINT, UNIQUE(house_code,slot)
) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
INSERT INTO fh_people(n,full_name,gender) VALUES
 (50,'Nguyễn Ngọc Mai','FEMALE'),
 (51,'Vũ Anh Dũng','MALE'),
 (52,'Trần Lệ Quyên','FEMALE'),
 (53,'Phan Khắc Hải','MALE'),
 (54,'Ngô Bích Vân','FEMALE'),
 (55,'Lê Hải Đăng','MALE'),
 (56,'Đoàn Nhã Uyên','FEMALE'),
 (57,'Đỗ Hoài An','FEMALE'),
 (58,'La Thanh Tâm','FEMALE'),
 (59,'Cao Anh Khoa','MALE'),
 (60,'Hồ Khánh Linh','FEMALE'),
 (61,'Bùi Duy Nam','MALE'),
 (62,'Trịnh Minh Châu','FEMALE'),
 (63,'Lưu Quốc Huy','MALE'),
 (64,'Võ Ngọc Diệp','FEMALE'),
 (65,'Lâm Hà Vi','FEMALE'),
 (66,'Huỳnh Thanh Lam','FEMALE'),
 (67,'Phạm Minh Quân','MALE'),
 (68,'Lý Thu Hương','FEMALE'),
 (69,'Tạ Trọng Nhân','MALE'),
 (70,'Hoàng Thúy Nga','FEMALE'),
 (71,'Lê Duy Hòa','MALE'),
 (72,'Lưu Mỹ Duyên','FEMALE'),
 (73,'Dương Hữu Toàn','MALE'),
 (74,'Trương Lan Anh','FEMALE'),
 (75,'Mai Trọng Hiếu','MALE'),
 (76,'Nguyễn Trúc Ly','FEMALE'),
 (77,'Tô Gia Hân','FEMALE'),
 (78,'Vũ Yến Nhi','FEMALE'),
 (79,'Tăng Phúc An','MALE'),
 (80,'Đỗ Minh Thư','FEMALE'),
 (81,'Bùi Trung Kiên','MALE'),
 (82,'Đặng Bích Trâm','FEMALE'),
 (83,'Hà Minh Khôi','MALE'),
 (84,'Phạm Thu Trang','FEMALE'),
 (85,'Nguyễn Thanh Tuyền','FEMALE'),
 (86,'Trần Bảo Ngọc','FEMALE'),
 (87,'Trịnh Xuân Tài','MALE'),
 (88,'Võ Diễm My','FEMALE'),
 (89,'Ngô Nhật Hào','MALE'),
 (90,'Đinh Thảo Nhi','FEMALE'),
 (91,'Nguyễn Tiến Lộc','MALE'),
 (92,'Ngô Hồng Nhung','FEMALE'),
 (93,'Bùi Mạnh Cường','MALE'),
 (94,'Lê Mai Phương','FEMALE'),
 (95,'Phan Hoàng Long','MALE'),
 (96,'Cao Thanh Thảo','FEMALE'),
 (97,'Trần Diệu Linh','FEMALE'),
 (98,'Lý Hoài Thu','FEMALE'),
 (99,'Dương Trọng Nghĩa','MALE'),
 (100,'Phùng Hải Yến','FEMALE'),
 (101,'Tạ Văn Tùng','MALE'),
 (102,'Đoàn Mỹ Hạnh','FEMALE'),
 (103,'Đào Nam Phong','MALE'),
 (104,'Hà Minh Nguyệt','FEMALE'),
 (105,'Trần Ngọc Ánh','FEMALE'),
 (106,'Lê Hồng Vân','FEMALE'),
 (107,'Nguyễn Bảo Long','MALE'),
 (108,'Trịnh Tố Uyên','FEMALE'),
 (109,'Mai Khánh Duy','MALE'),
 (110,'Phan Bảo Trân','FEMALE'),
 (111,'Lâm Quốc Tuấn','MALE'),
 (112,'Trần Ngọc Hà','FEMALE'),
 (113,'Đặng Hoàng Vũ','MALE'),
 (114,'Hồ Thùy Chi','FEMALE'),
 (115,'Mai Công Minh','MALE'),
 (116,'Lê Mỹ Lệ','FEMALE'),
 (117,'Nguyễn Kim Oanh','FEMALE'),
 (118,'Cao Hải Anh','FEMALE'),
 (119,'Võ Thành Đạt','MALE'),
 (120,'Đỗ Minh Ngọc','FEMALE'),
 (121,'Đinh Hoài Nam','MALE'),
 (122,'Thái Ngọc Dung','FEMALE'),
 (123,'Nguyễn Hữu An','MALE'),
 (124,'Tôn Phương Thảo','FEMALE'),
 (125,'Bùi Thu Vân','FEMALE'),
 (126,'Tạ Thanh Huyền','FEMALE'),
 (127,'Ngô Việt Hoàng','MALE'),
 (128,'Trương Mai Lan','FEMALE'),
 (129,'Lê Đức Trí','MALE');
UPDATE fh_people p JOIN fh_houses h ON p.n BETWEEN h.first_tenant AND h.first_tenant+19
SET p.house_code=h.code,p.slot=p.n-h.first_tenant+1;
UPDATE fh_people SET
    occupation=ELT(slot,'Điều dưỡng','Kỹ sư điện','Chuyên viên nhân sự','Kỹ thuật viên âm thanh','Giáo viên mầm non',
        'Nhân viên giao nhận','Kế toán','Dược sĩ','Sinh viên y khoa','Sinh viên cơ khí','Thiết kế đồ họa',
        'Kỹ sư phần mềm','Biên dịch viên','Nhân viên kho','Sinh viên kinh tế','Sinh viên ngoại ngữ',
        'Nhân viên thư viện','Kỹ thuật viên ô tô','Giáo viên mỹ thuật','Nhân viên bán hàng'),
    bio=ELT(slot,'Làm theo ca, cần phòng yên tĩnh ban ngày.','Đi công trình trong tuần, cuối tuần thường về nhà.',
        'Muốn chia tiền thuê và cùng nấu bữa tối.','Tôi dùng tai nghe khi làm việc và giữ yên lặng sau 22 giờ.',
        'Đi bộ đến trường, muốn gia hạn thêm một học kỳ.','Cần chỗ gửi xe máy có mái che.',
        'Vừa ký hợp đồng, đang sắp xếp ngày nhận chìa khóa.','Cùng bạn chia lịch giặt và dọn phòng.',
        'Thường học ở thư viện, về nhà trước 22 giờ.','Thích đạp xe, cần chỗ để xe an toàn.',
        'Làm việc tại nhà nên cần góc đặt màn hình và cửa sổ.','Cần đường truyền ổn định để họp trực tuyến.',
        'Ưu tiên khu bếp tách chỗ ngủ và tủ lạnh riêng.','Muốn xem đường vào nhà trước khi chuyển đồ.',
        'Tìm bạn cùng thuê gần trường, có thể nấu tối.','Muốn ở ghép với bạn nữ ngăn nắp, không hút thuốc.',
        'Thích đọc sách, dùng bếp chung và dọn sạch sau khi nấu.','Đang tìm phòng gần xưởng để đi làm ca sáng.',
        'Cần bàn rộng để vẽ và tận dụng ánh sáng tự nhiên.','Làm ca chiều, ưu tiên nhà có lối đi riêng.');
INSERT INTO users(email,phone_number,password_hash,full_name,role,created_at)
SELECT CONCAT('tenant',n,'@troday.example'),CONCAT('000',LPAD(n,7,'0')),SHA2('123456',256),full_name,'TENANT',
    @fh_month - INTERVAL 11 MONTH FROM fh_people ORDER BY n;
UPDATE fh_people p JOIN users u ON u.email=CONCAT('tenant',p.n,'@troday.example') SET p.user_id=u.id;
INSERT INTO tenants(id) SELECT user_id FROM fh_people;
INSERT INTO personal_profiles(user_id,gender,occupation,bio)
SELECT user_id,gender,occupation,bio FROM fh_people;
INSERT INTO files(owner_user_id,storage_key,original_name,mime_type,size_bytes,sha256,purpose,status)
SELECT user_id,CONCAT('du-lieu-khoi-tao/bon-nha/HS-',n,'.pdf'),CONCAT('Ho-so-',n,'.pdf'),
    'application/pdf',647,@fh_pdf,'IDENTITY','ACTIVE' FROM fh_people WHERE slot IN (1,3,11,16);
INSERT INTO tenant_identity_verifications(tenant_id,identity_number,identity_file_id,status,reviewed_by_id,reviewed_at)
SELECT p.user_id,CONCAT('DEMO-NT-',p.n),f.id,IF(p.slot=11,'PENDING','APPROVED'),
    IF(p.slot=11,NULL,@fh_admin),IF(p.slot=11,NULL,@fh_now)
FROM fh_people p JOIN files f ON f.storage_key=CONCAT('du-lieu-khoi-tao/bon-nha/HS-',p.n,'.pdf');

-- Giá và cấu hình dịch vụ riêng cho từng nhà, phòng 203 được miễn Internet.
CREATE TEMPORARY TABLE fh_types (
    num CHAR(3) PRIMARY KEY, slot INT, area INT, extra INT, capacity INT, note VARCHAR(250)
) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
INSERT INTO fh_types VALUES
 ('101',1,31,600000,3,'Tầng trệt, hai cửa sổ hướng sân sau, bếp chữ L.'),
 ('102',2,30,500000,3,'Cửa rộng, kệ để giày và bếp cạnh cửa sổ.'),
 ('103',3,26,200000,2,'Hai bàn học, khu bếp có quạt hút.'),
 ('201',4,32,700000,3,'Hai giường đơn, tủ đồ và sân phơi riêng.'),
 ('202',5,23,0,2,'Cửa sổ nhìn ra cây xanh, gần thang bộ.'),
 ('203',6,21,-200000,1,'Phòng đơn cuối hành lang, giá đã gồm Internet.'),
 ('204',7,24,100000,2,'Đã kiểm kê nội thất, chờ bàn giao chìa khóa.'),
 ('301',NULL,26,300000,2,'Ban công đón nắng sáng, góc làm việc sát cửa kính.'),
 ('302',NULL,24,0,2,'Bếp tách chỗ ngủ, có kệ bát và quạt hút mùi.'),
 ('303',NULL,31,600000,3,'Gác lửng, ba tủ đồ và chỗ để xe trong sân.'),
 ('304',NULL,22,-100000,1,'Cuối hành lang, phù hợp người làm việc theo ca.'),
 ('401',NULL,28,400000,2,'Sát vườn sân thượng, có máy giặt dùng chung.'),
 ('402',NULL,29,500000,2,'Hai cửa sổ đối diện, có sẵn bàn ăn và tủ lạnh.'),
 ('403',NULL,25,200000,2,'Đang chống thấm trần, tạm dừng cho thuê.');
INSERT INTO rooms(house_id,room_number,area,rent_price,deposit_amount,max_occupants,allow_additional_occupants,status,notes)
SELECT h.house_id,t.num,t.area,h.base_price+t.extra,h.base_price+t.extra,t.capacity,t.capacity>1,
    IF(t.num='403','MAINTENANCE','AVAILABLE'),t.note FROM fh_houses h CROSS JOIN fh_types t ORDER BY h.house_id,t.num;
INSERT INTO house_services(house_id,name,unit,default_unit_price,default_calculation_method,is_active)
SELECT h.house_id,s.name,s.unit,CASE s.name WHEN 'Tiền nước' THEN h.water WHEN 'Internet' THEN h.internet ELSE s.price END,s.method,1
FROM fh_houses h CROSS JOIN (
    SELECT 'Tiền điện' name,'kWh' unit,3500 price,'METERED' method UNION ALL
    SELECT 'Tiền nước','m³',0,'METERED' UNION ALL SELECT 'Internet','phòng/tháng',0,'PER_ROOM' UNION ALL
    SELECT 'Vệ sinh','người/tháng',25000,'PER_PERSON'
) s ORDER BY h.house_id,s.name;
INSERT INTO room_services(room_id,house_id,house_service_id,unit_price_override,is_active)
SELECT r.id,h.house_id,s.id,IF(r.room_number='203' AND s.name='Internet',0,NULL),1
FROM fh_houses h JOIN rooms r ON r.house_id=h.house_id JOIN house_services s ON s.house_id=h.house_id ORDER BY r.id,s.id;

CREATE TEMPORARY TABLE fh_leases (
    ref VARCHAR(20) PRIMARY KEY, house_code CHAR(2), owner_id BIGINT, house_id BIGINT, room_id BIGINT,
    num CHAR(3), slot INT, starts DATE, ends DATE, rent INT, rep BIGINT, member_id BIGINT, contract_id BIGINT, rev_id BIGINT
) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
INSERT INTO fh_leases(ref,house_code,owner_id,house_id,room_id,num,slot,starts,ends,rent,rep)
SELECT CONCAT('HD-',h.code,'-',t.num),h.code,h.owner_id,h.house_id,r.id,t.num,t.slot,
    IF(t.slot=7,DATE(@fh_today),DATE(@fh_month) - INTERVAL (10-t.slot) MONTH),
    CASE t.slot WHEN 5 THEN @fh_today + INTERVAL 20 DAY WHEN 7 THEN @fh_today + INTERVAL 6 MONTH - INTERVAL 1 DAY
         ELSE @fh_month + INTERVAL (2+t.slot) MONTH - INTERVAL 1 DAY END,r.rent_price,p.user_id
FROM fh_houses h JOIN rooms r ON r.house_id=h.house_id JOIN fh_types t ON t.num=r.room_number
JOIN fh_people p ON p.house_code=h.code AND p.slot=t.slot;
INSERT INTO files(owner_user_id,storage_key,original_name,mime_type,size_bytes,sha256,purpose,status)
SELECT owner_id,CONCAT('du-lieu-khoi-tao/bon-nha/',ref,'.pdf'),CONCAT(ref,'.pdf'),
    'application/pdf',647,@fh_pdf,'CONTRACT','ACTIVE' FROM fh_leases;
INSERT INTO contracts(contract_number,room_id,house_id,landlord_id,paper_document_file_id,source,start_date,end_date,rent_amount,deposit_amount,created_at)
SELECT l.ref,l.room_id,l.house_id,l.owner_id,f.id,'PAPER_IMPORT',l.starts,l.ends,l.rent,l.rent,l.starts - INTERVAL 3 DAY
FROM fh_leases l JOIN files f ON f.storage_key=CONCAT('du-lieu-khoi-tao/bon-nha/',l.ref,'.pdf') ORDER BY l.ref;
UPDATE fh_leases l JOIN contracts c ON c.contract_number=l.ref SET l.contract_id=c.id;
INSERT INTO room_tenants(contract_id,room_id,tenant_id,full_name,phone_number,identity_number,date_of_birth,gender,
    permanent_address,intake_source,status,planned_move_in_date,created_at)
SELECT l.contract_id,l.room_id,p.user_id,p.full_name,u.phone_number,CONCAT('DEMO-NT-',p.n),
    DATE_ADD('1996-02-12',INTERVAL (p.n*53 MOD 3000) DAY),p.gender,
    CONCAT('Số ',p.n,', đường Hoa Cau, ',ELT(1+MOD(p.n,4),'Cần Thơ','Đồng Nai','Ninh Bình','Huế')),
    'PAPER_IMPORT','PLANNED',l.starts,l.starts - INTERVAL 3 DAY
FROM fh_leases l JOIN fh_people p ON p.house_code=l.house_code AND
    (p.slot=l.slot OR (l.slot=1 AND p.slot=8) OR (l.slot=2 AND p.slot=9) OR (l.slot=4 AND p.slot=10))
JOIN users u ON u.id=p.user_id;
UPDATE fh_leases l JOIN room_tenants t ON t.contract_id=l.contract_id AND t.tenant_id=l.rep SET l.member_id=t.id;
INSERT INTO contract_revisions(contract_id,revision_number,created_by_id,kind,status,start_date,end_date,effective_from,
    rent_amount,deposit_amount,content,members_snapshot,service_terms_snapshot,representative_room_tenant_id,document_file_id,created_at)
SELECT l.contract_id,1,l.owner_id,'PAPER_IMPORT','IMPORTED',l.starts,l.ends,l.starts,l.rent,l.rent,
    CONCAT('Phòng ',l.num,', ',h.name,', ',h.address,'. Người đại diện là ',p.full_name,
       '. Tiền thuê ',l.rent,' đồng mỗi tháng, cọc một tháng. Điện 3.500 đ/kWh, nước ',h.water,
       ' đ/m³, Internet ',IF(l.num='203',0,h.internet),' đ/phòng, vệ sinh 25.000 đ/người/tháng. ',
       'Chốt chỉ số công tơ cùng người thuê. Khi trả phòng hai bên kiểm kê tài sản và đối chiếu cọc.'),
    (SELECT JSON_ARRAYAGG(JSON_OBJECT('id',t.id,'tenantId',t.tenant_id,'fullName',t.full_name,'representative',t.id=l.member_id))
     FROM room_tenants t WHERE t.contract_id=l.contract_id),
    (SELECT JSON_ARRAYAGG(JSON_OBJECT('roomServiceId',s.room_service_id,'houseServiceId',s.house_service_id,
        'name',s.name,'unit',s.unit,'calculationMethod',s.calculation_method,'unitPrice',CAST(s.unit_price AS CHAR)))
     FROM active_room_services s WHERE s.room_id=l.room_id),l.member_id,c.paper_document_file_id,c.created_at
FROM fh_leases l JOIN fh_houses h ON h.code=l.house_code JOIN fh_people p ON p.user_id=l.rep JOIN contracts c ON c.id=l.contract_id;
UPDATE fh_leases l JOIN contract_revisions v ON v.contract_id=l.contract_id SET l.rev_id=v.id;
UPDATE contracts c JOIN fh_leases l ON c.id=l.contract_id
SET c.representative_room_tenant_id=l.member_id,c.current_revision_id=l.rev_id,c.status='CONFIRMED';
UPDATE room_tenants t JOIN fh_leases l ON l.contract_id=t.contract_id
SET t.status='ACTIVE',t.move_in_date=l.starts,t.move_in_confirmed_by_id=l.owner_id,t.move_in_confirmed_at=l.starts WHERE l.slot<7;
UPDATE contracts c JOIN fh_leases l ON c.id=l.contract_id SET c.status='ACTIVE',c.activated_at=l.starts WHERE l.slot<7;
UPDATE rooms r JOIN fh_leases l ON r.id=l.room_id SET r.status=IF(l.slot=7,'RESERVED','OCCUPIED');
INSERT INTO contract_change_requests(contract_id,requested_by_id,representative_room_tenant_id,base_revision_id,type,
    requested_effective_date,proposal_snapshot,message)
SELECT contract_id,rep,member_id,rev_id,'RENEWAL',ends + INTERVAL 1 DAY,
    JSON_OBJECT('reason','Gia hạn thêm một học kỳ để tiện đi dạy.','newEndDate',DATE_FORMAT(ends + INTERVAL 6 MONTH,'%Y-%m-%d')),
    'Tôi muốn thuê thêm sáu tháng để tiện đi dạy. Chủ nhà có thể giữ nguyên giá và ngày thanh toán không?'
FROM fh_leases WHERE slot=5;
INSERT INTO reviews(reviewer_id,room_id,contract_id,room_tenant_id,rating,content)
SELECT l.rep,l.room_id,l.contract_id,l.member_id,IF(l.slot=1,5,4),
    CONCAT(h.name,IF(l.slot=1,' có sân thoáng, cửa sổ phòng nhìn ra sau nên tôi ngủ được sau ca đêm.',
        ' có chỗ để xe tiện, giá đã gồm Internet. Giờ cao điểm mạng hơi chậm.'))
FROM fh_leases l JOIN fh_houses h ON h.house_id=l.house_id WHERE l.slot IN (1,6);

-- Sáu kỳ gần đây. 203 chưa có hóa đơn tháng này để thử lập hàng loạt.
-- Chỉ số đầu kỳ lấy từ tổng lượng dùng các kỳ trước của đúng hợp đồng.
CREATE TEMPORARY TABLE fh_bills (
    contract_id BIGINT, period_start DATE, age_months INT, people INT, state VARCHAR(16),
    kwh INT, water INT, kwh_start INT, water_start INT, invoice_id BIGINT, PRIMARY KEY(contract_id,period_start)
) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
INSERT INTO fh_bills(contract_id,period_start,age_months,people,state,kwh,water,kwh_start,water_start)
SELECT b.*, 310+b.people*53+SUM(kwh) OVER w-kwh, 53+b.people*7+SUM(water) OVER w-water
FROM (
    SELECT l.contract_id,DATE(@fh_month) - INTERVAL a.m MONTH AS period_start,a.m AS age_months,
        t.people,CASE WHEN a.m=1 AND l.slot=3 THEN 'OVERDUE' WHEN a.m>0 THEN 'PAID'
            WHEN l.slot IN (2,5) THEN 'DRAFT' ELSE 'UNPAID' END AS state,
        25+22*t.people+MOD(p.n*7+a.m*13,39) AS kwh,2*t.people+MOD(p.n+a.m,4)+1 AS water
    FROM fh_leases l JOIN fh_people p ON p.user_id=l.rep
    JOIN (SELECT contract_id,COUNT(*) people FROM room_tenants WHERE status='ACTIVE' GROUP BY contract_id) t
        ON t.contract_id=l.contract_id
    CROSS JOIN (SELECT 0 m UNION ALL SELECT 1 UNION ALL SELECT 2 UNION ALL SELECT 3 UNION ALL SELECT 4 UNION ALL SELECT 5) a
    WHERE DATE(@fh_month) - INTERVAL a.m MONTH >= l.starts AND (l.slot<>6 OR a.m>0)
) b
WINDOW w AS (PARTITION BY b.contract_id ORDER BY b.period_start);
INSERT INTO invoices(contract_id,room_id,contract_revision_id,payer_room_tenant_id,payer_snapshot,billing_period,
    due_date,occupant_count_at_billing,created_by_id,created_at)
SELECT l.contract_id,l.room_id,l.rev_id,t.id,JSON_OBJECT('fullName',t.full_name,'tenantId',t.tenant_id,'roomTenantId',t.id),
    b.period_start,IF(b.age_months=0,@fh_today + INTERVAL 7 DAY,b.period_start + INTERVAL 10 DAY),
    b.people,l.owner_id,IF(b.age_months=0,TIMESTAMP(@fh_now),b.period_start + INTERVAL 1 DAY)
FROM fh_bills b JOIN fh_leases l ON l.contract_id=b.contract_id JOIN room_tenants t ON t.id=l.member_id
ORDER BY b.period_start,l.ref;
UPDATE fh_bills b JOIN invoices i ON i.contract_id=b.contract_id AND i.billing_period=b.period_start SET b.invoice_id=i.id;
INSERT INTO invoice_items(invoice_id,room_id,position,item_type,name_snapshot,unit_snapshot,quantity,unit_price_snapshot,amount)
SELECT b.invoice_id,l.room_id,0,'RENT','Tiền thuê tháng','tháng',1,l.rent,l.rent
FROM fh_bills b JOIN fh_leases l ON l.contract_id=b.contract_id;
INSERT INTO invoice_items(invoice_id,room_id,position,item_type,room_service_id,name_snapshot,unit_snapshot,
    calculation_method_snapshot,previous_reading,current_reading,quantity,unit_price_snapshot,amount)
SELECT invoice_id,room_id,pos,'SERVICE',service_id,service_name,unit,method,first_reading,first_reading+qty,qty,price,qty*price
FROM (
    SELECT b.invoice_id,l.room_id,s.*,
        CASE s.unit WHEN 'kWh' THEN b.kwh_start WHEN 'm³' THEN b.water_start END AS first_reading,
        CASE s.method WHEN 'PER_ROOM' THEN 1 WHEN 'PER_PERSON' THEN b.people
            WHEN 'METERED' THEN IF(s.unit='kWh',b.kwh,b.water) END AS qty
    FROM fh_bills b JOIN fh_leases l ON l.contract_id=b.contract_id JOIN contract_revisions v ON v.id=l.rev_id
    JOIN JSON_TABLE(v.service_terms_snapshot,'$[*]' COLUMNS(
        pos FOR ORDINALITY,service_id BIGINT PATH '$.roomServiceId',service_name VARCHAR(100) PATH '$.name',
        unit VARCHAR(30) PATH '$.unit',method VARCHAR(40) PATH '$.calculationMethod',price DECIMAL(15,2) PATH '$.unitPrice'
    )) s ON TRUE
) prices;
INSERT INTO invoice_items(invoice_id,room_id,position,item_type,name_snapshot,unit_snapshot,quantity,unit_price_snapshot,amount)
SELECT b.invoice_id,l.room_id,5,IF(l.slot=1,'DISCOUNT','OTHER'),
    IF(l.slot=1,'Hỗ trợ chi phí trong ngày bảo trì bơm nước','Cấp thêm thẻ cổng theo yêu cầu'),
    'lần',1,IF(l.slot=1,80000,50000),IF(l.slot=1,80000,50000)
FROM fh_bills b JOIN fh_leases l ON l.contract_id=b.contract_id WHERE b.age_months=0 AND l.slot IN (1,2);
UPDATE invoices i JOIN fh_bills b ON b.invoice_id=i.id SET i.status='UNPAID' WHERE b.state<>'DRAFT';
UPDATE invoices i JOIN fh_bills b ON b.invoice_id=i.id
SET i.status='PAID',i.paid_by_id=i.created_by_id,i.paid_at=b.period_start + INTERVAL (4+MOD(b.kwh,6)) DAY WHERE b.state='PAID';
UPDATE invoices i JOIN fh_bills b ON b.invoice_id=i.id SET i.status='OVERDUE' WHERE b.state='OVERDUE';
INSERT INTO notifications(user_id,type,title,content,resource_type,resource_id,event_key)
SELECT l.rep,'INVOICE_ISSUED',CONCAT('Hóa đơn phòng ',l.num,' tháng ',DATE_FORMAT(b.period_start,'%m/%Y')),
    CONCAT('Tổng cộng ',CAST(t.total_amount AS UNSIGNED),' đồng. Vui lòng kiểm tra chỉ số điện, nước trước khi thanh toán.'),
    'INVOICE',b.invoice_id,CONCAT('bon-nha:bill:',l.ref)
FROM fh_bills b JOIN fh_leases l ON l.contract_id=b.contract_id JOIN invoice_totals t ON t.invoice_id=b.invoice_id WHERE b.state='UNPAID';
INSERT INTO notifications(user_id,type,title,content,resource_type,resource_id,event_key)
SELECT l.owner_id,'CONTRACT_CHANGE_REQUESTED',CONCAT('Gia hạn ',l.ref),r.message,
    'CONTRACT_CHANGE_REQUEST',r.id,CONCAT('bon-nha:renew:',l.ref)
FROM fh_leases l JOIN contract_change_requests r ON r.contract_id=l.contract_id;

-- Mỗi nhà có bốn tin đang mở, một tin chờ duyệt và một bản nháp.
-- Dùng lại bộ ảnh minh họa từ các tin gốc, ghép theo tên nhà và tỉnh, giữ thứ tự ảnh.
CREATE TEMPORARY TABLE fh_posts (
    house_code CHAR(2), num CHAR(3), source_name VARCHAR(130), room_id BIGINT, post_id BIGINT,
    PRIMARY KEY(house_code,num)
) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
INSERT INTO fh_posts(house_code,num,source_name) VALUES
 ('ML','301','Bùi Đình Túy'),('ML','302','Ung Văn Khiêm'),('ML','303','Nguyễn Cửu Vân'),
 ('ML','304','Điện Biên Phủ'),('ML','401','Phú Mỹ'),('ML','402','Hiệp Bình Phước'),
 ('BM','301','Tân Phú'),('BM','302','Lương Thế Vinh'),('BM','303','Trường Chinh'),
 ('BM','304','Lê Văn Sỹ'),('BM','401','Nguyễn Thái Bình'),('BM','402','Trần Quốc Hoàn'),
 ('ST','301','Xuân Phương'),('ST','302','Trần Cung'),('ST','303','Cầu Diễn'),
 ('ST','304','Tư Đình'),('ST','401','Láng Hạ'),('ST','402','Âu Cơ'),
 ('GM','301','Hàn Thuyên'),('GM','302','An Trung Đông'),('GM','303','Võ Chí Công'),
 ('GM','304','Kiều Phụng'),('GM','401','An Khê'),('GM','402','Lâm Hoành');
UPDATE fh_posts f JOIN fh_houses h ON h.code=f.house_code JOIN rooms r ON r.house_id=h.house_id AND r.room_number=f.num
SET f.room_id=r.id;
INSERT INTO posts(landlord_id,house_id,room_id,title,content,status,availability_status,availability_confirmed_at,
    availability_expires_at,published_at,reviewed_at,reviewed_by_id,created_at)
SELECT h.owner_id,h.house_id,f.room_id,
    CONCAT(CASE f.num WHEN '301' THEN 'Phòng ban công đón nắng' WHEN '302' THEN 'Phòng có bếp riêng'
       WHEN '303' THEN 'Phòng gác lửng cho nhóm ba người' WHEN '304' THEN 'Phòng đơn yên tĩnh'
       WHEN '401' THEN 'Phòng cạnh vườn sân thượng' ELSE 'Studio hai cửa sổ' END,
       ' ',CAST(r.area AS UNSIGNED),' m² tại ',h.name,', ',h.area_label),
    -- Nội dung bổ sung theo từng tin. Thông tin phòng và bảng dịch vụ hiển thị riêng.
    CONCAT(CASE CONCAT(h.code,f.num)
        WHEN 'BM301' THEN 'Ban công đón nắng sớm. Nếu muốn xem góc làm việc lúc có ánh sáng tự nhiên, bạn nên hẹn vào buổi sáng.'
        WHEN 'BM302' THEN 'Khu nấu ăn tách khỏi chỗ nghỉ, tiện cho bạn nào hay tự nấu sau giờ làm.'
        WHEN 'BM303' THEN 'Nếu các bạn dự định ở ghép, nên đi xem cùng nhau để bàn cách chia chỗ ngủ và góc học tập.'
        WHEN 'BM304' THEN 'Phòng ở cuối hành lang, ít người đi ngang, phù hợp với người cần nghỉ ban ngày sau ca đêm.'
        WHEN 'BM401' THEN 'Từ cửa phòng đi vài bước là tới khu vườn trên sân thượng. Vui lòng giữ yên tĩnh khi ra vườn vào buổi tối.'
        WHEN 'BM402' THEN 'Hai phía đều đón gió. Khi đến xem, bạn có thể thử mở cả hai cửa để cảm nhận độ thoáng.'
        WHEN 'GM301' THEN 'Buổi sáng có nắng ở phía ban công, thích hợp cho người thích ngồi đọc sách cạnh cửa.'
        WHEN 'GM302' THEN 'Người hay nấu ăn có thể chuẩn bị bữa tối ở khu riêng mà không cần dùng đến chỗ ngủ.'
        WHEN 'GM303' THEN 'Bạn có thể bố trí chỗ nghỉ trên gác và để phần dưới làm nơi sinh hoạt chung khi ở ghép.'
        WHEN 'GM304' THEN 'Vị trí cuối hành lang khá yên tĩnh. Bạn làm theo ca có thể nhắn giờ rảnh để hẹn xem.'
        WHEN 'GM401' THEN 'Phòng nằm sát lối ra vườn trên sân thượng, tiện cho người muốn ra ngoài hóng gió sau giờ làm.'
        WHEN 'GM402' THEN 'Ánh sáng vào từ hai hướng, bạn có thể chọn góc ngồi làm việc theo thời điểm trong ngày.'
        WHEN 'ML301' THEN 'Góc sát cửa kính đón nắng buổi sáng. Bạn có thể đến xem trước giờ đi làm nếu đã hẹn trước.'
        WHEN 'ML302' THEN 'Khu vực chuẩn bị bữa ăn nằm tách khỏi chỗ ngủ, thuận tiện nếu bạn thường nấu ăn ở nhà.'
        WHEN 'ML303' THEN 'Các bạn ở ghép có thể chia khu vực nghỉ ngơi và học tập thành hai tầng. Nên hẹn cùng giờ để cả nhóm xem phòng.'
        WHEN 'ML304' THEN 'Ít người qua lại vì phòng nằm cuối hành lang. Phù hợp với bạn nào cần góc học tập yên tĩnh.'
        WHEN 'ML401' THEN 'Đi từ phòng ra vườn sân thượng rất gần. Khi đến xem, bạn có thể nhờ chủ nhà chỉ lối ra vườn.'
        WHEN 'ML402' THEN 'Mở cửa hai phía giúp không khí lưu thông. Nếu làm việc tại nhà, bạn có thể chọn góc ngồi gần cửa.'
        WHEN 'ST301' THEN 'Nắng sớm chiếu vào góc làm việc. Nên hẹn xem vào buổi sáng nếu bạn quan tâm đến hướng nắng.'
        WHEN 'ST302' THEN 'Khu nấu ăn có khoảng riêng, phù hợp với người có thói quen tự chuẩn bị bữa ăn hằng ngày.'
        WHEN 'ST303' THEN 'Nhóm bạn có thể tận dụng khoảng dưới gác làm chỗ học chung. Vui lòng báo trước giờ cả nhóm đến xem.'
        WHEN 'ST304' THEN 'Phòng cuối dãy, ít người đi qua cửa. Bạn có thể hẹn xem vào giờ tan tầm để tự đánh giá độ yên tĩnh.'
        WHEN 'ST401' THEN 'Sát vườn trên sân thượng, tiện ra ngoài thư giãn giữa giờ học hoặc sau giờ làm.'
        WHEN 'ST402' THEN 'Hai hướng cửa đối diện nhau giúp đón gió. Bạn nên đến vào ban ngày để chọn vị trí đặt bàn theo hướng sáng.'
    END, ' Ảnh minh họa.'),
    CASE f.num WHEN '401' THEN 'PENDING_REVIEW' WHEN '402' THEN 'DRAFT' ELSE 'APPROVED' END,
    IF(f.num<'400','OPEN','STALE'),IF(f.num<'400',@fh_now,NULL),IF(f.num<'400',@fh_now + INTERVAL 30 DAY,NULL),
    IF(f.num<'400',@fh_now - INTERVAL 14 DAY,NULL),IF(f.num<'400',@fh_now - INTERVAL 14 DAY,NULL),
    IF(f.num<'400',@fh_admin,NULL),@fh_now - INTERVAL 15 DAY
FROM fh_posts f JOIN fh_houses h ON h.code=f.house_code JOIN fh_types r ON r.num=f.num;
UPDATE fh_posts f JOIN posts p ON p.room_id=f.room_id SET f.post_id=p.id;
INSERT INTO post_amenities(post_id,amenity)
SELECT f.post_id,a.amenity FROM fh_posts f CROSS JOIN (
    SELECT 'WC riêng' amenity UNION ALL SELECT 'Wifi' UNION ALL SELECT 'Chỗ để xe'
) a;
INSERT INTO post_amenities(post_id,amenity)
SELECT post_id,CASE num WHEN '301' THEN 'Ban công' WHEN '302' THEN 'Bếp' WHEN '303' THEN 'Gác lửng'
    WHEN '401' THEN 'Máy giặt' ELSE 'Tủ lạnh' END FROM fh_posts WHERE num<>'304';
INSERT INTO post_images(post_id,external_url,position)
SELECT f.post_id,i.external_url,i.position
FROM fh_posts f JOIN fh_houses h ON h.code=f.house_code
JOIN post_images i ON i.post_id=(
    SELECT MIN(p.id) FROM rental_houses src JOIN posts p ON p.house_id=src.id
    WHERE src.name=CONCAT('Nhà trọ ',f.source_name) AND src.province_code=h.province
) WHERE i.external_url IS NOT NULL ORDER BY f.post_id,i.position;
INSERT INTO favorite_posts(user_id,post_id)
SELECT p.user_id,f.post_id FROM fh_people p JOIN fh_posts f ON f.house_code=p.house_code
WHERE p.slot BETWEEN 11 AND 20 AND f.num IN ('301','302','303','304') AND MOD(f.num+p.slot,2)=0;
INSERT INTO room_saved_searches(tenant_id,details)
SELECT p.user_id,JSON_OBJECT('q',h.area_label,'minArea',22,'maxRent',h.base_price+600000,'provinceCode',h.province,'amenities','Wifi')
FROM fh_people p JOIN fh_houses h ON h.code=p.house_code WHERE p.slot BETWEEN 11 AND 20;
INSERT INTO room_search_profiles(tenant_id,details)
SELECT p.user_id,JSON_OBJECT('title',CONCAT('Phòng gần ',h.area_label),'areaLabel',h.area_label,'provinceCode',h.province,
    'minArea',IF(p.slot=14,20,22),'maxRent',h.base_price+600000,'minCapacity',IF(p.slot=14,1,2),
    'amenities',JSON_ARRAY('Wifi','WC riêng'),'description',
    -- Cùng bộ lọc, nhu cầu khác nhau để so sánh thứ tự phòng do AI gợi ý.
    CASE p.n
        WHEN 60 THEN 'Mình làm thiết kế tại nhà, muốn kê màn hình cạnh cửa kính nhìn ra ban công. Ưu tiên nắng sáng và gần đường Nguyễn Gia Trí để tiện gặp khách.'
        WHEN 61 THEN 'Mình cần chỗ họp trực tuyến có ánh sáng ban ngày, thích kê bàn ở góc gần cửa kính. Mong có ban công đón nắng sớm trên đường Nguyễn Gia Trí.'
        WHEN 62 THEN 'Mình nấu cơm mỗi tối, cần khu bếp riêng tách khỏi chỗ ngủ để hạn chế mùi. Ưu tiên gần đường Nguyễn Gia Trí để đi làm về tiện ghé chợ.'
        WHEN 63 THEN 'Mình học buổi tối, muốn ở phòng cuối dãy, ít người đi ngang qua cửa. Thích khu Bình Thạnh, có thể hẹn xem trước khi chuyển sách và bàn học.'
        WHEN 64 THEN 'Nhóm sinh viên muốn ở ghép quanh Nguyễn Gia Trí. Cần gác lửng để tách chỗ ngủ ở trên và kê bàn học chung ở dưới.'
        WHEN 65 THEN 'Mình ở cùng hai bạn nữ, cần phòng rộng có gác lửng ở Bình Thạnh. Muốn phân chia chỗ ngủ và góc học riêng cho cả nhóm.'
        WHEN 66 THEN 'Mình thích tự nấu ăn nên muốn có khu chuẩn bị bữa tối tách riêng khỏi giường ngủ. Tìm quanh Nguyễn Gia Trí, có chỗ để xe máy.'
        WHEN 67 THEN 'Mình đi làm ca sáng, cần bếp riêng để chuẩn bị đồ ăn từ sớm mà không làm bạn cùng phòng thức giấc. Muốn khu nấu ăn tách chỗ ngủ ở Bình Thạnh.'
        WHEN 68 THEN 'Mình cần chỗ đặt bàn vẽ rộng, đón ánh sáng tự nhiên sát cửa kính. Thích có ban công hướng nắng sáng để ngồi phác thảo ngoài trời.'
        WHEN 69 THEN 'Mình về muộn sau ca chiều, muốn có gác lửng riêng để ngủ bù trong khi bạn cùng phòng học bài ở dưới. Ưu tiên gần Nguyễn Gia Trí.'
        WHEN 80 THEN 'Mình làm việc tại nhà ở Tân Phú. Muốn kê bàn máy tính cạnh cửa kính có nắng buổi sáng, mở ra ban công để nghỉ giữa giờ.'
        WHEN 81 THEN 'Mình hay họp video buổi sáng, muốn kê bàn sát cửa kính để có ánh sáng tự nhiên. Ưu tiên phòng có ban công hướng nắng sớm ở Tân Phú.'
        WHEN 82 THEN 'Mình nấu ăn hằng ngày, muốn bếp riêng tách chỗ ngủ. Cần chỗ để xe máy để thuận đường đi làm ở Tân Phú.'
        WHEN 83 THEN 'Mình làm ca đêm, muốn tìm chỗ nghỉ ban ngày gần Tân Hương. Ưu tiên phòng đơn yên tĩnh ở cuối hành lang.'
        WHEN 84 THEN 'Ba bạn cùng trường muốn thuê chung ở Tân Phú. Cần gác lửng để chia chỗ ngủ, phía dưới kê bàn cho cả nhóm học bài.'
        WHEN 85 THEN 'Tụi mình đang tìm phòng ở ghép quanh Tân Hương. Thích phòng rộng có gác để người học khuya không làm phiền bạn ngủ sớm.'
        WHEN 86 THEN 'Mình hay nấu ăn rồi đọc sách trước khi ngủ. Muốn có góc bếp tách biệt chỗ nghỉ để mùi thức ăn không ám vào chăn gối.'
        WHEN 87 THEN 'Mình cần tự chuẩn bị cơm mang đến xưởng ở Tân Hương. Tìm phòng có bếp riêng để nấu ăn mà không ảnh hưởng đến bạn còn ngủ.'
        WHEN 88 THEN 'Mình thường vẽ vào sáng sớm, cần ánh sáng tự nhiên cạnh cửa kính. Muốn có ban công đón nắng và chỗ đặt bàn vẽ gần Tân Hương.'
        WHEN 89 THEN 'Mình ở ghép với hai người bạn làm khác ca. Tìm phòng có gác lửng để bố trí chỗ nghỉ trên cao và sinh hoạt bên dưới, gần Tân Hương.'
        WHEN 100 THEN 'Muốn thuê gần phố Trần Thái Tông, có ban công đón nắng sớm. Mình làm việc ở nhà nên cần góc đặt bàn có ánh sáng tự nhiên.'
        WHEN 101 THEN 'Mình dạy trực tuyến vào buổi sáng, muốn góc đặt bàn có ánh sáng tự nhiên. Cần phòng có ban công đón nắng trên phố Trần Thái Tông.'
        WHEN 102 THEN 'Mình thường tự nấu cơm mang đi làm ở Cầu Giấy. Thích có khu nấu ăn riêng, tách khỏi chỗ ngủ và có chỗ để xe.'
        WHEN 103 THEN 'Mình muốn xem phòng vào giờ tan tầm để biết có ồn không. Thích ở cuối hành lang, ít người đi ngang, quanh Trần Thái Tông.'
        WHEN 104 THEN 'Nhóm mình ở ghép tại Cầu Giấy, cần gác lửng để ngủ và khoảng trống phía dưới làm chỗ học chung. Muốn cả nhóm cùng đến xem.'
        WHEN 105 THEN 'Mình tìm phòng cho nhóm ba bạn học ở Cầu Giấy. Cần chỗ ngủ trên gác để tối vẫn có thể ngồi làm bài ở tầng dưới.'
        WHEN 106 THEN 'Mình thích chuẩn bị bữa tối ở nhà, muốn bếp có khoảng riêng để không ảnh hưởng đến bạn nghỉ sớm. Ưu tiên phố Trần Thái Tông.'
        WHEN 107 THEN 'Mình thường nấu bữa sáng mang đi làm từ sớm, muốn có bếp riêng tách chỗ ngủ để bạn cùng phòng nghỉ ngơi. Tìm quanh Cầu Giấy.'
        WHEN 108 THEN 'Mình vẽ tranh vào buổi sáng, cần góc làm việc nhiều ánh sáng tự nhiên. Mong có ban công đón nắng sớm gần Trần Thái Tông.'
        WHEN 109 THEN 'Nhóm mình làm việc theo ca khác nhau, muốn phòng có gác lửng để tách chỗ ngủ khỏi không gian sinh hoạt chung. Ưu tiên phố Trần Thái Tông.'
        WHEN 120 THEN 'Mình muốn ở gần đường Hải Phòng, quận Hải Châu. Cần ban công có ánh nắng buổi sáng để đặt bàn làm việc cạnh cửa.'
        WHEN 121 THEN 'Hai đứa mình làm việc từ xa, thường họp video vào buổi sáng. Muốn góc làm việc cạnh ban công đón nắng, ở gần đường Hải Phòng.'
        WHEN 122 THEN 'Mình nấu bữa tối mỗi ngày nên cần khu bếp riêng tách khỏi chỗ ngủ. Mong ở gần đường Hải Phòng để tiện đi làm ở trung tâm Đà Nẵng.'
        WHEN 123 THEN 'Mình làm việc theo ca, thích phòng đơn yên tĩnh ở cuối hành lang. Muốn hẹn xem sau giờ làm tại khu Hải Châu.'
        WHEN 124 THEN 'Nhóm sinh viên tìm phòng có gác lửng ở Hải Châu. Muốn bố trí chỗ ngủ trên gác, bên dưới làm nơi học và sinh hoạt chung.'
        WHEN 125 THEN 'Tụi mình muốn chia tiền thuê phòng ở ghép gần đường Hải Phòng. Cần gác lửng để các bạn thay nhau học khuya mà không ảnh hưởng đến người ngủ.'
        WHEN 126 THEN 'Mình thích tự nấu ăn và muốn có khoảng riêng cho bếp, tránh nấu ngay sát chỗ nghỉ. Ưu tiên nhà có chỗ để xe ở Hải Châu.'
        WHEN 127 THEN 'Mình đi làm từ sáng sớm, cần bếp riêng để chuẩn bị đồ ăn mang theo, tách biệt với chỗ ngủ của bạn cùng phòng. Tìm ở Hải Châu.'
        WHEN 128 THEN 'Mình muốn ngồi vẽ cạnh cửa nhìn ra ban công, tận dụng nắng buổi sáng. Tìm chỗ thoáng sáng ở trung tâm Hải Châu.'
        WHEN 129 THEN 'Mình thường ngủ sau ca chiều, muốn có chỗ nghỉ trên gác lửng. Các bạn ở ghép có thể sinh hoạt ở tầng dưới. Ưu tiên gần đường Hải Phòng.'
    END)
FROM fh_people p JOIN fh_houses h ON h.code=p.house_code WHERE p.slot BETWEEN 11 AND 20;

-- Mỗi cuộc trò chuyện gắn với một tin và hai người. Các giờ dưới đây là UTC.
CREATE TEMPORARY TABLE fh_visits (
    slot INT, num CHAR(3), day_offset INT, hour_utc INT, state VARCHAR(20), decision VARCHAR(15),
    question VARCHAR(250), reply VARCHAR(250), notes VARCHAR(150)
) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
INSERT INTO fh_visits VALUES
 (11,'301',2,2,'PENDING','WAITING','Mình muốn mang thước đo góc làm việc cạnh cửa kính. Có thể hẹn xem phòng không ạ?',
    'Được nhé, bạn gửi đề nghị giờ xem để mình kiểm tra lịch.','Đo chiều rộng cửa và góc làm việc.'),
 (12,'302',3,3,'SCHEDULED','WAITING','Phòng có thể đi dây mạng vào bàn làm việc không ạ?',
    'Có ổ mạng cạnh kệ bếp. Mình đã chốt giờ, bạn mang máy đến thử nhé.','Kiểm tra mạng dây và vị trí bàn.'),
 (13,'302',-2,8,'COMPLETED','AGREED','Sau khi xem bếp mình thấy phòng rất phù hợp. Mình đồng ý thuê và muốn nhận hợp đồng.',
    'Mình đã nhận xác nhận và sẽ chuẩn bị hợp đồng để bạn kiểm tra.','Đã xem bếp, quạt hút và đường nước.'),
 (14,'304',-3,2,'NO_SHOW','WAITING','Mình hẹn xem lối chuyển đồ vào phòng đơn nhé.',
    'Hôm trước mình đợi ở cổng nhưng chưa gặp bạn. Bạn có thể đề nghị giờ khác.','Khách không có mặt khi kết thúc lịch.'),
 (15,'303',-2,3,'COMPLETED','WAITING','Mình cần hỏi thêm ý kiến hai bạn về gác lửng sau buổi xem.',
    'Bạn cứ trao đổi với nhóm rồi cập nhật quyết định thuê nhé.','Nhóm bạn cần cân nhắc cách chia chỗ ngủ.'),
 (17,'301',-4,7,'COMPLETED','DECLINED','Cảm ơn chủ nhà đã cho mình xem. Mình cần bếp tách riêng nên xin phép không thuê.',
    'Cảm ơn bạn đã báo. Phòng 302 có khu bếp riêng, bạn có thể xem thêm.','Khách muốn bếp riêng.'),
 (18,'304',4,9,'CANCELLED','WAITING','Xưởng vừa đổi lịch làm, mình xin hủy buổi xem đã hẹn.',
    'Mình đã ghi nhận. Khi sắp xếp được thời gian bạn nhắn lại nhé.','Đổi ca làm việc.'),
 (19,'301',5,1,'SCHEDULED','WAITING','Mình muốn xem ban công buổi sáng để chọn chỗ đặt giá vẽ.',
    'Mình đã xác nhận buổi sáng. Hẹn bạn ở cổng nhà.','Kiểm tra ánh sáng tự nhiên.'),
 (20,'304',6,2,'PENDING','WAITING','Mình làm ca chiều, xin xem lối vào và khu để xe vào buổi sáng.',
    'Bạn chọn giờ buổi sáng trên lịch giúp mình nhé.','Xem chỗ để xe và khóa cổng.');
CREATE TEMPORARY TABLE fh_chats (
    tenant_id BIGINT PRIMARY KEY, owner_id BIGINT, house_id BIGINT, room_id BIGINT, post_id BIGINT,
    slot INT, starts DATETIME, opened DATETIME, chat_id BIGINT, visit_id BIGINT, proposal_id BIGINT
);
INSERT INTO fh_chats(tenant_id,owner_id,house_id,room_id,post_id,slot,starts,opened)
SELECT p.user_id,h.owner_id,h.house_id,f.room_id,f.post_id,p.slot,
    TIMESTAMP(@fh_today) + INTERVAL v.day_offset DAY + INTERVAL (v.hour_utc+IF(h.code='BM',1,0)) HOUR,
    @fh_now - INTERVAL (p.slot+5) HOUR - INTERVAL IF(v.day_offset<0,ABS(v.day_offset)+1,0) DAY
FROM fh_people p JOIN fh_houses h ON h.code=p.house_code JOIN fh_visits v ON v.slot=p.slot
JOIN fh_posts f ON f.house_code=h.code AND f.num=v.num;
INSERT INTO conversations(type,room_id,post_id,created_at)
SELECT 'ROOM_INQUIRY',room_id,post_id,opened FROM fh_chats;
UPDATE fh_chats x JOIN conversations c ON c.post_id=x.post_id AND c.created_at=x.opened SET x.chat_id=c.id;
INSERT INTO api_room_inquiries(post_id,tenant_id,landlord_id,conversation_id)
SELECT post_id,tenant_id,owner_id,chat_id FROM fh_chats;
INSERT INTO conversation_participants(conversation_id,user_id,joined_at,last_read_at)
SELECT chat_id,tenant_id,opened,opened FROM fh_chats;
INSERT INTO conversation_participants(conversation_id,user_id,joined_at,last_read_at)
SELECT chat_id,owner_id,opened,@fh_now FROM fh_chats;
INSERT INTO chat_messages(conversation_id,sender_id,client_message_key,content,sent_at)
SELECT x.chat_id,x.tenant_id,UUID(),CONCAT('Phòng ',v.num,' tại ',h.name,': ',v.question),
    CASE WHEN v.day_offset<0 THEN x.starts + INTERVAL 1 HOUR WHEN v.state='CANCELLED' THEN x.opened + INTERVAL 1 HOUR ELSE x.opened END
FROM fh_chats x JOIN fh_visits v ON v.slot=x.slot JOIN fh_houses h ON h.house_id=x.house_id;
INSERT INTO chat_messages(conversation_id,sender_id,client_message_key,content,sent_at)
SELECT x.chat_id,x.owner_id,UUID(),v.reply,IF(v.day_offset<0,x.starts + INTERVAL 2 HOUR,x.opened + INTERVAL (CASE v.state WHEN 'SCHEDULED' THEN 25 WHEN 'CANCELLED' THEN 75 ELSE 12 END) MINUTE)
FROM fh_chats x JOIN fh_visits v ON v.slot=x.slot;
UPDATE conversations c JOIN fh_chats x ON x.chat_id=c.id JOIN chat_messages m ON m.conversation_id=c.id AND m.sender_id=x.owner_id
SET c.last_message_id=m.id,c.last_message_at=m.sent_at;
INSERT INTO api_conversation_read_cursors(conversation_id,user_id,last_message_id)
SELECT x.chat_id,m.sender_id,m.id FROM fh_chats x JOIN chat_messages m ON m.conversation_id=x.chat_id;
INSERT INTO room_viewing_proposals(room_id,house_id,conversation_id,tenant_id,landlord_id,client_request_key,starts_at,ends_at,notes,created_at)
SELECT x.room_id,x.house_id,x.chat_id,x.tenant_id,x.owner_id,UUID(),x.starts,x.starts + INTERVAL 30 MINUTE,v.notes,x.opened + INTERVAL 15 MINUTE
FROM fh_chats x JOIN fh_visits v ON v.slot=x.slot WHERE v.state IN ('SCHEDULED','PENDING');
UPDATE fh_chats x JOIN room_viewing_proposals p ON p.conversation_id=x.chat_id SET x.proposal_id=p.id;
INSERT INTO room_viewing_requests(room_id,house_id,conversation_id,tenant_id,created_by_id,starts_at,ends_at,notes,status,
    attendance_confirmed_by_id,attendance_confirmed_at,rental_decision,rental_decided_by_id,rental_decided_at,
    cancelled_at,cancelled_by_id,cancellation_reason,created_at)
SELECT x.room_id,x.house_id,x.chat_id,x.tenant_id,x.owner_id,x.starts,x.starts + INTERVAL 30 MINUTE,v.notes,v.state,
    IF(v.state='COMPLETED',x.owner_id,NULL),IF(v.state='COMPLETED',x.starts + INTERVAL 30 MINUTE,NULL),v.decision,
    IF(v.decision<>'WAITING',x.tenant_id,NULL),IF(v.decision<>'WAITING',x.starts + INTERVAL 1 HOUR,NULL),
    IF(v.state='CANCELLED',x.opened + INTERVAL 1 HOUR,NULL),IF(v.state='CANCELLED',x.tenant_id,NULL),IF(v.state='CANCELLED',v.notes,NULL),
    x.opened + INTERVAL 20 MINUTE
FROM fh_chats x JOIN fh_visits v ON v.slot=x.slot WHERE v.state<>'PENDING';
UPDATE fh_chats x JOIN room_viewing_requests r ON r.conversation_id=x.chat_id SET x.visit_id=r.id;
UPDATE room_viewing_proposals p JOIN fh_chats x ON x.proposal_id=p.id
SET p.status='ACCEPTED',p.reviewed_by_id=x.owner_id,p.reviewed_at=x.opened + INTERVAL 20 MINUTE,p.scheduled_viewing_id=x.visit_id
WHERE x.visit_id IS NOT NULL;
INSERT INTO notifications(user_id,type,title,content,resource_type,resource_id,event_key)
SELECT x.owner_id,'VIEWING_REQUESTED',CONCAT('Đề nghị xem ',h.name,' · ',v.num),v.notes,
    'ROOM_VIEWING_PROPOSAL',x.proposal_id,CONCAT('bon-nha:visit:',h.code,':',x.slot)
FROM fh_chats x JOIN fh_visits v ON v.slot=x.slot JOIN fh_houses h ON h.house_id=x.house_id WHERE v.state='PENDING';
INSERT INTO notifications(user_id,type,title,content,resource_type,resource_id,event_key)
SELECT x.tenant_id,'VIEWING_SCHEDULED',CONCAT('Đã hẹn xem ',h.name,' · ',v.num),v.reply,
    'ROOM_VIEWING',x.visit_id,CONCAT('bon-nha:book:',h.code,':',x.slot)
FROM fh_chats x JOIN fh_visits v ON v.slot=x.slot JOIN fh_houses h ON h.house_id=x.house_id WHERE v.state='SCHEDULED';
INSERT INTO reports(reporter_id,reported_post_id,type,reason,status)
SELECT x.tenant_id,x.post_id,'VIOLATION','Ảnh minh họa chưa thể hiện rõ lối ra ban công. Nhờ kiểm tra mô tả với chủ nhà.','PENDING'
FROM fh_chats x WHERE x.slot=17;

-- Ghép người đang thuê 103 với một bạn mới. Các hồ sơ khác tìm phòng cùng nhau.
INSERT INTO roommate_profiles(tenant_id,housing_status,current_room_tenant_id,available_from,budget_min,budget_max,
    preferred_location,preferred_area_code,preferred_gender,active)
SELECT p.user_id,IF(p.slot=3,'IN_SYSTEM','NO_ACCOMMODATION'),l.member_id,@fh_today + INTERVAL 1 DAY,
    h.base_price/2-200000,h.base_price/2+500000,CONCAT(h.area_label,', ',SUBSTRING_INDEX(h.address,', ',-1)),
    h.ward,p.gender,TRUE
FROM fh_people p JOIN fh_houses h ON h.code=p.house_code LEFT JOIN fh_leases l ON l.rep=p.user_id
WHERE p.slot IN (3,11,12,15,16,17,18,19);
INSERT INTO profile_lifestyles(profile_id,criterion_id,self_value,preferred_value,is_mandatory,importance)
SELECT r.id,c.id,CAST(CASE c.code
    WHEN 'SLEEP_SCHEDULE' THEN CASE WHEN p.slot IN (3,16,18) THEN '"Ngủ sớm"' WHEN p.slot IN (11,19) THEN '"Ngủ muộn"' ELSE '"Linh hoạt"' END
    WHEN 'SMOKING' THEN '"Không hút"' WHEN 'CLEANLINESS' THEN IF(p.slot IN (16,17),'5','4')
    WHEN 'NOISE_LEVEL' THEN IF(p.slot IN (3,11,16,19),'2','3')
    WHEN 'GUESTS' THEN IF(p.slot IN (12,15),'"Thỉnh thoảng"','"Hiếm khi"')
    WHEN 'PETS' THEN IF(p.slot=15,'true','false') END AS JSON),
    CAST(CASE c.code WHEN 'SLEEP_SCHEDULE' THEN '"Linh hoạt"' WHEN 'SMOKING' THEN '"Không hút"'
        WHEN 'CLEANLINESS' THEN '4' WHEN 'NOISE_LEVEL' THEN '2' WHEN 'GUESTS' THEN '"Thỉnh thoảng"'
        WHEN 'PETS' THEN IF(p.slot=15,'true','false') END AS JSON),
    c.code='SMOKING',IF(c.code IN ('SMOKING','CLEANLINESS'),5,3)
FROM fh_people p JOIN roommate_profiles r ON r.tenant_id=p.user_id
JOIN lifestyle_criteria c ON c.code IN ('SLEEP_SCHEDULE','SMOKING','CLEANLINESS','NOISE_LEVEL','GUESTS','PETS');
INSERT INTO roommate_requests(sender_id,receiver_id,scenario,target_contract_id,status,message,created_at,responded_at)
SELECT p.user_id,u.id,IF(p.slot=3,'JOIN_SYSTEM_ROOM','SEARCH_TOGETHER'),l.contract_id,
    IF(p.slot IN (3,11),'ACCEPTED','PENDING'),
    CASE p.slot WHEN 3 THEN CONCAT('Phòng 103 ở ',h.name,' có hai bàn học. Bạn qua xem rồi mình chia đôi tiền phòng nhé?')
        WHEN 11 THEN 'Mình thấy bạn cũng cần chỗ làm việc có ánh sáng. Cùng tìm phòng hai người nhé?'
        WHEN 12 THEN 'Mình có thể chia chi phí mạng và chỗ gửi xe. Bạn muốn tìm phòng chung không?'
        ELSE 'Bạn muốn tìm phòng có bếp riêng, thay nhau đi chợ và nấu cơm không?' END,
    @fh_now - INTERVAL 8 DAY,IF(p.slot IN (3,11),@fh_now - INTERVAL 7 DAY,NULL)
FROM fh_people p JOIN fh_houses h ON h.code=p.house_code LEFT JOIN fh_leases l ON l.rep=p.user_id
JOIN users u ON u.email=CONCAT('tenant',h.first_tenant+CASE p.slot WHEN 3 THEN 15 WHEN 11 THEN 18 WHEN 12 THEN 17 WHEN 15 THEN 16 END,'@troday.example')
WHERE p.slot IN (3,11,12,15);
INSERT INTO conversations(type,roommate_request_id,created_at)
SELECT 'ROOMMATE',r.id,r.responded_at FROM roommate_requests r JOIN fh_people p ON p.user_id=r.sender_id WHERE r.status='ACCEPTED';
INSERT INTO conversation_participants(conversation_id,user_id,joined_at)
SELECT c.id,u.id,c.created_at FROM conversations c JOIN roommate_requests r ON r.id=c.roommate_request_id
JOIN fh_people p ON p.user_id=r.sender_id JOIN users u ON u.id IN (r.sender_id,r.receiver_id);
INSERT INTO chat_messages(conversation_id,sender_id,client_message_key,content,sent_at)
SELECT c.id,r.receiver_id,UUID(),
    IF(p.slot=3,'Mình đã xem phòng, thống nhất chia tiền thuê và dọn bếp luân phiên. Bạn gửi yêu cầu cho chủ nhà nhé.',
       'Chúng mình cùng xem giờ nắng ở ban công nhé. Mình mang thước đo chỗ đặt bàn.'),
    @fh_now - INTERVAL 4 DAY
FROM conversations c JOIN roommate_requests r ON r.id=c.roommate_request_id JOIN fh_people p ON p.user_id=r.sender_id;
INSERT INTO chat_messages(conversation_id,sender_id,client_message_key,message_type,shared_post_id,sent_at)
SELECT c.id,r.sender_id,UUID(),'POST_SHARE',f.post_id,@fh_now - INTERVAL 3 DAY
FROM conversations c JOIN roommate_requests r ON r.id=c.roommate_request_id JOIN fh_people p ON p.user_id=r.sender_id
JOIN fh_posts f ON f.house_code=p.house_code AND f.num='301' WHERE p.slot=11;
UPDATE conversations c JOIN roommate_requests r ON r.id=c.roommate_request_id JOIN fh_people p ON p.user_id=r.sender_id
JOIN chat_messages m ON m.conversation_id=c.id AND m.message_type=IF(p.slot=3,'TEXT','POST_SHARE')
SET c.last_message_id=m.id,c.last_message_at=m.sent_at;
INSERT INTO occupant_join_requests(contract_id,source_roommate_request_id,applicant_id,requested_by_id,representative_room_tenant_id,
    planned_move_in_date,status,representative_consented_by_id,representative_consented_at,applicant_consented_by_id,applicant_consented_at,message,created_at)
SELECT l.contract_id,r.id,r.receiver_id,r.sender_id,l.member_id,@fh_today + INTERVAL 1 DAY,'PENDING_LANDLORD',
    r.sender_id,@fh_now - INTERVAL 3 DAY,r.receiver_id,@fh_now - INTERVAL 1 DAY,
    CONCAT('Xin thêm ',u.full_name,' vào phòng 103. Hai bên đã gặp trực tiếp và thống nhất chia đôi tiền thuê.'),@fh_now - INTERVAL 3 DAY
FROM fh_leases l JOIN roommate_requests r ON r.target_contract_id=l.contract_id JOIN users u ON u.id=r.receiver_id;
INSERT INTO notifications(user_id,type,title,content,resource_type,resource_id,event_key)
SELECT l.owner_id,'OCCUPANT_JOIN_REQUESTED',CONCAT('Thêm thành viên vào ',l.ref),j.message,
    'OCCUPANT_JOIN_REQUEST',j.id,CONCAT('bon-nha:join:',l.ref)
FROM fh_leases l JOIN occupant_join_requests j ON j.contract_id=l.contract_id;
INSERT INTO notifications(user_id,type,title,content,resource_type,resource_id,event_key)
SELECT r.receiver_id,'ROOMMATE_REQUESTED',CONCAT(p.full_name,' muốn tìm phòng cùng bạn'),r.message,
    'ROOMMATE_REQUEST',r.id,CONCAT('bon-nha:pair:',p.n)
FROM roommate_requests r JOIN fh_people p ON p.user_id=r.sender_id WHERE r.status='PENDING';

DROP TEMPORARY TABLE fh_chats,fh_visits,fh_posts,fh_bills,fh_leases,fh_types,fh_people,fh_houses;
SET SESSION sql_safe_updates=@fh_safe;
-- END FOUR HOUSES DEMO

-- BEGIN DEMO DEC30
-- TrọDay, tuần bảo vệ đồ án. Giờ hiển thị là giờ Việt Nam, các mốc DATETIME lưu UTC.
-- Chỉ nạp một lần trên bộ demo bốn nhà. Không dùng --force. Không sửa bản ghi đã có.
SET @d_safe=@@SESSION.sql_safe_updates, @d_now=UTC_TIMESTAMP(6);
SET SESSION sql_safe_updates=0;
SET @d_today=DATE(@d_now + INTERVAL 7 HOUR);
-- Khi nạp ngoài đợt bảo vệ, dùng bảy ngày kế tiếp để vẫn có lịch có thể thao tác.
SET @d_end=IF(@d_today BETWEEN '2026-12-23' AND '2026-12-30',DATE('2026-12-30'),DATE(@d_today)+INTERVAL 7 DAY);
SET @d_month=DATE_SUB(@d_today,INTERVAL DAYOFMONTH(@d_today)-1 DAY);
SET @d_admin=(SELECT id FROM users WHERE email='admin@troday.example' AND role='ADMIN');
SET @d_pdf='fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd';

CREATE TEMPORARY TABLE d_guard (test VARCHAR(80) PRIMARY KEY,ok INT NOT NULL CHECK(ok=1)) ENGINE=InnoDB;
CREATE TEMPORARY TABLE d_houses (
 code CHAR(2) PRIMARY KEY,house_id BIGINT UNIQUE,owner_id BIGINT,name VARCHAR(150),address VARCHAR(255),
 province CHAR(2),ward CHAR(5),area_label VARCHAR(90),base_price INT,water INT,internet INT
) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
INSERT INTO d_houses
SELECT RIGHT(h.creation_key,2),h.id,h.landlord_id,h.name,h.address,h.province_code,h.locality_code,h.area_label,
       r.rent_price,IF(h.creation_key='demo-four-ML',18000,NULL),IF(h.creation_key='demo-four-ML',90000,NULL)
FROM rental_houses h JOIN rooms r ON r.house_id=h.id AND r.room_number='302'
JOIN users u ON u.id=h.landlord_id
WHERE h.creation_key IN ('demo-four-ML','demo-four-BM','demo-four-ST','demo-four-GM')
 AND u.email=CASE RIGHT(h.creation_key,2) WHEN 'ST' THEN 'landlord03@troday.example'
     WHEN 'GM' THEN 'landlord05@troday.example' ELSE 'landlord01@troday.example' END;
SET @d_ml=(SELECT house_id FROM d_houses WHERE code='ML');
SET @d_owner=(SELECT owner_id FROM d_houses WHERE code='ML');
INSERT INTO d_guard SELECT 'four_demo_houses',COUNT(*)=4 AND @d_admin IS NOT NULL FROM d_houses;
INSERT INTO d_guard SELECT 'not_already_loaded',COUNT(*)=0 FROM users WHERE email REGEXP '^tenant(13[0-9]|14[0-9]|15[0-3])@troday[.]example$';
INSERT INTO d_guard SELECT 'new_rooms_only',COUNT(*)=0 FROM rooms WHERE house_id=@d_ml AND room_number BETWEEN '501' AND '508';
INSERT INTO d_guard SELECT 'ml_price_list',COUNT(*)=4 AND SUM(
 (name='Tiền điện' AND default_unit_price=3500 AND default_calculation_method='METERED') OR
 (name='Tiền nước' AND default_unit_price=18000 AND default_calculation_method='METERED') OR
 (name='Internet' AND default_unit_price=90000 AND default_calculation_method='PER_ROOM') OR
 (name='Vệ sinh' AND default_unit_price=25000 AND default_calculation_method='PER_PERSON'))=4
FROM house_services WHERE house_id=@d_ml AND is_active=1;

-- 130–136 là người ký hợp đồng và thành viên. 137 đang xin ở cùng 132. 138–153 đi xem phòng.
CREATE TEMPORARY TABLE d_people (
 n INT PRIMARY KEY,full_name VARCHAR(100),gender VARCHAR(10),occupation VARCHAR(100),bio VARCHAR(255),
 house_code CHAR(2),user_id BIGINT UNIQUE
) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
INSERT INTO d_people(n,full_name,gender,occupation,bio,house_code) VALUES
 (130,'Trần Uyên Thư','FEMALE','Điều dưỡng','Làm ca tại bệnh viện, chia tiền thuê với em gái và ghi chỉ số điện vào cuối tháng.','ML'),
 (131,'Lưu Quốc Đạt','MALE','Kỹ thuật viên mạng','Cùng bạn thuê phòng gần công ty. Tôi phụ trách kiểm tra và đóng tiền phòng.','ML'),
 (132,'Ngô Hải Yến','FEMALE','Biên tập viên','Ở một mình, muốn tìm bạn nữ ở cùng, không hút thuốc và chia lịch dọn nhà.','ML'),
 (133,'Vũ Bảo Long','MALE','Giáo viên tiếng Anh','Muốn gia hạn thêm sáu tháng để dạy hết khóa ở trung tâm ngoại ngữ.','ML'),
 (134,'Đặng Minh Khuê','FEMALE','Nhân viên ngân hàng','Vừa chuyển công tác, đã ký thuê và đang đợi bàn giao chìa khóa.','ML'),
 (135,'Trần Uyên Nhi','FEMALE','Sinh viên điều dưỡng','Ở cùng chị gái, thường học tại thư viện và về nhà trước 21 giờ.','ML'),
 (136,'Phạm Gia Khải','MALE','Kỹ thuật viên điện','Ở cùng Quốc Đạt, cuối tuần về thăm gia đình.','ML'),
 (137,'Bùi Cẩm Vân','FEMALE','Nhân viên xuất bản','Đã gặp Hải Yến, thống nhất mỗi người một bàn làm việc và thay nhau nấu cơm.','ML'),
 (138,'Hà Ngọc Hân','FEMALE','Họa sĩ minh họa','Vẽ sách thiếu nhi tại nhà, thích ngồi gần cửa kính.','ML'),
 (139,'Trần Hữu Toàn','MALE','Đầu bếp','Hay thử món mới ở nhà, dọn bếp ngay sau khi nấu.','BM'),
 (140,'Võ Thanh Vy','FEMALE','Sinh viên kiến trúc','Cần chỗ làm mô hình, muốn ở cùng các bạn trong nhóm đồ án.','ST'),
 (141,'Nguyễn Minh Triết','MALE','Lễ tân khách sạn','Làm ca đêm nên cần ngủ bù vào buổi sáng.','GM'),
 (142,'Hoàng Thảo My','FEMALE','Nhiếp ảnh gia','Thường chụp sản phẩm bằng ánh sáng tự nhiên, có thể ở ghép với bạn làm sáng tạo.','ML'),
 (143,'Tạ Bích Ngân','FEMALE','Kế toán kho','Nấu cơm mang đi làm, ưu tiên nhà gần chợ.','ST'),
 (144,'Lê Quốc Thịnh','MALE','Sinh viên cơ khí','Muốn chia tiền thuê với hai bạn cùng lớp, tự đi học bằng xe máy.','BM'),
 (145,'Phan Nhã Phương','FEMALE','Phiên dịch viên','Làm việc từ xa cho khách hàng nước ngoài, thường họp video buổi sáng.','GM'),
 (146,'Nguyễn Nhật Quang','MALE','Nhân viên vận hành','Đổi ca mỗi tuần, cần không gian riêng để nghỉ.','ML'),
 (147,'Đinh Tú Anh','FEMALE','Giáo viên mỹ thuật','Dạy vẽ cuối tuần, muốn đặt giá vẽ sát cửa sổ.','BM'),
 (148,'Hồ Thùy Dương','FEMALE','Sinh viên sư phạm','Muốn ở cùng bạn, cần nơi soạn giáo án mà không ảnh hưởng tới giờ nghỉ.','ST'),
 (149,'Nguyễn Hoàng Duy','MALE','Nhân viên bếp','Thích tự chuẩn bị bữa ăn và thường đi chợ vào sáng sớm.','GM'),
 (150,'Phạm Thiên Kim','FEMALE','Thiết kế nội thất','Làm việc tại Bình Thạnh, muốn đo chỗ đặt bàn trước khi dọn vào.','ML'),
 (151,'Võ Phúc An','MALE','Sinh viên công nghệ thông tin','Tìm phòng cho nhóm làm đồ án, muốn có góc học chung và khu ngủ riêng.','ML'),
 (152,'Lâm Thanh Hà','FEMALE','Nhân viên bảo hiểm','Chuyển từ ký túc xá, muốn có bếp để tự nấu.','BM'),
 (153,'Đỗ Đình Khang','MALE','Kỹ thuật viên xét nghiệm','Trực luân phiên, muốn thuê lâu dài nếu khu nhà yên tĩnh.','ST');
INSERT INTO users(email,phone_number,password_hash,full_name,role,created_at)
SELECT CONCAT('tenant',n,'@troday.example'),CONCAT('000',LPAD(n,7,'0')),SHA2('123456',256),full_name,'TENANT',
    DATE(@d_month)-INTERVAL 6 MONTH FROM d_people ORDER BY n;
UPDATE d_people p JOIN users u ON u.email=CONCAT('tenant',p.n,'@troday.example') SET p.user_id=u.id;
INSERT INTO tenants(id) SELECT user_id FROM d_people;
INSERT INTO personal_profiles(user_id,gender,occupation,bio) SELECT user_id,gender,occupation,bio FROM d_people;

-- Xác minh căn cước và hồ sơ quyền cho thuê mới, chỉ dùng PDF giả lập.
INSERT INTO files(owner_user_id,storage_key,original_name,mime_type,size_bytes,sha256,purpose,status)
SELECT user_id,CONCAT('du-lieu-khoi-tao/dec30/HS-',n,'.pdf'),CONCAT('Ho-so-',n,'.pdf'),
    'application/pdf',647,@d_pdf,'IDENTITY','ACTIVE' FROM d_people WHERE n IN (130,131,132,133,134,137,150,151);
INSERT INTO tenant_identity_verifications(tenant_id,identity_number,identity_file_id,status,reviewed_by_id,reviewed_at,created_at)
SELECT p.user_id,CONCAT('DEMO-NT-',p.n),f.id,IF(p.n>=150,'PENDING','APPROVED'),
    IF(p.n>=150,NULL,@d_admin),IF(p.n>=150,NULL,DATE(@d_month)-INTERVAL 5 MONTH),
    IF(p.n>=150,TIMESTAMP(@d_now),DATE(@d_month)-INTERVAL 6 MONTH)
FROM d_people p JOIN files f ON f.storage_key=CONCAT('du-lieu-khoi-tao/dec30/HS-',p.n,'.pdf');
INSERT INTO rental_houses(landlord_id,name,address,province_code,locality_code,area_label,creation_key)
VALUES (@d_owner,'Nhà trọ Sân Nắng','52/6 Nguyễn Gia Trí, phường Bình Thạnh, TP. Hồ Chí Minh','79','26929','Bình Thạnh','demo-dec30-SN');
SET @d_sn=LAST_INSERT_ID();
INSERT INTO files(owner_user_id,storage_key,original_name,mime_type,size_bytes,sha256,purpose,status)
VALUES (@d_owner,'du-lieu-khoi-tao/dec30/SN.pdf','So-huu-SN.pdf','application/pdf',647,@d_pdf,'LANDLORD_PROOF','ACTIVE');
SET @d_file=LAST_INSERT_ID();
INSERT INTO rental_house_verifications(house_id,applicant_landlord_id,house_version,house_snapshot,right_type,scope_description,valid_from,submitted_at)
SELECT id,landlord_id,verification_version,JSON_OBJECT('name',name,'address',address,'provinceCode',province_code,
    'localityCode',locality_code,'latitude',latitude,'longitude',longitude),'OWNER','Xin xác minh quyền cho thuê nhà Sân Nắng.',@d_today,@d_now
FROM rental_houses WHERE id=@d_sn;
INSERT INTO house_verification_documents(verification_id,file_id,document_type) VALUES (LAST_INSERT_ID(),@d_file,'OWNER_PROOF');

-- Khu tầng 5 Mộc Lan. Các phòng 301–304 và phòng 203 vẫn dùng cho kịch bản cũ.
INSERT INTO rooms(house_id,room_number,area,rent_price,deposit_amount,max_occupants,allow_additional_occupants,notes,created_at)
SELECT @d_ml,num,area,rent,rent,cap,cap>1,note,DATE(@d_month)-INTERVAL 6 MONTH FROM (
 SELECT '501' num,28 area,3900000 rent,2 cap,'Hai giường đơn, cửa sổ có rèm cản sáng cho người làm ca.' note
 UNION ALL SELECT '502',32,4100000,3,'Có kệ giày, chỗ đặt hai bàn máy tính và tủ khóa.'
 UNION ALL SELECT '503',26,3600000,2,'Hai bàn đọc sách, khu bếp tách khỏi chỗ nghỉ.'
 UNION ALL SELECT '504',21,3200000,1,'Góc làm việc nhìn ra sân trong, cuối hành lang.'
 UNION ALL SELECT '505',24,3500000,2,'Chờ bàn giao chìa khóa và ghi chỉ số đầu vào.'
 UNION ALL SELECT '506',29,3800000,2,'Cửa sổ hướng sân sau, có ban công nhỏ.'
 UNION ALL SELECT '507',25,3650000,2,'Gần cầu thang, có bếp riêng.'
 UNION ALL SELECT '508',27,3700000,2,'Đang thay rèm và kiểm tra đèn trước khi mở lại.'
) a;
INSERT INTO room_services(room_id,house_id,house_service_id,is_active)
SELECT r.id,r.house_id,s.id,1 FROM rooms r JOIN house_services s ON s.house_id=r.house_id
WHERE r.house_id=@d_ml AND r.room_number BETWEEN '501' AND '508' AND s.is_active=1;
INSERT INTO contract_templates(created_by_id,name,version,content,active)
VALUES (@d_admin,'Thuê phòng ở ghép theo học kỳ',1,
 '<p><strong>Điều 1. Bàn giao phòng</strong></p><p>Hai bên ghi nhận tình trạng tài sản, số chìa khóa và chỉ số công tơ khi giao nhận.</p><p><strong>Điều 2. Thành viên ở ghép</strong></p><p>Người đại diện thông báo thay đổi thành viên và thống nhất ngày vào ở với chủ trọ.</p><p><strong>Điều 3. Đối soát</strong></p><p>Hai bên đối chiếu các khoản đã thanh toán và tiền cọc khi kết thúc học kỳ.</p>',1);

CREATE TEMPORARY TABLE d_leases (
    ref VARCHAR(20) PRIMARY KEY, house_code CHAR(2), owner_id BIGINT, house_id BIGINT, room_id BIGINT,
    num CHAR(3), slot INT, starts DATE, ends DATE, rent INT, rep BIGINT, member_id BIGINT, contract_id BIGINT, rev_id BIGINT
) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
INSERT INTO d_leases(ref,house_code,owner_id,house_id,room_id,num,slot,starts,ends,rent,rep)
SELECT CONCAT('HD-ML-',r.room_number),'ML',@d_owner,@d_ml,r.id,r.room_number,p.n-129,
 IF(p.n=134,DATE(@d_end),DATE(@d_month)-INTERVAL 3 MONTH),
 IF(p.n=133,LAST_DAY(@d_month),DATE(@d_month)+INTERVAL 6 MONTH-INTERVAL 1 DAY),r.rent_price,p.user_id
FROM d_people p JOIN rooms r ON r.house_id=@d_ml AND r.room_number=CAST(p.n+371 AS CHAR) WHERE p.n BETWEEN 130 AND 134;
INSERT INTO files(owner_user_id,storage_key,original_name,mime_type,size_bytes,sha256,purpose,status)
SELECT owner_id,CONCAT('du-lieu-khoi-tao/dec30/',ref,'.pdf'),CONCAT(ref,'.pdf'),
    'application/pdf',647,@d_pdf,'CONTRACT','ACTIVE' FROM d_leases;
INSERT INTO contracts(contract_number,room_id,house_id,landlord_id,paper_document_file_id,source,start_date,end_date,rent_amount,deposit_amount,created_at)
SELECT l.ref,l.room_id,l.house_id,l.owner_id,f.id,'PAPER_IMPORT',l.starts,l.ends,l.rent,l.rent,IF(l.slot=5,@d_now-INTERVAL 1 DAY,l.starts - INTERVAL 3 DAY)
FROM d_leases l JOIN files f ON f.storage_key=CONCAT('du-lieu-khoi-tao/dec30/',l.ref,'.pdf') ORDER BY l.ref;
UPDATE d_leases l JOIN contracts c ON c.contract_number=l.ref SET l.contract_id=c.id;
INSERT INTO room_tenants(contract_id,room_id,tenant_id,full_name,phone_number,identity_number,date_of_birth,gender,
    permanent_address,intake_source,status,planned_move_in_date,created_at)
SELECT l.contract_id,l.room_id,p.user_id,p.full_name,u.phone_number,CONCAT('DEMO-NT-',p.n),
    DATE_ADD('1996-02-12',INTERVAL (p.n*53 MOD 3000) DAY),p.gender,
    CONCAT('Số ',p.n,', đường Hoa Cau, ',ELT(1+MOD(p.n,4),'Cần Thơ','Đồng Nai','Ninh Bình','Huế')),
    'PAPER_IMPORT','PLANNED',l.starts,IF(l.slot=5,@d_now-INTERVAL 1 DAY,l.starts - INTERVAL 3 DAY)
FROM d_leases l JOIN d_people p ON p.house_code=l.house_code AND
    (p.n=129+l.slot OR (l.slot=1 AND p.n=135) OR (l.slot=2 AND p.n=136))
JOIN users u ON u.id=p.user_id;
UPDATE d_leases l JOIN room_tenants t ON t.contract_id=l.contract_id AND t.tenant_id=l.rep SET l.member_id=t.id;
INSERT INTO contract_revisions(contract_id,revision_number,created_by_id,kind,status,start_date,end_date,effective_from,
    rent_amount,deposit_amount,content,members_snapshot,service_terms_snapshot,representative_room_tenant_id,document_file_id,created_at)
SELECT l.contract_id,1,l.owner_id,'PAPER_IMPORT','IMPORTED',l.starts,l.ends,l.starts,l.rent,l.rent,
    CONCAT('Phòng ',l.num,', ',h.name,', ',h.address,'. Người đại diện là ',p.full_name,
       '. Tiền thuê ',l.rent,' đồng mỗi tháng, cọc một tháng. Điện 3.500 đ/kWh, nước ',h.water,
       ' đ/m³, Internet ',h.internet,' đ/phòng, vệ sinh 25.000 đ/người/tháng. ',
       'Chốt chỉ số công tơ cùng người thuê. Khi trả phòng hai bên kiểm kê tài sản và đối chiếu cọc.'),
    (SELECT JSON_ARRAYAGG(JSON_OBJECT('id',t.id,'tenantId',t.tenant_id,'fullName',t.full_name,'representative',t.id=l.member_id))
     FROM room_tenants t WHERE t.contract_id=l.contract_id),
    (SELECT JSON_ARRAYAGG(JSON_OBJECT('roomServiceId',s.room_service_id,'houseServiceId',s.house_service_id,
        'name',s.name,'unit',s.unit,'calculationMethod',s.calculation_method,'unitPrice',CAST(s.unit_price AS CHAR)))
     FROM active_room_services s WHERE s.room_id=l.room_id),l.member_id,c.paper_document_file_id,c.created_at
FROM d_leases l JOIN d_houses h ON h.code=l.house_code JOIN d_people p ON p.user_id=l.rep JOIN contracts c ON c.id=l.contract_id;
UPDATE d_leases l JOIN contract_revisions v ON v.contract_id=l.contract_id SET l.rev_id=v.id;
UPDATE contracts c JOIN d_leases l ON c.id=l.contract_id
SET c.representative_room_tenant_id=l.member_id,c.current_revision_id=l.rev_id,c.status='CONFIRMED';
UPDATE room_tenants t JOIN d_leases l ON l.contract_id=t.contract_id
SET t.status='ACTIVE',t.move_in_date=l.starts,t.move_in_confirmed_by_id=l.owner_id,t.move_in_confirmed_at=l.starts WHERE l.slot<5;
UPDATE contracts c JOIN d_leases l ON c.id=l.contract_id SET c.status='ACTIVE',c.activated_at=l.starts WHERE l.slot<5;
UPDATE rooms r JOIN d_leases l ON r.id=l.room_id SET r.status=IF(l.slot=5,'RESERVED','OCCUPIED');
INSERT INTO contract_change_requests(contract_id,requested_by_id,representative_room_tenant_id,base_revision_id,type,
    requested_effective_date,proposal_snapshot,message)
SELECT contract_id,rep,member_id,rev_id,'RENEWAL',ends + INTERVAL 1 DAY,
    JSON_OBJECT('reason','Gia hạn thêm một học kỳ để tiện đi dạy.','newEndDate',DATE_FORMAT(ends + INTERVAL 6 MONTH,'%Y-%m-%d')),
    'Tôi muốn thuê thêm sáu tháng để tiện đi dạy. Chủ nhà có thể giữ nguyên giá và ngày thanh toán không?'
FROM d_leases WHERE slot=4;
INSERT INTO reviews(reviewer_id,room_id,contract_id,room_tenant_id,rating,content)
SELECT l.rep,l.room_id,l.contract_id,l.member_id,IF(l.slot=1,5,4),
    CONCAT(h.name,IF(l.slot=1,' có rèm cản sáng nên tôi ngủ được sau ca đêm.',
        ' có chỗ đọc sách yên tĩnh. Đường lên tầng năm cần thêm đèn vào buổi tối.'))
FROM d_leases l JOIN d_houses h ON h.house_id=l.house_id WHERE l.slot IN (1,3);
CREATE TEMPORARY TABLE d_bills (
    contract_id BIGINT, period_start DATE, age_months INT, people INT, state VARCHAR(16),
    kwh INT, water INT, kwh_start INT, water_start INT, invoice_id BIGINT, PRIMARY KEY(contract_id,period_start)
) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
INSERT INTO d_bills(contract_id,period_start,age_months,people,state,kwh,water,kwh_start,water_start)
SELECT b.*, 310+b.people*53+SUM(kwh) OVER w-kwh, 53+b.people*7+SUM(water) OVER w-water
FROM (
    SELECT l.contract_id,DATE(@d_month) - INTERVAL a.m MONTH AS period_start,a.m AS age_months,
        t.people,CASE WHEN a.m=1 AND l.slot=3 THEN 'OVERDUE' WHEN a.m>0 THEN 'PAID'
            WHEN l.slot=2 THEN 'DRAFT' ELSE 'UNPAID' END AS state,
        25+22*t.people+MOD(p.n*7+a.m*13,39) AS kwh,2*t.people+MOD(p.n+a.m,4)+1 AS water
    FROM d_leases l JOIN d_people p ON p.user_id=l.rep
    JOIN (SELECT contract_id,COUNT(*) people FROM room_tenants WHERE status='ACTIVE' GROUP BY contract_id) t
        ON t.contract_id=l.contract_id
    CROSS JOIN (SELECT 0 m UNION ALL SELECT 1 UNION ALL SELECT 2 UNION ALL SELECT 3) a
    WHERE l.slot<5 AND DATE(@d_month) - INTERVAL a.m MONTH >= l.starts AND (l.slot<>4 OR a.m>0)
) b
WINDOW w AS (PARTITION BY b.contract_id ORDER BY b.period_start);
INSERT INTO invoices(contract_id,room_id,contract_revision_id,payer_room_tenant_id,payer_snapshot,billing_period,
    due_date,occupant_count_at_billing,created_by_id,created_at)
SELECT l.contract_id,l.room_id,l.rev_id,t.id,JSON_OBJECT('fullName',t.full_name,'tenantId',t.tenant_id,'roomTenantId',t.id),
    b.period_start,IF(b.age_months=0,@d_end,b.period_start + INTERVAL 10 DAY),
    b.people,l.owner_id,IF(b.age_months=0,TIMESTAMP(@d_now),b.period_start + INTERVAL 1 DAY)
FROM d_bills b JOIN d_leases l ON l.contract_id=b.contract_id JOIN room_tenants t ON t.id=l.member_id
ORDER BY b.period_start,l.ref;
UPDATE d_bills b JOIN invoices i ON i.contract_id=b.contract_id AND i.billing_period=b.period_start SET b.invoice_id=i.id;
INSERT INTO invoice_items(invoice_id,room_id,position,item_type,name_snapshot,unit_snapshot,quantity,unit_price_snapshot,amount)
SELECT b.invoice_id,l.room_id,0,'RENT','Tiền thuê tháng','tháng',1,l.rent,l.rent
FROM d_bills b JOIN d_leases l ON l.contract_id=b.contract_id;
INSERT INTO invoice_items(invoice_id,room_id,position,item_type,room_service_id,name_snapshot,unit_snapshot,
    calculation_method_snapshot,previous_reading,current_reading,quantity,unit_price_snapshot,amount)
SELECT invoice_id,room_id,pos,'SERVICE',service_id,service_name,unit,method,first_reading,first_reading+qty,qty,price,qty*price
FROM (
    SELECT b.invoice_id,l.room_id,s.*,
        CASE s.unit WHEN 'kWh' THEN b.kwh_start WHEN 'm³' THEN b.water_start END AS first_reading,
        CASE s.method WHEN 'PER_ROOM' THEN 1 WHEN 'PER_PERSON' THEN b.people
            WHEN 'METERED' THEN IF(s.unit='kWh',b.kwh,b.water) END AS qty
    FROM d_bills b JOIN d_leases l ON l.contract_id=b.contract_id JOIN contract_revisions v ON v.id=l.rev_id
    JOIN JSON_TABLE(v.service_terms_snapshot,'$[*]' COLUMNS(
        pos FOR ORDINALITY,service_id BIGINT PATH '$.roomServiceId',service_name VARCHAR(100) PATH '$.name',
        unit VARCHAR(30) PATH '$.unit',method VARCHAR(40) PATH '$.calculationMethod',price DECIMAL(15,2) PATH '$.unitPrice'
    )) s ON TRUE
) prices;
INSERT INTO invoice_items(invoice_id,room_id,position,item_type,name_snapshot,unit_snapshot,quantity,unit_price_snapshot,amount)
SELECT b.invoice_id,l.room_id,5,IF(l.slot=1,'DISCOUNT','OTHER'),
    IF(l.slot=1,'Hỗ trợ chi phí trong ngày bảo trì bơm nước','Cấp thêm thẻ cổng theo yêu cầu'),
    'lần',1,IF(l.slot=1,80000,50000),IF(l.slot=1,80000,50000)
FROM d_bills b JOIN d_leases l ON l.contract_id=b.contract_id WHERE b.age_months=0 AND l.slot IN (1,2);
UPDATE invoices i JOIN d_bills b ON b.invoice_id=i.id SET i.status='UNPAID' WHERE b.state<>'DRAFT';
UPDATE invoices i JOIN d_bills b ON b.invoice_id=i.id
SET i.status='PAID',i.paid_by_id=i.created_by_id,i.paid_at=b.period_start + INTERVAL (4+MOD(b.kwh,6)) DAY WHERE b.state='PAID';
UPDATE invoices i JOIN d_bills b ON b.invoice_id=i.id SET i.status='OVERDUE' WHERE b.state='OVERDUE';
INSERT INTO notifications(user_id,type,title,content,resource_type,resource_id,event_key)
SELECT l.rep,'INVOICE_ISSUED',CONCAT('Hóa đơn phòng ',l.num,' tháng ',DATE_FORMAT(b.period_start,'%m/%Y')),
    CONCAT('Tổng cộng ',CAST(t.total_amount AS UNSIGNED),' đồng. Vui lòng kiểm tra chỉ số điện, nước trước khi thanh toán.'),
    'INVOICE',b.invoice_id,CONCAT('dec30:bill:',l.ref)
FROM d_bills b JOIN d_leases l ON l.contract_id=b.contract_id JOIN invoice_totals t ON t.invoice_id=b.invoice_id WHERE b.state='UNPAID';
INSERT INTO notifications(user_id,type,title,content,resource_type,resource_id,event_key)
SELECT l.owner_id,'CONTRACT_CHANGE_REQUESTED',CONCAT('Gia hạn ',l.ref),r.message,
    'CONTRACT_CHANGE_REQUEST',r.id,CONCAT('dec30:renew:',l.ref)
FROM d_leases l JOIN contract_change_requests r ON r.contract_id=l.contract_id;

-- Ba trạng thái biên tập và kiểm duyệt. Ảnh minh họa lấy từ các tin cùng nhà.
SET @d_room=(SELECT id FROM rooms WHERE house_id=@d_ml AND room_number='506');
INSERT INTO posts(landlord_id,house_id,room_id,title,content,status)
SELECT @d_owner,@d_ml,@d_room,'Phòng hướng sân sau tại Mộc Lan','Phù hợp với người làm việc tại nhà. Có thể hẹn xem vào buổi sáng để kiểm tra hướng nắng. Ảnh minh họa.','PENDING_REVIEW';
SET @d_room=(SELECT id FROM rooms WHERE house_id=@d_ml AND room_number='507');
INSERT INTO posts(landlord_id,house_id,room_id,title,content,status,reviewed_at,reviewed_by_id,rejection_reason)
SELECT @d_owner,@d_ml,@d_room,'Phòng gần cầu thang trên đường Nguyễn Gia Trí','Thuận tiện đi học ở Bình Thạnh, có thể hẹn xem sau giờ làm. Ảnh minh họa.','REJECTED',@d_now,@d_admin,'Cần bổ sung ảnh chụp thực tế lối đi vào phòng.';
SET @d_rejected=LAST_INSERT_ID();
SET @d_room=(SELECT id FROM rooms WHERE house_id=@d_ml AND room_number='508');
INSERT INTO posts(landlord_id,house_id,room_id,title,content,status,reviewed_at,reviewed_by_id,published_at,hidden_by_id,hidden_at,hidden_reason,created_at)
SELECT @d_owner,@d_ml,@d_room,'Phòng yên tĩnh gần khu đại học','Nằm cuối dãy, ít người đi ngang. Vui lòng hẹn trước để xem phòng. Ảnh minh họa.',
 'HIDDEN',@d_now-INTERVAL 3 DAY,@d_admin,@d_now-INTERVAL 3 DAY,@d_owner,@d_now,'Đang thay rèm và đèn.',@d_now-INTERVAL 4 DAY;
INSERT INTO moderation_actions(actor_user_id,target_post_id,action,reason,before_snapshot,after_snapshot,occurred_at)
VALUES (@d_admin,@d_rejected,'POST_REJECT','Cần bổ sung ảnh chụp thực tế lối đi vào phòng.',JSON_OBJECT('status','PENDING_REVIEW'),JSON_OBJECT('status','REJECTED'),@d_now);
INSERT INTO post_images(post_id,external_url,position)
SELECT p.id,i.external_url,i.position FROM rooms r JOIN posts p ON p.room_id=r.id
JOIN rooms src ON src.house_id=@d_ml AND src.room_number=CASE r.room_number WHEN '506' THEN '301' WHEN '507' THEN '302' ELSE '303' END
JOIN posts orig ON orig.room_id=src.id AND orig.status='APPROVED'
JOIN post_images i ON i.post_id=orig.id AND i.external_url IS NOT NULL AND i.position<3
WHERE r.house_id=@d_ml AND r.room_number IN ('506','507','508');
INSERT INTO post_amenities(post_id,amenity)
SELECT p.id,CASE r.room_number WHEN '506' THEN 'Ban công' WHEN '507' THEN 'Bếp' ELSE 'Chỗ để xe' END
FROM rooms r JOIN posts p ON p.room_id=r.id WHERE r.house_id=@d_ml AND r.room_number IN ('506','507','508');

-- Lịch xem ở bốn nhà, 2–4 khung giờ mỗi ngày.
CREATE TEMPORARY TABLE d_visits (
 slot INT PRIMARY KEY,num CHAR(3),days_before INT,local_hour INT,state VARCHAR(16),
 need VARCHAR(350),question VARCHAR(250),reply VARCHAR(250),notes VARCHAR(180)
) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
INSERT INTO d_visits VALUES
 (138,'301',6,14,'SCHEDULED','Mình vẽ minh họa ở nhà, cần ban công có ánh sáng và chỗ kê bàn vẽ cạnh cửa kính.',
 'Mình có thể mang theo thước đo khoảng trống cạnh ban công không ạ?','Được em, anh đã hẹn em ở cổng.','Đo góc đặt bàn vẽ sát ban công.'),
 (139,'302',6,18,'PENDING','Tôi tìm phòng có bếp riêng ở Tân Hương, thuận tiện nấu ăn sau khi tan ca.',
 'Em muốn xem bếp và nơi đặt nồi chiên sau ca làm.','Em gửi giúp anh giờ tan ca để anh xếp lịch nhé.','Kiểm tra ổ cắm và thông gió khu bếp.'),
 (140,'303',5,14,'SCHEDULED','Nhóm sinh viên kiến trúc muốn ở gần Trần Thái Tông, ngủ trên gác và đặt bàn làm mô hình phía dưới.',
 'Cả nhóm em đến đo chỗ đặt bàn làm mô hình được chứ ạ?','Được nhé, tôi đã dành nửa giờ để các bạn cùng xem.','Nhóm sinh viên xem chiều cao gác và lối chuyển bàn.'),
 (141,'304',5,16,'PENDING','Tôi trực đêm tại khách sạn ở Hải Châu, muốn phòng đơn cuối hành lang ít tiếng động.',
 'Tôi ngủ ban ngày nên muốn nghe thử tiếng ồn khi mọi người đi làm về.','Anh chọn một khung giờ chiều để tôi thu xếp mở cửa nhé.','Kiểm tra tiếng ồn ở phòng cuối dãy.'),
 (142,'301',4,13,'PENDING','Mình cần nơi chụp sản phẩm ở Bình Thạnh, ưu tiên phòng sáng tự nhiên, có ban công thoáng.',
 'Mình muốn xem hướng nắng đầu giờ chiều ở ban công.','Bạn gửi đề nghị, tôi sẽ kiểm tra lịch bàn giao chìa khóa.','Xem ánh sáng và chỗ dựng phông chụp.'),
 (143,'302',4,17,'SCHEDULED','Tìm chỗ ở Cầu Giấy có bếp tách khu ngủ để chuẩn bị cơm mang đi làm.',
 'Tôi đi từ kho về, có thể xem sau giờ làm được không?','Tôi đã ghi lịch. Chị tới cổng gọi tôi mở cửa nhé.','Xem bếp và đường ra chợ gần nhà.'),
 (144,'303',3,15,'SCHEDULED','Ba bạn cơ khí ở ghép, cần gác lửng và chỗ để xe gần Tân Hương.',
 'Bọn em muốn xem lối để xe và khoảng trống dưới gác.','Đã chốt giờ. Các em đến cùng nhau để xem cách bố trí nhé.','Kiểm tra khoảng trống dưới gác lửng.'),
 (145,'301',3,17,'PENDING','Tìm phòng có ban công trên đường Hải Phòng, đủ sáng để họp trực tuyến.',
 'Em làm ở nhà, muốn đo khoảng cách từ bàn đến cửa.','Bạn gửi khung giờ để tôi xếp người dẫn lên nhé.','Xem hướng đặt màn hình để tránh chói.'),
 (146,'304',2,14,'SCHEDULED','Mình tìm phòng đơn ở cuối hành lang gần Nguyễn Gia Trí để ngủ bù sau khi trực.',
 'Tôi muốn hỏi về giờ mở cửa vì thường về muộn.','Tôi sẽ hướng dẫn cách ra vào khi anh đến xem theo lịch.','Xem lối ra vào khi đổi ca.'),
 (147,'301',2,18,'PENDING','Tôi cần góc đặt giá vẽ sát cửa kính và ban công đón nắng ở Tân Phú.',
 'Tôi muốn ghé sau buổi dạy để đo chỗ kê giá vẽ.','Cô gửi giờ dự kiến, tôi kiểm tra trước khi xác nhận nhé.','Đo chiều rộng ban công.'),
 (148,'303',1,15,'PENDING','Nhóm mình cần phòng có gác để học và soạn giáo án bên dưới ở Cầu Giấy.',
 'Mình có thể xem cùng một bạn thực tập không?','Được, hai bạn gửi giờ trống để tôi sắp xếp nhé.','Hai bạn cùng xem chỗ đặt bàn học.'),
 (149,'302',1,17,'SCHEDULED','Ưu tiên bếp tách biệt chỗ ngủ và thuận đường ra chợ ở Hải Châu.',
 'Tôi cần xem lối đi từ bãi xe lên bếp.','Hẹn anh tại cổng theo giờ đã chọn, tôi dẫn anh lên.','Xem lối đi và chỗ chuẩn bị bữa sáng.'),
 (150,'301',0,16,'PENDING','Tìm phòng có nắng sáng trên đường Nguyễn Gia Trí. Muốn đặt bàn thiết kế gần cửa kính hướng ban công.',
 'Em vừa đo lại bàn, dài 1,4 m. Em muốn ghé đo khoảng trống sát cửa kính.','Em gửi lịch chiều giúp anh. Anh sẽ mang theo thước dây.','Đo vị trí bàn thiết kế dài 1,4 m.'),
 (151,'303',0,18,'SCHEDULED','Nhóm sinh viên Bình Thạnh cần phòng ở ghép có gác lửng cho ba người, kê bàn làm đồ án bên dưới.',
 'Nhóm em có ba bạn. Bọn em muốn xem chỗ ngủ và chỗ để máy tính.','Anh đã xác nhận lịch, cả nhóm gặp anh dưới cổng nhé.','Ba sinh viên xem gác và chỗ đặt máy tính.'),
 (152,'302',0,19,'PENDING','Sau khi rời ký túc xá mình muốn có bếp riêng, ưu tiên quanh Tân Hương để tiện đi làm.',
 'Tôi muốn xem khu bếp sau khi tan sở.','Chị chọn giờ tối phù hợp rồi gửi đề nghị nhé.','Kiểm tra lối chuyển đồ từ ký túc xá.'),
 (153,'304',0,20,'SCHEDULED','Tôi muốn ở một mình gần Trần Thái Tông, cần phòng cuối dãy yên tĩnh vì trực luân phiên.',
 'Tôi trực tới tối, muốn kiểm tra lối đi khi về muộn.','Lịch tối đã xác nhận. Tôi sẽ đón anh ở sảnh.','Xem lối vào buổi tối và độ yên tĩnh.');
CREATE TEMPORARY TABLE d_chats (
 tenant_id BIGINT PRIMARY KEY,owner_id BIGINT,house_id BIGINT,room_id BIGINT,post_id BIGINT,
 slot INT UNIQUE,starts DATETIME,opened DATETIME(6) UNIQUE,chat_id BIGINT,visit_id BIGINT,proposal_id BIGINT
);
INSERT INTO d_chats(tenant_id,owner_id,house_id,room_id,post_id,slot,starts)
SELECT p.user_id,h.owner_id,h.house_id,r.id,a.id,p.n,
 TIMESTAMP(@d_end)-INTERVAL v.days_before DAY+INTERVAL (v.local_hour-7) HOUR
FROM d_people p JOIN d_houses h ON h.code=p.house_code JOIN d_visits v ON v.slot=p.n
JOIN rooms r ON r.house_id=h.house_id AND r.room_number=v.num
JOIN posts a ON a.room_id=r.id AND a.landlord_id=h.owner_id AND a.status='APPROVED' AND a.availability_status='OPEN'
WHERE r.status='AVAILABLE' AND (a.availability_expires_at IS NULL OR a.availability_expires_at>TIMESTAMP(@d_end)+INTERVAL 15 HOUR)
 AND EXISTS (SELECT 1 FROM v_effective_house_verifications ev WHERE ev.house_id=h.house_id);
INSERT INTO d_guard SELECT 'open_listings',COUNT(*)=16 FROM d_chats;
INSERT INTO d_guard SELECT 'no_overlap',COUNT(*)=0 FROM d_chats x JOIN room_viewing_requests a
 ON (a.created_by_id=x.owner_id OR a.room_id=x.room_id OR a.tenant_id=x.tenant_id)
 AND a.status='SCHEDULED' AND a.starts_at<x.starts+INTERVAL 30 MINUTE AND a.ends_at>x.starts;
UPDATE d_chats SET opened=LEAST(TIMESTAMP(@d_now)-INTERVAL (175-slot) HOUR,starts-INTERVAL 1 DAY);
-- Khi nạp lại giữa tuần, không để đề nghị chờ xử lý ở giờ đã qua.
UPDATE d_visits v JOIN d_chats x ON x.slot=v.slot SET v.state=IF(x.starts+INTERVAL 30 MINUTE<=@d_now,'COMPLETED','SCHEDULED'),
 v.reply='Tôi xác nhận lịch. Hẹn gặp bạn tại cổng nhà trọ.'
WHERE x.starts<=@d_now+INTERVAL 1 MINUTE;
INSERT INTO room_search_profiles(tenant_id,details)
SELECT x.tenant_id,JSON_OBJECT('title',CASE v.num WHEN '301' THEN 'Phòng có ban công' WHEN '302' THEN 'Phòng có bếp riêng'
 WHEN '303' THEN 'Phòng ở ghép có gác lửng' ELSE 'Phòng đơn yên tĩnh' END,
 'address',SUBSTRING(SUBSTRING_INDEX(h.address,',',1),LOCATE(' ',h.address)+1),'areaLabel',h.area_label,'provinceCode',h.province,
 'minArea',IF(v.num='304',20,22),'maxRent',h.base_price+600000,'minCapacity',CASE v.num WHEN '304' THEN 1 WHEN '303' THEN 3 ELSE 2 END,
 'amenities',JSON_ARRAY('Wifi','WC riêng'),'description',v.need)
FROM d_chats x JOIN d_houses h ON h.house_id=x.house_id JOIN d_visits v ON v.slot=x.slot;
INSERT INTO room_saved_searches(tenant_id,details)
SELECT x.tenant_id,JSON_OBJECT('q',h.area_label,'minArea',20,'maxRent',h.base_price+600000,'provinceCode',h.province,'amenities','Wifi')
FROM d_chats x JOIN d_houses h ON h.house_id=x.house_id;
INSERT INTO favorite_posts(user_id,post_id,created_at) SELECT tenant_id,post_id,opened-INTERVAL 15 MINUTE FROM d_chats;
INSERT INTO conversations(type,room_id,post_id,created_at)
SELECT 'ROOM_INQUIRY',room_id,post_id,opened FROM d_chats;
UPDATE d_chats x JOIN conversations c ON c.post_id=x.post_id AND c.created_at=x.opened SET x.chat_id=c.id;
INSERT INTO api_room_inquiries(post_id,tenant_id,landlord_id,conversation_id)
SELECT post_id,tenant_id,owner_id,chat_id FROM d_chats;
INSERT INTO conversation_participants(conversation_id,user_id,joined_at,last_read_at)
SELECT chat_id,tenant_id,opened,@d_now FROM d_chats;
INSERT INTO conversation_participants(conversation_id,user_id,joined_at,last_read_at)
SELECT chat_id,owner_id,opened,@d_now FROM d_chats;
INSERT INTO chat_messages(conversation_id,sender_id,client_message_key,content,sent_at)
SELECT x.chat_id,x.tenant_id,UUID(),CONCAT('Phòng ',v.num,' tại ',h.name,': ',v.question),
    x.opened
FROM d_chats x JOIN d_visits v ON v.slot=x.slot JOIN d_houses h ON h.house_id=x.house_id;
INSERT INTO chat_messages(conversation_id,sender_id,client_message_key,content,sent_at)
SELECT x.chat_id,x.owner_id,UUID(),v.reply,x.opened + INTERVAL IF(v.state='PENDING',12,25) MINUTE
FROM d_chats x JOIN d_visits v ON v.slot=x.slot;
UPDATE conversations c JOIN d_chats x ON x.chat_id=c.id JOIN chat_messages m ON m.conversation_id=c.id AND m.sender_id=x.owner_id
SET c.last_message_id=m.id,c.last_message_at=m.sent_at;
INSERT INTO api_conversation_read_cursors(conversation_id,user_id,last_message_id)
SELECT x.chat_id,m.sender_id,m.id FROM d_chats x JOIN chat_messages m ON m.conversation_id=x.chat_id;
INSERT INTO room_viewing_proposals(room_id,house_id,conversation_id,tenant_id,landlord_id,client_request_key,starts_at,ends_at,notes,created_at)
SELECT x.room_id,x.house_id,x.chat_id,x.tenant_id,x.owner_id,UUID(),x.starts,x.starts + INTERVAL 30 MINUTE,v.notes,x.opened + INTERVAL 15 MINUTE
FROM d_chats x JOIN d_visits v ON v.slot=x.slot WHERE x.starts>@d_now+INTERVAL 1 MINUTE;
UPDATE d_chats x JOIN room_viewing_proposals p ON p.conversation_id=x.chat_id SET x.proposal_id=p.id;
INSERT INTO room_viewing_requests(room_id,house_id,conversation_id,tenant_id,created_by_id,starts_at,ends_at,notes,status,
    attendance_confirmed_by_id,attendance_confirmed_at,rental_decision,rental_decided_by_id,rental_decided_at,
    cancelled_at,cancelled_by_id,cancellation_reason,created_at)
SELECT x.room_id,x.house_id,x.chat_id,x.tenant_id,x.owner_id,x.starts,x.starts + INTERVAL 30 MINUTE,v.notes,v.state,
    IF(v.state='COMPLETED',x.owner_id,NULL),IF(v.state='COMPLETED',x.starts + INTERVAL 30 MINUTE,NULL),'WAITING',
    NULL,NULL,NULL,NULL,NULL,
    x.opened + INTERVAL 20 MINUTE
FROM d_chats x JOIN d_visits v ON v.slot=x.slot WHERE v.state<>'PENDING';
UPDATE d_chats x JOIN room_viewing_requests r ON r.conversation_id=x.chat_id SET x.visit_id=r.id;
UPDATE room_viewing_proposals p JOIN d_chats x ON x.proposal_id=p.id
SET p.status='ACCEPTED',p.reviewed_by_id=x.owner_id,p.reviewed_at=x.opened + INTERVAL 20 MINUTE,p.scheduled_viewing_id=x.visit_id
WHERE x.visit_id IS NOT NULL;
INSERT INTO notifications(user_id,type,title,content,resource_type,resource_id,event_key,created_at)
SELECT x.owner_id,'VIEWING_REQUESTED',CONCAT('Đề nghị xem ',h.name,' · ',v.num),v.notes,
    'ROOM_VIEWING_PROPOSAL',x.proposal_id,CONCAT('dec30:visit:',h.code,':',x.slot),x.opened+INTERVAL 15 MINUTE
FROM d_chats x JOIN d_visits v ON v.slot=x.slot JOIN d_houses h ON h.house_id=x.house_id WHERE v.state='PENDING';
INSERT INTO notifications(user_id,type,title,content,resource_type,resource_id,event_key,created_at)
SELECT x.tenant_id,'VIEWING_SCHEDULED',CONCAT('Đã hẹn xem ',h.name,' · ',v.num),v.reply,
    'ROOM_VIEWING',x.visit_id,CONCAT('dec30:book:',h.code,':',x.slot),x.opened+INTERVAL 25 MINUTE
FROM d_chats x JOIN d_visits v ON v.slot=x.slot JOIN d_houses h ON h.house_id=x.house_id WHERE v.state='SCHEDULED';

-- Nhu cầu chia tiền thuê tính theo đầu người. 503 đã có người đại diện, còn một chỗ.
INSERT INTO roommate_profiles(tenant_id,housing_status,current_room_tenant_id,available_from,budget_min,budget_max,
 preferred_location,preferred_area_code,preferred_gender,active,created_at)
SELECT p.user_id,IF(p.n=132,'IN_SYSTEM','NO_ACCOMMODATION'),l.member_id,@d_end,
 IF(p.n IN (132,137),1600000,FLOOR(h.base_price/IF(v.num='303',3,2))-150000),
 IF(p.n IN (132,137),2100000,FLOOR(h.base_price/IF(v.num='303',3,2))+450000),
 CONCAT(h.area_label,', ',SUBSTRING_INDEX(h.address,', ',-1)),h.ward,p.gender,1,@d_now-INTERVAL 12 DAY
FROM d_people p JOIN d_houses h ON h.code=p.house_code LEFT JOIN d_leases l ON l.rep=p.user_id
LEFT JOIN d_visits v ON v.slot=p.n WHERE p.n IN (132,137) OR v.num IN ('301','302','303');
INSERT INTO profile_lifestyles(profile_id,criterion_id,self_value,preferred_value,is_mandatory,importance)
SELECT r.id,c.id,CAST(CASE c.code
    WHEN 'SLEEP_SCHEDULE' THEN CASE WHEN p.n IN (132,137,139,143,149,152) THEN '"Ngủ sớm"' WHEN p.n IN (140,141,146,151,153) THEN '"Ngủ muộn"' ELSE '"Linh hoạt"' END
    WHEN 'SMOKING' THEN '"Không hút"' WHEN 'CLEANLINESS' THEN IF(p.n IN (137,143,149,152),'5','4')
    WHEN 'NOISE_LEVEL' THEN IF(p.n IN (132,137,138,142,145,150),'2','3')
    WHEN 'GUESTS' THEN IF(p.n IN (140,144,148,151),'"Thỉnh thoảng"','"Hiếm khi"')
    WHEN 'PETS' THEN 'false' END AS JSON),
    CAST(CASE c.code WHEN 'SLEEP_SCHEDULE' THEN '"Linh hoạt"' WHEN 'SMOKING' THEN '"Không hút"'
        WHEN 'CLEANLINESS' THEN '4' WHEN 'NOISE_LEVEL' THEN '2' WHEN 'GUESTS' THEN '"Thỉnh thoảng"'
        WHEN 'PETS' THEN 'false' END AS JSON),
    c.code='SMOKING',IF(c.code IN ('SMOKING','CLEANLINESS'),5,3)
FROM d_people p JOIN roommate_profiles r ON r.tenant_id=p.user_id
JOIN lifestyle_criteria c ON c.code IN ('SLEEP_SCHEDULE','SMOKING','CLEANLINESS','NOISE_LEVEL','GUESTS','PETS');
INSERT INTO roommate_requests(sender_id,receiver_id,scenario,target_contract_id,status,message,created_at,responded_at)
SELECT p.user_id,u.id,IF(p.n=132,'JOIN_SYSTEM_ROOM','SEARCH_TOGETHER'),l.contract_id,
 IF(p.n IN (132,138),'ACCEPTED','PENDING'),
 CASE p.n WHEN 132 THEN 'Phòng 503 còn chỗ, mình đã có hai bàn đọc sách. Bạn qua xem để thống nhất cách chia tiền thuê nhé?'
 WHEN 138 THEN 'Bạn chụp ảnh còn mình vẽ minh họa, cùng thuê phòng có ban công và chia lịch làm việc nhé?'
 WHEN 140 THEN 'Mình đang tìm người thuê chung gần Trần Thái Tông. Bạn muốn xem phòng có gác cùng mình không?'
 ELSE 'Mình muốn chia đôi tiền thuê ở Bình Thạnh. Bạn có muốn ghé xem ban công và bàn làm việc cùng mình không?' END,
 @d_now-INTERVAL 8 DAY,IF(p.n IN (132,138),@d_now-INTERVAL 7 DAY,NULL)
FROM d_people p LEFT JOIN d_leases l ON l.rep=p.user_id
JOIN users u ON u.email=CONCAT('tenant',CASE p.n WHEN 132 THEN 137 WHEN 138 THEN 142 WHEN 140 THEN 148 WHEN 150 THEN 60 END,'@troday.example')
WHERE p.n IN (132,138,140,150);
INSERT INTO conversations(type,roommate_request_id,created_at)
SELECT 'ROOMMATE',r.id,r.responded_at FROM roommate_requests r JOIN d_people p ON p.user_id=r.sender_id WHERE r.status='ACCEPTED';
INSERT INTO conversation_participants(conversation_id,user_id,joined_at)
SELECT c.id,u.id,c.created_at FROM conversations c JOIN roommate_requests r ON r.id=c.roommate_request_id
JOIN d_people p ON p.user_id=r.sender_id JOIN users u ON u.id IN (r.sender_id,r.receiver_id);
INSERT INTO chat_messages(conversation_id,sender_id,client_message_key,content,sent_at)
SELECT c.id,r.receiver_id,UUID(),
    IF(p.n=132,'Mình đã xem phòng, thống nhất chia tiền thuê và dọn bếp luân phiên. Bạn gửi yêu cầu cho chủ nhà nhé.',
       'Chúng mình cùng xem giờ nắng ở ban công nhé. Mình mang thước đo chỗ đặt bàn.'),
    @d_now - INTERVAL 4 DAY
FROM conversations c JOIN roommate_requests r ON r.id=c.roommate_request_id JOIN d_people p ON p.user_id=r.sender_id;
INSERT INTO chat_messages(conversation_id,sender_id,client_message_key,message_type,shared_post_id,sent_at)
SELECT c.id,r.sender_id,UUID(),'POST_SHARE',f.post_id,@d_now - INTERVAL 3 DAY
FROM conversations c JOIN roommate_requests r ON r.id=c.roommate_request_id JOIN d_people p ON p.user_id=r.sender_id
JOIN d_chats f ON f.tenant_id=p.user_id WHERE p.n=138;
UPDATE conversations c JOIN roommate_requests r ON r.id=c.roommate_request_id JOIN d_people p ON p.user_id=r.sender_id
JOIN chat_messages m ON m.conversation_id=c.id AND m.message_type=IF(p.n=132,'TEXT','POST_SHARE')
SET c.last_message_id=m.id,c.last_message_at=m.sent_at;
INSERT INTO occupant_join_requests(contract_id,source_roommate_request_id,applicant_id,requested_by_id,representative_room_tenant_id,
    planned_move_in_date,status,representative_consented_by_id,representative_consented_at,applicant_consented_by_id,applicant_consented_at,message,created_at)
SELECT l.contract_id,r.id,r.receiver_id,r.sender_id,l.member_id,@d_end,'PENDING_LANDLORD',
    r.sender_id,@d_now - INTERVAL 3 DAY,r.receiver_id,@d_now - INTERVAL 1 DAY,
    CONCAT('Xin thêm ',u.full_name,' vào phòng 503. Hai bên đã gặp trực tiếp và thống nhất chia đôi tiền thuê.'),@d_now - INTERVAL 3 DAY
FROM d_leases l JOIN roommate_requests r ON r.target_contract_id=l.contract_id JOIN users u ON u.id=r.receiver_id;
INSERT INTO notifications(user_id,type,title,content,resource_type,resource_id,event_key)
SELECT l.owner_id,'OCCUPANT_JOIN_REQUESTED',CONCAT('Thêm thành viên vào ',l.ref),j.message,
    'OCCUPANT_JOIN_REQUEST',j.id,CONCAT('dec30:join:',l.ref)
FROM d_leases l JOIN occupant_join_requests j ON j.contract_id=l.contract_id;
INSERT INTO notifications(user_id,type,title,content,resource_type,resource_id,event_key)
SELECT r.receiver_id,'ROOMMATE_REQUESTED',CONCAT(p.full_name,' muốn tìm phòng cùng bạn'),r.message,
    'ROOMMATE_REQUEST',r.id,CONCAT('dec30:pair:',p.n)
FROM roommate_requests r JOIN d_people p ON p.user_id=r.sender_id WHERE r.status='PENDING';
INSERT INTO reports(reporter_id,reported_post_id,type,reason,status)
SELECT tenant_id,post_id,'VIOLATION','Ảnh minh họa chưa cho thấy rõ lan can. Nhờ kiểm tra lại ảnh thực tế với chủ trọ trước khi tôi đến xem.','PENDING'
FROM d_chats WHERE slot=150;

INSERT INTO d_guard SELECT 'lease_snapshots',COUNT(*)=5 AND MIN(JSON_LENGTH(v.service_terms_snapshot))=4
 FROM d_leases l JOIN contract_revisions v ON v.id=l.rev_id;
INSERT INTO d_guard SELECT 'invoice_totals',COUNT(*)=15 AND MIN(t.total_amount)>0
 FROM d_bills b JOIN invoice_totals t ON t.invoice_id=b.invoice_id;
INSERT INTO d_guard SELECT 'appointments',COUNT(*)=16 AND COUNT(DISTINCT DATE(x.starts+INTERVAL 7 HOUR))=7
 FROM d_chats x LEFT JOIN room_viewing_proposals p ON p.id=x.proposal_id
 WHERE (x.proposal_id IS NULL AND x.visit_id IS NOT NULL AND x.starts<=@d_now+INTERVAL 1 MINUTE)
    OR (p.status='ACCEPTED' AND p.scheduled_viewing_id=x.visit_id) OR (p.status='PENDING' AND x.visit_id IS NULL);
INSERT INTO d_guard SELECT 'roommate_connections',COUNT(*)=4 FROM d_people p JOIN roommate_requests r ON r.sender_id=p.user_id;
INSERT INTO d_guard SELECT 'join_503',COUNT(*)=1 FROM d_leases l JOIN occupant_join_requests j ON j.contract_id=l.contract_id WHERE l.num='503';
DROP TEMPORARY TABLE d_chats,d_visits,d_bills,d_leases,d_people,d_houses,d_guard;
SET SESSION sql_safe_updates=@d_safe;
-- END DEMO DEC30

-- api_request_replays, post_embeddings và roommate_pair_feedback được tạo từ hoạt động ứng dụng.
-- Migration tùy chọn V001 tạo api_idempotency; bảng này nhận dữ liệu từ yêu cầu API thực tế.
COMMIT;
SET SESSION sql_mode = @seed_old_mode;
SET time_zone = @seed_old_time_zone;
SELECT 'Đã nạp dữ liệu Trọday' AS `ket_qua`,
       (SELECT COUNT(*) FROM users WHERE email LIKE '%@troday.example') AS `tai_khoan`,
       (SELECT COUNT(*) FROM rooms) AS `phong`,
       (SELECT COUNT(*) FROM roommate_profiles) AS `ho_so_o_ghep`,
       (SELECT COUNT(*) FROM contracts) AS `hop_dong`,
       (SELECT COUNT(*) FROM invoices) AS `hoa_don`,
       (SELECT COUNT(*) FROM contract_revisions WHERE service_terms_snapshot IS NULL) AS `thieu_bang_gia`;

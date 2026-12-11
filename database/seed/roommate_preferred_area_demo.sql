-- Chọn database local/demo đã nạp BE/insert_data.sql. Chạy migration V002 trước.
-- Bổ sung mã cho hồ sơ mẫu còn giữ tên khu vực từ seed cũ.
-- Đổi ba hồ sơ mẫu tenant19–tenant21 từ Cầu Diễn sang Cầu Giấy, Hà Nội.
SET NAMES utf8mb4;
SET @troday_demo_previous_safe_updates = @@SESSION.sql_safe_updates;
SET SESSION sql_safe_updates = 0;

UPDATE roommate_profiles AS profile
JOIN users AS tenant ON tenant.id = profile.tenant_id
JOIN (
    SELECT 'Diên Hồng, TP. Hồ Chí Minh' AS seed_location, '27169' AS area_code
    UNION ALL SELECT 'Tân Phú, TP. Hồ Chí Minh', '27031'
    UNION ALL SELECT 'Bình Thạnh, TP. Hồ Chí Minh', '26929'
    UNION ALL SELECT 'Tân Mỹ, TP. Hồ Chí Minh', '27487'
    UNION ALL SELECT 'Tương Mai, Hà Nội', '00322'
    UNION ALL SELECT 'Hai Bà Trưng, Hà Nội', '00256'
    UNION ALL SELECT 'Tây Hồ, Hà Nội', '00103'
    UNION ALL SELECT 'Hòa Khánh, Đà Nẵng', '20200'
    UNION ALL SELECT 'Ngũ Hành Sơn, Đà Nẵng', '20285'
    UNION ALL SELECT 'Sơn Trà, Đà Nẵng', '20263'
    UNION ALL SELECT 'Hải Châu, Đà Nẵng', '20242'
    UNION ALL SELECT 'Cầu Diễn, Hà Nội', '00166'
) AS area ON CAST(profile.preferred_location AS BINARY) = CAST(area.seed_location AS BINARY)
SET profile.preferred_area_code = area.area_code,
    profile.preferred_location = CASE
        WHEN area.seed_location = 'Cầu Diễn, Hà Nội' THEN 'Cầu Giấy, Hà Nội'
        ELSE profile.preferred_location
    END,
    profile.profile_version = profile.profile_version + 1
WHERE (profile.preferred_area_code IS NULL OR profile.preferred_area_code = '')
  AND tenant.email REGEXP '^tenant(0[1-9]|[12][0-9]|3[0-6])@troday[.]example$'
  AND (area.seed_location <> 'Cầu Diễn, Hà Nội' OR tenant.email IN (
      'tenant19@troday.example', 'tenant20@troday.example', 'tenant21@troday.example'
  ))
  AND JSON_CONTAINS_PATH(profile.requirements_snapshot, 'one', '$.sourceUserId');

SELECT ROW_COUNT() AS updated_roommate_profiles;
SET SESSION sql_safe_updates = @troday_demo_previous_safe_updates;

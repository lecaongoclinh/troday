package com.troday.api.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.troday.api.catalog.RoommateAreas;
import com.troday.api.dto.OperationContext;
import com.troday.api.dto.post.SearchProfileKind;
import com.troday.api.exception.DomainException;
import com.troday.api.exception.Failure;
import com.troday.api.recommendation.RoomVectors;
import com.troday.api.repository.jdbc.RoomSearchProfilesQueries;
import com.troday.api.support.JsonCodec;

import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.Arrays;
import java.util.LinkedHashSet;
import java.util.List;

@Service
public class RoomSearchProfiles {
    private final JsonCodec json;
    private final RoomSearchProfilesQueries queries;

    private final DomainPolicy domain;
    private final ObjectMapper mapper;

    public RoomSearchProfiles(
            DomainPolicy domain,
            ObjectMapper mapper,
            JsonCodec json,
            RoomSearchProfilesQueries queries) {
        this.domain = domain;
        this.mapper = mapper;

        this.json = json;
        this.queries = queries;
    }

    interface Criteria {
        String embeddingText();

        String filter(String key);
    }

    public record Profile(
            String title,
            String address,
            String areaLabel,
            String provinceCode,
            String localityCode,
            BigDecimal minArea,
            BigDecimal maxArea,
            BigDecimal minRent,
            BigDecimal maxRent,
            Integer minCapacity,
            List<String> amenities,
            String description)
            implements Criteria {
        @Override
        public String embeddingText() {
            return RoomVectors.passage(
                    title,
                    address,
                    areaLabel,
                    provinceCode,
                    localityCode,
                    range(minArea, maxArea),
                    range(minRent, maxRent),
                    minCapacity == null ? "" : "ít nhất " + minCapacity,
                    amenities,
                    description);
        }

        @Override
        public String filter(String key) {
            return switch (key) {
                case "provinceCode" -> provinceCode;
                case "minArea" -> plain(minArea);
                case "maxArea" -> plain(maxArea);
                case "minRent" -> plain(minRent);
                case "maxRent" -> plain(maxRent);
                case "minCapacity" -> minCapacity == null ? null : minCapacity.toString();
                case "amenities" -> String.join(",", amenities);
                default -> null;
            };
        }

        private static String range(BigDecimal lower, BigDecimal upper) {
            if (lower == null) return upper == null ? "" : "tối đa " + plain(upper);
            return upper == null ? "từ " + plain(lower) : plain(lower) + "–" + plain(upper);
        }
    }

    public record SavedSearch(
            String q,
            String provinceCode,
            BigDecimal maxRent,
            BigDecimal minArea,
            String amenities,
            BigDecimal radiusKm,
            Double lat,
            Double lng)
            implements Criteria {
        @Override
        public String filter(String key) {
            return switch (key) {
                case "provinceCode" -> provinceCode;
                case "maxRent" -> plain(maxRent);
                case "minArea" -> plain(minArea);
                case "amenities" -> amenities;
                case "radiusKm" -> plain(radiusKm);
                case "lat" -> lat == null ? null : lat.toString();
                case "lng" -> lng == null ? null : lng.toString();
                default -> null;
            };
        }

        @Override
        public String embeddingText() {
            String text =
                    RoomVectors.passage(
                            "",
                            "",
                            "",
                            provinceCode,
                            null,
                            Profile.range(minArea, null),
                            Profile.range(null, maxRent),
                            "",
                            Arrays.asList(amenities.split(",")),
                            q);
            return radiusKm == null
                    ? text
                    : (text.isEmpty() ? "" : text + ". ")
                            + "Bán kính tìm kiếm: "
                            + plain(radiusKm)
                            + " km";
        }
    }

    private static String plain(BigDecimal value) {
        return value == null ? null : value.stripTrailingZeros().toPlainString();
    }

    public Object get(OperationContext request) {
        return read(SearchProfileKind.PROFILE, Profile.class, tenant(request));
    }

    public Object put(OperationContext request, JsonNode body) {
        long tenant = tenant(request);
        Profile profile = parse(body);
        String json = this.json.write(profile);
        queries.insertRoomSearchProfilesForPut(tenant, json, json);
        return profile;
    }

    public Object getSavedSearch(OperationContext request) {
        return read(SearchProfileKind.SAVED_SEARCH, SavedSearch.class, tenant(request));
    }

    public Object putSavedSearch(OperationContext request, JsonNode body) {
        long tenant = tenant(request);
        SavedSearch saved = parseSavedSearch(body);
        String json = this.json.write(saved);
        queries.insertRoomSavedSearchesForPutSavedSearch(tenant, json, json);
        return saved;
    }

    Criteria forSearch(OperationContext request) {
        boolean profile = flag(request, "useProfile");
        boolean saved = flag(request, "useSavedSearch");
        if (!profile && !saved) return null;
        if (profile && saved) throw bad("Chọn hồ sơ hoặc tìm kiếm đã lưu");
        long tenant = tenant(request);
        Criteria criteria =
                saved
                        ? read(SearchProfileKind.SAVED_SEARCH, SavedSearch.class, tenant)
                        : read(SearchProfileKind.PROFILE, Profile.class, tenant);
        if (criteria == null)
            throw new DomainException(
                    Failure.NOT_FOUND,
                    saved ? "Bạn chưa có tìm kiếm đã lưu" : "Bạn chưa tạo hồ sơ tìm trọ");
        return criteria;
    }

    private static boolean flag(OperationContext request, String key) {
        String value = request.parameter(key);
        if (value == null || "false".equals(value)) return false;
        if ("true".equals(value)) return true;
        throw bad(key + " phải là true hoặc false");
    }

    private long tenant(OperationContext request) {
        long user = request.actor().requireUserId();
        if (!queries.existsTenantsForTenant(user))
            throw new DomainException(Failure.FORBIDDEN, "Chức năng dành cho tài khoản người thuê");
        return user;
    }

    private <T extends Criteria> T read(SearchProfileKind kind, Class<T> type, long tenant) {
        String details = queries.findDetails(kind, tenant);
        if (details == null) return null;
        try {
            return mapper.readValue(details, type);
        } catch (JsonProcessingException exception) {
            throw new IllegalStateException("Invalid stored room search profile", exception);
        }
    }

    private static SavedSearch parseSavedSearch(JsonNode body) {
        if (body == null || !body.isObject()) throw bad("Nhập thông tin tìm kiếm");
        String q = string(body.get("q"), "Mô tả phòng", 1000);
        String province = province(body.get("provinceCode"));
        BigDecimal maxRent = decimal(body, "maxRent", "Giá thuê tối đa", 13, 2);
        BigDecimal minArea = decimal(body, "minArea", "Diện tích tối thiểu", 8, 2);
        List<String> amenities =
                Arrays.stream(string(body.get("amenities"), "Tiện ích", 1018).split(","))
                        .map(String::strip)
                        .filter(value -> !value.isEmpty())
                        .distinct()
                        .toList();
        if (amenities.size() > 10 || amenities.stream().anyMatch(value -> value.length() > 100))
            throw bad("Nhập tối đa 10 tiện ích, mỗi tiện ích dài tối đa 100 ký tự");
        BigDecimal radius = decimal(body, "radiusKm", "Bán kính", 3, 2);
        Double lat = null, lng = null;
        if (radius != null) {
            if (radius.signum() <= 0) throw bad("Bán kính phải lớn hơn 0");
            lat = coordinate(body.get("lat"), 90);
            lng = coordinate(body.get("lng"), 180);
        }
        SavedSearch saved =
                new SavedSearch(
                        q,
                        province,
                        maxRent,
                        minArea,
                        String.join(",", amenities),
                        radius,
                        lat,
                        lng);
        if (saved.embeddingText().isBlank())
            throw bad("Nhập mô tả hoặc chọn ít nhất một bộ lọc để lưu");
        return saved;
    }

    private static double coordinate(JsonNode node, int limit) {
        double value = node == null ? Double.NaN : node.asDouble(Double.NaN);
        if (node == null
                || (!node.isNumber() && !node.isTextual())
                || !Double.isFinite(value)
                || Math.abs(value) > limit) throw bad("Cần tọa độ hợp lệ để lưu bộ lọc bán kính");
        return value;
    }

    static Profile parse(JsonNode body) {
        if (body == null || !body.isObject()) throw bad("Nhập thông tin hồ sơ tìm trọ");
        BigDecimal minArea = decimal(body, "minArea", "Diện tích tối thiểu", 8, 2);
        BigDecimal maxArea = decimal(body, "maxArea", "Diện tích tối đa", 8, 2);
        BigDecimal minRent = decimal(body, "minRent", "Giá thuê tối thiểu", 13, 2);
        BigDecimal maxRent = decimal(body, "maxRent", "Giá thuê tối đa", 13, 2);
        BigDecimal capacity = decimal(body, "minCapacity", "Số người ở", 10, 0);
        if (minArea != null && maxArea != null && minArea.compareTo(maxArea) > 0)
            throw bad("Diện tích tối đa phải lớn hơn hoặc bằng diện tích tối thiểu");
        if (minRent != null && maxRent != null && minRent.compareTo(maxRent) > 0)
            throw bad("Giá thuê tối đa phải lớn hơn hoặc bằng giá thuê tối thiểu");
        if (capacity != null
                && (capacity.signum() == 0
                        || capacity.compareTo(BigDecimal.valueOf(Integer.MAX_VALUE)) > 0))
            throw bad("Số người ở phải là số nguyên dương hợp lệ");
        String province = province(body.get("provinceCode"));
        String locality = string(body.get("localityCode"), "Mã phường/xã", 30);
        String areaLabel = string(body.get("areaLabel"), "Khu vực mong muốn", 120);
        if (!locality.isEmpty()) {
            var area = RoommateAreas.BY_CODE.get(locality);
            if (area == null
                    || area.code().equals(area.provinceCode())
                    || !province.equals(area.provinceCode()))
                throw bad("Vui lòng chọn phường hoặc xã thuộc tỉnh/thành từ danh sách.");
            areaLabel = area.label();
        }
        Profile profile =
                new Profile(
                        string(body.get("title"), "Loại phòng mong muốn", 120),
                        string(body.get("address"), "Địa điểm muốn ở gần", 150),
                        areaLabel,
                        province,
                        locality,
                        minArea,
                        maxArea,
                        minRent,
                        maxRent,
                        capacity == null ? null : capacity.intValueExact(),
                        amenities(body.get("amenities")),
                        string(body.get("description"), "Mô tả nhu cầu", 600));
        if (profile.embeddingText().isBlank()) throw bad("Nhập ít nhất một nhu cầu tìm trọ");
        return profile;
    }

    private static String province(JsonNode node) {
        String value = string(node, "Mã tỉnh/thành", 30);
        if (!value.isEmpty() && !value.matches("[A-Za-z0-9_-]+"))
            throw bad("Mã tỉnh/thành không hợp lệ");
        return value;
    }

    private static BigDecimal decimal(
            JsonNode body, String key, String label, int digits, int scale) {
        JsonNode node = body.get(key);
        if (node == null || node.isNull()) return null;
        String value = node.asText().strip();
        if (node.isTextual() && value.isEmpty()) return null;
        if (node.isNumber()) {
            BigDecimal number = node.decimalValue().stripTrailingZeros();
            if (number.scale() >= -digits && number.scale() <= scale)
                value = number.toPlainString();
        }
        String pattern =
                "[0-9]{1," + digits + "}" + (scale == 0 ? "" : "(\\.[0-9]{1," + scale + "})?");
        if ((!node.isNumber() && !node.isTextual()) || !value.matches(pattern))
            throw bad(label + " không hợp lệ");
        return new BigDecimal(value);
    }

    private static String string(JsonNode node, String label, int max) {
        if (node == null || node.isNull()) return "";
        if (!node.isTextual()) throw bad(label + " phải là văn bản");
        String value = RoomVectors.clean(node.textValue());
        if (value.length() > max) throw bad(label + " dài tối đa " + max + " ký tự");
        return value;
    }

    private static List<String> amenities(JsonNode node) {
        if (node == null || node.isNull()) return List.of();
        if (!node.isArray() || node.size() > 10) throw bad("Chọn tối đa 10 tiện ích");
        var values = new LinkedHashSet<String>();
        for (JsonNode item : node) {
            String value = string(item, "Tiện ích", 100);
            if (value.contains(",")) throw bad("Mỗi tiện ích phải là một mục riêng");
            if (!value.isEmpty()) values.add(value);
        }
        return List.copyOf(values);
    }

    private static DomainException bad(String message) {
        return new DomainException(Failure.INVALID_INPUT, message);
    }
}

package com.troday.api.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.troday.api.dto.OperationContext;
import com.troday.api.entity.*;
import com.troday.api.exception.DomainException;
import com.troday.api.exception.Failure;
import com.troday.api.repository.*;
import com.troday.api.repository.jdbc.HouseQueries;
import com.troday.api.validation.InputNumbers;

import jakarta.transaction.Transactional;

import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.*;

@Service
public class HouseService {
    private final ResultPage pages;

    private final HouseQueries queries;
    private final MessagingService messaging;

    private final DomainPolicy domain;
    private final RentalHouseRepository houses;
    private final RoomRepository rooms;
    private final LandlordRepository landlords;
    private final RentalHouseVerificationRepository verifications;
    private final PostRepository posts;

    public HouseService(
            RentalHouseRepository houses,
            RoomRepository rooms,
            LandlordRepository landlords,
            RentalHouseVerificationRepository verifications,
            PostRepository posts,
            HouseQueries queries,
            MessagingService messaging,
            DomainPolicy domain,
            ResultPage pages) {
        this.houses = houses;
        this.rooms = rooms;
        this.landlords = landlords;
        this.verifications = verifications;
        this.posts = posts;

        this.queries = queries;
        this.messaging = messaging;
        this.domain = domain;
        this.pages = pages;
    }

    public Map<String, Object> list(OperationContext r) {
        Long me = r.actor().requireUserId();
        return pages.apply(
                queries.findRentalHousesPageForList(List.of(me), r)
                        .map(id -> houseData(houses.findById(id).orElseThrow()))
                        .asMap(),
                r);
    }

    @Transactional
    public Map<String, ?> create(OperationContext r, JsonNode b) {
        Long owner = r.actor().requireUserId();
        requireBody(b);
        if (!landlords.existsById(owner))
            throw forbidden("Cần được duyệt vai trò chủ trọ trước khi tạo nhà");
        RentalHouse h = new RentalHouse();
        h.setLandlordId(owner);
        applyHouse(h, b);
        if (text(b, "name").isBlank()
                || text(b, "address").isBlank()
                || text(b, "provinceCode").isBlank())
            throw bad("Cần tên, địa chỉ và mã tỉnh/thành");
        return houseData(houses.save(h));
    }

    public Map<String, Object> detail(OperationContext r, Long id) {
        return pages.apply(houseData(owned(r, id)), r);
    }

    public Map<String, ?> update(OperationContext r, Long id, JsonNode b) {
        RentalHouse h = owned(r, id);
        requireBody(b);
        String match = r.expectedVersion();
        if (match == null)
            throw new DomainException(
                    Failure.VERSION_REQUIRED, "Cần If-Match từ rowVersion của nhà");
        long version;
        try {
            version = Long.parseLong(match.replace("\"", ""));
        } catch (Exception e) {
            throw bad("If-Match không hợp lệ");
        }
        queries.updateRentalHouse(
                id,
                r.actor().requireUserId(),
                version,
                b.has("name") ? text(b, "name") : h.getName(),
                b.has("address") ? text(b, "address") : h.getAddress(),
                b.has("provinceCode") ? text(b, "provinceCode") : h.getProvinceCode(),
                b.has("localityCode") ? text(b, "localityCode", null) : h.getLocalityCode(),
                b.has("areaLabel") ? text(b, "areaLabel") : h.getAreaLabel(),
                b.has("latitude") ? decimal(b, "latitude") : h.getLatitude(),
                b.has("longitude") ? decimal(b, "longitude") : h.getLongitude(),
                b.has("notes") ? text(b, "notes") : h.getNotes());
        return houseData(houses.findById(id).orElseThrow());
    }

    public Map<String, Object> verificationHistory(OperationContext r, Long hid) {
        owned(r, hid);
        return pages.apply(
                verifications.findByHouseIdOrderBySubmittedAtDesc(hid).stream()
                        .map(this::verificationData)
                        .toList(),
                r);
    }

    public Map<String, ?> submitVerification(OperationContext r, Long hid, JsonNode b) {
        owned(r, hid);
        requireBody(b);
        Long id =
                queries.submitHouseVerification(
                        hid,
                        r.actor().requireUserId(),
                        text(b, "rightType"),
                        text(b, "scopeDescription"),
                        date(b, "validFrom", LocalDate.now(ZoneId.of("Asia/Ho_Chi_Minh"))),
                        date(b, "validUntil", null),
                        b.path("documents").toString());
        return verificationData(findVerification(id));
    }

    public Map<String, Object> verification(OperationContext r, Long hid, Long id) {
        owned(r, hid);
        return pages.apply(verificationData(findVerification(hid, id)), r);
    }

    @Transactional
    public Map<String, ?> withdraw(OperationContext r, Long hid, Long id) {
        owned(r, hid);
        RentalHouseVerification v = findVerification(hid, id);
        if (!"PENDING".equals(v.getStatus())) throw conflict("Hồ sơ không còn chờ");
        v.setStatus("WITHDRAWN");
        return verificationData(verifications.save(v));
    }

    public Map<String, Object> adminVerificationList(OperationContext r) {
        r.actor().requireAdminId();
        return pages.apply(
                verifications.findAll().stream().map(this::verificationData).toList(), r);
    }

    public Map<String, Object> adminVerification(OperationContext r, Long id) {
        r.actor().requireAdminId();
        return pages.apply(verificationData(findVerification(id)), r);
    }

    public Map<String, ?> decision(OperationContext r, Long id, JsonNode b) {
        queries.reviewHouseVerification(
                id,
                r.actor().requireAdminId(),
                text(b, "decision"),
                text(b, "reason"),
                b.path("evidenceChecked").asBoolean());
        return verificationData(findVerification(id));
    }

    public Map<String, ?> revoke(OperationContext r, Long id, JsonNode b) {
        queries.reviewHouseVerification2(id, r.actor().requireAdminId(), text(b, "reason"));
        return verificationData(findVerification(id));
    }

    public Object rentalRight(OperationContext r, Long hid) {
        owned(r, hid);
        List<Map<String, Object>> effective =
                queries.findVEffectiveHouseVerificationsForRentalRight(hid);
        return effective.isEmpty()
                ? Map.of("effective", false)
                : Map.of("effective", true, "verification", effective.get(0));
    }

    public Map<String, Object> roomList(OperationContext r, Long hid) {
        owned(r, hid);
        return pages.apply(rooms.findByHouseId(hid).stream().map(this::roomData).toList(), r);
    }

    @Transactional
    public Map<String, ?> roomCreate(OperationContext r, Long hid, JsonNode b) {
        owned(r, hid);
        requireBody(b);
        String number = text(b, "code", text(b, "roomNumber"));
        if (number.isBlank()) throw bad("code là bắt buộc");
        if (rooms.findByHouseId(hid).stream().anyMatch(x -> number.equals(x.getRoomNumber())))
            throw conflict("Số phòng đã tồn tại");
        Room x = new Room();
        x.setHouseId(hid);
        x.setRoomNumber(number);
        applyRoom(x, b);
        return roomData(rooms.save(x));
    }

    @Transactional
    public Map<String, ?> roomUpdate(OperationContext r, Long id, JsonNode b) {
        Room x = ownedRoom(r, id);

        if (b.has("capacity")) {
            throw bad("Dùng PUT /rooms/{id}/capacity để thay sức chứa");
        }

        BigDecimal previousRent = x.getRentPrice();
        boolean rentChanged =
                b.hasNonNull("rentAmount")
                        && (previousRent == null
                                || decimal(b, "rentAmount").compareTo(previousRent) != 0);

        applyRoom(x, b);
        Room saved = rooms.save(x);
        if (rentChanged) {
            messaging.notifyRoomPriceChanged(
                    id,
                    r.actor().requireUserId(),
                    x.getRoomNumber(),
                    previousRent,
                    x.getRentPrice());
        }
        return roomData(saved);
    }

    public Map<String, ?> capacity(OperationContext r, Long id, JsonNode b) {
        ownedRoom(r, id);
        queries.setRoomCapacity(id, integer(b, "capacity"), r.actor().requireUserId());
        return roomData(findRoom(id));
    }

    public Map<String, ?> roomDetail(OperationContext context, Long id) {
        requireRoomReader(context, id);
        return roomData(findRoom(id));
    }

    public Map<String, Object> roomPosts(OperationContext context, Long id) {
        findRoom(id);
        return pages.apply(
                posts.findByRoomId(id).stream().filter(p -> domain.publicPost(p.getId())).toList(),
                context);
    }

    public Map<String, Object> roomResidents(OperationContext r, Long id) {
        ownedRoom(r, id);
        return pages.apply(queries.findRoomTenantsForRoomResidents(id), r);
    }

    public Map<String, Object> roomServices(OperationContext context, Long id) {
        requireRoomReader(context, id);
        return pages.apply(queries.findHouseServicesForRoomServices(id), context);
    }

    public Map<String, Object> dashboard(OperationContext r) {
        Long owner = r.actor().requireUserId();
        List<RentalHouse> hs = houses.findByLandlordId(owner);
        List<Room> rs = hs.stream().flatMap(h -> rooms.findByHouseId(h.getId()).stream()).toList();
        return pages.apply(
                Map.of(
                        "houseCount",
                        hs.size(),
                        "roomCount",
                        rs.size(),
                        "availableRoomCount",
                        rs.stream().filter(x -> "AVAILABLE".equals(x.getStatus())).count(),
                        "houses",
                        hs.stream().map(this::houseData).toList()),
                r);
    }

    private void requireRoomReader(OperationContext r, Long id) {
        Long uid = r.actor().userId() == null ? null : r.actor().requireUserId();
        domain.roomReader(id, uid);
    }

    private RentalHouse owned(OperationContext r, Long id) {
        RentalHouse h = houses.findById(id).orElseThrow(() -> notFound("Không tìm thấy nhà"));
        if (!h.getLandlordId().equals(r.actor().requireUserId()))
            throw forbidden("Bạn không sở hữu nhà này");
        return h;
    }

    private Room ownedRoom(OperationContext r, Long id) {
        Room x = findRoom(id);
        owned(r, x.getHouseId());
        return x;
    }

    private RentalHouseVerification findVerification(Long id) {
        return verifications
                .findById(id)
                .orElseThrow(() -> notFound("Không tìm thấy hồ sơ quyền nhà"));
    }

    private RentalHouseVerification findVerification(Long hid, Long id) {
        RentalHouseVerification v = findVerification(id);
        if (!v.getHouseId().equals(hid)) throw notFound("Không tìm thấy hồ sơ quyền nhà");
        return v;
    }

    private Room findRoom(Long id) {
        return rooms.findById(id).orElseThrow(() -> notFound("Không tìm thấy phòng"));
    }

    private void applyHouse(RentalHouse h, JsonNode b) {
        if (b.has("name")) h.setName(text(b, "name"));
        if (b.has("address")) h.setAddress(text(b, "address"));
        if (b.has("provinceCode")) h.setProvinceCode(text(b, "provinceCode"));
        if (b.has("localityCode")) h.setLocalityCode(text(b, "localityCode", null));
        if (b.has("areaLabel")) h.setAreaLabel(text(b, "areaLabel"));
        if (b.has("notes")) h.setNotes(text(b, "notes"));
    }

    private void applyRoom(Room x, JsonNode b) {
        if (b.has("area")) x.setArea(decimal(b, "area"));
        if (b.has("rentAmount")) x.setRentPrice(decimal(b, "rentAmount"));
        if (b.has("depositAmount")) x.setDepositAmount(decimal(b, "depositAmount"));
        if (b.has("capacity")) x.setMaxOccupants(integer(b, "capacity"));
        if (b.has("status") && !Objects.equals(x.getStatus(), text(b, "status"))) {
            if (!Set.of("AVAILABLE", "MAINTENANCE").contains(text(b, "status"))
                    || x.getId() != null && queries.existsContractsForApplyRoom(x.getId()))
                throw conflict("Trạng thái phòng đang do hợp đồng hoặc người đang ở quản lý");
            x.setStatus(text(b, "status"));
        }
        if (x.getStatus() == null) x.setStatus("AVAILABLE");
        if (x.getMaxOccupants() == null
                || x.getMaxOccupants() < 1
                || x.getArea() != null && x.getArea().signum() <= 0
                || x.getRentPrice() != null && x.getRentPrice().signum() < 0
                || x.getDepositAmount() != null && x.getDepositAmount().signum() < 0)
            throw bad("Sức chứa, diện tích hoặc số tiền không hợp lệ");
    }

    private Map<String, Object> houseData(RentalHouse h) {
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("id", h.getId());
        out.put("landlordId", h.getLandlordId());
        out.put("name", h.getName());
        out.put("address", h.getAddress());
        out.put("provinceCode", h.getProvinceCode());
        out.put("localityCode", h.getLocalityCode());
        out.put("areaLabel", h.getAreaLabel());
        out.put("notes", h.getNotes());
        out.put("rowVersion", queries.findRentalHousesForHouse(h.getId()));
        out.put("rooms", rooms.findByHouseId(h.getId()).stream().map(this::roomData).toList());
        return out;
    }

    private Map<String, Object> roomData(Room x) {
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("id", x.getId());
        out.put("houseId", x.getHouseId());
        out.put("code", x.getRoomNumber());
        out.put("area", x.getArea());
        out.put("rentAmount", x.getRentPrice());
        out.put("depositAmount", x.getDepositAmount());
        out.put("capacity", x.getMaxOccupants());
        out.put("status", x.getStatus());
        out.put("currentLoad", queries.countRoomTenantsForRoom(x.getId(), x.getId()));
        return out;
    }

    private Map<String, Object> verificationData(RentalHouseVerification v) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", v.getId());
        m.put("houseId", v.getHouseId());
        m.put("rightType", v.getRightType());
        m.put("scopeDescription", v.getScopeDescription());
        m.put("validFrom", v.getValidFrom());
        m.put("validUntil", v.getValidUntil());
        m.put("status", v.getStatus());
        m.put("documents", queries.findHouseVerificationDocumentsForVerification(v.getId()));
        m.put("houseSnapshot", queries.findRentalHouseVerificationsForVerification(v.getId()));
        return m;
    }

    private void requireBody(JsonNode b) {
        if (b == null || !b.isObject()) throw bad("JSON request là bắt buộc");
    }

    private String text(JsonNode b, String k) {
        return text(b, k, "");
    }

    private String text(JsonNode b, String k, String f) {
        return b != null && b.hasNonNull(k) ? b.get(k).asText() : f;
    }

    private BigDecimal decimal(JsonNode b, String k) {
        if ("area".equals(k)) return InputNumbers.decimal(b.get(k), "Diện tích", 8, 2);
        if (!"latitude".equals(k) && !"longitude".equals(k)) return InputNumbers.money(b.get(k), k);
        try {
            BigDecimal value = new BigDecimal(text(b, k));
            if (value.scale() > 7 || value.precision() - value.scale() > 3) throw bad(k + " không hợp lệ");
            return value;
        } catch (NumberFormatException e) {
            throw bad(k + " không hợp lệ");
        }
    }

    private int integer(JsonNode b, String k) {
        return InputNumbers.integer(b.get(k), "Sức chứa");
    }

    private LocalDate date(JsonNode b, String k, LocalDate f) {
        try {
            return b.hasNonNull(k) ? LocalDate.parse(text(b, k)) : f;
        } catch (Exception e) {
            throw bad(k + " không hợp lệ");
        }
    }

    private DomainException bad(String m) {
        return new DomainException(Failure.INVALID_INPUT, m);
    }

    private DomainException conflict(String m) {
        return new DomainException(Failure.CONFLICT, m);
    }

    private DomainException forbidden(String m) {
        return new DomainException(Failure.FORBIDDEN, m);
    }

    private DomainException notFound(String m) {
        return new DomainException(Failure.NOT_FOUND, m);
    }
}

// Browser verification of the exported app, using isolated API fixtures with --api.
const fs = require("node:fs");
const path = require("node:path");
const http = require("node:http");
const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
async function main() {
    const root = path.resolve(__dirname, "../dist"),
        out = path.resolve(__dirname, "../artifacts");
    assert.ok(
        fs.existsSync(path.join(root, "index.html")),
        "Run npm run build:web first",
    );
    const profile = path.join(out, "browser-profile-" + Date.now());
    fs.mkdirSync(profile, { recursive: true });
    const fixtureCalls = [],
        saved = new Set();
    let fixtureRoomService;
    let uploadedPaper = "";
    let loginAttempts = 0, favoriteDelay = 0, failNextFavorite = false;
    let roomSearchProfile = null;
    let savedRoomSearch = null;
    const viewingProposals = [];
    const fixtureUser = {
        id: 7,
        fullName: "Mobile API User",
        roles: ["TENANT"],
        status: "ACTIVE",
        profile: {},
    };
    let currentUser = fixtureUser;
    const fixtureNotifications = [
        { id: 701, type: "NEW_MESSAGE", title: "Tin nhắn mới", content: "Bạn có tin nhắn mới",
            messagePreview: { senderName: "Bảo Ngọc", content: "Mình có thể xem phòng lúc 18 giờ không?" },
            resourceType: "CONVERSATION", resourceId: 401, isRead: true, createdAt: "2026-12-09T13:20:00" },
        { id: 702, type: "SYSTEM", title: "Lịch bảo trì", content: "Hệ thống bảo trì từ 22 giờ.",
            isRead: false, createdAt: "2026-12-09T13:10:00" },
    ];
    const fixtureInvoices = ["DRAFT", "PAID", "OVERDUE", "UNPAID"].map(
        (status, index) => ({
            id: 18 - index,
            contractId: 601,
            roomId: 201,
            billingPeriod: `2026-${String(11 - index).padStart(2, "0")}`,
            dueDate: "2026-11-30",
            total: "2644500",
            status,
            items: [
                {
                    name: "Tiền phòng",
                    type: "RENT",
                    quantity: "1",
                    unitPrice: "2250000",
                    amount: "2250000",
                },
                {
                    name: "Điện",
                    type: "SERVICE",
                    quantity: "100",
                    unitPrice: "3945",
                    amount: "394500",
                    previousReading: "1200",
                    currentReading: "1300",
                    calculationMethod: "METERED",
                },
            ],
        }),
    );
    const fixtureJoins = [
        "EXPIRED",
        "CANCELLED",
        "REJECTED",
        "COMPLETED",
        "PENDING_CONSENT",
    ].map((status, index) => ({
        id: 1001 + index,
        contractId: 601,
        applicantId: 7,
        requestedById: 10,
        landlordId: 8,
        applicantName: `Người được mời ${index + 1}`,
        roomCode: "A203",
        houseName: "Nhà Hoa",
        status,
        applicantConsented: false,
        representativeConsented: true,
        plannedMoveInDate: "2026-12-05",
    }));
    const fixtureAdminPosts = [
        "PENDING_REVIEW",
        "APPROVED",
        "HIDDEN",
        "REJECTED",
    ].map((status, index) => ({
        ...fixtureSafePost(),
        id: 1101 + index,
        title: `Tin cho thuê ${index + 1}`,
        status,
    }));
    function fixtureSafePost() {
        return {
            roomId: 201,
            rentAmount: "2250000",
            content: "Phòng sáng, có cửa sổ và chỗ để xe.",
        };
    }
    const fixturePost = {
        id: 101,
        title: "Mobile Backend Room",
        roomId: 201,
        images: ["/api/v1/files/301/content"],
        house: { address: "Địa chỉ phòng thử nghiệm" },
        amenities: ["Ban công", "Wi-Fi", "Chỗ để xe", "Cửa sổ", "Máy giặt", "Máy lạnh", "Nước nóng"],
        content: "Có lối đi riêng. Thông tin lấy từ tin công khai; cần kiểm tra lại với nguồn.\nNguồn: https://example.org/room-101",
        status: "APPROVED",
        room: {
            id: 201,
            code: "A203",
            houseId: 501,
            area: "25.00",
            capacity: "2",
            rentAmount: "3800000.00",
            depositAmount: "3800000.00",
            status: "AVAILABLE",
        },
    };
    const extraHouses = [];
    const fixtureContract = {
        houseId: 501, landlordId: 8,
        id: 601,
        contractNumber: "HD-DEMO-01",
        status: "PENDING_CONFIRMATION",
        currentRevisionId: 901,
        serviceTerms: [],
        representativeTenantId: 7,
        roomId: 201,
        rentAmount: "3800000",
        depositAmount: "3800000",
        startDate: "2026-11-01",
        endDate: "2027-11-01",
        source: "NEW_RENTAL",
        members: [
            {
                id: 801,
                fullName: "Người thuê thử nghiệm",
                identityNumber: "012345678901",
                plannedMoveInDate: "2026-12-05",
                tenantId: 7,
                status: "PLANNED",
            },
        ],
    };
    const fixtureInviteContract = {
        houseName: "Nhà trọ An Nhiên", houseAddress: "18/6 Thành Thái, TP. Hồ Chí Minh", roomCode: "A203",
        ...fixtureContract, id: 602, status: "ACTIVE", contractNumber: "HD-MOI-VAO-O", endDate: "2099-12-31",
        members: fixtureContract.members.map(member => ({ ...member, status: "ACTIVE" })),
    };
    const fixtureViewing = {
        id: 701,
        roomId: 201,
        tenantId: 7,
        createdById: 8,
        startsAt: "2026-08-12T18:22:00+07:00",
        endsAt: "2026-08-12T19:22:00+07:00",
        status: "COMPLETED",
        rentalDecision: "AGREED",
        attendanceConfirmedAt: "2026-08-12T19:24:00+07:00",
    };
    const fixtureViewings = [
        fixtureViewing,
        { ...fixtureViewing, id: 702, rentalDecision: "WAITING", startsAt: "2026-08-13T18:22:00+07:00", endsAt: "2026-08-13T19:22:00+07:00", attendanceConfirmedAt: "2026-08-13T19:24:00+07:00" },
        { ...fixtureViewing, id: 703, rentalDecision: "WAITING", startsAt: "2026-08-14T18:22:00+07:00", endsAt: "2026-08-14T19:22:00+07:00", attendanceConfirmedAt: "2026-08-14T19:24:00+07:00" },
    ];
    const ownerAppointments = [
        { ...fixtureViewing, id: 704, startsAt: "2026-08-15T18:22:00+07:00", endsAt: "2026-08-15T19:22:00+07:00" },
        { ...fixtureViewing, id: 705, startsAt: "2026-08-16T18:22:00+07:00", endsAt: "2026-08-16T19:22:00+07:00" },
        { ...fixtureViewing, id: 708, startsAt: "2099-08-17T18:22:00+07:00", endsAt: "2099-08-17T19:22:00+07:00" },
    ].map(item => ({ ...item, status: "SCHEDULED", rentalDecision: "WAITING", attendanceConfirmedAt: null }));
    ownerAppointments.push({ ...fixtureViewing, id: 707, roomId: 202, startsAt: "2026-08-17T18:22:00+07:00" });
    const contractTemplates = [
        { id: 1101, name: "Mẫu thuê phòng", version: 2, content: "Điều khoản mẫu thuê phòng", active: true },
        { id: 1102, name: "Mẫu khác", version: 1, content: "Điều khoản của mẫu khác", active: true },
    ];
    const eventStreams = new Set();
    const fixtureConversation = {
        id: 401,
        type: "ROOM_INQUIRY",
        roomId: 201,
        postId: 101,
        lastMessageId: 901,
        lastMessageAt: "2026-11-30T09:20:00+07:00",
        participants: [{ userId: 7, fullName: "Mobile API User", role: "TENANT" }, { userId: 8, fullName: "Nguyễn Minh An", role: "LANDLORD" }],
    };
    const relatedConversation = {
        ...fixtureConversation, id: 403, roomId: 202, postId: null, lastMessageId: null, lastMessageAt: null,
    };
    let includeRelatedConversation = false;
    let holdRelatedHistory = false;
    const fixtureRoommateConversation = {
        id: 402, type: "ROOMMATE", lastMessageAt: "2026-11-30T08:00:00Z",
        participants: [{ userId: 7, fullName: "Mobile API User", role: "TENANT" }, { userId: 9, fullName: "Trần Thu Hà", role: "TENANT" }],
        lastMessage: { type: "TEXT", content: "Mình muốn trao đổi về việc ở ghép." },
    };
    const roommateMessages = [];
    const fixtureMessages = [
        {
            id: 901,
            senderId: 8,
            type: "TEXT",
            content: "Bạn đến xem phòng lúc 18:30 nhé.",
            sentAt: "2026-11-30T09:20:00+07:00",
        },
    ];
    const chatReads = new Map();
    function chatReadData(id, messages) {
        const last = chatReads.get(`${currentUser.id}:${id}`);
        return {
            lastReadAt: last?.sentAt ?? null,
            lastReadMessageId: last?.id ?? null,
            unreadCount: messages.filter(m => m.senderId !== currentUser.id && (!last || m.id > last.id)).length,
        };
    }
    const fixtureMatch = {
        profile: {
            id: 26,
            tenantId: 8,
            displayName: "Phạm Gia Hân",
            gender: "MALE",
            preferredGender: "FEMALE",
            mandatoryCriteria: [
                { code: "CLEANLINESS", label: "Gọn gàng", value: 5 },
                { code: "PETS", label: "Nuôi thú cưng", value: false },
                { code: "SLEEP_TIME", label: "Giờ ngủ thường ngày", value: "23:30" },
            ],
            lifestyles: [
                { code: "CLEANLINESS", label: "Gọn gàng", value: 4 },
                { code: "PETS", label: "Nuôi thú cưng", value: false },
                { code: "SMOKING", label: "Hút thuốc", value: "Không hút" },
            ],
            housingStatus: "NO_ACCOMMODATION",
            active: true,
            preferredLocation: "Cầu Giấy, Hà Nội",
            budgetMin: "2000000",
            budgetMax: "3000000",
            availableFrom: "2026-12-05",
        },
        explanations: [
            "Khoảng ngân sách có phần giao nhau",
            "Cùng khu vực mong muốn",
        ],
        method: "embedding-cosine", similarity: 0.853, lifestyleFit: 0.75, viewerLifestyleCoverage: 0.8,
        feedbackRevision: "fixture-revision-26",
    };
    const roommateInvitations = [
        { id: 1701, senderId: 8, senderName: "Nguyễn Minh An", receiverId: 7, receiverName: "Mobile API User", status: "PENDING", message: "Lời mời nhận thử nghiệm" },
        { id: 1702, senderId: 7, senderName: "Mobile API User", receiverId: 9, receiverName: "Trần Thu Hà", status: "PENDING", message: "Lời mời gửi thử nghiệm" },
        { id: 1703, senderId: 7, senderName: "Mobile API User", receiverId: 10, receiverName: "Lê Minh Phương", status: "CANCELLED", message: "Lời mời đã rút thử nghiệm" },
        { id: 1704, senderId: 11, senderName: "Phạm Ngọc Mai", receiverId: 7, receiverName: "Mobile API User", status: "PENDING", message: "Lời mời nhận thứ hai" },
    ];
    const roommateMatches = [
        fixtureMatch,
        ...["Nguyễn Ngọc Mai", "Lê Minh Phương"].map((displayName, index) => ({
            ...fixtureMatch,
            profile: { ...fixtureMatch.profile, id: 27 + index, tenantId: 9 + index, displayName,
                preferredGender: index === 0 ? "ANY" : "MALE", mandatoryCriteria: [] },
            feedbackRevision: `fixture-revision-${27 + index}`,
        })),
    ];
    const roommateVotes = new Map();
    let releaseFirstVote;
    let failNextRoommateFeedback = false;
    const roommateProfile = { id: 25, tenantId: 7, housingStatus: "NO_ACCOMMODATION", preferredLocation: "Cầu Giấy, Hà Nội", preferredAreaCode: "00166",
        availableFrom: "2027-01-02", budgetMin: "1500000.00", budgetMax: "3000000", preferredGender: "FEMALE", active: true, profileVersion: 1 };
    let roommateLifestyles = [
        { criterionId: 1, selfValue: "2", preferredValue: "4", isMandatory: false, importance: 0 },
        { criterionId: 2, selfValue: "3", preferredValue: "2", isMandatory: false, importance: 3 },
        { criterionId: 4, selfValue: "false", preferredValue: "false", isMandatory: true, importance: 5 },
    ];
    const server = http.createServer(async (req, res) => {
        const url = new URL(req.url, "http://localhost"),
            target = path.resolve(root, "." + decodeURIComponent(url.pathname));
        if (url.pathname.startsWith("/api/v1")) {
            let text = "";
            for await (const chunk of req) text += chunk;
            const binaryUpload = url.pathname === "/api/v1/files/302/content" && req.method === "PUT";
            const body = text && !binaryUpload ? JSON.parse(text) : {};
            fixtureCalls.push({
                path: url.pathname,
                method: req.method,
                query: Object.fromEntries(url.searchParams),
                body,
                authorization: req.headers.authorization,
                idempotencyKey: req.headers["idempotency-key"],
            });
            const respond = (data, status = 200, pagination) => {
                res.writeHead(status, { "Content-Type": "application/json" });
                res.end(
                    JSON.stringify(
                        status === 200
                            ? {
                                  success: true,
                                  api: "/api/v1",
                                  method: req.method,
                                  data,
                                  timestamp: new Date().toISOString(),
                                  ...(pagination ? { meta: { pagination } } : {}),
                              }
                            : { status, error: "Unauthorized" },
                    ),
                );
            };
            if (url.pathname === "/api/v1/files/301/content") {
                res.writeHead(200, { "Content-Type": "image/svg+xml" });
                return res.end(
                    '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400"><rect width="600" height="400" fill="#DCE8D7"/></svg>',
                );
            }
            if (url.pathname === "/api/v1/landlord/posts") return respond([fixturePost]);
            if (url.pathname === "/api/v1/posts" && req.method === "POST") return respond({ ...body, id: 102, status: "PENDING_REVIEW" });
            if (url.pathname === "/api/v1/posts") return respond([fixturePost]);
            if (
                url.pathname === "/api/v1/recommendations/rooms" &&
                url.searchParams.has("q")
            )
                return respond([fixturePost]);
            if (url.pathname === "/api/v1/posts/101")
                return respond(fixturePost);
            if (url.pathname === "/api/v1/auth/password-resets") return respond({ selector: "9cf1501e-e248-4b11-8d19-4b6cb7f923d1" });
            if (url.pathname === "/api/v1/auth/password-resets/verify") return respond({ resetGrant: "mock-reset-grant" });
            if (url.pathname === "/api/v1/auth/password-resets/complete") return respond({ passwordChanged: true });
            if (url.pathname === "/api/v1/auth/login") {
                loginAttempts++;
                if (loginAttempts === 1) return respond(null, 401);
                currentUser =
                    body.identifier === "admin@example.test"
                        ? {
                              ...fixtureUser,
                              id: 9,
                              fullName: "Quản trị viên",
                              roles: ["ADMIN"],
                          }
                        : body.identifier === "owner@example.test"
                          ? {
                                ...fixtureUser,
                                id: 8,
                                fullName: "Nguyễn Minh An",
                                roles: ["LANDLORD"],
                            }
                          : fixtureUser;
                return respond({
                    accessToken: "mobile-test-token",
                    refreshToken: "mobile-refresh",
                    expiresAt: "2099-12-01T10:00:00",
                    user: currentUser,
                });
            }
            if (req.headers.authorization !== "Bearer mobile-test-token")
                return respond(null, 401);
            if (url.pathname === "/api/v1/roommate-areas") return respond([
                { code: "01", provinceCode: "01", label: "Thành phố Hà Nội" },
                { code: "00166", provinceCode: "01", label: "Phường Cầu Giấy, Thành phố Hà Nội" },
            ]);
            if (url.pathname === "/api/v1/events") {
                res.writeHead(200, { "Content-Type": "text/event-stream" });
                res.write('event:connected\ndata:{}\n\n');
                eventStreams.add(res);
                res.on("close", () => eventStreams.delete(res));
                return;
            }
            if (url.pathname === "/api/v1/files/upload-sessions" && req.method === "POST") {
                return respond({ fileId: 302, uploadUrl: "/api/v1/files/302/content",
                    requiredHeaders: { "Content-Type": body.mimeType, "X-File-SHA256": body.sha256 } });
            }
            if (binaryUpload) {
                uploadedPaper = text;
                res.writeHead(204);
                return res.end();
            }
            if (url.pathname === "/api/v1/files/302/complete" && req.method === "POST") {
                return respond({ id: 302, status: "ACTIVE", purpose: "CONTRACT" });
            }
            if (url.pathname === "/api/v1/me") return respond(currentUser);
            if (url.pathname === "/api/v1/me/notification-counts") return respond({
                messagesUnread: chatReadData(401, fixtureMessages).unreadCount + chatReadData(402, roommateMessages).unreadCount,
                notificationsUnread: fixtureNotifications.filter(item => !item.isRead).length,
            });
            if (url.pathname === "/api/v1/me/notifications") return respond(fixtureNotifications);
            const notificationRead = url.pathname.match(/^\/api\/v1\/me\/notifications\/(\d+)\/read-state$/);
            if (notificationRead && req.method === "PUT") {
                const item = fixtureNotifications.find(row => row.id === Number(notificationRead[1]));
                if (!item || body.isRead !== true) return respond(null, 422);
                item.isRead = true;
                return respond(item);
            }
            if (url.pathname === "/api/v1/landlord/dashboard")
                return respond({
                    houseCount: 8,
                    roomCount: 32,
                    availableRoomCount: 6,
                    houses: [],
                });
            if (url.pathname === "/api/v1/admin/dashboard")
                return respond({
                    pendingIdentityCount: 1,
                    pendingLandlordCount: 2,
                    pendingHouseCount: 3,
                    pendingPostCount: 2,
                    pendingReportCount: 1,
                    userCount: 64,
                });
            if (url.pathname === "/api/v1/invoices")
                return respond(
                    fixtureInvoices.filter(
                        (row) =>
                            !url.searchParams.get("status") ||
                            url.searchParams.get("status") === row.status,
                    ),
                );
            if (url.pathname === "/api/v1/invoices/18")
                return respond(fixtureInvoices[0]);
            if (url.pathname === "/api/v1/contracts/602/join-candidates/search") {
                const person = !body.query || body.query === "ha" ? { id: 9, fullName: "Trần Thu Hà" }
                    : body.query === "peer@example.test" ? { id: 24, fullName: "Người thuê qua email" } : null;
                return respond({ items: person ? [person] : [], canInviteByEmail: !person && body.query.includes("@") });
            }
            if (url.pathname === "/api/v1/contracts/602/occupant-email-invitations")
                return respond(req.method === "POST" ? { id: 12, ...body, deliveryStatus: "QUEUED" } : []);
            if (url.pathname === "/api/v1/occupant-join-requests" && req.method === "POST") {
                if (currentUser.id !== 7 || body.contractId !== "602" || body.representativeConsent !== true)
                    return respond(null, 403);
                const invitation = {
                    ...body, id: 1010 + fixtureJoins.length, requestedById: 7, landlordId: 8,
                    applicantName: body.applicantId === "9" ? "Trần Thu Hà" : "Người thuê qua email",
                    contractNumber: "HD-MOI-VAO-O", roomCode: "A203", status: "PENDING_CONSENT",
                    representativeConsented: true, applicantConsented: false,
                };
                fixtureJoins.push(invitation);
                return respond(invitation);
            }
            if (url.pathname === "/api/v1/occupant-join-requests")
                return respond(fixtureJoins);
            if (url.pathname === "/api/v1/contracts/601/representative-history")
                return respond([
                    {
                        id: 14,
                        nameSnapshot: "Nguyễn Minh An",
                        eventType: "APPOINTED",
                        startedAt: "2026-11-01",
                        endedAt: "2026-11-30",
                        reason: "Bàn giao cho đại diện mới",
                    },
                ]);
            if (url.pathname === "/api/v1/residents") return respond(url.searchParams.get("houseId") === "501"
                ? [{ ...fixtureInviteContract.members[0], contractId: 602, roomId: 201, moveInDate: "2026-12-05" }] : []);
            if (url.pathname === "/api/v1/residents/export") {
                res.writeHead(200, { "Content-Type": "text/csv; charset=utf-8" });
                return res.end("\uFEFFDANH SÁCH NGƯỜI ĐANG Ở\r\nNhà trọ,Nhà Hoa");
            }
            if (url.pathname === "/api/v1/houses")
                return respond([
                    ...extraHouses,
                    {
                        id: 501,
                        rooms: [{ id: 201, roomNumber: "A203" }],
                        name: "Nhà Hoa",
                        address: "Cầu Giấy, Hà Nội",
                        landlordId: 8,
                        rooms: [fixturePost.room],
                    },
                    { id: 502, name: "Nhà Trúc", address: "Đống Đa, Hà Nội", landlordId: 8, rooms: [{ id: 202, houseId: 502, code: "B205" }] },
                ]);
            if (url.pathname === "/api/v1/houses/501")
                return respond({
                    id: 501,
                    name: "Nhà Hoa",
                    address: "Cầu Giấy, Hà Nội",
                    landlordId: 8,
                });
            if (url.pathname === "/api/v1/houses/501/rooms") return respond([fixturePost.room]);
            if (url.pathname === "/api/v1/houses/501/services")
                return respond([
                    {
                        id: 1201,
                        houseId: 501,
                        name: "Điện",
                        unit: "kWh",
                        unitPrice: "4000",
                        calculationMethod: "METERED",
                        active: true,
                    },
                ]);
            if (url.pathname === "/api/v1/admin/posts")
                return respond(
                    fixtureAdminPosts.filter(
                        (row) =>
                            !url.searchParams.get("status") ||
                            url.searchParams.get("status") === row.status,
                    ),
                );
            if (url.pathname === "/api/v1/admin/identity-verifications")
                return respond([
                    { id: 1, tenantId: 7, status: "APPROVED" },
                    {
                        id: 2,
                        tenantId: 7,
                        status: "PENDING",
                        createdAt: "2026-11-30",
                    },
                ]);
            if (url.pathname === "/api/v1/admin/users")
                return respond([{ ...fixtureUser, role: "TENANT" }]);
            if (url.pathname === "/api/v1/admin/reports")
                return respond([
                    {
                        id: 1601,
                        type: "VIOLATION",
                        status: "PENDING",
                        reason: "Thông tin phòng cần kiểm tra",
                        createdAt: "2026-11-30",
                    },
                ]);
            if (url.pathname === "/api/v1/admin/users/7")
                return respond({ ...fixtureUser, role: "TENANT" });
            if (url.pathname === "/api/v1/rooms/201")
                return respond(fixturePost.room);
            if (url.pathname === "/api/v1/rooms/202")
                return respond({ ...fixturePost.room, id: 202, code: "B205", rentAmount: "4200000.00" });
            if (url.pathname === "/api/v1/rooms/201/service-settings") return respond(fixtureRoomService ? [fixtureRoomService] : []);
            if (url.pathname === "/api/v1/rooms/201/service-settings/1201" && req.method === "PUT") {
                fixtureRoomService = { ...body, id: 1401, houseServiceId: 1201, roomId: 201, effectiveUnitPrice: "4000" };
                return respond(fixtureRoomService);
            }
            if (url.pathname === "/api/v1/conversations")
                return respond([
                    { ...fixtureConversation, ...chatReadData(401, fixtureMessages) },
                    { ...fixtureRoommateConversation, ...chatReadData(402, roommateMessages) },
                    ...(includeRelatedConversation ? [relatedConversation] : []),
                ]);
            const readChat = url.pathname.match(/^\/api\/v1\/conversations\/(401|402)\/read-state$/);
            if (readChat && req.method === "PUT") {
                const id = Number(readChat[1]), messages = id === 401 ? fixtureMessages : roommateMessages;
                const message = messages.find(m => String(m.id) === String(body.lastReadMessageId));
                if (message) chatReads.set(`${currentUser.id}:${id}`, message);
                return respond({ conversationId: id, ...chatReadData(id, messages) });
            }
            if (url.pathname === "/api/v1/conversations/401/messages") {
                const page = Number(url.searchParams.get("page") ?? 1);
                const pageSize = Number(url.searchParams.get("pageSize") ?? 20);
                const total = fixtureMessages.length;
                const items = fixtureMessages.slice((page - 1) * pageSize, page * pageSize);
                return respond({ items }, 200, { page, pageSize, total, totalPages: Math.ceil(total / pageSize) });
            }
            if (url.pathname === "/api/v1/conversations/403/messages") {
                if (holdRelatedHistory) return;
                return respond([]);
            }
            if (url.pathname === "/api/v1/conversations/401/viewing-timeline")
                return respond({
                    viewings: [fixtureViewing],
                    proposals: viewingProposals,
                });
            if (
                url.pathname === "/api/v1/viewing-proposals" &&
                req.method === "POST"
            ) {
                const proposal = {
                    ...body,
                    id: 801 + viewingProposals.length,
                    tenantId: currentUser.id,
                    landlordId: 8,
                    status: "PENDING",
                };
                viewingProposals.push(proposal);
                return respond(proposal);
            }
            if (url.pathname === "/api/v1/viewing-proposals" && req.method === "GET")
                return respond(viewingProposals.filter(item => [item.tenantId, item.landlordId].includes(currentUser.id)));
            const proposalDecision = url.pathname.match(/^\/api\/v1\/viewing-proposals\/(\d+)\/decision$/);
            if (proposalDecision && req.method === "POST") {
                const proposal = viewingProposals.find(item => item.id === Number(proposalDecision[1]));
                if (proposal?.landlordId !== currentUser.id || proposal.status !== "PENDING") return respond(null, 409);
                if (body.decision !== "ACCEPT") return respond(null, 400);
                proposal.status = "ACCEPTED";
                const viewing = { ...proposal, id: 706, createdById: proposal.landlordId, status: "SCHEDULED", rentalDecision: "WAITING" };
                ownerAppointments.push(viewing);
                return respond({ proposal, viewing });
            }
            if (url.pathname === "/api/v1/roommate-matches")
                return respond(roommateMatches.filter(({ profile }) => !roommateVotes.has(profile.id)));
            const swipe = url.pathname.match(/^\/api\/v1\/roommate-matches\/(\d+)\/feedback$/);
            if (swipe && req.method === "PUT") {
                if (failNextRoommateFeedback) {
                    failNextRoommateFeedback = false;
                    return respond(null, 503);
                }
                if (swipe[1] === "26") await new Promise(resolve => {
                    const timeout = setTimeout(resolve, 8000);
                    releaseFirstVote = () => { clearTimeout(timeout); resolve(); };
                });
                roommateVotes.set(Number(swipe[1]), body.suitable);
                return respond({ recorded: true, ...(body.sendInvitation ? { invitationStatus: "SENT", invitationId: 1602 } : {}) });
            }
            if (url.pathname === "/api/v1/roommate-profiles/26")
                return respond(fixtureMatch.profile);
            if (url.pathname === "/api/v1/roommate-requests" && req.method === "GET") {
                const incoming = roommateInvitations.filter(invitation => invitation.receiverId === currentUser.id);
                const outgoing = roommateInvitations.filter(invitation => invitation.senderId === currentUser.id);
                const direction = url.searchParams.get("direction");
                const status = url.searchParams.get("status");
                const items = direction === "outgoing" ? outgoing : direction === "incoming" ? incoming : [...incoming, ...outgoing];
                return respond({
                    items: items.filter(invitation => !status || invitation.status === status),
                    counts: { incoming: incoming.length, outgoing: outgoing.length },
                });
            }
            if (url.pathname === "/api/v1/roommate-requests/1702/conversation" && req.method === "POST") {
                const invitation = roommateInvitations.find(item => item.id === 1702);
                return invitation.status === "ACCEPTED" && invitation.senderId === currentUser.id
                    ? respond(fixtureRoommateConversation)
                    : respond(null, 409);
            }
            const invitationResponse = url.pathname.match(/^\/api\/v1\/roommate-requests\/(\d+)\/response$/);
            if (invitationResponse && req.method === "POST") {
                const invitation = roommateInvitations.find(item => item.id === Number(invitationResponse[1]));
                if (invitation?.receiverId !== currentUser.id || invitation.status !== "PENDING" || !["ACCEPT", "REJECT"].includes(body.decision))
                    return respond(null, 409);
                invitation.status = body.decision === "ACCEPT" ? "ACCEPTED" : "REJECTED";
                return respond({ request: invitation, conversationId: null });
            }
            if (url.pathname === "/api/v1/me/roommate-profile") {
                if (req.method === "PUT") {
                    roommateLifestyles = body.criteria.map((row) => ({
                        ...row,
                        selfValue: JSON.stringify(row.selfValue),
                        preferredValue: JSON.stringify(row.preferredValue),
                    }));
                    Object.assign(roommateProfile, body, { profileVersion: 2 });
                }
                return respond(roommateProfile);
            }
            if (url.pathname === "/api/v1/lifestyle-criteria")
                return respond([
                    { id: 1, code: "CLEANLINESS", name: "Mức độ gọn gàng (1–5)", valueType: "NUMBER", active: true },
                    { id: 3, code: "SLEEP_TIME", name: "Giờ ngủ thường ngày", valueType: "TIME", active: true },
                    { id: 2, code: "NOISE_LEVEL", name: "Mức độ tiếng ồn (1 yên tĩnh, 5 náo nhiệt)", valueType: "NUMBER", active: true },
                    { id: 4, code: "SMOKING", name: "Hút thuốc", valueType: "BOOLEAN", active: true },
                ]);
            if (url.pathname === "/api/v1/me/roommate-profile/lifestyles")
                return respond(roommateLifestyles);
            if (url.pathname === "/api/v1/viewings")
                return respond((currentUser.id === 8 ? [...ownerAppointments, ...fixtureViewings] : fixtureViewings)
                    .filter(item => !url.searchParams.get("status") || item.status === url.searchParams.get("status")));
            const viewingPath = url.pathname.match(/^\/api\/v1\/viewings\/(\d+)(\/(?:rental-decision|attendance))?$/);
            if (viewingPath) {
                const viewing = [...fixtureViewings, ...ownerAppointments].find(item => item.id === Number(viewingPath[1]));
                if (!viewing) return respond(null, 404);
                if (!viewingPath[2] && req.method === "GET") return respond(viewing);
                if (req.method === "POST" && viewingPath[2] === "/attendance" && currentUser.id === viewing.createdById) {
                    if (viewing.status !== "SCHEDULED" || !["ATTENDED", "NO_SHOW"].includes(body.outcome))
                        return respond(null, 409);
                    viewing.status = body.outcome === "ATTENDED" ? "COMPLETED" : "NO_SHOW";
                    if (body.outcome === "ATTENDED") viewing.attendanceConfirmedAt = new Date().toISOString();
                    return respond(viewing);
                }
                if (req.method === "POST" && viewingPath[2] === "/rental-decision" && currentUser.id === viewing.tenantId) {
                    if (viewing.rentalDecision === "WAITING" && ["AGREE", "DECLINE"].includes(body.decision))
                        viewing.rentalDecision = body.decision === "AGREE" ? "AGREED" : "DECLINED";
                    else if (viewing.rentalDecision === "AGREED" && body.decision === "WITHDRAW")
                        viewing.rentalDecision = "WITHDRAWN";
                    else return respond(null, 409);
                    return respond(viewing);
                }
            }
            if (url.pathname === "/api/v1/contract-templates") return respond(contractTemplates);
            if (/^\/api\/v1\/viewings\/\d+\/contract-impact$/.test(url.pathname))
                return respond({ futureViewingsCount: 2, pendingProposalsCount: 1 });
            if (url.pathname === "/api/v1/contracts" && req.method === "POST")
                return respond({ ...body, id: 603, status: "PENDING_CONFIRMATION" });
            if (url.pathname === "/api/v1/contracts")
                return respond([fixtureContract, fixtureInviteContract]
                    .filter(item => !url.searchParams.get("status") || item.status === url.searchParams.get("status")));
            if (url.pathname === "/api/v1/contracts/601")
                return respond(fixtureContract);
            if (url.pathname === "/api/v1/contracts/602")
                return respond(fixtureInviteContract);
            if (url.pathname === "/api/v1/contracts/601/revisions")
                return respond([
                    {
                        id: 901,
                        revisionNumber: 1,
                        status: "PENDING_CONFIRMATION",
                    },
                ]);
            if (url.pathname === "/api/v1/conversations/room-inquiries")
                return respond({
                    id: 401,
                    type: "ROOM_INQUIRY",
                    roomId: 201,
                    postId: 101,
                    participants: [{ userId: 7 }, { userId: 8 }],
                });
            if (url.pathname === "/api/v1/conversations/401")
                return respond({ ...fixtureConversation, ...chatReadData(401, fixtureMessages) });
            if (url.pathname === "/api/v1/conversations/402")
                return respond({ ...fixtureRoommateConversation, ...chatReadData(402, roommateMessages) });
            if (url.pathname === "/api/v1/conversations/402/messages")
                return respond(roommateMessages);
            if (url.pathname === "/api/v1/conversations/402/post-shares" && req.method === "POST") {
                const message = { id: 911, senderId: 7, type: "POST_SHARE", sharedPostId: body.postId };
                roommateMessages.push(message);
                return respond(message);
            }
            if (url.pathname === "/api/v1/me/room-search-profile") {
                if (req.method === "PUT") roomSearchProfile = body;
                return respond(roomSearchProfile);
            }
            if (url.pathname === "/api/v1/me/room-saved-search") {
                if (req.method === "PUT") savedRoomSearch = body;
                return respond(savedRoomSearch);
            }
            if (
                url.pathname === "/api/v1/recommendations/rooms" &&
                url.searchParams.get("useProfile") === "true"
            )
                return respond(roomSearchProfile ? [fixturePost] : []);
            if (
                url.pathname === "/api/v1/recommendations/rooms" &&
                url.searchParams.get("useSavedSearch") === "true"
            )
                return respond(savedRoomSearch ? [fixturePost] : []);
            if (url.pathname === "/api/v1/me/favorites")
                return respond(
                    [...saved].map((postId) => ({ postId, post: fixturePost })),
                );
            if (url.pathname === "/api/v1/me/favorites/101") {
                if (favoriteDelay) await new Promise(resolve => setTimeout(resolve, favoriteDelay));
                if (failNextFavorite) {
                    failNextFavorite = false;
                    return respond(null, 503);
                }
                req.method === "DELETE" ? saved.delete(101) : saved.add(101);
                return respond({ postId: 101, saved: req.method !== "DELETE" });
            }
            return respond([]);
        }
        const relative = path.relative(root, target);
        if (relative.startsWith("..") || path.isAbsolute(relative))
            return res.writeHead(403).end();
        const file =
            fs.existsSync(target) && fs.statSync(target).isFile()
                ? target
                : path.join(root, "index.html");
        const type =
            {
                ".html": "text/html; charset=utf-8",
                ".js": "text/javascript",
                ".css": "text/css",
                ".ttf": "font/ttf",
                ".png": "image/png",
            }[path.extname(file)] ?? "application/octet-stream";
        res.setHeader("Content-Type", type);
        fs.createReadStream(file).pipe(res);
    });
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    let chrome, socket;
    const checks = [];
    try {
        chrome = spawn(
            process.env.CHROME_PATH ||
                "C:/Program Files/Google/Chrome/Application/chrome.exe",
            [
                "--headless=new",
                "--disable-gpu",
                "--no-first-run",
                "--no-default-browser-check",
                "--disable-background-networking",
                "--remote-debugging-port=0",
                `--user-data-dir=${profile}`,
                "about:blank",
            ],
            { windowsHide: true, stdio: ["ignore", "ignore", "pipe"] },
        );
        const endpoint = await new Promise((resolve, reject) => {
            let buffer = "";
            const timer = setTimeout(
                () => reject(new Error("Chrome start timed out")),
                20000,
            );
            chrome.on("error", (err) => {
                clearTimeout(timer);
                reject(err);
            });
            chrome.stderr.on("data", (chunk) => {
                buffer += chunk;
                const match = buffer.match(
                    /DevTools listening on (ws:\/\/\S+)/,
                );
                if (match) {
                    clearTimeout(timer);
                    resolve(match[1]);
                }
            });
        });
        socket = new WebSocket(endpoint);
        await new Promise((resolve, reject) => {
            socket.onopen = resolve;
            socket.onerror = reject;
        });
        let sequence = 0;
        const pending = new Map(),
            errors = [],
            apiRequests = [];
        socket.onmessage = ({ data }) => {
            const message = JSON.parse(data);
            if (message.id) {
                const p = pending.get(message.id);
                if (!p) return;
                pending.delete(message.id);
                clearTimeout(p.timer);
                message.error
                    ? p.reject(new Error(JSON.stringify(message.error)))
                    : p.resolve(message.result);
            } else if (message.method === "Runtime.exceptionThrown")
                errors.push(
                    message.params.exceptionDetails.exception?.description ||
                        message.params.exceptionDetails.text,
                );
            else if (
                message.method === "Runtime.consoleAPICalled" &&
                message.params.type === "error"
            )
                errors.push(
                    message.params.args
                        .map((arg) => arg.description || arg.value || "")
                        .join(" "),
                );
            else if (
                message.method === "Network.requestWillBeSent" &&
                message.params.request.url.includes("/api/v1")
            )
                apiRequests.push(message.params.request.url);
        };
        const call = (method, params = {}, sessionId) =>
            new Promise((resolve, reject) => {
                const id = ++sequence,
                    timer = setTimeout(
                        () => reject(new Error("Timeout: " + method)),
                        20000,
                    );
                pending.set(id, { resolve, reject, timer });
                socket.send(
                    JSON.stringify({
                        id,
                        method,
                        params,
                        ...(sessionId ? { sessionId } : {}),
                    }),
                );
            });
        const { targetInfos } = await call("Target.getTargets");
        const { sessionId } = await call("Target.attachToTarget", {
            targetId: targetInfos.find((t) => t.type === "page").targetId,
            flatten: true,
        });
        const page = (method, params) => call(method, params, sessionId);
        const evaluate = async (expression) => {
            const result = await page("Runtime.evaluate", {
                expression,
                returnByValue: true,
                awaitPromise: true,
            });
            if (result.exceptionDetails)
                throw new Error(
                    result.exceptionDetails.exception?.description ||
                        result.exceptionDetails.text,
                );
            return result.result.value;
        };
        const waitFor = async (expression) => {
            for (let i = 0; i < 200; i++) {
                if (await evaluate(expression)) return;
                await new Promise((resolve) => setTimeout(resolve, 50));
            }
            throw new Error(
                "Not ready: " +
                    expression +
                    "\n" +
                    (await evaluate("document.body.innerText")) +
                    "\n" +
                    errors.join("\n"),
            );
        };
        const byLabel = (name, role = "button") =>
            `Array.from(document.querySelectorAll('[role="${role}"]')).findLast(el=>el.getAttribute('aria-label')===${JSON.stringify(name)}&&!el.closest('[aria-hidden="true"]')&&el.getClientRects().length)`;
        const click = async (expression) => {
            assert.ok(
                await evaluate(
                    `(()=>{const el=${expression};if(!el)return false;el.click();return true;})()`,
                ),
                expression,
            );
            await new Promise((resolve) => setTimeout(resolve, 200));
        };
        const input = async (name, value) => {
            assert.ok(
                await evaluate(
                    `(()=>{const el=Array.from(document.querySelectorAll('input,textarea')).find(el=>el.getAttribute('aria-label')===${JSON.stringify(name)});if(!el)return false;const proto=el.tagName==='TEXTAREA'?HTMLTextAreaElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,'value').set.call(el,${JSON.stringify(value)});el.dispatchEvent(new Event('input',{bubbles:true}));return true;})()`,
                ),
            );
            await new Promise((resolve) => setTimeout(resolve, 100));
        };
        const screenshot = async (name) => {
            const result = await page("Page.captureScreenshot", {
                format: "png",
            });
            fs.writeFileSync(
                path.join(out, name + ".png"),
                Buffer.from(result.data, "base64"),
            );
        };
        await page("Page.enable");
        await page("Runtime.enable");
        await page("Network.enable");
        await page("Emulation.setDeviceMetricsOverride", {
            width: 390,
            height: 844,
            deviceScaleFactor: 1,
            mobile: true,
        });
        const base = `http://127.0.0.1:${server.address().port}`;
        await page("Page.navigate", { url: base });
        await waitFor(
            `document.body?.innerText.includes('Chưa kết nối máy chủ')`,
        );
        assert.equal(
            await evaluate("document.documentElement.scrollWidth<=innerWidth"),
            true,
        );
        checks.push(
            "390px: discover renders with an honest unconfigured state",
        );
        assert.equal(
            await evaluate(`document.body.innerText.includes('Studio sáng')`),
            false,
        );
        checks.push("No demo seed data is shown");
        await screenshot("discover-mobile");
        await click(byLabel("Bộ lọc phòng"));
        await waitFor(`document.body.innerText.includes('Áp dụng bộ lọc')`);
        await screenshot("filters-mobile");
        const resizePhone = height => page("Emulation.setDeviceMetricsOverride", {
            width: 390, height, deviceScaleFactor: 1, mobile: true,
        });
        await resizePhone(380);
        await waitFor("innerHeight === 380");
        await evaluate(`document.querySelector('input[aria-label="Bán kính tìm kiếm (km)"]').focus()`);
        await waitFor(`(() => {
            const field = document.activeElement.getBoundingClientRect();
            return field.top >= 0 && field.bottom <= innerHeight;
        })()`);
        await resizePhone(844);
        await waitFor("innerHeight === 844");
        await click(byLabel("Đóng"));
        await click(byLabel("Phòng đã lưu", "tab"));
        await waitFor(
            `document.body.innerText.includes('Đăng nhập để tiếp tục')`,
        );
        checks.push("Protected favorites require login");
        await click(byLabel("Tài khoản", "tab"));
        await waitFor(`document.body.innerText.includes('Kết nối máy chủ')`);
        await screenshot("account-mobile");
        await click(byLabel("Kết nối máy chủ"));
        await waitFor(
            `document.querySelector('input[aria-label="Địa chỉ API"]')!==null`,
        );
        await input("Địa chỉ API", "javascript:bad");
        await click(byLabel("Lưu kết nối"));
        await waitFor(
            `document.body.innerText.includes('Địa chỉ máy chủ phải là HTTP(S)')`,
        );
        checks.push("Invalid server URL rejected without network activity");
        await input("Địa chỉ API", "");
        await click(byLabel("Lưu kết nối"));
        await waitFor(`document.body.innerText.includes('Tài khoản của bạn')`);
        await click(byLabel("Đăng nhập"));
        await waitFor(
            `document.body.innerText.includes('Đăng nhập bằng tài khoản')`,
        );
        await click(byLabel("Đăng nhập bằng tài khoản"));
        await waitFor(
            `document.querySelector('input[aria-label="Mật khẩu"]')!==null`,
        );
        await click(byLabel("Đăng nhập"));
        await waitFor(
            `document.body.innerText.includes('Vui lòng nhập thông tin này.')`,
        );
        checks.push("Login validates required fields");
        await input("Email hoặc số điện thoại", "test-only@example.test");
        await input("Mật khẩu", "test-only-not-an-account");
        await click(byLabel("Đăng nhập"));
        assert.equal(
            await evaluate(
                `document.body.innerText.includes('Xác nhận thao tác')`,
            ),
            false,
        );
        await waitFor(
            `document.body.innerText.includes('Chưa kết nối máy chủ.')`,
        );
        checks.push(
            "No backend produces a real configuration error, never a fake login",
        );
        await screenshot("login-unconfigured");
        await page("Page.navigate", { url: base + "/space/properties" });
        await waitFor(
            `document.body?.innerText.includes('Nhà & phòng')&&document.body.innerText.includes('Đăng nhập để tiếp tục')`,
        );
        checks.push("Deep link to landlord data cannot bypass authentication");
        await page("Page.navigate", { url: base + "/space/__proto__" });
        await waitFor(`document.body?.innerText.includes('An tâm bắt đầu.')`);
        checks.push("Unknown deep links fall back safely");
        await page("Emulation.setDeviceMetricsOverride", {
            width: 1280,
            height: 900,
            deviceScaleFactor: 1,
            mobile: false,
        });
        await new Promise((resolve) => setTimeout(resolve, 400));
        assert.equal(
            await evaluate("document.documentElement.scrollWidth<=innerWidth"),
            true,
        );
        await screenshot("discover-desktop");
        checks.push("1280px: no horizontal overflow");
        assert.deepEqual(apiRequests, []);
        if (process.argv.includes("--api")) {
            await page("Emulation.setDeviceMetricsOverride", {
                width: 390,
                height: 844,
                deviceScaleFactor: 1,
                mobile: true,
            });
            await page("Page.navigate", { url: base });
            await waitFor(`${byLabel("Tài khoản", "tab")}!==undefined`);
            await click(byLabel("Tài khoản", "tab"));
            await click(byLabel("Kết nối máy chủ"));
            await input("Địa chỉ API", base + "/api/v1");
            await click(byLabel("Lưu kết nối"));
            await click(byLabel("Khám phá", "tab"));
            await waitFor(
                `document.body.innerText.includes('Mobile Backend Room')`,
            );
            await page("Browser.grantPermissions", { origin: base, permissions: ["geolocation"] });
            await page("Emulation.setGeolocationOverride", { latitude: 10.771, longitude: 106.692, accuracy: 20 });
            await click(byLabel("Bộ lọc phòng"));
            await input("Bán kính tìm kiếm (km)", "3");
            await click(byLabel("Áp dụng bộ lọc"));
            await waitFor(`!Boolean(${byLabel("Áp dụng bộ lọc")})`);
            assert.ok(fixtureCalls.some(call => call.path === "/api/v1/posts" && call.query.radiusKm === "3"
                && call.query.lat === "10.771" && call.query.lng === "106.692"));
            await click(byLabel("Giá thấp đến cao"));
            assert.ok(fixtureCalls.some(call => call.path === "/api/v1/posts" && call.query.sort === "rentAsc"));
            await click(byLabel("Bộ lọc phòng"));
            await click(byLabel("Xóa bộ lọc"));
            checks.push("Discovery applies device location to radius filters and sorts results through the API");
            await click(byLabel("Tài khoản", "tab"));
            await click(byLabel("Đăng nhập"));
            await click(byLabel("Quên mật khẩu"));
            await click(byLabel("Yêu cầu mã đặt lại mật khẩu"));
            await input("Email hoặc số điện thoại", "mobile@example.test");
            await click(byLabel("Gửi mã khôi phục"));
            await waitFor(`document.body.innerText.includes('Nhập mã khôi phục')`);
            await input("Mã xác nhận", "123456");
            await click(byLabel("Xác minh mã"));
            await waitFor(`document.body.innerText.includes('Đặt mật khẩu mới')`);
            await input("Mật khẩu mới", "test-password-new");
            await input("Xác nhận mật khẩu", "wrong-password");
            await click(byLabel("Xem lại và xác nhận"));
            await waitFor(`document.body.innerText.includes('Mật khẩu xác nhận chưa khớp')`);
            await input("Xác nhận mật khẩu", "test-password-new");
            await click(byLabel("Xem lại và xác nhận"));
            await click(byLabel("Xác nhận gửi"));
            await waitFor(`Boolean(${byLabel("Đăng nhập bằng tài khoản")})`);
            const resetCalls = fixtureCalls.filter(call => call.path.startsWith("/api/v1/auth/password-resets"));
            assert.equal(resetCalls.length, 3);
            assert.deepEqual(resetCalls[1].body, { selector: "9cf1501e-e248-4b11-8d19-4b6cb7f923d1", code: "123456" });
            assert.deepEqual(resetCalls[2].body, { resetGrant: "mock-reset-grant", newPassword: "test-password-new" });
            checks.push("Password reset passes the selector and grant between steps and validates password confirmation");
            await click(byLabel("Đăng nhập bằng tài khoản"));
            await input("Email hoặc số điện thoại", "mobile@example.test");
            await input("Mật khẩu", "test-password");
            await click(byLabel("Đăng nhập"));
            await waitFor(
                `document.body.innerText.includes('Email/số điện thoại hoặc mật khẩu không đúng')`,
            );
            await click(byLabel("Đăng nhập"));
            await waitFor(
                `document.body.innerText.includes('Mobile Backend Room')`,
            );
            await waitFor(
                `document.body.innerText.includes('Đăng nhập thành công.')`,
            );
            const toastStarted = Date.now();
            await waitFor(
                `!document.body.innerText.includes('Đăng nhập thành công.')`,
            );
            assert.ok(
                Date.now() - toastStarted >= 1800 &&
                    Date.now() - toastStarted <= 3000,
                "Login notice must close in 2–3 seconds",
            );
            checks.push(
                "Login success notice automatically closes after 2.5 seconds",
            );
            const notificationBadge = `document.querySelector('[data-testid="notification-unread-badge"]')`;
            await waitFor(`${notificationBadge}?.textContent === '1'`);
            await click(byLabel("Thông báo"));
            await waitFor(`document.body.innerText.includes('Bảo Ngọc') &&
                document.body.innerText.includes('Mình có thể xem phòng lúc 18 giờ không?') &&
                document.body.innerText.includes('Hệ thống bảo trì từ 22 giờ.')`);
            assert.equal(await evaluate(`document.body.innerText.includes('Bạn có tin nhắn mới')`), false);
            assert.equal(await evaluate(`document.body.innerText.includes('Đánh dấu chưa đọc')`), false);
            await screenshot("notifications-mobile");
            await click(`document.querySelector('[data-testid="notification-702"]')`);
            await waitFor(`!document.querySelector('[data-testid="notification-unread-dot"]')`);
            assert.ok(fixtureNotifications[1].isRead);
            await evaluate("history.back()");
            await waitFor(`Boolean(${byLabel("Thông báo")}) && !${notificationBadge}`);
            fixtureNotifications[1].isRead = false;
            for (const stream of eventStreams) stream.write("event:notification\ndata:{}\n\n");
            await waitFor(`${notificationBadge}?.textContent === '1'`);
            checks.push("Notification bell updates live and the feed shows previews and marks individual items as read");
            await waitFor(`Boolean(${byLabel("Lưu tin")}) && (${byLabel("Lưu tin")}).getAttribute('aria-disabled') !== 'true'`);
            const favoriteWritesBefore = fixtureCalls.filter(call => call.path === "/api/v1/me/favorites/101" && call.method === "PUT").length;
            favoriteDelay = 1800;
            const favoriteStarted = Date.now();
            await evaluate(`(() => { const button = ${byLabel("Lưu tin")}; button.click(); button.click(); })()`);
            await waitFor(`Boolean(${byLabel("Bỏ lưu tin")}) && (${byLabel("Bỏ lưu tin")}).getAttribute('aria-pressed') === 'true'`);
            assert.ok(Date.now() - favoriteStarted < 800, "The heart turns red immediately while the server is delayed");
            assert.equal(saved.has(101), false, "The heart changes before the save request completes");
            assert.equal(await evaluate(`Boolean((${byLabel("Bỏ lưu tin")}).querySelector('[role="progressbar"]'))`), false);
            await waitFor(`Boolean(${byLabel("Bỏ lưu tin")}) && (${byLabel("Bỏ lưu tin")}).getAttribute('aria-disabled') !== 'true'`);
            assert.ok(saved.has(101));
            assert.equal(fixtureCalls.filter(call => call.path === "/api/v1/me/favorites/101" && call.method === "PUT").length, favoriteWritesBefore + 1);
            assert.ok(await evaluate(`Boolean(${byLabel("Xem Mobile Backend Room")})`), "Saving from the card must keep the discovery screen open");
            assert.equal(await evaluate(`(${byLabel("Bỏ lưu tin")}).getAttribute('aria-pressed')`), "true");
            await evaluate(`(${byLabel("Xem Mobile Backend Room")}).scrollIntoView({ block: "center" })`);
            assert.ok(await evaluate(`(() => {
                const button = ${byLabel("Bỏ lưu tin")};
                const heart = button.getBoundingClientRect(), card = button.parentElement.getBoundingClientRect();
                return Math.abs(card.right - heart.right - 12) < 2 && Math.abs(heart.top - card.top - 12) < 2;
            })()`), "The heart sits at the top-right corner of the room card");
            await screenshot("discover-saved-heart");
            favoriteDelay = 800;
            failNextFavorite = true;
            await click(byLabel("Bỏ lưu tin"));
            await waitFor(`Boolean(${byLabel("Lưu tin")}) && (${byLabel("Lưu tin")}).getAttribute('aria-pressed') === 'false'`);
            assert.ok(saved.has(101), "The heart clears before the remove request completes");
            await waitFor(`Boolean(${byLabel("Bỏ lưu tin")}) && (${byLabel("Bỏ lưu tin")}).getAttribute('aria-disabled') !== 'true'`);
            assert.ok(saved.has(101), "A failed request restores the previously saved heart");
            favoriteDelay = 0;
            checks.push("Hearts update instantly without a spinner, ignore double taps, and roll back when saving fails");
            await click(byLabel("Phòng đã lưu", "tab"));
            await waitFor(`Boolean(${byLabel("Bỏ lưu tin")})`);
            await click(byLabel("Bỏ lưu tin"));
            await waitFor(`document.body.innerText.includes('Chưa có dữ liệu')`);
            assert.equal(saved.has(101), false);
            await click(byLabel("Khám phá", "tab"));
            await waitFor(`Boolean(${byLabel("Lưu tin")}) && (${byLabel("Lưu tin")}).getAttribute('aria-disabled') !== 'true'`);
            assert.equal(await evaluate(`(${byLabel("Lưu tin")}).getAttribute('aria-pressed')`), "false");
            checks.push("Room card hearts save once on double tap, stay on discovery, and sync removal from saved rooms");
            await waitFor(
                `Boolean(${byLabel("Tạo hồ sơ tìm trọ")}) && (${byLabel("Tạo hồ sơ tìm trọ")}).getAttribute('aria-disabled') !== 'true'`,
            );
            await click(byLabel("Tạo hồ sơ tìm trọ"));
            await input("Tìm tỉnh / thành phố", "ha noi");
            await waitFor(`Boolean(${byLabel("Chọn Thành phố Hà Nội")})`);
            await click(byLabel("Chọn Thành phố Hà Nội"));
            await input("Tìm phường / xã", "cau giay");
            await waitFor(`Boolean(${byLabel("Chọn Phường Cầu Giấy, Thành phố Hà Nội")})`);
            await click(byLabel("Chọn Phường Cầu Giấy, Thành phố Hà Nội"));
            await input("Giá thuê tối đa (đ/tháng)", "3500000");
            await input("Mô tả nhu cầu", "Phòng yên tĩnh gần trường");
            await click(byLabel("Lưu và tìm phòng"));
            await waitFor(
                `document.body.innerText.includes('Đang tìm theo hồ sơ của bạn.') && document.body.innerText.includes('Mobile Backend Room')`,
            );
            assert.equal(roomSearchProfile.maxRent, "3500000");
            assert.equal(roomSearchProfile.provinceCode, "01");
            assert.equal(roomSearchProfile.localityCode, "00166");
            assert.ok(
                fixtureCalls.some(
                    (call) =>
                        call.path === "/api/v1/recommendations/rooms" &&
                        call.query.useProfile === "true" &&
                        call.authorization === "Bearer mobile-test-token",
                ),
            );
            checks.push(
                "Mobile room search profile saves and loads recommendations with the tenant token",
            );
            await click(byLabel("Tài khoản"));
            await waitFor(`!!(${byLabel("Đăng xuất")})`);
            assert.equal(await evaluate(`Boolean(${byLabel("Thao tác khác")})`), false);
            await click(byLabel("Khám phá", "tab"));
            await waitFor(
                `document.body.innerText.includes('Đang tìm theo hồ sơ của bạn.')`,
            );
            await input("Tìm phòng", "Mobile Backend Room");
            await click(byLabel("Bộ lọc phòng"));
            await input("Giá thuê tối đa (đ)", "3300000");
            await click(byLabel("Áp dụng bộ lọc"));
            await click(byLabel("Lưu tìm kiếm"));
            await waitFor(
                `document.body.innerText.includes('Đang dùng tìm kiếm đã lưu') && document.body.innerText.includes('Mobile Backend Room')`,
            );
            assert.deepEqual(savedRoomSearch, {
                q: "Mobile Backend Room",
                maxRent: "3300000",
            });
            for (let attempt = 0; attempt < 100 && !fixtureCalls.some(call => call.path === "/api/v1/recommendations/rooms" && call.query.useSavedSearch === "true"); attempt++)
                await new Promise(resolve => setTimeout(resolve, 50));
            assert.ok(
                fixtureCalls.some(
                    (call) =>
                        call.path === "/api/v1/recommendations/rooms" &&
                        call.query.useSavedSearch === "true" &&
                        call.authorization === "Bearer mobile-test-token",
                ),
            );
            await input("Tìm phòng", "Bộ lọc mới");
            await click(byLabel("Tìm kiếm phòng"));
            await waitFor(
                `!document.body.innerText.includes('Đang dùng tìm kiếm đã lưu') && document.body.innerText.includes('Mobile Backend Room')`,
            );
            assert.equal(
                fixtureCalls.filter(
                    (call) =>
                        call.path === "/api/v1/me/room-saved-search" &&
                        call.method === "PUT",
                ).length,
                1,
            );
            await click(byLabel("Tài khoản"));
            await click(byLabel("Khám phá", "tab"));
            await waitFor(
                `document.body.innerText.includes('Đang dùng tìm kiếm đã lưu') && document.body.innerText.includes('Mobile Backend Room')`,
            );
            assert.equal(
                await evaluate(
                    `document.querySelector('input[aria-label="Tìm phòng"]').value`,
                ),
                "Mobile Backend Room",
            );
            await click(byLabel("Bộ lọc phòng"));
            assert.equal(
                await evaluate(
                    `document.querySelector('input[aria-label="Giá thuê tối đa (đ)"]').value`,
                ),
                "3300000",
            );
            await click(byLabel("Đóng"));
            checks.push(
                "Mobile restores a saved search and keeps unsaved filter changes temporary",
            );
            await evaluate(`document.querySelector('[aria-label="Tìm kiếm đã lưu"]').scrollIntoView({ block: "center" })`);
            await screenshot("discover-saved-search-summary");
            await click(byLabel("Xem Mobile Backend Room"));
            await waitFor(`!!(${byLabel("Lưu tin phòng")})`);
            const detailText = await evaluate("document.body.innerText");
            assert.match(detailText, /25 m²/);
            assert.ok(detailText.includes("Có lối đi riêng."));
            assert.doesNotMatch(detailText, /Nguồn:|example\.org\/room-101|Thông tin lấy từ tin công khai/);
            assert.ok(detailText.indexOf("Tiện ích") >= 0 && detailText.indexOf("Tiện ích") < detailText.indexOf("Nhắn tin"));
            await waitFor(
                `Array.from(document.images).some(img=>img.src.endsWith('/api/v1/files/301/content')&&img.naturalWidth>0)`,
            );
            assert.equal(
                await evaluate(
                    `!!(${byLabel("Bỏ lưu tin")})`,
                ),
                false,
            );
            await click(byLabel("Lưu tin phòng"));
            await waitFor(`!!(${byLabel("Bỏ lưu tin")})`);
            assert.equal(
                await evaluate(`!!(${byLabel("Lưu tin phòng")})`),
                false,
            );
            assert.equal(
                await evaluate(
                    `document.body.innerText.includes('Xác nhận thao tác')`,
                ),
                false,
            );
            assert.ok(saved.has(101));
            assert.ok(
                fixtureCalls.some(
                    (call) =>
                        call.path === "/api/v1/me/favorites/101" &&
                        call.authorization === "Bearer mobile-test-token",
                ),
            );
            assert.ok(
                fixtureCalls.some(
                    (call) =>
                        call.path === "/api/v1/auth/login" &&
                        call.body.identifier === "mobile@example.test",
                ),
            );
            checks.push(
                "One-step login and favorite save; relative room photo loads and favorite buttons reflect server state",
            );
            const logins = fixtureCalls.filter(
                (c) => c.path === "/api/v1/auth/login",
            );
            assert.equal(logins.length, 2);
            assert.notEqual(logins[0].idempotencyKey, logins[1].idempotencyKey);
            checks.push(
                "A retry after rejected login uses a new key instead of replaying cached 401",
            );
            await click(byLabel("Bỏ lưu tin"));
            await waitFor(`!!(${byLabel("Lưu tin phòng")})`);
            assert.equal(saved.has(101), false);
            assert.ok(await evaluate(`Boolean(${byLabel("Nhắn tin chủ trọ")}) && Boolean(${byLabel("Đề nghị lịch xem")}) && Boolean(${byLabel("Báo cáo tin đăng")})`));
            await click(byLabel("Chia sẻ cho bạn ghép"));
            await waitFor(`document.body.innerText.includes("Hãy kết nối với một người bạn ở ghép trước.")`);
            assert.equal(await evaluate(`Boolean(${byLabel("Chia sẻ phòng")})`), false);
            await click(byLabel("Đóng chia sẻ tin"));
            const shareInvitation = roommateInvitations.find(invitation => invitation.id === 1702);
            shareInvitation.status = "ACCEPTED";
            roommateInvitations.push({ id: 1705, senderId: 7, receiverId: 10, receiverName: "Kết nối đã kết thúc",
                status: "ACCEPTED", endedAt: "2026-11-30T08:00:00Z" });
            await click(byLabel("Chia sẻ cho bạn ghép"));
            await waitFor(`Boolean(${byLabel("Trần Thu Hà", "radio")})`);
            assert.equal(await evaluate(`Boolean(${byLabel("Kết nối đã kết thúc", "radio")})`), false);
            await click(byLabel("Trần Thu Hà", "radio"));
            await click(byLabel("Chia sẻ phòng"));
            await waitFor(`!Boolean(${byLabel("Đóng chia sẻ tin")})`);
            const sharedPost = fixtureCalls.find(call => call.path === "/api/v1/conversations/402/post-shares");
            assert.equal(sharedPost?.method, "POST");
            assert.equal(sharedPost.body.postId, "101");
            assert.equal(sharedPost.body.clientMessageKey, sharedPost.idempotencyKey);
            assert.ok(sharedPost.idempotencyKey);
            shareInvitation.status = "PENDING";
            roommateInvitations.pop();
            checks.push("Post detail shares the exact listing in the selected active roommate conversation");
            await screenshot("post-detail-improved");
            await click(byLabel("Đề nghị lịch xem"));
            await waitFor(
                `document.body.innerText.includes("Phòng xem") && !!(${byLabel("Gửi đề nghị")})`,
            );
            assert.ok(
                await evaluate(
                    `document.body.innerText.includes("A203 · Mobile Backend Room")`,
                ),
            );
            assert.equal(await evaluate(`!!(${byLabel("Chọn Phòng")})`), false);
            await click(byLabel("Gửi đề nghị"));
            await waitFor(`!!(${byLabel("Nhắn tin chủ trọ")})`);
            assert.equal(
                fixtureCalls.findLast(
                    (c) => c.path === "/api/v1/conversations/room-inquiries",
                ).body.postId,
                "101",
            );
            assert.equal(viewingProposals[0].roomId, "201");
            assert.equal(viewingProposals[0].conversationId, "401");
            await click(byLabel("Nhắn tin chủ trọ"));
            await waitFor(
                `!!document.querySelector('textarea[aria-label="Nội dung tin nhắn"]')`,
            );
            assert.ok(await evaluate(`(() => {
                const input = document.querySelector('textarea[aria-label="Nội dung tin nhắn"]').getBoundingClientRect();
                const send = (${byLabel("Gửi tin nhắn")}).getBoundingClientRect();
                return input.right <= send.left && Math.abs(input.bottom - send.bottom) < 2 && Math.abs(input.top - send.top) < 2;
            })()`), "The send button sits to the right of the mobile composer");
            await resizePhone(380);
            await waitFor(`(() => {
                const composer = document.querySelector('[data-testid="chat-composer"]').getBoundingClientRect();
                const log = document.querySelector('[data-testid="chat-message-log"]').getBoundingClientRect();
                const send = (${byLabel("Gửi tin nhắn")}).getBoundingClientRect();
                return innerHeight === 380 && log.height > 0 && log.bottom <= composer.top + 1 &&
                    send.top >= composer.top && send.bottom <= innerHeight && composer.bottom <= innerHeight + 1;
            })()`);
            await resizePhone(844);
            await waitFor("innerHeight === 844");
            checks.push("Filter inputs and chat composer remain reachable in a short viewport");
            await waitFor(`document.querySelector('[data-testid="conversation-header"]')?.innerText.includes('Nguyễn Minh An')`);
            assert.ok(await evaluate(`document.querySelector('[data-testid="conversation-header"]').innerText.includes('Chủ trọ')`));
            await screenshot("conversation-header-landlord");
            assert.equal(
                fixtureCalls.filter(
                    (c) => c.path === "/api/v1/conversations/room-inquiries",
                ).length,
                2,
            );
            checks.push(
                "Chat opens directly from a room without a generic resource form",
            );
            await waitFor(
                `document.body.innerText.includes("Phòng đã trao đổi") && !!(${byLabel("Mở rộng lịch xem phòng")})`,
            );
            assert.ok(await evaluate(`(() => {
                const bar = document.querySelector('[data-testid="chat-viewing-bar"]');
                const log = document.querySelector('[data-testid="chat-message-log"]');
                const request = ${byLabel("Đề nghị lịch xem")};
                const toggle = ${byLabel("Mở rộng lịch xem phòng")};
                return bar?.nextElementSibling === log && bar.contains(request)
                    && request.getBoundingClientRect().left < toggle.getBoundingClientRect().left
                    && !document.querySelector('[data-testid="chat-viewing-details"]');
            })()`));
            await screenshot("chat-viewing-collapsed");
            await click(byLabel("Mở rộng lịch xem phòng"));
            await waitFor(`!!(${byLabel("Rút đề nghị")}) && !!(${byLabel("Xem lịch hẹn")})`);
            await screenshot("chat-viewing-expanded");
            await click(byLabel("Thu gọn lịch xem phòng"));
            assert.equal(await evaluate(`!!(${byLabel("Xem lịch hẹn")})`), false);
            await click(byLabel("Đề nghị lịch xem"));
            await waitFor(`!!(${byLabel("Gửi đề nghị")})`);
            assert.equal(await evaluate(`document.querySelector('input[aria-label="Ngày xem"]')?.type`), "date");
            assert.equal(await evaluate(`document.querySelector('input[aria-label="Giờ hẹn"]')?.value`), "17:00");
            await input("Ngày xem", "2000-12-15");
            await click(byLabel("Gửi đề nghị"));
            await waitFor(`document.body.innerText.includes("Thời gian xem phải ở tương lai")`);
            assert.equal(viewingProposals.length, 1);
            await input("Ngày xem", "2099-12-15");
            assert.equal(await evaluate(`document.body.innerText.includes("Thời gian xem phải ở tương lai")`), false);
            await input("Giờ hẹn", "18:30");
            await click(byLabel("90 phút", "radio"));
            await input("Lời nhắn", "Mình sẽ đến đúng giờ.");
            await screenshot("chat-viewing-proposal-form");
            await click(byLabel("Gửi đề nghị"));
            await waitFor(
                `document.querySelector('textarea[aria-label="Nội dung tin nhắn"]') !== null`,
            );
            assert.equal(viewingProposals[1].roomId, "201");
            assert.equal(viewingProposals[1].conversationId, "401");
            assert.equal(viewingProposals[1].startsAt, "2099-12-15T18:30:00+07:00");
            assert.equal(viewingProposals[1].durationMinutes, 90);
            assert.equal(viewingProposals[1].notes, "Mình sẽ đến đúng giờ.");
            await waitFor(`document.querySelector('[data-testid="chat-viewing-bar"]')?.innerText.includes('Lịch xem phòng (3)')`);
            assert.equal(
                fixtureCalls.filter(
                    (c) => c.path === "/api/v1/conversations/room-inquiries",
                ).length,
                2,
            );
            checks.push(
                "Chat pins a collapsible viewing summary below the header and submits the selected local date, time, duration and note for the active conversation",
            );
            await screenshot("chat-improved");
            await click(
                `Array.from(document.querySelectorAll('a,button,[role="button"]')).find(el=>/back|quay lại/i.test(el.getAttribute('aria-label')||'')&&!el.closest('[aria-hidden="true"]')&&el.getClientRects().length)`,
            );
            await click(byLabel("Tiện ích", "tab"));
            await click(byLabel("Mở Lịch xem phòng"));
            const viewingLabel = "Xem lịch xem phòng 12/08/2026 18:22";
            await waitFor(
                `!!(${byLabel(viewingLabel)})&&document.body.innerText.includes('Phòng A203')`,
            );
            assert.equal(
                await evaluate(`!!(${byLabel("Trang trước")})`),
                false,
            );
            assert.equal(await evaluate(`!!(${byLabel("Trang sau")})`), false);
            await screenshot("viewing-list-redesign");
            await click(byLabel("Sắp tới", "tab"));
            await waitFor(
                `document.body.innerText.includes('Chưa có dữ liệu')`,
            );
            assert.ok(
                fixtureCalls.some((call) => call.path === "/api/v1/viewings"),
            );
            await click(byLabel("Đã xem", "tab"));
            await waitFor(`!!(${byLabel(viewingLabel)})`);
            const agreeViewingLabel = "Xem lịch xem phòng 13/08/2026 18:22";
            const declineViewingLabel = "Xem lịch xem phòng 14/08/2026 18:22";
            const viewingAction = (label, action) => `(${byLabel(label)})?.parentElement.querySelector('[aria-label="${action}"]')`;
            assert.equal(await evaluate(`Boolean(${viewingAction(viewingLabel, "Đồng ý thuê")})`), false);
            assert.ok(await evaluate(`Boolean(${viewingAction(agreeViewingLabel, "Từ chối thuê")})`));
            await click(viewingAction(agreeViewingLabel, "Đồng ý thuê"));
            await waitFor(`Boolean(${viewingAction(agreeViewingLabel, "Rút quyết định thuê")})`);
            await click(byLabel(declineViewingLabel));
            await waitFor(`Boolean(${byLabel("Từ chối thuê")})`);
            await click(byLabel("Từ chối thuê"));
            await waitFor(`document.body.innerText.includes("Không thuê") && !Boolean(${byLabel("Từ chối thuê")})`);
            for (const [viewingId, decision] of [[702, "AGREE"], [703, "DECLINE"]]) {
                const posts = fixtureCalls.filter(call => call.path === `/api/v1/viewings/${viewingId}/rental-decision`);
                assert.equal(posts.length, 1);
                assert.equal(posts[0].body.decision, decision);
                assert.ok(posts[0].idempotencyKey);
            }
            checks.push("Completed viewings record rental decisions directly from the list and detail");
            await click(`Array.from(document.querySelectorAll('a,button,[role="button"]')).find(el=>/back|quay lại/i.test(el.getAttribute('aria-label')||'')&&!el.closest('[aria-hidden="true"]')&&el.getClientRects().length)`);
            await click(byLabel(viewingLabel));
            await waitFor(
                `document.body.innerText.includes('Thời gian xác nhận đã xem phòng')`,
            );
            const viewingText = await evaluate("document.body.innerText");
            for (const text of [
                "Bắt đầu",
                "Kết thúc",
                "Hoàn thành",
                "Quyết định thuê",
                "Đồng ý thuê",
                "12/08/2026",
            ])
                assert.ok(viewingText.includes(text), text);
            assert.doesNotMatch(
                viewingText,
                /ends At|attendance Confirmed At|AGREED|Th8/,
            );
            await screenshot("viewing-vietnamese");
            checks.push(
                "Viewing detail uses Vietnamese labels, translated decisions and numeric Vietnamese dates",
            );
            await click(
                `Array.from(document.querySelectorAll('a,button,[role="button"]')).find(el=>/back|quay lại/i.test(el.getAttribute('aria-label')||'')&&!el.closest('[aria-hidden="true"]')&&el.getClientRects().length)`,
            );
            await click(byLabel("Tin nhắn", "tab"));
            await waitFor(
                `document.body.innerText.includes('Bạn đến xem phòng lúc 18:30 nhé.')&&document.body.innerText.includes('Phòng A203')`,
            );
            await waitFor(`!document.querySelector('[data-testid="chat-unread-badge"]')`);
            for (const [name, role] of [["Nguyễn Minh An", "Chủ trọ"], ["Trần Thu Hà", "Bạn ở ghép"]]) {
                const contact = byLabel(`Xem ${name}`);
                await waitFor(`Boolean(${contact})`);
                assert.ok(await evaluate(`(${contact}).innerText.includes(${JSON.stringify(role)})`));
            }
            await input("Tìm cuộc trò chuyện", "Trần Thu Hà");
            await waitFor(`Boolean(${byLabel("Xem Trần Thu Hà")}) && !(${byLabel("Xem Nguyễn Minh An")})`);
            await input("Tìm cuộc trò chuyện", "A203");
            await waitFor(`Boolean(${byLabel("Xem Nguyễn Minh An")}) && !(${byLabel("Xem Trần Thu Hà")})`);
            await input("Tìm cuộc trò chuyện", "");
            await page("Emulation.setDeviceMetricsOverride", { width: 320, height: 844, deviceScaleFactor: 1, mobile: true });
            assert.ok(await evaluate("document.documentElement.scrollWidth <= innerWidth"));
            await screenshot("conversation-names-tags-320");
            await page("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
            await screenshot("conversation-list-redesign");
            checks.push("Conversation list shows peer names with landlord/roommate tags, supports name and room search, and fits 320px");
            const roommateHistory = roommateMessages.splice(0);
            await click(byLabel("Xem Trần Thu Hà"));
            await waitFor(`document.querySelector('[data-testid="conversation-header"]')?.innerText.includes('Trần Thu Hà')`);
            assert.ok(await evaluate(`document.querySelector('[data-testid="conversation-header"]').innerText.includes('Bạn ở ghép')`));
            await waitFor(`document.querySelector('[data-testid="chat-message-log"]')?.innerText.includes('Bắt đầu cuộc trò chuyện')`);
            await screenshot("conversation-header-roommate");
            await click(`Array.from(document.querySelectorAll('a,button,[role="button"]')).find(el=>/back|quay lại/i.test(el.getAttribute('aria-label')||'')&&!el.closest('[aria-hidden="true"]')&&el.getClientRects().length)`);
            await waitFor(`Boolean(${byLabel("Xem Nguyễn Minh An")})`);
            roommateMessages.push(...roommateHistory);
            checks.push("Opening either chat type replaces the top-left Messages title with the peer name and role tag");
            fixtureConversation.lastMessage = { ...fixtureMessages[0] };
            fixtureMessages.push({
                id: 902,
                senderId: 8,
                type: "TEXT",
                content: "Hẹn gặp bạn tại phòng A203.",
                sentAt: "2026-11-30T09:25:00+07:00",
            });
            fixtureConversation.lastMessageId = 902;
            assert.ok(eventStreams.size);
            for (const stream of eventStreams) stream.write('event:message\ndata:{"conversationId":401}\n\n');
            await waitFor(
                `document.body.innerText.includes('Hẹn gặp bạn tại phòng A203.')`,
            );
            await waitFor(`document.querySelector('[data-testid="chat-unread-badge"]')?.textContent === '1' &&
                !!document.querySelector('[data-testid="conversation-unread-dot"]')`);
            checks.push("Authenticated server events refresh the conversation list without a manual reload");
            await input("Tìm cuộc trò chuyện", "không có cuộc trò chuyện này");
            await waitFor(
                `document.body.innerText.includes('Chưa có dữ liệu')`,
            );
            await input("Tìm cuộc trò chuyện", "");
            await waitFor(
                `document.body.innerText.includes('Hẹn gặp bạn tại phòng A203.')`,
            );
            const backlog = Array.from({ length: 140 }, (_, index) => ({
                id: 600 + index,
                senderId: 8,
                type: "TEXT",
                content: `Lịch sử chat ${index + 1}`,
                sentAt: "2026-11-29T08:00:00+07:00",
            }));
            fixtureMessages.unshift(...backlog);
            const chatLog = `document.querySelector('[data-testid="chat-message-log"]')`;
            const chatAtBottom = `(() => { const log = ${chatLog}; return log && log.scrollTop > 0
                && log.scrollHeight - log.clientHeight - log.scrollTop < 4; })()`;
            includeRelatedConversation = true;
            const beforeOpeningChat = fixtureCalls.length;
            await click(byLabel("Xem Nguyễn Minh An"));
            await waitFor(`${chatLog}?.nextElementSibling?.querySelectorAll('[role="radio"]').length === 2`);
            await waitFor(`(() => {
                const log = ${chatLog};
                const latest = Array.from(log?.querySelectorAll('[dir="auto"]') ?? [])
                    .find(el => el.textContent === "Hẹn gặp bạn tại phòng A203.");
                const bubble = latest?.getBoundingClientRect();
                const viewport = log?.getBoundingClientRect();
                return bubble && viewport && bubble.top >= viewport.top && bubble.bottom <= viewport.bottom && ${chatAtBottom};
            })()`);
            assert.ok(!fixtureCalls.slice(beforeOpeningChat).some(call => call.path === "/api/v1/conversations/401/messages" && call.query.before));
            assert.equal(await evaluate(`!!(${byLabel("Cài đặt thông báo hội thoại")})`), false);
            await evaluate(`${chatLog}.scrollTop = 140`);
            await waitFor(`!!(${byLabel("Về tin mới nhất")})`);
            await evaluate(`${chatLog}.scrollTop = 0`);
            await waitFor(`${chatLog}?.innerText.includes("Lịch sử chat 100")`);
            assert.ok(fixtureCalls.slice(beforeOpeningChat).some(call => call.path === "/api/v1/conversations/401/messages" && call.query.before));
            const appendIncoming = (id, content) => {
                fixtureMessages.push({ id, senderId: 8, type: "TEXT", content, sentAt: `2026-11-30T09:${id - 870}:00+07:00` });
                fixtureConversation.lastMessageId = id;
            };
            appendIncoming(903, "Tin mới lúc đang xem lịch sử");
            for (const stream of eventStreams) stream.write('event:message\ndata:{"conversationId":401}\n\n');
            await waitFor(`${chatLog}?.innerText.includes("Tin mới lúc đang xem lịch sử")`);
            assert.equal(await evaluate(chatAtBottom), false);
            await click(byLabel("Về tin mới nhất"));
            await waitFor(chatAtBottom);
            appendIncoming(904, "Tin nhận qua nút tải lại");
            await click(byLabel("Tải lại"));
            await waitFor(`${chatLog}?.innerText.includes("Tin nhận qua nút tải lại") && ${chatAtBottom}`);
            await waitFor(`(${byLabel("Tải lại")})?.getAttribute('aria-disabled') !== 'true'`);
            holdRelatedHistory = true;
            const beforeIncoming = fixtureCalls.length;
            await click(byLabel("Tải lại"));
            assert.ok(fixtureCalls.slice(beforeIncoming).some(call => call.path === "/api/v1/conversations/403/messages"));
            appendIncoming(905, "Tin đến khi hội thoại khác đang tải");
            for (const stream of eventStreams) stream.write('event:message\ndata:{"conversationId":401}\n\n');
            await waitFor(`${chatLog}?.innerText.includes("Tin đến khi hội thoại khác đang tải") && ${chatAtBottom}`);
            holdRelatedHistory = false;
            includeRelatedConversation = false;
            fixtureMessages.splice(0, backlog.length);
            await click(`Array.from(document.querySelectorAll('a,button,[role="button"]')).find(el=>/back|quay lại/i.test(el.getAttribute('aria-label')||'')&&!el.closest('[aria-hidden="true"]')&&el.getClientRects().length)`);
            await waitFor(`!!(${byLabel("Xem Nguyễn Minh An")})`);
            await waitFor(`!document.querySelector('[data-testid="chat-unread-badge"]')`);
            assert.equal(chatReadData(401, fixtureMessages).unreadCount, 0);
            checks.push("Chat opens with the newest message visible, loads older messages only when scrolling up, and follows incoming messages at the bottom");
            const beforeRoommates = fixtureCalls.length;
            await click(byLabel("Tìm bạn ở ghép", "tab"));
            await waitFor(
                `document.body.innerText.includes('Vuốt phải để gửi lời mời ở ghép')`,
            );
            await click(byLabel("Đã hiểu"));
            await waitFor(
                `document.body.innerText.includes('Cầu Giấy, Hà Nội')`,
            );
            assert.doesNotMatch(await evaluate("document.body.innerText"),
                /Thao tác khác|Tìm bạn ở ghép|Tìm người có nhu cầu ở phù hợp với bạn/);
            assert.ok(await evaluate(`!!(${byLabel("Gợi ý", "tab")}) && !!(${byLabel("Tải lại")})`));
            assert.ok(!fixtureCalls.slice(beforeRoommates).some(call => call.path === "/api/v1/contracts"),
                "Roommate suggestions do not load the tenant's contract history");
            assert.ok(await evaluate(`!!(${byLabel("Không phù hợp")}) && !!(${byLabel("Gửi lời mời")})`));
            for (const phrase of [
                "2.000.000",
                "3.000.000",
                "05/12/2026",
                "Phạm Gia Hân",
            ])
                assert.ok(
                    (await evaluate("document.body.innerText")).includes(
                        phrase,
                    ),
                    phrase,
                );
            const checkProfileOnly = async () => assert.doesNotMatch(
                await evaluate("document.body.innerText"),
                /Mời người ở ghép vào phòng|Cosine|Xác suất cả hai|mong muốn sinh hoạt|tổng trọng số|Cùng khu vực mong muốn|Khoảng ngân sách có phần giao nhau/,
            );
            await checkProfileOnly();
            await waitFor(`!document.body.innerText.includes("Đã hiểu")`);
            const roommateTabs = `Array.from((${byLabel("Gợi ý", "tab")}).parentElement.querySelectorAll('[role="tab"]'))`;
            const tabStrip = `document.querySelector('[data-testid="roommate-tabs"]')`;
            assert.deepEqual(await evaluate(`${roommateTabs}.map(t => t.getAttribute("aria-label"))`),
                ["Gợi ý", "Lời mời đã gửi", "Lời mời đã nhận", "Hồ sơ"]);
            await screenshot("roommate-list-redesign");
            assert.equal(await evaluate(`Boolean(${byLabel("Tiêu chí", "tab")}) || Boolean(${byLabel("Lời mời", "tab")})`), false);
            await click(byLabel("Lời mời đã nhận", "tab"));
            await waitFor(`document.body.innerText.includes("Lời mời nhận thử nghiệm")`);
            assert.equal(await evaluate(`document.body.innerText.includes("Lời mời gửi thử nghiệm")`), false);
            assert.equal(await evaluate(`(${byLabel("Lời mời đã nhận", "tab")}).getAttribute("aria-selected")`), "true");
            const invitationCard = id => `document.querySelector('[data-testid="roommate-invitation-${id}"]')`;
            const invitationAction = (id, label) => `${invitationCard(id)}?.querySelector('[aria-label="${label}"]')`;
            assert.ok(await evaluate(`${invitationCard(1701)}.innerText.includes("Nguyễn Minh An")`));
            assert.ok(await evaluate(`Boolean(${invitationAction(1701, "Đồng ý")}) && Boolean(${invitationAction(1701, "Từ chối")})`));
            assert.equal(await evaluate(`Boolean(${byLabel("Rút lời mời")})`), false);
            await screenshot("roommate-incoming-invitations");
            await click(invitationAction(1701, "Đồng ý"));
            await waitFor(`${invitationCard(1701)}?.innerText.includes("Đã kết nối")`);
            await click(invitationAction(1704, "Từ chối"));
            await waitFor(`${invitationCard(1704)}?.innerText.includes("Đã từ chối")`);
            for (const [id, decision] of [[1701, "ACCEPT"], [1704, "REJECT"]]) {
                const calls = fixtureCalls.filter(call => call.path === `/api/v1/roommate-requests/${id}/response`);
                assert.equal(calls.length, 1);
                assert.equal(calls[0].body.decision, decision);
                assert.ok(calls[0].idempotencyKey);
            }
            const beforeOutgoing = fixtureCalls.length;
            await click(byLabel("Lời mời đã gửi", "tab"));
            await waitFor(`document.body.innerText.includes("Lời mời gửi thử nghiệm") && document.body.innerText.includes("Lời mời đã rút thử nghiệm")`);
            assert.equal(await evaluate(`document.body.innerText.includes("Lời mời nhận thử nghiệm")`), false);
            assert.equal(await evaluate(`(${byLabel("Lời mời đã nhận", "tab")}).getAttribute("aria-selected")`), "false");
            assert.equal(await evaluate(`(${byLabel("Lời mời đã gửi", "tab")}).getAttribute("aria-selected")`), "true");
            assert.ok(!fixtureCalls.slice(beforeOutgoing).some(call => call.path === "/api/v1/contracts"),
                "Outgoing invitations do not load contracts");
            assert.ok(await evaluate(`Boolean(${byLabel("Rút lời mời")})`));
            assert.ok(await evaluate(`${invitationCard(1702)}.innerText.includes("Trần Thu Hà")`));
            assert.equal(await evaluate(`Boolean(${byLabel("Đồng ý")}) || Boolean(${byLabel("Từ chối")})`), false);
            await screenshot("roommate-outgoing-invitations");
            for (const direction of ["incoming", "outgoing"])
                assert.ok(fixtureCalls.some(call => call.path === "/api/v1/roommate-requests" && call.query.direction === direction && call.authorization === "Bearer mobile-test-token"));
            checks.push("Invitation cards show the opposite participant's name and accept or reject incoming invitations directly");
            assert.equal(await evaluate(`Boolean(${byLabel("Mở trò chuyện")})`), false);
            roommateInvitations.find(invitation => invitation.id === 1702).status = "ACCEPTED";
            await click(byLabel("Tải lại"));
            await waitFor(`Boolean(${byLabel("Mở trò chuyện")})`);
            await click(byLabel("Mở trò chuyện"));
            await waitFor(`document.querySelector('[data-testid="conversation-header"]')?.innerText.includes("Trần Thu Hà") && Boolean(${byLabel("Gửi tin nhắn")})`);
            await waitFor(`document.body.innerText.includes("A203 · Mobile Backend Room")`);
            const openChatCalls = fixtureCalls.filter(call => call.path === "/api/v1/roommate-requests/1702/conversation");
            assert.equal(openChatCalls.length, 2);
            assert.equal(openChatCalls[1].method, "POST");
            assert.ok(openChatCalls[1].idempotencyKey);
            checks.push("An accepted outgoing invitation opens the matching chat with one tap");
            await click(`Array.from(document.querySelectorAll('a,button,[role="button"]')).find(el=>/back|quay lại/i.test(el.getAttribute('aria-label')||'')&&!el.closest('[aria-hidden="true"]')&&el.getClientRects().length)`);
            await evaluate(`${tabStrip}.scrollLeft = ${tabStrip}.scrollWidth`);
            await click(byLabel("Hồ sơ", "tab"));
            const ownProfile = `document.querySelector('[data-testid="roommate-profile-details"]')`;
            await waitFor(`${ownProfile}?.innerText.includes("Phường Cầu Giấy")`);
            const savedDetails = await evaluate(`${ownProfile}.innerText`);
            for (const text of ["Đang ở trong hệ thống", "Thành phố Hà Nội", "Phường Cầu Giấy", "02/01/2027",
                "1.500.000 đ", "3.000.000 đ", "Nữ", "Hiển thị hồ sơ trong gợi ý", "Hơi bừa bộn",
                "Khá gọn gàng", "Không tính điểm", "Không yêu cầu", "Chưa chia sẻ", "Hút thuốc", "Rất quan trọng"])
                assert.ok(savedDetails.includes(text), text);
            assert.ok(await evaluate(`(() => {
                const panel = ${ownProfile}.getBoundingClientRect();
                const edit = (${byLabel("Sửa hồ sơ")}).getBoundingClientRect();
                return edit.left > panel.left + panel.width / 2 && edit.top - panel.top < 32;
            })()`), "Edit action sits at the top right of the tenant's profile");
            await waitFor(`!document.body.innerText.includes("Đã từ chối lời mời.")`);
            await screenshot("roommate-own-profile");
            await click(byLabel("Sửa hồ sơ"));
            await waitFor(`!!(${byLabel("Rất gọn gàng")}) && !!(${byLabel("Rất yên tĩnh")})`);
            await waitFor('document.body.innerText.includes("Đang ở trong hệ thống")');
            assert.equal(await evaluate(`Boolean(${byLabel("Đang tìm chỗ ở")}) || Boolean(${byLabel("Có chỗ ở ngoài trọDay")})`), false);
            assert.equal(await evaluate(`!!(${byLabel("1")}) || !!(${byLabel("5")})`), false);
            const habitChoice = (field, label) => `[...document.querySelectorAll('[aria-label="' + ${JSON.stringify(field)} + '"] [role="button"]')].find(el => el.getAttribute("aria-label") === ${JSON.stringify(label)})`;
            await input("Giờ ngủ thường ngày · Bản thân", "2330");
            await input("Giờ ngủ thường ngày · Mong muốn ở bạn ghép", "00:30");
            await click(habitChoice("Bản thân", "Rất gọn gàng"));
            await click(habitChoice("Mong muốn ở bạn ghép", "Rất yên tĩnh"));
            await click(`Array.from(document.querySelectorAll('[aria-label="Mức quan trọng"] [role="button"]')).find(el =>
                el.getAttribute("aria-label") === "Khá quan trọng" &&
                el.closest('[aria-label="Mức quan trọng"]').parentElement.innerText.includes("Mức độ tiếng ồn"))`);
            await click(byLabel("Lưu hồ sơ"));
            await waitFor(`document.body.innerText.includes("Phạm Gia Hân") && !(${byLabel("Lưu hồ sơ")})`);
            const profileChange = fixtureCalls.find((c) => c.path === "/api/v1/me/roommate-profile" && c.method === "PUT");
            assert.equal(profileChange.body.housingStatus, "IN_SYSTEM");
            assert.equal(profileChange.body.externalContext, null);
            assert.deepEqual(profileChange.body.criteria, [
                { criterionId: "1", selfValue: 5, preferredValue: 4, isMandatory: false, importance: 0 },
                { criterionId: "3", selfValue: "23:30", preferredValue: "00:30", isMandatory: false, importance: 3 },
                { criterionId: "2", selfValue: 3, preferredValue: 1, isMandatory: false, importance: 4 },
                { criterionId: "4", selfValue: false, preferredValue: false, isMandatory: true, importance: 5 },
            ]);
            await waitFor(`${tabStrip}.scrollLeft < 1`);
            checks.push("Tenant profile shows saved preferences, missing answers and zero weights before editing");
            checks.push("Lifestyle levels use Vietnamese labels and save numeric values, including existing zero weights");
            await page("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 1 });
            const frontCard = `document.querySelector('[data-testid="roommate-swipe-card"]')`;
            const previewOpacity = `Number(getComputedStyle(document.querySelector('[data-testid="roommate-swipe-preview"]')).opacity)`;
            const activeFace = `(${frontCard})?.querySelector('[data-testid="roommate-active-face"]')`;
            const frontHas = name => `(${activeFace})?.innerText.includes(${JSON.stringify(name)})`;
            const personalGender = `(${activeFace})?.querySelector('[data-testid="roommate-personal-gender"]')?.innerText`;
            assert.equal(await evaluate(personalGender), "Nam");
            assert.equal(await evaluate(previewOpacity), 0, "The next profile is hidden when the card is idle");
            for (const label of ["Tiêu chí bắt buộc", "Giới tính bạn ghép mong muốn", "Nữ", "Rất gọn gàng", "Nuôi thú cưng", "Không", "23:30"])
                assert.ok(await evaluate(frontHas(label)), label);
            assert.equal(await evaluate(frontHas("Khá gọn gàng")), false);
            const dragRoommate = async (name, direction, short = false) => {
                await waitFor(frontHas(name));
                const point = await evaluate(`(() => {
                    const heading = (${activeFace})?.querySelector('[role="heading"]');
                    if (!heading) return null;
                    heading.scrollIntoView({ block: "center" });
                    const box = heading.getBoundingClientRect();
                    return { x: Math.round(innerWidth / 2), y: Math.round(box.top + box.height / 2) };
                })()`);
                assert.ok(point, name);
                await page("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [point] });
                for (const distance of (short ? [15, 25, 40] : [35, 75, 115])) {
                    await page("Input.dispatchTouchEvent", {
                        type: "touchMove", touchPoints: [{ x: point.x + direction * distance, y: point.y }],
                    });
                    await evaluate(`new Promise(resolve => requestAnimationFrame(resolve))`);
                }
            };
            const endSwipe = () => page("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
            const rotation = () => evaluate(`new DOMMatrixReadOnly(getComputedStyle(${frontCard}).transform).b`);
            const centered = `Math.abs(new DOMMatrixReadOnly(getComputedStyle(${frontCard}).transform).m41) < 0.5`;
            const feedbackCount = () => fixtureCalls.filter(call => /roommate-matches\/\d+\/feedback$/.test(call.path)).length;
            const beforeShortDrag = feedbackCount();
            const tapCard = async () => {
                const point = await evaluate(`(() => {
                    const heading = (${activeFace}).querySelector('[role="heading"]');
                    heading.scrollIntoView({ block: "center" });
                    const box = heading.getBoundingClientRect();
                    return { x: Math.round(innerWidth / 2), y: Math.round(box.top + box.height / 2) };
                })()`);
                await page("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [point] });
                await endSwipe();
            };
            const cardSize = () => evaluate(`[(${frontCard}).offsetWidth, (${frontCard}).offsetHeight]`);
            const initialSize = await cardSize();
            await tapCard();
            await waitFor(frontHas("Khá gọn gàng"));
            assert.equal(await evaluate(personalGender), "Nam");
            assert.deepEqual(await cardSize(), initialSize, "Flipping the card keeps its original size");
            assert.equal(await evaluate(previewOpacity), 0);
            assert.equal(await evaluate(frontHas("Tiêu chí bắt buộc")), false);
            await checkProfileOnly();
            await new Promise(resolve => setTimeout(resolve, 350));
            await screenshot("roommate-details");
            await tapCard();
            await waitFor(frontHas("Lật thẻ xem chi tiết"));
            assert.deepEqual(await cardSize(), initialSize);
            await new Promise(resolve => setTimeout(resolve, 300));
            assert.equal(feedbackCount(), beforeShortDrag, "Tapping either face never submits a swipe");
            await dragRoommate("Phạm Gia Hân", 1, true);
            await waitFor(`${previewOpacity} > 0`);
            await endSwipe();
            await waitFor(centered);
            assert.equal(await evaluate(previewOpacity), 0);
            assert.equal(feedbackCount(), beforeShortDrag, "A short drag springs back without sending feedback");
            assert.ok(await evaluate(frontHas("Lật thẻ xem chi tiết")), "Short drag must not flip");
            await tapCard();
            await waitFor(frontHas("Quay lại mặt trước"));
            await new Promise(resolve => setTimeout(resolve, 300));
            await dragRoommate("Phạm Gia Hân", -1);
            await waitFor(`Number(getComputedStyle(document.querySelector('[data-testid="roommate-swipe-skip"]')).opacity) > 0.5`);
            await screenshot("roommate-swipe-left");
            assert.ok(await rotation() < -0.02, "Left drag tilts the card counterclockwise");
            assert.ok(await evaluate(`Number(getComputedStyle(document.querySelector('[data-testid="roommate-swipe-skip"]')).opacity) > 0.5`));
            await endSwipe();
            await waitFor(frontHas("Nguyễn Ngọc Mai"));
            assert.equal(roommateVotes.has(26), false, "Next card is usable before the first response");
            assert.equal(await evaluate(frontHas("Tiêu chí bắt buộc")), false);
            assert.ok(await evaluate(frontHas("Không giới hạn")));
            assert.equal(await evaluate(previewOpacity), 0, "A taller next profile must not show below the current card");
            await screenshot("roommate-unrestricted-gender");
            assert.ok(await evaluate(frontHas("Lật thẻ xem chi tiết")), "Next profile starts on the front");
            assert.deepEqual(fixtureCalls.find((c) => c.path.endsWith("/26/feedback")).body,
                { suitable: false, feedbackRevision: "fixture-revision-26" });
            assert.ok(await evaluate(`!document.body.innerText.includes("Đã lưu phản hồi không phù hợp")`));
            await dragRoommate("Nguyễn Ngọc Mai", 1);
            await waitFor(`Number(getComputedStyle(document.querySelector('[data-testid="roommate-swipe-invite"]')).opacity) > 0.5`);
            assert.equal(await evaluate(`getComputedStyle(${frontCard}).opacity`), "1", "The dragged card stays opaque over the next profile");
            assert.ok(await rotation() > 0.02, "Right drag tilts the card clockwise");
            assert.ok(await evaluate(`Number(getComputedStyle(document.querySelector('[data-testid="roommate-swipe-invite"]')).opacity) > 0.5`));
            await screenshot("roommate-swipe-right");
            await endSwipe();
            await waitFor(`${frontHas("Lê Minh Phương")} && document.body.innerText.includes("Đã gửi lời mời ở ghép.")`);
            assert.ok(await evaluate(frontHas("Tiêu chí bắt buộc")), "Gender alone is a required filter");
            assert.ok(await evaluate(frontHas("Nam")));
            assert.equal(roommateVotes.has(26), false, "A pending left swipe does not block a right swipe");
            releaseFirstVote();
            assert.deepEqual(fixtureCalls.find((c) => c.path.endsWith("/27/feedback")).body,
                { suitable: true, feedbackRevision: "fixture-revision-27", sendInvitation: true });
            failNextRoommateFeedback = true;
            await dragRoommate("Lê Minh Phương", 1);
            await endSwipe();
            await waitFor(`${frontHas("Lê Minh Phương")} && ${centered} && !!document.querySelector('[role="alert"]')`);
            assert.ok(await evaluate(frontHas("Lê Minh Phương")), "Failed feedback restores the same profile");
            assert.equal(roommateVotes.has(28), false);
            await screenshot("roommate-swipe-error-restored");
            failNextRoommateFeedback = true;
            await dragRoommate("Lê Minh Phương", -1);
            await endSwipe();
            await waitFor(`${frontHas("Lê Minh Phương")} && ${centered} && !!document.querySelector('[role="alert"]')`);
            assert.equal(roommateVotes.get(26), false);
            assert.equal(feedbackCount(), beforeShortDrag + 4, "Failed cards can be swiped again without duplicate requests");
            assert.ok(!fixtureCalls.some(c => c.path === "/api/v1/roommate-matches" && c.query.reviewed === "liked"));
            await checkProfileOnly();
            await page("Emulation.setTouchEmulationEnabled", { enabled: false });
            checks.push("Swipe cards tilt with the finger and show X/heart overlays; short drags spring back, left skips, right sends one invitation, and API failures restore the profile");
            for (const width of [320, 390]) {
                await page("Emulation.setDeviceMetricsOverride", {
                    width,
                    height: 844,
                    deviceScaleFactor: 1,
                    mobile: true,
                });
                await new Promise((resolve) => setTimeout(resolve, 150));
                assert.ok(await evaluate(`${roommateTabs}.every(t => t.innerText === t.getAttribute("aria-label")
                    && t.firstElementChild.scrollWidth <= t.firstElementChild.clientWidth
                    && getComputedStyle(t.firstElementChild).whiteSpace === "nowrap")`), `Single-line tabs at ${width}px`);
                assert.ok(await evaluate(`(() => {
                    const strip = ${tabStrip};
                    strip.scrollLeft = strip.scrollWidth;
                    const last = ${roommateTabs}.at(-1);
                    return strip.scrollLeft > 0 && last.getBoundingClientRect().right <= strip.getBoundingClientRect().right + 1;
                })()`), `The profile tab is reachable by scrolling at ${width}px`);
                assert.equal(
                    await evaluate(
                        "document.documentElement.scrollWidth<=innerWidth",
                    ),
                    true,
                    `Roommate layout at ${width}px`,
                );
            }
            checks.push(
                "Compact viewing cards, real room context, conversation previews and search, grouped roommate preferences, and no redundant single-page controls",
            );
            await click(byLabel("Tiện ích", "tab"));
            await click(byLabel("Mở Hợp đồng"));
            await waitFor(`document.body.innerText.includes('HD-DEMO-01')`);
            const hasCurrentHome = `document.body.innerText.includes("Ngôi nhà hiện tại của bạn") &&
                document.body.innerText.includes("Nhà trọ An Nhiên · Phòng A203") &&
                document.body.innerText.includes("18/6 Thành Thái, TP. Hồ Chí Minh")`;
            await waitFor(hasCurrentHome);
            await click(byLabel("Chờ xác nhận", "tab"));
            await waitFor(`!Boolean(${byLabel("Xem HD-MOI-VAO-O")}) && Boolean(${byLabel("Xem HD-DEMO-01")})`);
            await waitFor(hasCurrentHome);
            await screenshot("contract-list-redesign");
            const beforeHome = fixtureCalls.length;
            await click(byLabel("Xem hợp đồng đang hiệu lực HD-MOI-VAO-O"));
            await waitFor(`Boolean(${byLabel("Yêu cầu thay đổi hợp đồng")})`);
            assert.ok(fixtureCalls.slice(beforeHome).some(c => c.path === "/api/v1/contracts/602"));
            await click(byLabel("Yêu cầu thay đổi hợp đồng"));
            await waitFor(`Boolean(${byLabel("Xem lại và xác nhận")})`);
            const changeTypes = `Array.from(document.querySelectorAll('[role="radio"]'))
                .filter(el => !el.closest('[aria-hidden="true"]') && el.getClientRects().length)`;
            assert.deepEqual(await evaluate(`${changeTypes}.map(el => el.textContent)`), ["Gia hạn", "Kết thúc hợp đồng"]);
            const renewalDate = `document.querySelector('input[aria-label="Ngày kết thúc mới"]')`;
            assert.ok(await evaluate(`Boolean(${renewalDate})`));
            await click(`${changeTypes}[1]`);
            await waitFor(`${changeTypes}[1].getAttribute("aria-checked") === "true" && !${renewalDate}`);
            await evaluate("history.back()");
            await waitFor(`Boolean(${byLabel("Yêu cầu thay đổi hợp đồng")})`);
            await evaluate("history.back()");
            await waitFor(`Boolean(${byLabel("Xem HD-DEMO-01")})`);
            checks.push("Current home opens the active contract from a filtered list and offers renewal or termination");
            await click(byLabel("Xem HD-DEMO-01"));
            await waitFor(`!!(${byLabel("Xác nhận phiên bản hợp đồng")})`);
            assert.ok(
                (await evaluate("document.body.innerText")).includes(
                    "01/11/2027",
                ),
            );
            assert.ok(
                (await evaluate("document.body.innerText")).includes(
                    "Người thuê thử nghiệm",
                ),
            );
            assert.doesNotMatch(
                await evaluate("document.body.innerText"),
                /NEW_RENTAL/,
            );
            await screenshot("contract-detail-redesign");
            await click(byLabel("Xem thông tin Người thuê thử nghiệm"));
            await waitFor(`document.body.innerText.includes('012345678901')`);
            await click(byLabel("Thu gọn thông tin Người thuê thử nghiệm"));
            checks.push(
                "Reload refreshes conversation previews; contract member details remain accessible on demand",
            );
            await click(byLabel("Xác nhận phiên bản hợp đồng"));
            await click(byLabel("Đổi phiên bản xác nhận"));
            await waitFor(`!!(${byLabel("Chọn Phiên bản 1")})`);
            await input("Tìm phiên bản xác nhận", "phien ban 1");
            await waitFor(`!!(${byLabel("Chọn Phiên bản 1")})`);
            await screenshot("resource-picker-improved");
            await click(byLabel("Chọn Phiên bản 1"));
            checks.push(
                "Contextual reference picker lists readable names and supports Vietnamese search without numeric input",
            );
            await click(byLabel("Xem lại và xác nhận"));
            await waitFor(
                `document.body.innerText.includes('Xác nhận thao tác')`,
            );
            assert.equal(
                fixtureCalls.filter(
                    (c) => c.path === "/api/v1/contracts/601/confirm",
                ).length,
                0,
            );
            await screenshot("contract-confirmation-kept");
            await click(byLabel("Quay lại kiểm tra"));
            checks.push(
                "Contract confirmation still requires an explicit review before any write",
            );
            const backButton = `Array.from(document.querySelectorAll('a,button,[role="button"]')).find(el=>/back|quay lại/i.test(el.getAttribute('aria-label')||'')&&!el.closest('[aria-hidden="true"]')&&el.getClientRects().length)`;
            const mainScreen = async () => {
                for (
                    let i = 0;
                    i < 10 &&
                    !(await evaluate(`!!(${byLabel("Tiện ích", "tab")})`));
                    i++
                )
                    await click(backButton);
                await waitFor(`!!(${byLabel("Tiện ích", "tab")})`);
            };
            const openUtility = async (title) => {
                await mainScreen();
                await click(byLabel("Tiện ích", "tab"));
                await click(byLabel(`Mở ${title}`));
            };
            await mainScreen();
            await openUtility("Hóa đơn");
            await waitFor(`!!(${byLabel("Xem Hóa đơn tháng 11/2026")})`);
            await waitFor(`document.body.innerText.includes('Phòng A203')`);
            assert.ok(
                (await evaluate("document.body.innerText")).includes(
                    "30/11/2026",
                ),
            );
            await screenshot("invoice-list-redesign");
            await click(byLabel("Quá hạn", "tab"));
            await waitFor(`!!(${byLabel("Xem Hóa đơn tháng 09/2026")})`);
            assert.equal(
                await evaluate(`!!(${byLabel("Xem Hóa đơn tháng 11/2026")})`),
                false,
            );
            await click(byLabel("Tất cả", "tab"));
            await waitFor(`!!(${byLabel("Xem Hóa đơn tháng 11/2026")})`);
            await click(byLabel("Xem Hóa đơn tháng 11/2026"));
            await waitFor(
                `document.body.innerText.includes('Chỉ số') || document.body.innerText.includes('1200')`,
            );
            await screenshot("invoice-detail-redesign");
            checks.push(
                "Invoices show billing period, room, amount, due date and meter details; status filter changes the list",
            );
            await openUtility("Hợp đồng");
            await waitFor(`!!(${byLabel("Xem HD-DEMO-01")})`);
            await click(byLabel("Xem HD-DEMO-01"));
            await click(byLabel("Yêu cầu vào ở", "tab"));
            await waitFor(
                `document.body.innerText.includes('Người được mời 5')`,
            );
            assert.equal(
                await evaluate(
                    `Array.from(document.querySelectorAll('[role="button"]')).filter(el=>el.getAttribute('aria-label')==='Đồng ý vào ở'&&el.getClientRects().length).length`,
                ),
                1,
            );
            assert.equal(
                await evaluate(
                    `Array.from(document.querySelectorAll('[role="button"]')).filter(el=>el.getAttribute('aria-label')==='Rút yêu cầu'&&el.getClientRects().length).length`,
                ),
                1,
            );
            await screenshot("join-requests-redesign");
            await click(byLabel("Lịch sử đại diện", "tab"));
            await waitFor(
                `document.body.innerText.includes('Nguyễn Minh An')&&document.body.innerText.includes('30/11/2026')`,
            );
            await screenshot("representative-history-redesign");
            checks.push(
                "Only pending join requests show tenant actions; representative history shows names and dates",
            );
            await openUtility("Hợp đồng");
            const inviteAction = (`(${byLabel("Xem HD-MOI-VAO-O")})?.parentElement.querySelector('[aria-label="Mời người ở ghép vào phòng"]')`);
            await waitFor(`Boolean(${inviteAction})`);
            assert.equal(await evaluate(`Boolean((${byLabel("Xem HD-DEMO-01")})?.parentElement.querySelector('[aria-label="Mời người ở ghép vào phòng"]'))`), false);
            const beforeInvitation = fixtureCalls.length;
            await click(inviteAction);
            await waitFor(`document.body.innerText.includes("Phòng A203 · HD-MOI-VAO-O") && Boolean(${byLabel("Chọn Trần Thu Hà")})`);
            assert.ok(!fixtureCalls.slice(beforeInvitation).some(c => c.path === "/api/v1/rooms/201"));
            const inviteSearchLabel = "Tên, email hoặc số điện thoại";
            await input(inviteSearchLabel, "Mai");
            await waitFor(`document.body.innerText.includes("Không tìm thấy kết nối phù hợp")`);
            await input(inviteSearchLabel, "ha");
            await waitFor(`Boolean(${byLabel("Chọn Trần Thu Hà")})`);
            await click(byLabel("Chọn Trần Thu Hà"));
            await input("Ngày dự kiến vào ở", "2099-10-28");
            await input("Lời nhắn", "Mời bạn vào ở cùng phòng.");
            await click(byLabel("Đồng ý và gửi lời mời"));
            await waitFor(`Boolean(${inviteAction})`);
            await click(byLabel("Xem HD-MOI-VAO-O"));
            await waitFor(`Boolean(${byLabel("Mời người ở ghép vào phòng")})`);
            await click(byLabel("Mời người ở ghép vào phòng"));
            await waitFor(`document.body.innerText.includes("HD-MOI-VAO-O") && Boolean(${byLabel("Đồng ý và gửi lời mời")})`);
            await input(inviteSearchLabel, "peer@example.test");
            await waitFor(`Boolean(${byLabel("Chọn Người thuê qua email")})`);
            await click(byLabel("Chọn Người thuê qua email"));
            await input("Ngày dự kiến vào ở", "2099-10-29");
            await click(byLabel("Đồng ý và gửi lời mời"));
            await waitFor(`Boolean(${byLabel("Mời người ở ghép vào phòng")})`);
            const joinPosts = fixtureCalls.filter(call => call.path === "/api/v1/occupant-join-requests" && call.method === "POST");
            assert.equal(joinPosts.length, 2);
            assert.deepEqual(joinPosts[0].body, { contractId: "602", applicantId: "9", plannedMoveInDate: "2099-10-28",
                message: "Mời bạn vào ở cùng phòng.", representativeConsent: true });
            assert.deepEqual(joinPosts[1].body, { contractId: "602", applicantId: "24",
                plannedMoveInDate: "2099-10-29", representativeConsent: true });
            await click(byLabel("Mời người ở ghép vào phòng"));
            await waitFor(`Boolean(${byLabel("Đồng ý và gửi lời mời")})`);
            await input(inviteSearchLabel, "new@example.test");
            await waitFor(`Boolean(${byLabel("Đồng ý và gửi email mời đăng ký")})`);
            await click(byLabel("Đồng ý và gửi email mời đăng ký"));
            await waitFor(`Boolean(${byLabel("Mời người ở ghép vào phòng")})`);
            assert.equal(fixtureCalls.find(c => c.path.endsWith("/occupant-email-invitations") && c.method === "POST").body.email, "new@example.test");
            await click(byLabel("Yêu cầu vào ở", "tab"));
            await waitFor(`document.body.innerText.includes("Người thuê qua email")`);
            checks.push("The active contract representative can invite a connected roommate or a tenant by login contact and track both invitations");
            const loginAs = async (identifier) => {
                await mainScreen();
                await click(byLabel("Tài khoản"));
                await click(byLabel("Đăng xuất"));
                await waitFor(`!!(${byLabel("Tài khoản", "tab")})`);
                await click(byLabel("Tài khoản", "tab"));
                await click(byLabel("Đăng nhập"));
                await click(byLabel("Đăng nhập bằng tài khoản"));
                await input("Email hoặc số điện thoại", identifier);
                await input("Mật khẩu", "test-password");
                await click(byLabel("Đăng nhập"));
            };
            await loginAs("owner@example.test");
            await waitFor(
                `document.body.innerText.includes('6 phòng có thể cho thuê')`,
            );
            await waitFor(
                `!document.body.innerText.includes('Đăng nhập thành công.')`,
            );
            assert.doesNotMatch(
                await evaluate("document.body.innerText"),
                /Chưa có thống kê|Số tiền chưa thu/,
            );
            await screenshot("landlord-dashboard-redesign");
            await openUtility("Tin đăng");
            await waitFor(`Boolean(${byLabel("Đăng tin cho thuê")})`);
            await click(byLabel("Đăng tin cho thuê"));
            const listingInput = name => `document.querySelector('input[aria-label="' + ${JSON.stringify(name)} + '"]')`;
            await waitFor(`Boolean(${listingInput("Tìm nhà trọ")}) && (${listingInput("Tìm phòng")}).readOnly`);
            await evaluate(`(${listingInput("Tìm nhà trọ")}).focus()`);
            await waitFor(`Boolean(${byLabel("Chọn Nhà Hoa")}) && Boolean(${byLabel("Chọn Nhà Trúc")})`);
            await input("Tìm nhà trọ", "cau giay");
            assert.equal(await evaluate(`Boolean(${byLabel("Chọn Nhà Trúc")})`), false);
            await click(byLabel("Chọn Nhà Hoa"));
            await input("Tìm phòng", "a203");
            await click(byLabel("Chọn A203"));
            assert.equal(await evaluate(`(${listingInput("Tiêu đề")}).value`), "Nhà Hoa – Phòng A203");
            await waitFor('Boolean(document.querySelector(".post-editor .ql-editor"))');
            await evaluate('document.querySelector(".post-editor .ql-editor").focus()');
            await page("Input.insertText", { text: "Phòng mới tại Đống Đa" });
            await evaluate('document.execCommand("selectAll"); document.querySelector(".post-editor .ql-italic").click()');
            await waitFor('document.querySelector(".post-editor em")?.textContent === "Phòng mới tại Đống Đa"');
            await screenshot("listing-rich-content");
            await input("Tìm nhà trọ", "truc");
            await click(byLabel("Chọn Nhà Trúc"));
            assert.equal(await evaluate(`(${listingInput("Tìm phòng")}).value`), "");
            assert.equal(await evaluate(`(${listingInput("Tiêu đề")}).value`), "");
            await evaluate(`(${listingInput("Tìm phòng")}).focus()`);
            await waitFor(`Boolean(${byLabel("Chọn B205")})`);
            assert.equal(await evaluate(`Boolean(${byLabel("Chọn A203")})`), false);
            await screenshot("listing-room-search");
            await click(byLabel("Chọn B205"));
            assert.equal(await evaluate(`(${listingInput("Tiêu đề")}).value`), "Nhà Trúc – Phòng B205");
            await click(byLabel("Đăng tin cho thuê"));
            await waitFor(`!(${listingInput("Tìm nhà trọ")})`);
            const listing = fixtureCalls.find(call => call.path === "/api/v1/posts" && call.method === "POST");
            assert.equal(listing.body.roomId, "202");
            assert.equal(listing.body.title, "Nhà Trúc – Phòng B205");
            assert.equal(listing.body.content.replaceAll("&nbsp;", " "), "<p><em>Phòng mới tại Đống Đa</em></p>");
            assert.ok(!Object.hasOwn(listing.body, "houseId"));
            checks.push("Listing creation searches houses by address and limits rooms to the selected house");
            await click(byLabel("trọDay, trang chủ"));
            await waitFor(`Boolean(${byLabel("Lịch xem phòng")})`);
            await click(byLabel("Lịch xem phòng"));
            const attendedLabel = "Xem lịch xem phòng 15/08/2026 18:22";
            const absentLabel = "Xem lịch xem phòng 16/08/2026 18:22";
            const futureLabel = "Xem lịch xem phòng 17/08/2099 18:22";
            for (const action of ["Đã đến xem", "Không đến"]) {
                await waitFor(`Boolean(${viewingAction(futureLabel, action)})`);
                await click(viewingAction(futureLabel, action));
                await waitFor(`document.body.innerText.includes('Chưa đến lịch hẹn xem phòng.')`);
                if (action === "Không đến") await screenshot("early-no-show-warning");
                await click(byLabel("Đã hiểu"));
                await waitFor(`!document.body.innerText.includes('Chưa đến lịch hẹn xem phòng.')`);
            }
            assert.equal(fixtureCalls.some(call => call.path.endsWith("/708/attendance")), false);
            await waitFor(`Boolean(${viewingAction(attendedLabel, "Đã đến xem")})`);
            await click(viewingAction(attendedLabel, "Đã đến xem"));
            await waitFor(`document.body.innerText.includes('Xác nhận đã xem phòng')`);
            assert.equal(fixtureCalls.some(call => call.path.endsWith("/704/attendance")), false);
            await click(byLabel("Xác nhận"));
            await waitFor(`!Boolean(${byLabel(attendedLabel)}) && Boolean(${byLabel(absentLabel)})`);
            await click(byLabel(absentLabel));
            await waitFor(`Boolean(${byLabel("Không đến")})`);
            await click(byLabel("Không đến"));
            await waitFor(`document.body.innerText.includes('Ghi nhận không đến')`);
            await click(byLabel("Xác nhận"));
            await waitFor(`!Boolean(${byLabel("Hủy lịch xem")})`);
            await click(backButton);
            await click(byLabel("Đã xem", "tab"));
            await waitFor(`Boolean(${byLabel(attendedLabel)})`);
            assert.ok(await evaluate(`Boolean(${viewingAction(viewingLabel, "Lập hợp đồng")})`));
            for (const [viewingId, outcome] of [[704, "ATTENDED"], [705, "NO_SHOW"]]) {
                const posts = fixtureCalls.filter(call => call.path === `/api/v1/viewings/${viewingId}/attendance`);
                assert.equal(posts.length, 1);
                assert.deepEqual(posts[0].body, { outcome });
                assert.ok(posts[0].idempotencyKey);
            }
            checks.push("Landlords confirm viewing attendance directly from the list and detail");
            await click(viewingAction(viewingLabel, "Lập hợp đồng"));
            const termsEditor = `document.querySelector('.ql-editor[aria-label="Điều khoản"]')`;
            const contractTerms = `${termsEditor}?.textContent`;
            await waitFor(`document.body.innerText.includes("3.800.000 đ") && (${contractTerms}) === "Điều khoản mẫu thuê phòng"`);
            assert.ok(await evaluate(`/^HD-[0-9]+$/.test(document.querySelector('input[aria-label="Số hợp đồng"]')?.value)`));
            assert.equal(await evaluate(`Boolean(document.querySelector('input[aria-label="Tiền phòng / tháng (đ)"]'))`), false);
            await click(byLabel("Đổi lịch đủ điều kiện"));
            await click(byLabel("Chọn Lịch #707 · Phòng #202 · Người thuê #7"));
            await waitFor(`document.body.innerText.includes("4.200.000 đ") && document.body.innerText.includes("Theo giá phòng B205")`);
            await waitFor(`(${termsEditor})?.isContentEditable && !document.querySelector('[role="dialog"] [aria-label="Chọn Lịch #707 · Phòng #202 · Người thuê #7"]')`);
            await evaluate(`(() => {
                const editor = ${termsEditor};
                editor.scrollIntoView({ block: "center" });
                editor.focus();
                const range = document.createRange();
                range.selectNodeContents(editor.querySelector('p'));
                window.getSelection().removeAllRanges();
                window.getSelection().addRange(range);
                document.execCommand('insertText', false, 'Điều khoản chủ trọ đã chỉnh');
            })()`);
            await waitFor(`(${contractTerms}) === "Điều khoản chủ trọ đã chỉnh"`);
            await click(byLabel("Đổi mẫu hợp đồng"));
            await click(byLabel("Chọn Mẫu khác · Phiên bản mẫu 1"));
            assert.equal(await evaluate(contractTerms), "Điều khoản chủ trọ đã chỉnh");
            await click(byLabel("Xem nội dung mẫu"));
            await waitFor(`document.body.innerText.includes("Điều khoản của mẫu khác")`);
            await click(byLabel("Thay điều khoản bằng nội dung mẫu"));
            await waitFor(`(${contractTerms}) === "Điều khoản của mẫu khác"`);
            await input("Tiền đặt cọc (đ)", "1000000");
            await input("Ngày bắt đầu", "2099-01-01");
            await input("Ngày kết thúc", "2099-01-01");
            await click(byLabel("Gửi hợp đồng xác nhận"));
            await waitFor(`document.body.innerText.includes("Ngày kết thúc phải sau ngày bắt đầu")`);
            await input("Ngày kết thúc", "2099-12-31");
            await screenshot("contract-create-from-viewing");
            await click(byLabel("Gửi hợp đồng xác nhận"));
            await click(byLabel("Xác nhận gửi"));
            await waitFor(`Boolean(${viewingAction(viewingLabel, "Lập hợp đồng")})`);
            const contractCreate = fixtureCalls.find(call => call.path === "/api/v1/contracts" && call.method === "POST");
            assert.deepEqual(contractCreate?.body, {
                viewingId: "707", templateId: "1102", contractNumber: contractCreate?.body.contractNumber,
                startDate: "2099-01-01", endDate: "2099-12-31", rentAmount: "4200000.00", depositAmount: "1000000",
                content: "Điều khoản của mẫu khác",
            });
            assert.ok(contractCreate?.idempotencyKey);
            checks.push("New contracts use the selected room rent, editable period and deposit, and the applied contract template");
            await click(byLabel("Đề nghị", "tab"));
            await waitFor(`Boolean(${byLabel("Chấp nhận")})`);
            await click(byLabel("Từ chối"));
            await waitFor(`!!document.querySelector('[aria-label="Lý do"]')`);
            await click(byLabel("Xem lại và xác nhận"));
            await waitFor(`document.body.innerText.includes('Vui lòng ghi lý do từ chối')`);
            await click(backButton);
            await click(byLabel("Chấp nhận"));
            await waitFor(`Boolean(${byLabel("Xác nhận lịch hẹn")})`);
            assert.equal(await evaluate(`Boolean(document.querySelector('[aria-label="Lý do"]'))`), false);
            await click(byLabel("Xác nhận lịch hẹn"));
            await click(byLabel("Xác nhận gửi"));
            await waitFor(`document.body.innerText.includes('Đã chấp nhận')`);
            const proposalCalls = fixtureCalls.filter(call => /^\/api\/v1\/viewing-proposals\/\d+\/decision$/.test(call.path));
            assert.equal(proposalCalls.length, 1);
            assert.deepEqual(proposalCalls[0].body, { decision: "ACCEPT" });
            checks.push("Landlords accept a proposed viewing without a reason, and rejecting a proposal still requires a reason");
            await mainScreen();
            await click(byLabel("Theo dõi thanh toán"));
            await waitFor(`!!(${byLabel("Xem Hóa đơn tháng 08/2026")})`);
            assert.equal(
                await evaluate(`!!(${byLabel("Xem Hóa đơn tháng 11/2026")})`),
                false,
            );
            await mainScreen();
            await click(byLabel("Nhà & phòng", "tab"));
            await waitFor(`!!(${byLabel("Xem Nhà Hoa")})`);
            await click(byLabel("Xem Nhà Hoa"));
            await click(byLabel("Dịch vụ", "tab"));
            await waitFor(
                `document.body.innerText.includes('4.000')&&document.body.innerText.includes('kWh')&&document.body.innerText.includes('Theo đồng hồ')`,
            );
            await waitFor(`!!(${byLabel("Cập nhật dịch vụ")})`);
            await screenshot("house-services-redesign");
            await click(byLabel("Phòng", "tab"));
            await waitFor(`Boolean(${byLabel("Xem A203")})`);
            await click(byLabel("Xem A203"));
            await click(byLabel("Áp dụng dịch vụ", "tab"));
            await waitFor(`Boolean(${byLabel("Cấu hình giá phòng")})`);
            await click(byLabel("Cấu hình giá phòng"));
            await click(byLabel("Đang sử dụng: Có"));
            await click(byLabel("Lưu thay đổi"));
            await waitFor(`document.body.innerText.includes('Đang áp dụng') && Boolean(${byLabel("Cấu hình giá phòng")})`);
            const serviceSave = fixtureCalls.find(call => call.path.endsWith("/service-settings/1201"));
            assert.deepEqual(serviceSave?.body, { active: true, unitPriceOverride: null });
            checks.push("Landlords can enable an unapplied house service in a room while inheriting its house rate");
            checks.push(
                "Landlord home uses actual available-room counts and scoped payment shortcuts; services show rates, units and inline editing",
            );
            await openUtility("Hợp đồng");
            await click(byLabel("Nhập hợp đồng giấy"));
            await click(byLabel("Tải tệp mới"));
            await click(byLabel("Chọn tệp từ thiết bị"));
            assert.ok(await evaluate(`(() => {
                const picker = document.querySelector('input[type=file]');
                if (!picker) return false;
                const files = new DataTransfer();
                files.items.add(new File(['%PDF-1.4 mock contract'], 'demo-contract.pdf', { type: 'application/pdf' }));
                picker.files = files.files;
                picker.dispatchEvent(new Event('change', { bubbles: true }));
                return true;
            })()`));
            await waitFor(`document.body.innerText.includes('demo-contract.pdf')`);
            await click(byLabel("Tải lên và xác nhận"));
            await waitFor(`Boolean(${byLabel("Chọn hợp đồng giấy đã ký")})`);
            const uploadSession = fixtureCalls.find(call => call.path === "/api/v1/files/upload-sessions");
            const uploaded = fixtureCalls.find(call => call.path === "/api/v1/files/302/content");
            assert.equal(uploadSession?.body.purpose, "CONTRACT");
            assert.equal(uploaded?.authorization, "Bearer mobile-test-token");
            assert.equal(uploadedPaper, "%PDF-1.4 mock contract");
            assert.ok(fixtureCalls.some(call => call.path === "/api/v1/files/302/complete"));
            checks.push("Paper contract flow uploads evidence through the authenticated relative API URL");
            extraHouses.push({ id: 503, name: "Nhà An", address: "Hà Nội", landlordId: 8 });
            fixtureJoins.push({ ...fixtureJoins[0], id: 2001, status: "PENDING_LANDLORD", applicantConsented: true });
            await openUtility("Người ở");
            await waitFor(`Boolean(${byLabel("Xuất danh sách")})`);
            await waitFor('document.body.innerText.includes("Danh sách người ở") && document.body.innerText.includes("Yêu cầu vào ở")');
            await waitFor('document.body.innerText.includes("Người thuê thử nghiệm")');
            assert.equal(fixtureCalls.findLast(c => c.path === "/api/v1/residents").query.houseId, "501");
            await page("Emulation.setFocusEmulationEnabled", { enabled: true });
            const focusHouseSearch = () => evaluate(`document.querySelector('input[aria-label="Tìm nhà trọ"]').focus()`);
            await focusHouseSearch();
            await waitFor(`Boolean(${byLabel("Chọn Nhà An")}) && Boolean(${byLabel("Chọn Nhà Hoa")})`);
            await screenshot("residents-house-search");
            await input("Tìm nhà trọ", "Nha khong ton tai");
            await waitFor('document.body.innerText.includes("Không tìm thấy nhà trọ phù hợp.")');
            assert.ok(await evaluate('document.body.innerText.includes("Người thuê thử nghiệm")'));
            await input("Tìm nhà trọ", "nha an");
            await waitFor(`Boolean(${byLabel("Chọn Nhà An")}) && !(${byLabel("Chọn Nhà Hoa")})`);
            await click(byLabel("Chọn Nhà An"));
            await waitFor('document.body.innerText.includes("Nhà này chưa có người") && document.body.innerText.includes("Không có yêu cầu")');
            assert.equal(fixtureCalls.findLast(c => c.path === "/api/v1/residents").query.houseId, "503");
            await focusHouseSearch();
            await input("Tìm nhà trọ", "cau giay");
            await waitFor(`Boolean(${byLabel("Chọn Nhà Hoa")}) && !(${byLabel("Chọn Nhà An")})`);
            await click(byLabel("Chọn Nhà Hoa"));
            await waitFor('document.body.innerText.includes("Người thuê thử nghiệm") && document.body.innerText.includes("Người được mời 1")');
            await screenshot("residents-export");
            await page("Emulation.setFocusEmulationEnabled", { enabled: false });
            await evaluate(`(() => {
                const click = HTMLAnchorElement.prototype.click;
                HTMLAnchorElement.prototype.click = function () {
                    window.downloadName = this.download;
                    HTMLAnchorElement.prototype.click = click;
                };
            })()`);
            await click(byLabel("Xuất danh sách"));
            await waitFor('window.downloadName === "troday-nguoi-o-nha-501.csv"');
            assert.equal(fixtureCalls.findLast(c => c.path.endsWith("/residents/export")).query.houseId, "501");
            checks.push("Resident CSV is scoped to the selected house");
            await loginAs("admin@example.test");
            await waitFor(
                `document.body.innerText.includes('9 việc đang chờ xử lý')`,
            );
            await waitFor(
                `!document.body.innerText.includes('Đăng nhập thành công.')`,
            );
            await screenshot("admin-dashboard-redesign");
            await page("Emulation.setDeviceMetricsOverride", {
                width: 320,
                height: 740,
                deviceScaleFactor: 1,
                mobile: true,
            });
            await new Promise((resolve) => setTimeout(resolve, 300));
            assert.equal(
                await evaluate(
                    "document.documentElement.scrollWidth<=innerWidth",
                ),
                true,
            );
            await screenshot("admin-dashboard-320");
            await click(byLabel("Báo cáo và tranh chấp"));
            await waitFor(
                `document.body.innerText.includes('Thông tin phòng cần kiểm tra')`,
            );
            assert.ok(
                fixtureCalls.some(
                    (call) => call.path === "/api/v1/admin/reports",
                ),
            );
            await mainScreen();
            await click(byLabel("Tổng quan", "tab"));
            await click(byLabel("Danh tính người thuê"));
            await waitFor(
                `!!(${byLabel("Danh tính", "tab")})&&document.body.innerText.includes('Mobile API User')`,
            );
            assert.equal(
                await evaluate(
                    `document.body.innerText.includes('Đã duyệt')&&document.body.innerText.includes('Mã hồ sơ: 1')`,
                ),
                false,
            );
            await screenshot("verification-queue-redesign");
            await mainScreen();
            await click(byLabel("Duyệt tin", "tab"));
            await waitFor(`!!(${byLabel("Duyệt")}) && !!(${byLabel("Từ chối")})`);
            await click(byLabel("Đã duyệt", "tab"));
            await waitFor(`!!(${byLabel("Ẩn tin đăng")})`);
            assert.equal(
                await evaluate(`!!(${byLabel("Duyệt")}) || !!(${byLabel("Từ chối")})`),
                false,
            );
            await screenshot("moderation-redesign");
            await openUtility("Người dùng");
            await waitFor(`document.body.innerText.includes('Đang hoạt động')`);
            assert.doesNotMatch(
                await evaluate("document.body.innerText"),
                /Đang hiệu lực|Thông tin #/,
            );
            checks.push(
                "Admin home totals actual queues, opens pending identity tab, and moderation actions follow status; 320px fits and account states are readable",
            );
        }
        assert.deepEqual(errors, []);
        const report = {
            checks,
            errors,
            apiRequests,
            backendVerified: false,
            platform: "React Native Web in Chrome",
            timestamp: new Date().toISOString(),
        };
        fs.writeFileSync(
            path.join(out, "browser-results.json"),
            JSON.stringify(report, null, 2),
        );
        console.log(JSON.stringify(report, null, 2));
    } finally {
        socket?.close();
        if (chrome && !chrome.killed) chrome.kill();
        for (const stream of eventStreams) stream.end();
        await new Promise((resolve) => server.close(resolve));
    }
}
main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});

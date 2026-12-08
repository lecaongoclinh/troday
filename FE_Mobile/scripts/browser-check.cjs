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
        amenities: ["Ban công", "Wi-Fi"],
        status: "APPROVED",
        room: {
            id: 201,
            code: "A203",
            houseId: 501,
            area: "25.00",
            capacity: "2",
            rentAmount: "3800000.00",
            status: "AVAILABLE",
        },
    };
    const fixtureContract = {
        id: 601,
        contractNumber: "HD-DEMO-01",
        status: "PENDING_CONFIRMATION",
        currentRevisionId: 901,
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
    const fixtureViewing = {
        id: 701,
        roomId: 201,
        tenantId: 7,
        startsAt: "2026-08-12T18:22:00+07:00",
        endsAt: "2026-08-12T19:22:00+07:00",
        status: "COMPLETED",
        rentalDecision: "AGREED",
        attendanceConfirmedAt: "2026-08-12T19:24:00+07:00",
    };
    const fixtureConversation = {
        id: 401,
        type: "ROOM_INQUIRY",
        roomId: 201,
        postId: 101,
        lastMessageId: 901,
        lastMessageAt: "2026-11-30T09:20:00+07:00",
        participants: [{ userId: 7, fullName: "Mobile API User", role: "TENANT" }, { userId: 8, fullName: "Nguyễn Minh An", role: "LANDLORD" }],
    };
    const fixtureRoommateConversation = {
        id: 402, type: "ROOMMATE", lastMessageId: 903, unreadCount: 1, lastMessageAt: "2026-11-30T08:00:00Z",
        participants: [{ userId: 7, fullName: "Mobile API User", role: "TENANT" }, { userId: 9, fullName: "Trần Thu Hà", role: "TENANT" }],
        lastMessage: { id: 903, senderId: 9, type: "TEXT", content: "Mình muốn trao đổi về việc ở ghép.", sentAt: "2026-11-30T08:00:00Z" },
    };
    const fixtureMessages = [
        {
            id: 901,
            senderId: 8,
            type: "TEXT",
            content: "Bạn đến xem phòng lúc 18:30 nhé.",
            sentAt: "2026-11-30T09:20:00+07:00",
        },
    ];
    const fixtureMatch = {
        profile: {
            id: 26,
            tenantId: 8,
            displayName: "Phạm Gia Hân",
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
        feedbackRevision: "fixture-revision-26",
    };
    const roommateInvitations = [
        { id: 1701, senderId: 8, receiverId: 7, status: "PENDING", message: "Lời mời nhận thử nghiệm" },
        { id: 1702, senderId: 7, receiverId: 9, status: "PENDING", message: "Lời mời gửi thử nghiệm" },
        { id: 1703, senderId: 7, receiverId: 10, status: "CANCELLED", message: "Lời mời đã rút thử nghiệm" },
    ];
    const roommateMatches = [
        fixtureMatch,
        ...["Nguyễn Ngọc Mai", "Lê Minh Phương"].map((displayName, index) => ({
            ...fixtureMatch,
            profile: { ...fixtureMatch.profile, id: 27 + index, tenantId: 9 + index, displayName },
            feedbackRevision: `fixture-revision-${27 + index}`,
        })),
    ];
    const roommateVotes = new Map();
    let failNextRoommateFeedback = false;
    const roommateProfile = { id: 25, tenantId: 7, housingStatus: "NO_ACCOMMODATION", preferredLocation: "Cầu Giấy, Hà Nội", availableFrom: "2027-01-02", active: true, profileVersion: 1 };
    let roommateLifestyles = [
        { criterionId: 1, selfValue: "2", preferredValue: "4", isMandatory: false, importance: 0 },
        { criterionId: 2, selfValue: "3", preferredValue: "2", isMandatory: false, importance: 3 },
    ];
    const server = http.createServer(async (req, res) => {
        const url = new URL(req.url, "http://localhost"),
            target = path.resolve(root, "." + decodeURIComponent(url.pathname));
        if (url.pathname.startsWith("/api/v1")) {
            let text = "";
            for await (const chunk of req) text += chunk;
            const body = text ? JSON.parse(text) : {};
            fixtureCalls.push({
                path: url.pathname,
                method: req.method,
                query: Object.fromEntries(url.searchParams),
                body,
                authorization: req.headers.authorization,
                idempotencyKey: req.headers["idempotency-key"],
            });
            const respond = (data, status = 200) => {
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
            if (url.pathname === "/api/v1/posts") return respond([fixturePost]);
            if (
                url.pathname === "/api/v1/recommendations/rooms" &&
                url.searchParams.has("q")
            )
                return respond([fixturePost]);
            if (url.pathname === "/api/v1/posts/101")
                return respond(fixturePost);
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
            if (url.pathname === "/api/v1/me") return respond(currentUser);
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
            if (url.pathname === "/api/v1/houses")
                return respond([
                    {
                        id: 501,
                        name: "Nhà Hoa",
                        address: "Cầu Giấy, Hà Nội",
                        landlordId: 8,
                    },
                ]);
            if (url.pathname === "/api/v1/houses/501")
                return respond({
                    id: 501,
                    name: "Nhà Hoa",
                    address: "Cầu Giấy, Hà Nội",
                    landlordId: 8,
                });
            if (url.pathname === "/api/v1/houses/501/services")
                return respond([
                    {
                        id: 1201,
                        houseId: 501,
                        serviceId: 1,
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
            if (url.pathname === "/api/v1/conversations")
                return respond([fixtureConversation, fixtureRoommateConversation]);
            if (url.pathname === "/api/v1/me/notification-counts")
                return respond({ messagesUnread: fixtureRoommateConversation.unreadCount, notificationsUnread: 0 });
            if (url.pathname === "/api/v1/events") {
                res.writeHead(200, { "Content-Type": "text/event-stream" });
                return res.end("event: connected\ndata: {}\n\n");
            }
            if (url.pathname === "/api/v1/conversations/401/messages")
                return respond(fixtureMessages);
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
                    status: "PENDING",
                };
                viewingProposals.push(proposal);
                return respond(proposal);
            }
            if (url.pathname === "/api/v1/roommate-matches")
                return respond(roommateMatches.filter(({ profile }) =>
                    url.searchParams.get("reviewed") === "liked"
                        ? roommateVotes.get(profile.id) === true
                        : !roommateVotes.has(profile.id),
                ));
            const swipe = url.pathname.match(/^\/api\/v1\/roommate-matches\/(\d+)\/feedback$/);
            if (swipe && req.method === "PUT") {
                if (failNextRoommateFeedback) {
                    failNextRoommateFeedback = false;
                    return respond(null, 503);
                }
                roommateVotes.set(Number(swipe[1]), body.suitable);
                return respond({ recorded: true, ...(body.sendInvitation ? { invitationStatus: "SENT", invitationId: 1602 } : {}) });
            }
            if (url.pathname === "/api/v1/roommate-profiles/26")
                return respond(fixtureMatch.profile);
            if (url.pathname === "/api/v1/roommate-requests" && req.method === "GET") {
                const incoming = roommateInvitations.filter(invitation => invitation.receiverId === currentUser.id);
                const outgoing = roommateInvitations.filter(invitation => invitation.senderId === currentUser.id);
                return respond({
                    items: url.searchParams.get("direction") === "outgoing" ? outgoing : incoming,
                    counts: { incoming: incoming.length, outgoing: outgoing.length },
                });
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
                    { id: 2, code: "NOISE_LEVEL", name: "Mức độ tiếng ồn (1 yên tĩnh, 5 náo nhiệt)", valueType: "NUMBER", active: true },
                ]);
            if (url.pathname === "/api/v1/me/roommate-profile/lifestyles")
                return respond(roommateLifestyles);
            if (url.pathname === "/api/v1/viewings")
                return respond(
                    !url.searchParams.get("status") ||
                        url.searchParams.get("status") === fixtureViewing.status
                        ? [fixtureViewing]
                        : [],
                );
            if (url.pathname === "/api/v1/viewings/701")
                return respond(fixtureViewing);
            if (url.pathname === "/api/v1/contracts")
                return respond([fixtureContract]);
            if (url.pathname === "/api/v1/contracts/601")
                return respond(fixtureContract);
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
                return respond(fixtureConversation);
            if (url.pathname === "/api/v1/conversations/402")
                return respond(fixtureRoommateConversation);
            if (url.pathname === "/api/v1/conversations/402/messages")
                return respond({ items: [fixtureRoommateConversation.lastMessage], hasMore: false, nextCursor: null });
            if (url.pathname === "/api/v1/conversations/402/read-state" && req.method === "PUT") {
                assert.equal(String(body.lastReadMessageId), "903");
                fixtureRoommateConversation.unreadCount = 0;
                return respond({ conversationId: 402, unreadCount: 0 });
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
            `document.body.innerText.includes('Chưa kết nối máy chủ')`,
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
            await click(byLabel("Tài khoản", "tab"));
            await click(byLabel("Đăng nhập"));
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
            await input("Giá thuê tối đa (đ/tháng)", "3500000");
            await input("Mô tả nhu cầu", "Phòng yên tĩnh gần trường");
            await click(byLabel("Lưu và tìm phòng"));
            await waitFor(
                `document.body.innerText.includes('Đang tìm theo hồ sơ của bạn.') && document.body.innerText.includes('Mobile Backend Room')`,
            );
            assert.equal(roomSearchProfile.maxRent, "3500000");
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
            await click(byLabel("Tài khoản", "tab"));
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
            await click(byLabel("Tài khoản", "tab"));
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
            await waitFor(`document.body.innerText.includes('Lưu tin phòng')`);
            await waitFor(
                `Array.from(document.images).some(img=>img.src.endsWith('/api/v1/files/301/content')&&img.naturalWidth>0)`,
            );
            assert.equal(
                await evaluate(
                    `document.body.innerText.includes('Bỏ lưu tin')`,
                ),
                false,
            );
            await click(byLabel("Lưu tin phòng"));
            await waitFor(`document.body.innerText.includes('Bỏ lưu tin')`);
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
            await screenshot("post-detail-improved");
            await click(byLabel("Đề nghị lịch xem"));
            await waitFor(
                `document.body.innerText.includes("Phòng xem") && !!(${byLabel("Đề nghị xem phòng")})`,
            );
            assert.ok(
                await evaluate(
                    `document.body.innerText.includes("A203 · Mobile Backend Room")`,
                ),
            );
            assert.equal(await evaluate(`!!(${byLabel("Chọn Phòng")})`), false);
            await click(byLabel("Đề nghị xem phòng"));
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
                `document.body.innerText.includes("Phòng đã trao đổi") && !!(${byLabel("Rút đề nghị")}) && !!(${byLabel("Xem lịch hẹn")})`,
            );
            await click(byLabel("Đề nghị lịch xem"));
            await waitFor(`!!(${byLabel("Đề nghị xem phòng")})`);
            await click(byLabel("Đề nghị xem phòng"));
            await waitFor(
                `document.querySelector('textarea[aria-label="Nội dung tin nhắn"]') !== null`,
            );
            assert.equal(viewingProposals[1].roomId, "201");
            assert.equal(viewingProposals[1].conversationId, "401");
            assert.equal(
                fixtureCalls.filter(
                    (c) => c.path === "/api/v1/conversations/room-inquiries",
                ).length,
                2,
            );
            checks.push(
                "Post proposals use the post room, and chat proposals reuse the active conversation",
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
            const chatsTab = `(${byLabel("Tin nhắn, 1 chưa đọc", "tab")} || ${byLabel("Tin nhắn", "tab")})`;
            await click(chatsTab);
            await waitFor(
                `document.body.innerText.includes('Bạn đến xem phòng lúc 18:30 nhé.')&&document.body.innerText.includes('Phòng A203')`,
            );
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
            await waitFor(`(${byLabel("Xem Trần Thu Hà")})?.querySelector('[data-testid="conversation-unread"]')?.textContent === "1"`);
            await click(byLabel("Xem Trần Thu Hà"));
            await waitFor(`document.querySelector('[data-testid="conversation-header"]')?.innerText.includes('Trần Thu Hà')`);
            assert.ok(await evaluate(`document.querySelector('[data-testid="conversation-header"]').innerText.includes('Bạn ở ghép')`));
            await screenshot("conversation-header-roommate");
            await waitFor("document.body.innerText.includes('Mình muốn trao đổi về việc ở ghép.')");
            await click(`Array.from(document.querySelectorAll('a,button,[role="button"]')).find(el=>/back|quay lại/i.test(el.getAttribute('aria-label')||'')&&!el.closest('[aria-hidden="true"]')&&el.getClientRects().length)`);
            await waitFor(`Boolean(${byLabel("Xem Nguyễn Minh An")})`);
            await waitFor(`Boolean(${byLabel("Xem Trần Thu Hà")}) && !(${byLabel("Xem Trần Thu Hà")}).querySelector('[data-testid="conversation-unread"]')`);
            assert.ok(fixtureCalls.some(c => c.method === "PUT" && c.path === "/api/v1/conversations/402/read-state"));
            checks.push("Unread conversation badge disappears after the read-state API is confirmed");
            checks.push("Opening either chat type replaces the top-left Messages title with the peer name and role tag");
            fixtureMessages.push({
                id: 902,
                senderId: 8,
                type: "TEXT",
                content: "Hẹn gặp bạn tại phòng A203.",
                sentAt: "2026-11-30T09:25:00+07:00",
            });
            fixtureConversation.lastMessageId = 902;
            await click(byLabel("Tải lại"));
            await waitFor(
                `document.body.innerText.includes('Hẹn gặp bạn tại phòng A203.')`,
            );
            await input("Tìm cuộc trò chuyện", "không có cuộc trò chuyện này");
            await waitFor(
                `document.body.innerText.includes('Chưa có dữ liệu')`,
            );
            await input("Tìm cuộc trò chuyện", "");
            await waitFor(
                `document.body.innerText.includes('Hẹn gặp bạn tại phòng A203.')`,
            );
            await click(byLabel("Tiện ích", "tab"));
            await click(byLabel("Mở Tìm bạn ở ghép"));
            await waitFor(
                `document.body.innerText.includes('Vuốt phải để gửi lời mời ở ghép')`,
            );
            await click(byLabel("Đã hiểu"));
            await waitFor(
                `document.body.innerText.includes('Cầu Giấy, Hà Nội')`,
            );
            assert.equal(await evaluate(`!!(${byLabel("Không phù hợp")}) || !!(${byLabel("Gửi lời mời")})`), false);
            for (const phrase of [
                "2.000.000",
                "3.000.000",
                "05/12/2026",
                "Cùng khu vực mong muốn",
            ])
                assert.ok(
                    (await evaluate("document.body.innerText")).includes(
                        phrase,
                    ),
                    phrase,
                );
            await screenshot("roommate-list-redesign");
            assert.equal(await evaluate(`Boolean(${byLabel("Tiêu chí", "tab")}) || Boolean(${byLabel("Lời mời", "tab")})`), false);
            await click(byLabel("Lời mời đã nhận", "tab"));
            await waitFor(`document.body.innerText.includes("Lời mời nhận thử nghiệm")`);
            assert.equal(await evaluate(`document.body.innerText.includes("Lời mời gửi thử nghiệm")`), false);
            assert.equal(await evaluate(`(${byLabel("Lời mời đã nhận", "tab")}).getAttribute("aria-selected")`), "true");
            assert.ok(await evaluate(`Boolean(${byLabel("Phản hồi lời mời")})`));
            assert.equal(await evaluate(`Boolean(${byLabel("Rút lời mời")})`), false);
            await screenshot("roommate-incoming-invitations");
            await click(byLabel("Lời mời đã gửi", "tab"));
            await waitFor(`document.body.innerText.includes("Lời mời gửi thử nghiệm") && document.body.innerText.includes("Lời mời đã rút thử nghiệm")`);
            assert.equal(await evaluate(`document.body.innerText.includes("Lời mời nhận thử nghiệm")`), false);
            assert.equal(await evaluate(`(${byLabel("Lời mời đã nhận", "tab")}).getAttribute("aria-selected")`), "false");
            assert.equal(await evaluate(`(${byLabel("Lời mời đã gửi", "tab")}).getAttribute("aria-selected")`), "true");
            assert.ok(await evaluate(`Boolean(${byLabel("Rút lời mời")})`));
            assert.equal(await evaluate(`Boolean(${byLabel("Phản hồi lời mời")})`), false);
            await screenshot("roommate-outgoing-invitations");
            for (const direction of ["incoming", "outgoing"])
                assert.ok(fixtureCalls.some(call => call.path === "/api/v1/roommate-requests" && call.query.direction === direction && call.authorization === "Bearer mobile-test-token"));
            checks.push("Roommates split received and sent invitations, request the correct direction, retain closed invitations, and show actor-specific actions without a criteria tab");
            await click(byLabel("Hồ sơ", "tab"));
            await waitFor(`!!(${byLabel("Sửa hồ sơ ở ghép")})`);
            await click(byLabel("Sửa hồ sơ ở ghép"));
            await waitFor(`!!(${byLabel("Rất gọn gàng")}) && !!(${byLabel("Rất yên tĩnh")})`);
            assert.equal(await evaluate(`!!(${byLabel("1")}) || !!(${byLabel("5")})`), false);
            const habitChoice = (field, label) => `[...document.querySelectorAll('[aria-label="' + ${JSON.stringify(field)} + '"] [role="button"]')].find(el => el.getAttribute("aria-label") === ${JSON.stringify(label)})`;
            await click(habitChoice("Bản thân", "Rất gọn gàng"));
            await click(habitChoice("Mong muốn ở bạn ghép", "Rất yên tĩnh"));
            await click(byLabel("Khá quan trọng"));
            await click(byLabel("Lưu hồ sơ"));
            await waitFor(`document.body.innerText.includes("Phạm Gia Hân") && !(${byLabel("Lưu hồ sơ")})`);
            const profileChange = fixtureCalls.find((c) => c.path === "/api/v1/me/roommate-profile" && c.method === "PUT");
            assert.deepEqual(profileChange.body.criteria, [
                { criterionId: "1", selfValue: 5, preferredValue: 4, isMandatory: false, importance: 0 },
                { criterionId: "2", selfValue: 3, preferredValue: 1, isMandatory: false, importance: 4 },
            ]);
            checks.push("Lifestyle levels use Vietnamese labels and save numeric values, including existing zero weights");
            await page("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 1 });
            const frontCard = `document.querySelector('[data-testid="roommate-swipe-card"]')`;
            const frontHas = name => `(${frontCard})?.innerText.includes(${JSON.stringify(name)})`;
            const dragRoommate = async (name, direction, short = false) => {
                await waitFor(frontHas(name));
                const point = await evaluate(`(() => {
                    const heading = (${frontCard})?.querySelector('[role="heading"]');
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
            await dragRoommate("Phạm Gia Hân", 1, true);
            await endSwipe();
            await waitFor(centered);
            assert.equal(feedbackCount(), beforeShortDrag, "A short drag springs back without sending feedback");
            await dragRoommate("Phạm Gia Hân", -1);
            await waitFor(`Number(getComputedStyle(document.querySelector('[data-testid="roommate-swipe-skip"]')).opacity) > 0.5`);
            await screenshot("roommate-swipe-left");
            assert.ok(await rotation() < -0.02, "Left drag tilts the card counterclockwise");
            assert.ok(await evaluate(`Number(getComputedStyle(document.querySelector('[data-testid="roommate-swipe-skip"]')).opacity) > 0.5`));
            await endSwipe();
            await waitFor(frontHas("Nguyễn Ngọc Mai"));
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
            assert.deepEqual(fixtureCalls.find((c) => c.path.endsWith("/27/feedback")).body,
                { suitable: true, feedbackRevision: "fixture-revision-27", sendInvitation: true });
            failNextRoommateFeedback = true;
            await dragRoommate("Lê Minh Phương", 1);
            await endSwipe();
            await waitFor(`(${frontCard}) && ${centered} && !!document.querySelector('[role="alert"]')`);
            assert.ok(await evaluate(frontHas("Lê Minh Phương")), "Failed feedback restores the same profile");
            assert.equal(roommateVotes.has(28), false);
            await screenshot("roommate-swipe-error-restored");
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
            await screenshot("contract-list-redesign");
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
            checks.push(
                "Landlord home uses actual available-room counts and scoped payment shortcuts; services show rates, units and inline editing",
            );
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
            await waitFor(`!!(${byLabel("Duyệt hoặc từ chối")})`);
            await click(byLabel("Đã duyệt", "tab"));
            await waitFor(`!!(${byLabel("Ẩn tin đăng")})`);
            assert.equal(
                await evaluate(`!!(${byLabel("Duyệt hoặc từ chối")})`),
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
        await new Promise((resolve) => server.close(resolve));
    }
}
main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});

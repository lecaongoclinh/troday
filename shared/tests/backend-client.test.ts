import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { URL } from 'node:url';
import {
    ApiClient,
    ApiError,
    normalizeBaseUrl,
    buildPath,
    parseBackendJson,
    vietnamDateTime,
    safeHttpUrl,
} from "../api/client.ts";
import { residentsCsv } from "../api/csv.ts";
import { attendanceWarning } from "../api/viewing.ts";
import { roomSearchDraft, roomSearchProfileBody } from "../api/room-search-profile.ts";
import type { Endpoint } from "../api/types.ts";
const catalog = JSON.parse(
    readFileSync(new URL("../api/contract.json", import.meta.url), "utf8"),
);
const e = (id: number) => catalog.endpoints.find((entry: { id: string }) => entry.id === `API-${String(id).padStart(3, "0")}`) as Endpoint;
const success = (data: unknown) => ({
    success: true,
    api: "/api/v1",
    method: "GET",
    data,
    timestamp: "2026-11-12T12:00:00Z",
});
const client = (
    handler: (url: string, init: RequestInit) => Response | Promise<Response>,
) =>
    new ApiClient("http://localhost:8081/api/v1", {
        fetch: ((url: unknown, init?: RequestInit) =>
            handler(String(url), init || {})) as typeof fetch,
    });

test("a saved room profile can be read, written and applied by the Mobile transport", async () => {
    const requests: { url: string; init: RequestInit }[] = [];
    const api = client((url, init) => {
        requests.push({ url, init });
        return Response.json(success(url.includes("recommendations") ? [] : null));
    });
    await assert.rejects(api.request(e(180), { query: { useProfile: true } }), (error) => error instanceof ApiError && error.code === "LOGIN_REQUIRED");
    assert.equal(requests.length, 0);
    api.token = "test-tenant";
    assert.equal((await api.request(e(182))).data, null);
    const body = roomSearchProfileBody(roomSearchDraft({ minArea: "20,5", maxRent: "3500000", amenities: "Wifi, Chỗ để xe, Wifi" }));
    await api.request(e(183), { body });
    await api.request(e(180), { query: { useProfile: true } });
    await api.request(e(180), { query: { q: "Phòng gần trường" } });
    await api.request(e(184));
    await api.request(e(185), { body: { q: "Phòng gần trường", maxRent: "3500000" } });
    await api.request(e(180), { query: { useSavedSearch: true } });
    assert.equal(JSON.parse(String(requests[1].init.body)).minArea, "20.5");
    assert.deepEqual(body.amenities, ["Wifi", "Chỗ để xe"]);
    assert.equal(new Headers(requests[2].init.headers).get("Authorization"), "Bearer test-tenant");
    assert.match(requests[2].url, /useProfile=true/);
    assert.equal(new Headers(requests[3].init.headers).has("Authorization"), false);
    assert.match(requests[6].url, /useSavedSearch=true/);
    assert.equal(new Headers(requests[6].init.headers).get("Authorization"), "Bearer test-tenant");
});

test("default browser transport retains the global fetch receiver", async () => {
    const original = globalThis.fetch;
    try {
        globalThis.fetch = function (this: unknown) {
            assert.equal(this, globalThis);
            return Promise.resolve(
                Response.json({
                    success: true,
                    data: [],
                    timestamp: "2026-11-12T00:00:00Z",
                }),
            );
        } as typeof fetch;
        const api = new ApiClient("http://localhost/api/v1");
        assert.deepEqual((await api.request(e(57))).data, []);
    } finally {
        globalThis.fetch = original;
    }
});

test("free ngrok API requests skip the warning without sending browser cookies", async () => {
    for (const host of ["demo.ngrok-free.dev", "demo.ngrok-free.app", "demo.ngrok.io", "localhost", "api.example.com", "demo.ngrok-free.dev.example.com"]) {
        const isNgrok = ["demo.ngrok-free.dev", "demo.ngrok-free.app", "demo.ngrok.io"].includes(host);
        const api = new ApiClient(`https://${host}/api/v1`, {
            fetch: (async (_url, init) => {
                const skip = new Headers(init?.headers).get("ngrok-skip-browser-warning");
                assert.equal(skip, isNgrok ? "1" : null);
                assert.equal(init?.credentials, "omit");
                if (isNgrok && !skip) return new Response("ERR_NGROK_6024", { headers: { "Content-Type": "text/html" } });
                return Response.json(success([]));
            }) as typeof fetch,
        });
        assert.deepEqual((await api.request(e(57))).data, []);
    }
});
test("unconfigured and protected requests never reach transport", async () => {
    let calls = 0;
    const api = client(() => {
        calls++;
        return Response.json({});
    });
    await assert.rejects(
        api.request(e(3)),
        (err: ApiError) => err.code === "LOGIN_REQUIRED",
    );
    api.baseUrl = "";
    await assert.rejects(
        api.request(e(57)),
        (err: ApiError) => err.code === "NOT_CONFIGURED",
    );
    assert.equal(calls, 0);
});
test("base URLs reject credentials, query, fragments and non-HTTP protocols", () => {
    assert.equal(
        normalizeBaseUrl(" http://localhost:8081/api/v1/ "),
        "http://localhost:8081/api/v1",
    );
    for (const url of [
        "javascript:alert(1)",
        "https://user:pass@example.com",
        "http://localhost?token=x",
        "http://localhost/#x",
    ])
        assert.throws(() => normalizeBaseUrl(url));
});
test("resource IDs remain strings and cannot inject a path", () => {
    assert.equal(
        buildPath(e(58), { postId: "9007199254740993" }),
        "/posts/9007199254740993",
    );
    for (const postId of ["0", "-1", "x", "1/../../me"])
        assert.throws(() => buildPath(e(58), { postId }));
});
test("BE success envelope is accepted and numeric IDs/amounts are adapted for both frontends", async () => {
    const api = client(() =>
        Response.json(
            success({
                id: 1,
                roomId: 2,
                capacity: 3,
                total: 123.45,
                items: [{ id: 4, unitPrice: 123.45 }],
            }),
        ),
    );
    const r = await api.request<any>(e(58), { params: { postId: "1" } });
    assert.equal(r.data.id, "1");
    assert.equal(r.data.roomId, "2");
    assert.equal(r.data.capacity, 3);
    assert.equal(r.data.total, "123.45");
    assert.equal(r.data.items[0].id, "4");
    assert.equal(r.meta.timestamp, "2026-11-12T12:00:00Z");
});
test("BIGINT lexemes are preserved before parsing, including nested resource IDs", async () => {
    const raw =
        '{"success":true,"timestamp":"2026-11-12T00:00:00Z","data":{"id":9223372036854775807,"content":"keep 9223372036854775807 in text","members":[{"tenantId":9007199254740993}]}}';
    const api = client(() => new Response(raw));
    const result = await api.request<any>(e(58), { params: { postId: "1" } });
    assert.equal(result.data.id, "9223372036854775807");
    assert.equal(result.data.members[0].tenantId, "9007199254740993");
    assert.equal(result.data.content, "keep 9223372036854775807 in text");
    assert.throws(() => parseBackendJson("{invalid json}"));
});
test("page parameters reach BE; complete legacy arrays still paginate locally", async () => {
    let url = "";
    const api = client((u) => {
        url = u;
        return Response.json(
            success(Array.from({ length: 5 }, (_, i) => ({ id: i + 1 }))),
        );
    });
    const result = await api.request<any[]>(e(57), {
        query: { q: "Cầu Giấy & nắng", page: 2, pageSize: 2 },
    });
    assert.deepEqual(
        result.data.map((x) => x.id),
        ["3", "4"],
    );
    assert.deepEqual(result.meta.pagination, {
        page: 2,
        pageSize: 2,
        total: 5,
        totalPages: 3,
    });
    const query = new URL(url).searchParams;
    assert.equal(query.get("q"), "Cầu Giấy & nắng");
    assert.equal(query.get("page"), "2");
    assert.equal(query.get("pageSize"), "2");
    const all = await api.request<any[]>(e(57), { all: true });
    assert.equal(all.data.length, 5);
    await assert.rejects(
        api.request(e(57), { query: { actorId: "1" } }),
        (err: ApiError) => err.code === "INVALID_QUERY",
    );
});
test("wrapped invitation list keeps counts while paginating items", async () => {
    const api = client(() =>
        Response.json(
            success({
                items: [{ id: 1 }, { id: 2 }],
                counts: { incoming: 2, outgoing: 0 },
            }),
        ),
    );
    api.token = "opaque";
    const r = await api.request<any>(e(71), {
        query: { page: 2, pageSize: 1 },
    });
    assert.deepEqual(r.data, {
        items: [{ id: "2" }],
        counts: { incoming: 2, outgoing: 0 },
    });
});
test("Bearer is scoped to private routes; absent optional headers are not invented", async () => {
    const calls: RequestInit[] = [];
    const api = client((_, init) => {
        calls.push(init);
        return Response.json(success({ id: 1 }));
    });
    api.token = "opaque";
    await api.request(e(32), {
        params: { houseId: "1" },
        body: { name: "Nhà" },
    });
    await api.request(e(58), { params: { postId: "1" } });
    assert.equal(
        (calls[0].headers as Record<string, string>).Authorization,
        "Bearer opaque",
    );
    assert.equal(
        (calls[0].headers as Record<string, string>)["If-Match"],
        undefined,
    );
    assert.equal(
        (calls[0].headers as Record<string, string>)["Idempotency-Key"],
        undefined,
    );
    assert.equal(
        (calls[1].headers as Record<string, string>).Authorization,
        undefined,
    );
    assert.equal(calls[0].credentials, "omit");
});

test("revised BE pagination is forwarded and never sliced a second time", async () => {
    let requested = "";
    const api = client(url => {
        requested = url;
        return Response.json({
            ...success({ items: [{ id: "3" }, { id: "4" }], page: 2, pageSize: 2, totalItems: 5 }),
            meta: { requestId: "paged", timestamp: "2026-11-19T00:00:00Z",
                pagination: { page: 2, pageSize: 2, total: 5, totalPages: 3 } },
            error: null,
        });
    });
    const result = await api.request<any[]>(e(57), { query: { page: 2, pageSize: 2 } });
    assert.deepEqual(result.data.map(row => row.id), ["3", "4"]);
    assert.equal(result.meta.pagination?.total, 5);
    assert.equal(result.meta.requestId, "paged");
    assert.equal(new URL(requested).searchParams.get("page"), "2");
});

test("all=true follows server pages for reference selectors", async () => {
    const pages: number[] = [];
    const api = client(url => {
        const q = new URL(url).searchParams;
        const page = Number(q.get("page")), size = Number(q.get("pageSize"));
        pages.push(page);
        return Response.json({
            ...success({ items: Array.from({ length: page === 1 ? 100 : 1 }, (_, i) => ({ id: String((page - 1) * size + i + 1) })) }),
            meta: { requestId: "all", timestamp: "2026-11-19T00:00:00Z",
                pagination: { page, pageSize: size, total: 101, totalPages: 2 } },
            error: null,
        });
    });
    const result = await api.request<any[]>(e(57), { all: true });
    assert.equal(result.data.length, 101);
    assert.equal(result.data[100].id, "101");
    assert.deepEqual(pages, [1, 2]);
});

test("write protection headers and returned ETag survive the shared adapter", async () => {
    let sent: Record<string, string> = {};
    const api = client((_, init) => {
        sent = init.headers as Record<string, string>;
        return Response.json(success({ id: "1" }), { headers: { ETag: '"2"' } });
    });
    api.token = "opaque";
    const result = await api.request(e(32), {
        params: { houseId: "1" }, body: { name: "Updated" },
        etag: '"1"', idempotencyKey: "a2cd24f0-825b-4783-8495-108540530c11",
    });
    assert.equal(sent["If-Match"], '"1"');
    assert.equal(sent["Idempotency-Key"], "a2cd24f0-825b-4783-8495-108540530c11");
    assert.equal(result.etag, '"2"');
});
test("refresh uses BE header contract once and drops the consumed refresh token", async () => {
    let headers: Record<string, string> = {};
    const api = client((_, init) => {
        headers = init.headers as Record<string, string>;
        return Response.json(
            success({
                accessToken: "next",
                expiresAt: "2026-12-01T10:00:00",
                user: {
                    id: 1,
                    fullName: "Lan",
                    roles: ["TENANT"],
                    status: "ACTIVE",
                },
            }),
        );
    });
    api.refreshToken = "one-use-refresh";
    const result = await api.request<any>(e(18));
    assert.equal(headers["Refresh-Token"], "one-use-refresh");
    assert.equal(headers.Authorization, undefined);
    assert.equal(api.token, "next");
    assert.equal(api.refreshToken, undefined);
    assert.equal(result.data.user.id, "1");
    await assert.rejects(
        api.request(e(18)),
        (err: ApiError) => err.code === "LOGIN_REQUIRED",
    );
});
test("login 401 reports invalid credentials without leaking backend details or clearing a private session", async () => {
    const api = client(() => Response.json({ success: false, error: { message: "Tài khoản không tồn tại" } },
        { status: 401, headers: { "X-Request-Id": "login-failure" } }));
    let cleared = 0;
    api.onUnauthorized = () => cleared++;
    await assert.rejects(api.request(e(2), { body: { identifier: "demo@example.test", password: "wrong" } }),
        (err: ApiError) => err.message === "Email/số điện thoại hoặc mật khẩu không đúng. Vui lòng kiểm tra lại."
            && err.requestId === "login-failure" && err.status === 401 && !err.ambiguous);
    assert.equal(cleared, 0);
});

test("relative image and signed download URLs resolve against the configured backend origin", () => {
    const base = "http://192.168.1.20:8081/api/v1";
    assert.equal(safeHttpUrl("/api/v1/files/1/content", base), "http://192.168.1.20:8081/api/v1/files/1/content");
    assert.equal(safeHttpUrl("/api/v1/files/1/content?expires=123&token=signed", base),
        "http://192.168.1.20:8081/api/v1/files/1/content?expires=123&token=signed");
    for (const value of ["javascript:bad", "//another-host.test/image", "http://user:pass@example.test/image"])
        assert.equal(safeHttpUrl(value, base), undefined);
});

test("401 clears private session and never retries a mutation automatically", async () => {
    let cleared = 0,
        calls = 0;
    const api = client(() => {
        calls++;
        return Response.json(
            { status: 401, error: "Unauthorized" },
            { status: 401 },
        );
    });
    api.token = "expired";
    api.refreshToken = "refresh";
    api.onUnauthorized = () => cleared++;
    await assert.rejects(
        api.request(e(30), { body: { name: "Nhà" } }),
        (err: ApiError) => err.status === 401,
    );
    assert.equal(api.token, undefined);
    assert.equal(api.refreshToken, undefined);
    assert.equal(cleared, 1);
    assert.equal(calls, 1);
});
test("Spring Boot error bodies do not leak SQL or exception details into the UI", async () => {
    const api = client(() =>
        Response.json(
            {
                status: 500,
                error: "Internal Server Error",
                message: "SQLSTATE password private",
            },
            { status: 500 },
        ),
    );
    api.token = "opaque";
    await assert.rejects(
        api.request(e(30), { body: {} }),
        (err: ApiError) =>
            err.status === 500 &&
            err.ambiguous &&
            !err.message.includes("SQLSTATE") &&
            !err.message.includes("password"),
    );
});
test("draft envelopes and non-JSON success are rejected", async () => {
    const api = client(() =>
        Response.json({
            data: { id: "1" },
            meta: { timestamp: "x", requestId: "x" },
            error: null,
        }),
    );
    await assert.rejects(
        api.request(e(58), { params: { postId: "1" } }),
        (err: ApiError) => err.code === "CONTRACT_MISMATCH",
    );
    const broken = client(() => new Response("<html>proxy error</html>"));
    await assert.rejects(
        broken.request(e(58), { params: { postId: "1" } }),
        (err: ApiError) => err.code === "INVALID_RESPONSE",
    );
});
test("incomplete BE operations are guarded before network or file side effects", async () => {
    let calls = 0;
    const api = client(() => {
        calls++;
        return Response.json(success({}));
    });
    api.token = "opaque";
    for (const n of [90])
        await assert.rejects(
            api.request(e(n)),
            (err: ApiError) => err.code === "UNAVAILABLE",
        );
    assert.equal(calls, 0);
});
test("invoice PATCH without items cannot trigger BE destructive replaceItems behavior", async () => {
    let calls = 0;
    const api = client(() => {
        calls++;
        return Response.json(success({ id: 1 }));
    });
    api.token = "opaque";
    await assert.rejects(
        api.request(e(148), {
            params: { invoiceId: "1" },
            body: { dueDate: "2026-12-01" },
        }),
        (err: ApiError) => err.code === "INVOICE_ITEMS_REQUIRED",
    );
    assert.equal(calls, 0);
});
test("attendance is available from the exact start of the viewing in Vietnam", () => {
    const start = Date.parse("2026-12-25T03:00:00Z");
    for (const value of ["2026-12-25T10:00:00", "2026-12-25T10:00:00+07:00", "2026-12-25T03:00:00Z"]) {
        const viewing = { startsAt: value, endsAt: "2026-12-25T11:00:00" };
        const end = start + 3600000;
        for (const action of ["ATTENDED", "NO_SHOW"] as const) {
            assert.equal(attendanceWarning(action, viewing, start - 1)?.message, "Chưa đến lịch hẹn xem phòng.");
        }
        assert.equal(attendanceWarning("ATTENDED", viewing, start), undefined);
        assert.equal(attendanceWarning("NO_SHOW", viewing, start)?.message, "Lịch hẹn xem phòng chưa kết thúc.");
        assert.equal(attendanceWarning("NO_SHOW", viewing, end - 1)?.message, "Lịch hẹn xem phòng chưa kết thúc.");
        assert.equal(attendanceWarning("NO_SHOW", viewing, end), undefined);
        assert.equal(attendanceWarning("ATTENDED", viewing, end), undefined);
    }
    assert.equal(attendanceWarning("ATTENDED", {}, start), undefined);
});
test("only viewing time conflicts are translated to attendance warnings", async () => {
    for (const [outcome, detail, expected] of [
        ["ATTENDED", "Attendance cannot precede the appointment", "Chưa đến lịch hẹn xem phòng."],
        ["NO_SHOW", "No-show can only be recorded after the appointment ends", "Lịch hẹn xem phòng chưa kết thúc."],
        ["NO_SHOW", "Only the owner may record viewing attendance", "Dữ liệu hoặc trạng thái đã thay đổi. Hãy tải lại trước khi tiếp tục."],
    ]) {
        const api = client(() => Response.json({ success: false, detail }, { status: 409 }));
        api.token = "opaque";
        await assert.rejects(
            api.request(e(98), { params: { viewingId: "701" }, body: { outcome }, idempotencyKey: "attendance-test" }),
            (err: ApiError) => err.status === 409 && err.message === expected,
        );
    }
});
test("appointment offset is converted to Vietnam wall time without changing the instant", async () => {
    let body: any;
    const api = client((_, init) => {
        body = JSON.parse(String(init.body));
        return Response.json(
            success({ id: 1, startsAt: "2099-12-01T09:00:00" }),
        );
    });
    api.token = "opaque";
    const result = await api.request<any>(e(92), {
        body: {
            roomId: "1",
            conversationId: "1",
            startsAt: "2099-12-01T02:00:00Z",
            durationMinutes: 60,
            clientRequestKey: "stable-key",
        },
    });
    assert.equal(body.startsAt, "2099-12-01T09:00:00+07:00");
    assert.equal(body.clientRequestKey, "stable-key");
    assert.equal(result.data.startsAt, "2099-12-01T09:00:00+07:00");
    assert.equal(
        Date.parse(vietnamDateTime("2099-12-01T09:00:00-05:00")),
        Date.parse("2099-12-01T09:00:00-05:00"),
    );
});
test("network failures are ambiguous for writes and no duplicate request is sent", async () => {
    let calls = 0;
    const api = client(() => {
        calls++;
        throw new TypeError("offline");
    });
    api.token = "opaque";
    await assert.rejects(
        api.request(e(30), { body: {} }),
        (err: ApiError) => err.code === "NETWORK_ERROR" && err.ambiguous,
    );
    assert.equal(calls, 1);
});
test("timeout aborts transport; cancellation remains distinguishable", async () => {
    const api = new ApiClient("http://localhost/api/v1", {
        timeout: 5,
        fetch: ((_: unknown, init: RequestInit) =>
            new Promise((_, reject) =>
                init.signal?.addEventListener("abort", () =>
                    reject(new Error("aborted")),
                ),
            )) as typeof fetch,
    });
    await assert.rejects(
        api.request(e(57)),
        (err: ApiError) => err.code === "TIMEOUT",
    );
});
test("CSV is generated from actual BE JSON, escapes quotes and prevents spreadsheet formulas", () => {
    const content = residentsCsv([
        {
            id: "1",
            fullName: '=HYPERLINK("x")',
            contractId: "2",
            roomId: "3",
            status: "ACTIVE",
        },
    ]);
    assert.ok(content.startsWith("\uFEFF"));
    assert.ok(content.includes('"\'=HYPERLINK(""x"")"'));
    assert.throws(() => residentsCsv({}));
});

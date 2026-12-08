import React, {
    createContext,
    useContext,
    useMemo,
    useState,
    useCallback,
    useEffect,
    useRef,
} from "react";
import { AppState, Platform } from "react-native";
import { fetch as streamFetch } from "expo/fetch";
import { emptyChatBadge, subscribeChatEvents, updateChatBadge, visibleChatBadge } from "../../../shared/api/chat-events.ts";
import { ApiClient, ApiError } from "../api/client";
import { endpoint } from "../api/catalog";
import { isRecord } from "../api/types";
import type { Role, SessionUser, RecordValue } from "../api/types";

interface AppContextValue {
    client: ApiClient;
    user: SessionUser | null;
    role: Role | "guest";
    roles: Role[];
    baseUrl: string;
    revision: number;
    chatRevision: number;
    chatUnread: number;
    dismissChatBadge: () => void;
    refreshChatBadge: () => void;
    readChatThrough: Record<string, string>;
    confirmChatRead: (conversationId: string, messageId: string) => void;
    setBaseUrl: (url: string) => void;
    selectRole: (role: Role) => void;
    login: (body: RecordValue, key: string) => Promise<void>;
    logout: () => Promise<void>;
    invalidate: () => void;
    refreshUser: () => Promise<void>;
    notice: string;
    notify: (text: string) => void;
    dismiss: () => void;
    uploadedFiles: { id: string; name: string; purpose: string }[];
    rememberFile: (file: { id: string; name: string; purpose: string }) => void;
}
const Context = createContext<AppContextValue | null>(null);
export function AppProvider({ children }: { children: React.ReactNode }) {
    const [baseUrl, setUrl] = useState(() => {
        const configured = process.env.EXPO_PUBLIC_API_BASE_URL ?? "";
        if (Platform.OS === "web" && configured === "/api/v1" && typeof window !== "undefined")
            return new URL(configured, window.location.origin).toString();
        return configured;
    });
    const [user, setUser] = useState<SessionUser | null>(null),
        [role, setRole] = useState<Role | "guest">("guest");
    const [token, setToken] = useState<string>(),
        [refreshToken, setRefreshToken] = useState<string>(),
        [revision, setRevision] = useState(0),
        [notice, setNotice] = useState("");
    const [foreground, setForeground] = useState(AppState.currentState);
    const [chatBadge, setChatBadge] = useState(emptyChatBadge);
    const [chatRevision, setChatRevision] = useState(0);
    const [readChatThrough, setReadChatThrough] = useState<Record<string, string>>({});
    const lastUnreadCount = useRef<number | null>(null);
    const countsRefresh = useRef<(() => void) | null>(null);
    const refreshChatBadge = useCallback(() => countsRefresh.current?.(), []);
    const invalidate = useCallback(() => setRevision(n => n + 1), []);
    const confirmChatRead = useCallback((conversationId: string, messageId: string) => {
        setReadChatThrough(previous => ({ ...previous, [conversationId]: messageId }));
    }, []);
    useEffect(() => {
        const listener = AppState.addEventListener("change", setForeground);
        return () => listener.remove();
    }, []);
    const noticeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
        undefined,
    );
    const notify = useCallback((text: string) => {
        clearTimeout(noticeTimer.current);
        setNotice(text);
        if (text) noticeTimer.current = setTimeout(() => setNotice(""), 2500);
    }, []);
    const [uploadedFiles, setUploadedFiles] = useState<
        { id: string; name: string; purpose: string }[]
    >([]);
    useEffect(() => () => clearTimeout(noticeTimer.current), []);
    const clear = useCallback(() => {
        setToken(undefined);
        setRefreshToken(undefined);
        setUser(null);
        setRole("guest");
        setChatBadge(emptyChatBadge);
        lastUnreadCount.current = null;
        setReadChatThrough({});
        setUploadedFiles([]);
        setRevision((n) => n + 1);
    }, []);
    const client = useMemo(() => {
        const api = new ApiClient(baseUrl);
        api.token = token;
        api.refreshToken = refreshToken;
        api.onSession = (data) => {
            if (typeof data.accessToken === "string")
                setToken(data.accessToken);
            setRefreshToken(
                typeof data.refreshToken === "string"
                    ? data.refreshToken
                    : undefined,
            );
            if (isRecord(data.user))
                setUser(data.user as unknown as SessionUser);
        };
        api.onUnauthorized = () => {
            clear();
            notify("Phiên đã hết hạn. Vui lòng đăng nhập lại.");
        };
        return api;
    }, [baseUrl, token, refreshToken, clear]);
    useEffect(() => {
        if (!user?.id || !client.token || !client.baseUrl || (foreground !== "active" && foreground !== null)) return;
        const controller = new AbortController();
        let refresh: ReturnType<typeof setTimeout> | undefined;
        let pending = false;
        let queued = false;
        const fetchCounts = async () => {
            if (controller.signal.aborted) return;
            if (pending) { queued = true; return; }
            pending = true;
            try {
                const result = await client.request(endpoint(87), { signal: controller.signal });
                const unread = Number(isRecord(result.data) ? result.data.messagesUnread : undefined);
                if (!controller.signal.aborted && Number.isSafeInteger(unread) && unread >= 0) {
                    const previousUnread = lastUnreadCount.current;
                    lastUnreadCount.current = unread;
                    setChatBadge(previous => updateChatBadge(previous, unread));
                    if (previousUnread !== null && previousUnread !== unread)
                        setChatRevision(value => value + 1);
                }
            } catch {
                // The stream or the next periodic read will retry.
            } finally {
                pending = false;
                if (queued) { queued = false; void fetchCounts(); }
            }
        };
        const token = client.token;
        const hostname = new URL(client.baseUrl).hostname;
        const disconnect = subscribeChatEvents(
            signal => streamFetch(`${client.baseUrl}/events`, {
                headers: {
                    Accept: "text/event-stream",
                    Authorization: `Bearer ${token}`,
                    ...([".ngrok-free.dev", ".ngrok-free.app", ".ngrok.io"].some(suffix => hostname.endsWith(suffix))
                        ? { "ngrok-skip-browser-warning": "1" }
                        : {}),
                },
                signal,
            }),
            event => {
                if ((event !== "connected" && event !== "message") || refresh !== undefined) return;
                refresh = setTimeout(() => {
                    refresh = undefined;
                    void fetchCounts();
                    setChatRevision(value => value + 1);
                }, 100);
            },
        );
        countsRefresh.current = fetchCounts;
        void fetchCounts();
        const fallback = setInterval(fetchCounts, 5000);
        return () => {
            countsRefresh.current = null;
            controller.abort();
            disconnect();
            clearTimeout(refresh);
            clearInterval(fallback);
        };
    }, [client, user?.id, foreground]);
    const roles: Role[] = (user?.roles ?? [])
        .map((r) => r.toLowerCase())
        .filter((r): r is Role => ["tenant", "landlord", "admin"].includes(r));
    async function login(body: RecordValue, key: string) {
        const result = await client.request(endpoint(2), {
            body,
            idempotencyKey: key,
        });
        if (
            !isRecord(result.data) ||
            typeof result.data.accessToken !== "string" ||
            !isRecord(result.data.user) ||
            typeof result.data.user.id !== "string" ||
            typeof result.data.user.fullName !== "string" ||
            !Array.isArray(result.data.user.roles) ||
            !result.data.user.roles.every((r) => typeof r === "string") ||
            result.data.user.status !== "ACTIVE"
        )
            throw new ApiError(
                "Phản hồi đăng nhập chưa đủ thông tin tài khoản và vai trò. Backend cần hoàn thiện hợp đồng Session.",
                { code: "CONTRACT_MISMATCH" },
            );
        const next = result.data.user as unknown as SessionUser;
        const first = next.roles
            .map((r) => r.toLowerCase())
            .find((r) => ["tenant", "landlord", "admin"].includes(r)) as
            | Role
            | undefined;
        if (!first)
            throw new ApiError("Tài khoản chưa có vai trò được hỗ trợ.", {
                code: "FORBIDDEN",
            });
        setToken(result.data.accessToken);
        setRefreshToken(
            typeof result.data.refreshToken === "string"
                ? result.data.refreshToken
                : undefined,
        );
        setChatBadge(emptyChatBadge);
        lastUnreadCount.current = null;
        setReadChatThrough({});
        setUser(next);
        setRole(first);
        setRevision((n) => n + 1);
    }
    async function logout() {
        try {
            if (client.token && client.baseUrl)
                await client.request(endpoint(19), {
                    idempotencyKey: cryptoKey(),
                });
        } finally {
            clear();
        }
    }
    // Native UUID implementation is supplied by expo-crypto; never use Math.random for command keys.
    const value: AppContextValue = {
        client,
        user,
        role,
        roles,
        baseUrl,
        revision,
        chatRevision,
        chatUnread: visibleChatBadge(chatBadge),
        dismissChatBadge: () => setChatBadge(previous => ({ ...previous, dismissed: previous.unread })),
        refreshChatBadge,
        readChatThrough,
        confirmChatRead,
        setBaseUrl: (url) => {
            const next = new ApiClient(url);
            setUrl(next.baseUrl);
            clear();
        },
        selectRole: (next) => {
            if (roles.includes(next)) {
                setRole(next);
                setRevision((n) => n + 1);
            }
        },
        login,
        logout,
        invalidate,
        refreshUser: async () => {
            const result = await client.request(endpoint(3));
            if (isRecord(result.data))
                setUser(result.data as unknown as SessionUser);
        },
        notice,
        notify,
        dismiss: () => notify(""),
        uploadedFiles,
        rememberFile: (file) =>
            setUploadedFiles((list) => [
                ...list.filter((f) => f.id !== file.id),
                file,
            ]),
    };
    return <Context.Provider value={value}>{children}</Context.Provider>;
}
import { randomUUID as cryptoKey } from "expo-crypto";
export function useApp() {
    const context = useContext(Context);
    if (!context) throw new Error("AppProvider missing");
    return context;
}

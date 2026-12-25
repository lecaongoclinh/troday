import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { endpoint } from "../api/catalog";
import { ApiError } from "../api/client";
import { isRecord, type RecordValue } from "../api/types";
import { useApp } from "../contexts/AppContext";
import { chatMessagePage, chatMessageQuery, mergeChatMessages, refreshChatPage, type ChatPage } from "../../../shared/api/chat.ts";

type History = ChatPage<RecordValue> & { error?: ApiError };
const emptyHistory: Record<string, History> = {};

export function useChatHistory(conversationIds: string[], refreshConversations: () => void) {
    const { client, user, role, revision, chat } = useApp();
    const ids = JSON.stringify([...conversationIds].sort());
    const scope = JSON.stringify([client.baseUrl, user?.id, role, ids]);
    const [state, setState] = useState({ scope: "", history: emptyHistory });
    const [reload, setReload] = useState(0);
    const olderRequest = useRef<AbortController | null>(null);
    const [loadingOlder, setLoadingOlder] = useState(false);
    const [olderError, setOlderError] = useState("");
    const history = state.scope === scope ? state.history : emptyHistory;
    const hasOlder = Object.values(history).some(page => page.before !== undefined);
    const append = useCallback((message: RecordValue) => {
        const id = String(message.conversationId);
        setState(previous => {
            if (previous.scope !== scope || !previous.history[id]) return previous;
            const page = previous.history[id];
            if (page.messages.some(row => row.id === message.id)) return previous;
            return { ...previous, history: { ...previous.history, [id]: {
                ...page, messages: mergeChatMessages(page.messages, [message]),
            } } };
        });
    }, [scope]);

    useEffect(() => {
        setLoadingOlder(false);
        setOlderError("");
        return () => {
            olderRequest.current?.abort();
            olderRequest.current = null;
        };
    }, [client, scope]);

    useEffect(() => {
        const activeIds: string[] = JSON.parse(ids);
        if (!activeIds.length) return;
        const controller = new AbortController();
        const pending = new Set<string>();
        const arriving = new Map<string, RecordValue[]>();

        function updatePage(id: string, update: (saved?: History) => History) {
            if (controller.signal.aborted) return;
            setState(previous => {
                const saved = previous.scope === scope ? previous.history : emptyHistory;
                return { scope, history: { ...saved, [id]: update(saved[id]) } };
            });
        }

        async function loadConversation(id: string) {
            if (pending.has(id)) return;
            pending.add(id);
            arriving.set(id, []);
            try {
                const result = await client.request(endpoint(79), {
                    params: { conversationId: id },
                    query: chatMessageQuery(),
                    all: true,
                    signal: controller.signal,
                });
                if (!Array.isArray(result.data)) throw new ApiError("Dữ liệu tin nhắn không đúng định dạng.");
                const page = chatMessagePage(result.data.filter(isRecord));
                const extra = arriving.get(id) ?? [];
                updatePage(id, saved => {
                    const loaded = refreshChatPage(saved, page);
                    return { ...loaded, messages: mergeChatMessages(loaded.messages, extra) };
                });
            } catch (caught) {
                const error = caught instanceof ApiError ? caught : new ApiError("Không tải được tin nhắn.");
                updatePage(id, saved => ({ ...saved, messages: saved?.messages ?? [], error }));
            } finally {
                pending.delete(id);
                arriving.delete(id);
            }
        }

        function load() {
            for (const id of activeIds) void loadConversation(id);
        }

        load();
        const off = chat.listen((type, data) => {
            if (type === "connected") load();
            const id = String(data.conversationId);
            if (type !== "message" || !activeIds.includes(id) || !data.id) return;
            arriving.get(id)?.push(data);
            append(data);
        });
        const timer = setInterval(() => {
            if (!chat.connected && (AppState.currentState === "active" || AppState.currentState === null)) {
                refreshConversations();
                load();
            }
        }, 15000);
        return () => {
            off();
            controller.abort();
            clearInterval(timer);
        };
    }, [client, scope, ids, revision, reload, refreshConversations, chat, append]);

    async function loadOlder(beforePrepend: () => void) {
        if (!hasOlder || olderRequest.current) return;
        const controller = new AbortController();
        olderRequest.current = controller;
        setLoadingOlder(true);
        setOlderError("");
        try {
            const pages = await Promise.all(Object.entries(history).filter(([, page]) => page.before).map(async ([id, page]) => {
                const result = await client.request(endpoint(79), {
                    params: { conversationId: id },
                    query: chatMessageQuery(page.before),
                    all: true,
                    signal: controller.signal,
                });
                if (!Array.isArray(result.data)) throw new ApiError("Dữ liệu tin nhắn không đúng định dạng.");
                return { id, cursor: page.before, page: chatMessagePage(result.data.filter(isRecord), page.before) };
            }));
            if (controller.signal.aborted) return;
            beforePrepend();
            setState(previous => {
                if (previous.scope !== scope) return previous;
                const updated = { ...previous.history };
                for (const { id, cursor, page } of pages) {
                    const current = updated[id];
                    if (current && current.before === cursor) {
                        updated[id] = { ...current, before: page.before, messages: mergeChatMessages(page.messages, current.messages) };
                    }
                }
                return { ...previous, history: updated };
            });
        } catch {
            if (!controller.signal.aborted) setOlderError("Chưa tải được tin nhắn cũ.");
        } finally {
            if (olderRequest.current === controller) {
                olderRequest.current = null;
                setLoadingOlder(false);
            }
        }
    }

    return {
        history, hasOlder, loadingOlder, olderError, loadOlder, append,
        refresh: useCallback(() => setReload(value => value + 1), []),
    };
}

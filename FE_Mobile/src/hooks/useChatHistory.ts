import { useCallback, useEffect, useState } from "react";
import { AppState } from "react-native";
import { endpoint } from "../api/catalog";
import { ApiError } from "../api/client";
import { isRecord, type RecordValue } from "../api/types";
import { useApp } from "../contexts/AppContext";

type History = { messages: RecordValue[]; error?: ApiError };
const emptyHistory: Record<string, History> = {};

export function useChatHistory(conversationIds: string[], refreshConversations: () => void) {
    const { client, user, role, revision } = useApp();
    const ids = JSON.stringify([...conversationIds].sort());
    const scope = JSON.stringify([client.baseUrl, user?.id, role, ids]);
    const [state, setState] = useState({ scope: "", history: emptyHistory });
    const [reload, setReload] = useState(0);

    useEffect(() => {
        const activeIds: string[] = JSON.parse(ids);
        if (!activeIds.length) return;
        const controller = new AbortController();
        let pending = false;

        async function load() {
            if (pending) return;
            pending = true;
            const results = await Promise.all(activeIds.map(async id => {
                try {
                    const result = await client.request(endpoint(79), {
                        params: { conversationId: id },
                        signal: controller.signal,
                    });
                    return { id, messages: Array.isArray(result.data) ? result.data.filter(isRecord) : [] };
                } catch (error) {
                    return { id, error: error instanceof ApiError ? error : new ApiError("Không tải được tin nhắn.") };
                }
            }));
            pending = false;
            if (controller.signal.aborted) return;
            setState(previous => ({
                scope,
                history: Object.fromEntries(results.map(({ id, messages, error }) => [
                    id,
                    { messages: messages ?? (previous.scope === scope ? previous.history[id]?.messages : undefined) ?? [], error },
                ])),
            }));
        }

        void load();
        const timer = setInterval(() => {
            if (AppState.currentState === "active" || AppState.currentState === null) {
                refreshConversations();
                void load();
            }
        }, 15000);
        return () => {
            controller.abort();
            clearInterval(timer);
        };
    }, [client, scope, ids, revision, reload, refreshConversations]);

    return {
        history: state.scope === scope ? state.history : emptyHistory,
        refresh: useCallback(() => setReload(value => value + 1), []),
    };
}

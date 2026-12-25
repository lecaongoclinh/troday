import { useEffect, useMemo, useState } from "react";
import { Client } from "@stomp/stompjs";
import { ChatSocket } from "../../../shared/api/chatSocket.ts";
import { AppState } from "react-native";
import { fetch } from "expo/fetch";

export function useRealtimeUpdates(baseUrl: string, accessToken: string | undefined, invalidate: () => void) {
    const chat = useMemo(() => new ChatSocket(), [baseUrl, accessToken]);
    const [chatRevision, setChatRevision] = useState(0);
    useEffect(() => {
        if (!baseUrl || !accessToken) return;
        let timer: ReturnType<typeof setTimeout> | undefined;
        const off = chat.listen(type => {
            if (type === "connected" || type === "disconnected" || type === "message" || type === "read") {
                if (!timer) timer = setTimeout(() => {
                    timer = undefined;
                    if (!AppState.currentState || AppState.currentState === "active") setChatRevision(n => n + 1);
                }, 180);
            }
        });
        const sync = (state: string | null | undefined) => {
            if (!state || state === "active") chat.connect(baseUrl, accessToken, options => new Client(options));
            else chat.close();
        };
        const subscription = AppState.addEventListener("change", sync);
        sync(AppState.currentState);
        return () => {
            subscription.remove();
            off();
            clearTimeout(timer);
            chat.close(true);
        };
    }, [baseUrl, accessToken, chat]);
    useEffect(() => {
        if (!baseUrl || !accessToken) return;
        const url = new URL(`${baseUrl}/events`);
        const headers: Record<string, string> = {
            Accept: "text/event-stream",
            Authorization: `Bearer ${accessToken}`,
        };
        if (/\.(ngrok-free\.dev|ngrok-free\.app|ngrok\.io)$/.test(url.hostname))
            headers["ngrok-skip-browser-warning"] = "1";
        let active: AbortController | undefined;
        let reconnect: ReturnType<typeof setTimeout> | undefined;
        let update: ReturnType<typeof setTimeout> | undefined;

        async function connect() {
            if (active || (AppState.currentState && AppState.currentState !== "active")) return;
            const controller = new AbortController();
            active = controller;
            let reader: ReadableStreamDefaultReader<Uint8Array> | undefined;
            try {
                const response = await fetch(url.href, {
                    headers, signal: controller.signal, credentials: "omit", redirect: "error",
                });
                if (response.status === 401 || response.status === 403 || response.status === 404) return;
                if (!response.ok || !response.headers.get("content-type")?.includes("text/event-stream"))
                    throw new Error("Máy chủ chưa trả về luồng sự kiện.");
                reader = response.body?.getReader();
                if (!reader) return;
                const decoder = new TextDecoder();
                let buffer = "";
                while (!controller.signal.aborted) {
                    const chunk = await reader.read();
                    if (chunk.done) break;
                    buffer += decoder.decode(chunk.value, { stream: true });
                    let separator = /\r?\n\r?\n/.exec(buffer);
                    while (separator) {
                        const event = buffer.slice(0, separator.index);
                        buffer = buffer.slice(separator.index + separator[0].length);
                        if (chat.connected && (/^event:[ \t]*message\r?$/m.test(event)
                            || /"type"\s*:\s*"NEW_MESSAGE"/.test(event))) continue;
                        if (/^event:[ \t]*(message|notification)[ \t]*\r?$/m.test(event)) {
                            clearTimeout(update);
                            update = setTimeout(invalidate, 200);
                        }
                        separator = /\r?\n\r?\n/.exec(buffer);
                    }
                }
            } catch {
                // Foreground polling continues while the stream reconnects.
            } finally {
                if (reader) {
                    void reader.cancel().catch(() => {});
                    reader.releaseLock();
                }
                if (active === controller) active = undefined;
            }
            if (!controller.signal.aborted) reconnect = setTimeout(() => void connect(), 5000);
        }

        function stop() {
            active?.abort();
            active = undefined;
            clearTimeout(reconnect);
            clearTimeout(update);
        }
        const subscription = AppState.addEventListener("change", state => {
            if (state === "active") {
                invalidate();
                void connect();
            } else stop();
        });
        void connect();
        return () => { subscription.remove(); stop(); };
    }, [baseUrl, accessToken, invalidate, chat]);
    return { chat, chatRevision };
}

export function subscribeChatEvents(
    open: (signal: AbortSignal) => Promise<{ ok: boolean; body: ReadableStream<Uint8Array> | null }>,
    onEvent: (name: string) => void,
) {
    let stopped = false;
    let connection: AbortController | undefined;
    let retry: ReturnType<typeof setTimeout> | undefined;

    async function connect() {
        const controller = new AbortController();
        connection = controller;
        let idle: ReturnType<typeof setTimeout> | undefined;
        const resetIdle = () => {
            clearTimeout(idle);
            idle = setTimeout(() => controller.abort(), 45000);
        };
        try {
            resetIdle();
            const response = await open(controller.signal);
            if (!response.ok || !response.body || typeof response.body.getReader !== "function") return;
            const reader = response.body.getReader();
            const decoder = new TextDecoder();
            let buffer = "";
            while (!controller.signal.aborted) {
                const chunk = await reader.read();
                if (chunk.done || controller.signal.aborted) break;
                resetIdle();
                buffer = (buffer + decoder.decode(chunk.value, { stream: true })).replace(/\r\n/g, "\n");
                let boundary: number;
                while ((boundary = buffer.indexOf("\n\n")) >= 0) {
                    const name = /^event:[ \t]*(.+)$/m.exec(buffer.slice(0, boundary))?.[1]?.trim();
                    buffer = buffer.slice(boundary + 2);
                    if (name) onEvent(name);
                }
            }
        } catch {
            // Periodic reads reconcile state while the stream reconnects.
        } finally {
            clearTimeout(idle);
            if (!stopped) retry = setTimeout(connect, 3000);
        }
    }

    void connect();
    return () => {
        stopped = true;
        clearTimeout(retry);
        connection?.abort();
    };
}

export const emptyChatBadge = { unread: 0, dismissed: 0 };

export function updateChatBadge(previous: typeof emptyChatBadge, unread: number) {
    return unread === previous.unread
        ? previous
        : { unread, dismissed: Math.min(previous.dismissed, unread) };
}

export function visibleChatBadge(badge: typeof emptyChatBadge) {
    return badge.unread > badge.dismissed ? badge.unread : 0;
}

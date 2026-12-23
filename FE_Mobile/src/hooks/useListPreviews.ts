import { useEffect, useState } from "react";
import { useApp } from "../contexts/AppContext";
import { endpoint } from "../api/catalog";
import { isRecord } from "../api/types";
import type { RecordValue } from "../api/types";
import { chatMessagePage } from "../../../shared/api/chat.ts";

// Optional read-only context: deduplicate rooms and limit concurrent requests.
// A missing preview never blocks opening the underlying resource.
export function useListPreviews(
    rows: unknown[] | undefined,
    kind?: string,
    readStamp?: string,
) {
    const { client, user, role, revision } = useApp();
    const tasks = new Map<
        string,
        { endpointId: number; params: Record<string, string> }
    >();
    if (
        role === "admin" &&
        ["identity-verification", "landlord-verification"].includes(kind ?? "")
    ) {
        for (const row of (rows ?? []).slice(0, 20)) {
            if (!isRecord(row)) continue;
            const id = row.applicantUserId ?? row.tenantId;
            if (typeof id === "string" && !row.fullName && !row.applicantName)
                tasks.set(`user:${id}`, {
                    endpointId: 162,
                    params: { userId: id },
                });
        }
    }
    if (
        ["viewing", "contract", "conversation", "invoice", "chat-history"].includes(kind ?? "")
    ) {
        const visibleRows = kind === "chat-history" || kind === "conversation" ? rows ?? [] : (rows ?? []).slice(0, 20);
        for (const row of visibleRows) {
            if (!isRecord(row)) continue;
            if (kind === "contract" && row.roomCode && row.houseName && row.houseAddress) continue;
            if (typeof row.roomId === "string" && !isRecord(row.room))
                tasks.set(`room:${row.roomId}`, {
                    endpointId: 46,
                    params: { roomId: row.roomId },
                });
            if (kind === "chat-history" && typeof row.postId === "string")
                tasks.set(`post:${row.postId}`, {
                    endpointId: 58,
                    params: { postId: row.postId },
                });
            if (
                kind === "conversation" &&
                typeof row.id === "string" &&
                row.lastMessageId &&
                (!isRecord(row.lastMessage) || String(row.lastMessage.id) !== String(row.lastMessageId))
            )
                tasks.set(`message:${row.id}`, {
                    endpointId: 79,
                    params: { conversationId: row.id },
                });
        }
    }
    const requestKey = JSON.stringify([...tasks]);
    const scope = JSON.stringify([
        client.baseUrl,
        user?.id,
        role,
        revision,
        readStamp,
        requestKey,
    ]);
    const [state, setState] = useState<{
        scope: string;
        data: Record<string, RecordValue>;
    }>({ scope: "", data: {} });
    useEffect(() => {
        let active = true;
        const controller = new AbortController();
        const work = JSON.parse(requestKey) as [
            string,
            { endpointId: number; params: Record<string, string> },
        ][];
        const data: Record<string, RecordValue> = {};
        async function read() {
            while (work.length && active) {
                await Promise.allSettled(
                    work.splice(0, 3).map(async ([key, task]) => {
                        const spec = endpoint(task.endpointId);
                        // This endpoint also supports guests, but occupied rooms need the
                        // signed-in viewer's identity. Keep the shared public client intact.
                        const authenticatedRoom =
                            task.endpointId === 46
                                ? {
                                      ...spec,
                                      access: "USER: phòng liên quan đến tài khoản",
                                  }
                                : spec;
                        const result = await client.request(authenticatedRoom, {
                            params: task.params,
                            signal: controller.signal,
                            ...(task.endpointId === 79
                                ? { query: { limit: 1 }, all: true }
                                : {}),
                        });
                        const value = task.endpointId === 79 && Array.isArray(result.data)
                            ? chatMessagePage(result.data.filter(isRecord)).messages.at(-1)
                            : Array.isArray(result.data) ? result.data.at(-1) : result.data;
                        if (isRecord(value)) data[key] = value;
                    }),
                );
                if (active) setState({ scope, data: { ...data } });
            }
        }
        if (work.length) void read();
        return () => {
            active = false;
            controller.abort();
        };
    }, [client, scope, requestKey]);
    const previews = state.scope === scope ? state.data : {};
    return (row: RecordValue): RecordValue => ({
        ...row,
        ...(previews[`user:${row.applicantUserId ?? row.tenantId}`]?.fullName
            ? {
                  applicantName:
                      previews[`user:${row.applicantUserId ?? row.tenantId}`]
                          .fullName,
              }
            : {}),
        ...(previews[`room:${row.roomId}`]
            ? { room: previews[`room:${row.roomId}`] }
            : {}),
        ...(previews[`post:${row.postId}`]
            ? { post: previews[`post:${row.postId}`] }
            : {}),
        ...(previews[`message:${row.id}`]
            ? { lastMessage: previews[`message:${row.id}`] }
            : {}),
    });
}

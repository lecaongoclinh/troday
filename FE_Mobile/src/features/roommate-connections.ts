import { isRecord } from "../api/types";
import { text } from "./presentation";

export function connectedRoommates(data: unknown, userId?: string) {
    const items = isRecord(data) && Array.isArray(data.items) ? data.items : Array.isArray(data) ? data : [];
    return items.filter(isRecord).flatMap(invite => {
        if (!userId || invite.status !== "ACCEPTED" || invite.endedAt || typeof invite.id !== "string") return [];
        const outgoing = invite.senderId === userId;
        if (!outgoing && invite.receiverId !== userId) return [];
        const peerId = outgoing ? invite.receiverId : invite.senderId;
        if (typeof peerId !== "string" || peerId === userId) return [];
        const name = text(outgoing ? invite.receiverName : invite.senderName) ?? `Người dùng #${peerId}`;
        return [{ requestId: invite.id, peerId, name }];
    });
}

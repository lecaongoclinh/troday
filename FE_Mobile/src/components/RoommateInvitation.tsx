import React, { useRef, useState } from "react";
import { Text, View } from "react-native";
import { randomUUID } from "expo-crypto";
import { endpoint } from "../api/catalog";
import { ApiError } from "../api/client";
import type { RecordValue } from "../api/types";
import { useApp } from "../contexts/AppContext";
import { MutationAttempt } from "../features/forms/attempt";
import { displayValue } from "../features/forms/labels";
import { text } from "../features/presentation";
import { ui } from "../theme";
import { Button, Tag } from "./common";
import { PersonAvatar } from "./ResourceCards";

export function RoommateInvitation({ invitation, viewerId, actions }: {
    invitation: RecordValue;
    viewerId?: string;
    actions?: React.ReactNode;
}) {
    const incoming = invitation.receiverId === viewerId;
    const name = text(incoming ? invitation.senderName : invitation.receiverName);
    const connected = invitation.status === "ACCEPTED" && !invitation.endedAt;
    const status = invitation.endedAt ? "Đã kết thúc kết nối"
        : connected ? "Đã kết nối"
        : invitation.status === "PENDING" ? (incoming ? "Chờ bạn phản hồi" : "Chờ phản hồi")
        : String(displayValue(invitation.status));
    return (
        <View style={ui.card} testID={`roommate-invitation-${String(invitation.id)}`}>
            <View style={[ui.row, { alignItems: "flex-start" }]}>
                <PersonAvatar name={name} />
                <View style={{ flex: 1, minWidth: 0, gap: 6, alignItems: "flex-start" }}>
                    <Text style={[ui.section, { fontSize: 15 }]}>{name ?? (incoming ? "Người gửi lời mời" : "Người nhận lời mời")}</Text>
                    {!!text(invitation.message) && <Text style={ui.text}>{String(invitation.message)}</Text>}
                    <Tag text={status} tone={connected ? "normal" : "muted"} />
                </View>
            </View>
            {actions}
        </View>
    );
}

type Decision = "ACCEPT" | "REJECT";

export function InvitationResponse({ requestId }: { requestId: string }) {
    const { client, invalidate, notify } = useApp();
    const attempt = useRef(new MutationAttempt(randomUUID));
    const [pending, setPending] = useState<Decision>();
    const [uncertain, setUncertain] = useState<Decision>();
    const [completed, setCompleted] = useState(false);
    const [error, setError] = useState("");

    async function respond(decision: Decision) {
        if (attempt.current.busy || completed || (uncertain && uncertain !== decision)) return;
        setPending(decision);
        setError("");
        try {
            const body = { decision };
            const key = attempt.current.begin(body);
            await client.request(endpoint(73), { params: { requestId }, body, idempotencyKey: key });
            attempt.current.finish();
            setCompleted(true);
            invalidate();
            notify(decision === "ACCEPT" ? "Đã đồng ý kết nối." : "Đã từ chối lời mời.");
        } catch (caught) {
            const err = caught instanceof ApiError ? caught : new ApiError("Chưa phản hồi được lời mời.");
            attempt.current.finish(err.ambiguous);
            setUncertain(err.ambiguous ? decision : undefined);
            setError(err.ambiguous ? "Chưa rõ kết quả. Hãy thử lại cùng lựa chọn." : err.message);
            if (err.status === 409) invalidate();
        } finally {
            setPending(undefined);
        }
    }

    if (completed) return null;
    return (
        <View style={{ gap: 8 }}>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                <Button title="Đồng ý" compact loading={pending === "ACCEPT"}
                    disabled={Boolean(pending) || uncertain === "REJECT"} onPress={() => void respond("ACCEPT")} />
                <Button title="Từ chối" compact secondary loading={pending === "REJECT"}
                    disabled={Boolean(pending) || uncertain === "ACCEPT"} onPress={() => void respond("REJECT")} />
            </View>
            {!!error && <Text accessibilityRole="alert" style={ui.error}>{error}</Text>}
        </View>
    );
}

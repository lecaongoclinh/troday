import React, { useRef, useState } from "react";
import { Text, View } from "react-native";
import { randomUUID } from "expo-crypto";
import { allowed, endpoint } from "../api/catalog";
import { ApiError } from "../api/client";
import type { RecordValue } from "../api/types";
import { useApp } from "../contexts/AppContext";
import { MutationAttempt } from "../features/forms/attempt";
import { ui } from "../theme";
import { Button } from "./common";

const choices = {
    AGREE: "Đồng ý thuê",
    DECLINE: "Từ chối thuê",
    WITHDRAW: "Rút quyết định thuê",
};
type Decision = keyof typeof choices;

export function canDecideViewing(viewing: RecordValue, viewerId?: string, role?: string) {
    return Boolean(viewerId && role === "tenant" && viewing.tenantId === viewerId
        && typeof viewing.id === "string" && viewing.status === "COMPLETED"
        && (viewing.rentalDecision === "WAITING" || viewing.rentalDecision === "AGREED"));
}

export function ViewingDecisionActions({ viewing }: { viewing: RecordValue }) {
    const { client, user, role, invalidate, notify } = useApp();
    const attempt = useRef(new MutationAttempt(randomUUID));
    const [pending, setPending] = useState<Decision>();
    const [uncertain, setUncertain] = useState<Decision>();
    const [submitted, setSubmitted] = useState(false);
    const [error, setError] = useState("");
    const viewingId = viewing.id;
    const status = String(viewing.rentalDecision ?? "");
    const operation = endpoint(100);
    const actions: Decision[] = status === "WAITING" ? ["AGREE", "DECLINE"]
        : status === "AGREED" ? ["WITHDRAW"] : [];

    if (!user || !canDecideViewing(viewing, user.id, role) || submitted
        || !allowed(operation, user.roles, role)) return null;

    async function decide(decision: Decision) {
        if (attempt.current.busy || (uncertain && uncertain !== decision)) return;
        setPending(decision);
        setError("");
        try {
            const body = { decision };
            const key = attempt.current.begin(body);
            await client.request(operation, {
                params: { viewingId: String(viewingId) }, body, idempotencyKey: key,
            });
            setSubmitted(true);
            setUncertain(undefined);
            attempt.current = new MutationAttempt(randomUUID);
            invalidate();
            notify("Đã cập nhật quyết định thuê.");
        } catch (caught) {
            const failure = caught instanceof ApiError ? caught : new ApiError("Chưa lưu được quyết định thuê.");
            attempt.current.finish(failure.ambiguous);
            if (!failure.ambiguous) attempt.current = new MutationAttempt(randomUUID);
            setUncertain(failure.ambiguous ? decision : undefined);
            setError(failure.ambiguous ? "Chưa rõ kết quả. Hãy thử lại cùng lựa chọn." : failure.message);
            if (failure.status === 409) invalidate();
        } finally {
            setPending(undefined);
        }
    }

    return (
        <View style={{ gap: 8 }}>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                {actions.map(decision => (
                    <Button key={decision} title={choices[decision]} compact secondary={decision !== "AGREE"}
                        loading={pending === decision} disabled={Boolean(pending) || Boolean(uncertain && uncertain !== decision)}
                        onPress={() => void decide(decision)} />
                ))}
            </View>
            {!!error && <Text style={ui.error} accessibilityRole="alert">{error}</Text>}
        </View>
    );
}

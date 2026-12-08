import React, { useRef, useState } from "react";
import { Modal, StyleSheet, Text, View } from "react-native";
import { randomUUID } from "expo-crypto";
import { allowed, endpoint } from "../api/catalog";
import { ApiError } from "../api/client";
import type { RecordValue } from "../api/types";
import { useApp } from "../contexts/AppContext";
import { MutationAttempt } from "../features/forms/attempt";
import { ui } from "../theme";
import { Button } from "./common";

const choices = {
    ATTENDED: { button: "Đã đến xem", title: "Xác nhận đã xem phòng", success: "Đã xác nhận xem phòng." },
    NO_SHOW: { button: "Không đến", title: "Ghi nhận không đến", success: "Đã ghi nhận người thuê không đến." },
} as const;
type Outcome = keyof typeof choices;
const outcomes: Outcome[] = ["ATTENDED", "NO_SHOW"];
const attendance = endpoint(98);

export function canRecordViewingAttendance(viewing: RecordValue, viewerId?: string, role?: string) {
    return Boolean(viewerId && role === "landlord" && viewing.createdById === viewerId
        && typeof viewing.id === "string" && viewing.status === "SCHEDULED");
}

export function ViewingAttendanceActions({ viewing, onCancel }: {
    viewing: RecordValue;
    onCancel: () => void;
}) {
    const { client, user, role, invalidate, notify } = useApp();
    const attempt = useRef(new MutationAttempt(randomUUID));
    const [outcome, setOutcome] = useState<Outcome>();
    const [saving, setSaving] = useState(false);
    const [submitted, setSubmitted] = useState(false);
    const [error, setError] = useState<ApiError>();
    const canClose = !saving && !error?.ambiguous;

    if (!user || !canRecordViewingAttendance(viewing, user.id, role) || submitted
        || !allowed(attendance, user.roles, role)) return null;

    function close() {
        if (attempt.current.busy || attempt.current.uncertain) return;
        setOutcome(undefined);
        setError(undefined);
    }

    async function confirm() {
        if (!outcome || attempt.current.busy) return;
        setSaving(true);
        setError(undefined);
        try {
            const body = { outcome };
            await client.request(attendance, {
                params: { viewingId: String(viewing.id) },
                body,
                idempotencyKey: attempt.current.begin(body),
            });
            attempt.current.finish();
            setSubmitted(true);
            invalidate();
            notify(choices[outcome].success);
        } catch (caught) {
            const failure = caught instanceof ApiError ? caught : new ApiError("Chưa ghi nhận được buổi xem.");
            attempt.current.finish(failure.ambiguous);
            if (!failure.ambiguous) attempt.current = new MutationAttempt(randomUUID);
            setError(failure);
            if (failure.status === 409) invalidate();
        } finally {
            setSaving(false);
        }
    }

    return <>
        <View style={styles.actions}>
            {outcomes.map(choice => (
                <Button key={choice} title={choices[choice].button} compact secondary={choice !== "ATTENDED"}
                    onPress={() => setOutcome(choice)} />
            ))}
            {allowed(endpoint(99), user.roles, role) && (
                <Button title="Hủy lịch xem" compact secondary onPress={onCancel} />
            )}
        </View>
        {outcome && (
            <Modal transparent animationType="fade" onRequestClose={close}>
                <View style={styles.backdrop}>
                    <View style={[ui.card, styles.dialog]} accessibilityViewIsModal>
                        <Text accessibilityRole="header" style={ui.section}>{choices[outcome].title}</Text>
                        {error && <Text style={ui.error} accessibilityRole="alert">
                            {error.ambiguous ? "Chưa rõ kết quả. Bạn có thể thử lại để kiểm tra." : error.message}
                        </Text>}
                        <View style={[styles.actions, styles.dialogActions]}>
                            <Button title="Quay lại" compact secondary disabled={!canClose} onPress={close} />
                            <Button title={error?.ambiguous ? "Thử lại" : "Xác nhận"} compact loading={saving}
                                onPress={() => void confirm()} />
                        </View>
                    </View>
                </View>
            </Modal>
        )}
    </>;
}

const styles = StyleSheet.create({
    actions: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    backdrop: { flex: 1, justifyContent: "center", alignItems: "center", padding: 20, backgroundColor: "#15382E66" },
    dialog: { width: "100%", maxWidth: 380 },
    dialogActions: { justifyContent: "flex-end" },
});

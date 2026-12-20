import React, { useRef, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { randomUUID } from "expo-crypto";
import { endpoint } from "../api/catalog";
import { ApiError } from "../api/client";
import { isRecord } from "../api/types";
import { useApp } from "../contexts/AppContext";
import { useApi } from "../hooks/useApi";
import { MutationAttempt } from "../features/forms/attempt";
import { connectedRoommates } from "../features/roommate-connections";
import { colors, ui } from "../theme";
import { Button, ErrorState, Icon, Loading } from "./common";
import { PersonAvatar } from "./ResourceCards";

export function SharePostButton({ postId, disabled = false }: { postId: string; disabled?: boolean }) {
    const { client, user, invalidate, notify } = useApp();
    const [open, setOpen] = useState(false);
    const [selected, setSelected] = useState<string>();
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const attempts = useRef(new Map<string, MutationAttempt>());
    const invitations = useApi(open ? 71 : null, { all: true, query: { status: "ACCEPTED" } });
    const recipients = connectedRoommates(invitations.result?.data, user?.id)
        .map(({ requestId, name }) => ({ id: requestId, name }));
    const recipient = recipients.find(item => item.id === selected);

    function close() {
        if (!saving) {
            setOpen(false);
            setError("");
        }
    }

    async function share() {
        if (!recipient || saving || invitations.error) return;
        const requestId = recipient.id;
        const attempt = attempts.current.get(requestId) ?? new MutationAttempt(randomUUID);
        if (attempt.busy) return;
        attempts.current.set(requestId, attempt);
        const wasUncertain = attempt.uncertain;
        let sendingMessage = false;
        setSaving(true);
        setError("");
        try {
            const clientMessageKey = attempt.begin({ requestId, postId });
            const result = await client.request(endpoint(84), {
                params: { requestId },
                idempotencyKey: randomUUID(),
            });
            if (!isRecord(result.data) || typeof result.data.id !== "string" || result.data.type !== "ROOMMATE")
                throw new ApiError("Máy chủ chưa trả về cuộc trò chuyện ở ghép.");
            sendingMessage = true;
            const shared = await client.request(endpoint(85), {
                params: { conversationId: result.data.id },
                body: { postId, clientMessageKey },
                idempotencyKey: clientMessageKey,
            });
            if (!isRecord(shared.data) || shared.data.type !== "POST_SHARE" || shared.data.sharedPostId !== postId)
                throw new ApiError("Chưa xác nhận được tin phòng đã gửi. Bạn có thể thử lại.", { ambiguous: true });
            attempts.current.delete(requestId);
            invalidate();
            setOpen(false);
            setSelected(undefined);
            notify(`Đã chia sẻ tin phòng cho ${recipient.name}.`);
        } catch (caught) {
            const failure = caught instanceof ApiError ? caught : new ApiError("Chưa chia sẻ được tin phòng.");
            const uncertain = failure.ambiguous || (wasUncertain && !sendingMessage);
            attempt.finish(uncertain);
            if (!uncertain) attempts.current.delete(requestId);
            setError(failure.message);
            if (failure.status === 409) invitations.refresh();
        } finally {
            setSaving(false);
        }
    }

    return <>
        <Button title="Chia sẻ cho bạn ghép" shortTitle="Chia sẻ" stacked icon="share-2" secondary disabled={disabled}
            onPress={() => setOpen(true)} />
        <Modal transparent visible={open} animationType="slide" onRequestClose={close}>
            <View style={styles.backdrop}>
                <ScrollView style={styles.sheet} contentContainerStyle={styles.content}
                    accessibilityViewIsModal keyboardShouldPersistTaps="handled">
                    <View style={ui.between}>
                        <Text accessibilityRole="header" style={[ui.section, { flex: 1 }]}>Chia sẻ cho bạn ghép</Text>
                        <Pressable accessibilityRole="button" accessibilityLabel="Đóng chia sẻ tin"
                            disabled={saving} onPress={close} style={styles.close}>
                            <Icon name="x" />
                        </Pressable>
                    </View>
                    {invitations.error ? <ErrorState error={invitations.error} retry={invitations.refresh} />
                        : !invitations.result ? <Loading />
                        : recipients.length ? <>
                            {recipients.map(item => (
                                <Pressable key={item.id} accessibilityRole="radio" accessibilityLabel={item.name}
                                    accessibilityState={{ selected: selected === item.id, disabled: saving }}
                                    disabled={saving} onPress={() => { setSelected(item.id); setError(""); }}
                                    style={[ui.row, styles.recipient, selected === item.id && styles.selected]}>
                                    <PersonAvatar name={item.name} />
                                    <Text style={[ui.text, { flex: 1 }]}>{item.name}</Text>
                                    {selected === item.id && <Icon name="check" size={18} />}
                                </Pressable>
                            ))}
                            {!!error && <Text accessibilityRole="alert" style={ui.error}>{error}</Text>}
                            <Button title="Chia sẻ phòng" icon="send" disabled={!recipient}
                                loading={saving} onPress={() => void share()} />
                        </> : <Text style={ui.muted}>Hãy kết nối với một người bạn ở ghép trước.</Text>}
                </ScrollView>
            </View>
        </Modal>
    </>;
}

const styles = StyleSheet.create({
    backdrop: { flex: 1, justifyContent: "flex-end", backgroundColor: "#15382E66" },
    sheet: { maxHeight: "85%", backgroundColor: colors.page, borderTopLeftRadius: 22, borderTopRightRadius: 22 },
    content: { padding: 20, gap: 12 },
    close: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
    recipient: { padding: 10, borderWidth: 1, borderColor: colors.line, borderRadius: 12, backgroundColor: colors.white },
    selected: { borderColor: colors.teal, backgroundColor: colors.soft },
});

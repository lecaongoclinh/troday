import { inputKind, updateDraft } from "../../../../shared/api/input.ts";
import React, { useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { endpoint } from "../../api/catalog";
import { Button, ErrorState, Heading, Icon } from "../../components/common";
import { useApp } from "../../contexts/AppContext";
import type { useApi } from "../../hooks/useApi";
import { colors, ui } from "../../theme";
import { AreaPicker } from "./AreaPicker";
import { areaSelectionError } from "../../../../shared/api/areas.ts";
import {
    roomSearchDraft,
    roomSearchFields,
    roomSearchProfileBody,
    type RoomSearchDraft,
} from "../../../../shared/api/room-search-profile.ts";

export function RoomSearchProfilePanel({ active, onApply, profile }: {
    active: boolean;
    onApply: () => void;
    profile: ReturnType<typeof useApi>;
}) {
    const app = useApp();
    const [draft, setDraft] = useState<RoomSearchDraft>(() => roomSearchDraft(null));
    const [open, setOpen] = useState(false);
    const [areaPending, setAreaPending] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const saved = profile.result?.data;
    const editLabel = saved ? "Sửa hồ sơ tìm trọ" : "Tạo hồ sơ tìm trọ";

    function edit() {
        setDraft(roomSearchDraft(saved));
        setAreaPending(false);
        setError("");
        setOpen(true);
    }

    async function save() {
        if (saving) return;
        if (areaPending) {
            setError(areaSelectionError);
            return;
        }
        setSaving(true);
        setError("");
        try {
            await app.client.request(endpoint(183), { body: roomSearchProfileBody(draft) });
            setOpen(false);
            profile.refresh();
            onApply();
            app.notify("Đã lưu hồ sơ tìm trọ.");
        } catch (error) {
            setError(error instanceof Error ? error.message : "Không lưu được hồ sơ tìm trọ.");
        } finally {
            setSaving(false);
        }
    }

    return (
        <View style={ui.card}>
            <Text accessibilityRole="header" style={ui.section}>Hồ sơ tìm trọ</Text>
            <Text style={ui.muted}>
                {active ? "Đang tìm theo hồ sơ của bạn." : "Lưu nhu cầu để tìm phòng phù hợp trên các thiết bị."}
            </Text>
            {profile.error ? (
                <ErrorState error={profile.error} retry={profile.refresh} />
            ) : (
                <View style={styles.actions}>
                    <Button secondary disabled={!profile.result || profile.loading} title={editLabel} onPress={edit} />
                    {Boolean(saved) && <Button title="Tìm theo hồ sơ" onPress={onApply} />}
                </View>
            )}
            <Modal transparent visible={open} animationType="slide" onRequestClose={() => { if (!saving) setOpen(false); }}>
                <View style={styles.backdrop}>
                    <ScrollView style={styles.sheet} contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
                        <Heading title={editLabel} description="Nhập ít nhất một nhu cầu. Phân cách các tiện ích bằng dấu phẩy."
                            accessory={<Pressable accessibilityRole="button" accessibilityLabel="Đóng hồ sơ tìm trọ"
                                disabled={saving} hitSlop={8} onPress={() => setOpen(false)}
                                style={({ pressed }) => [styles.closeButton, { opacity: saving ? 0.5 : pressed ? 0.7 : 1 }]}>
                                <Icon name="x" size={22} />
                            </Pressable>} />
                        {open && <AreaPicker label="Khu vực mong muốn" mode="hierarchical" value={draft} disabled={saving} onPendingChange={setAreaPending}
                            error={error === areaSelectionError ? error : undefined}
                            onChange={area => { setDraft(current => ({ ...current, ...area })); setError(""); }} />}
                        {roomSearchFields.map(field => (
                            <View key={field.name} style={styles.field}>
                                <Text style={ui.text}>{field.label}</Text>
                                <TextInput
                                    accessibilityLabel={field.label}
                                    style={[ui.input, field.kind === "textarea" && styles.description]}
                                    value={draft[field.name]}
                                    onChangeText={value => updateDraft(inputKind(field.kind, field.name), value,
                                        next => setDraft(current => ({ ...current, [field.name]: next })))}
                                    placeholder={field.placeholder}
                                    maxLength={field.maxLength}
                                    multiline={field.kind === "textarea"}
                                    editable={!saving}
                                    keyboardType={field.kind === "integer" ? "number-pad" : field.kind === "decimal" ? "decimal-pad" : "default"}
                                />
                            </View>
                        ))}
                        {error && error !== areaSelectionError ? <Text accessibilityRole="alert" style={{ color: colors.red }}>{error}</Text> : null}
                        <Button title="Lưu và tìm phòng" loading={saving} onPress={save} />
                        <Button secondary title="Hủy" disabled={saving} onPress={() => setOpen(false)} />
                    </ScrollView>
                </View>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    actions: { gap: 8, marginTop: 8 },
    backdrop: { flex: 1, justifyContent: "flex-end", backgroundColor: "#15382E66" },
    sheet: { maxHeight: "88%", backgroundColor: colors.page, borderTopLeftRadius: 25, borderTopRightRadius: 25 },
    form: { padding: 24, gap: 16 },
    closeButton: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line },
    field: { gap: 6 },
    description: { minHeight: 92, textAlignVertical: "top" },
});

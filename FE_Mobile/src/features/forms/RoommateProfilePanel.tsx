import React, { useRef, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from "react-native";
import { endpoint } from "../../api/catalog";
import { isRecord } from "../../api/types";
import { Button, ErrorState, Heading, Icon, Loading } from "../../components/common";
import { RecordDetails } from "../../components/DataView";
import { useApp } from "../../contexts/AppContext";
import { useApi } from "../../hooks/useApi";
import { colors, ui } from "../../theme";
import {
    blankHabit, criterionOptions, genderChoices, housingChoices, importanceChoices, roommateAreas,
    roommateDraft, roommateProfileBody, searchRoommateAreas,
    type Choice, type HabitDraft, type LifestyleCriterion, type RoommateDraft,
} from "../../../../shared/api/roommate-profile.ts";

type Query = ReturnType<typeof useApi>;

function rows(value: unknown) {
    return isRecord(value) && Array.isArray(value.items) ? value.items : value;
}

function ChoiceField({ label, value, choices, onChange, disabled }: {
    label: string; value: string; choices: Choice[]; onChange: (value: string) => void; disabled: boolean;
}) {
    return <View accessibilityLabel={label} style={styles.field}>
        <Text style={ui.text}>{label}</Text>
        <View style={styles.choices}>{choices.map(([key, name]) =>
            <Button key={key} compact secondary={value !== key} title={name} onPress={() => onChange(key)} disabled={disabled} />,
        )}</View>
    </View>;
}

function HabitField({ criterion, value, onChange, disabled }: {
    criterion: LifestyleCriterion; value: HabitDraft; onChange: (draft: HabitDraft) => void; disabled: boolean;
}) {
    return <View style={ui.card}>
        <Text style={ui.section}>{criterion.name}</Text>
        {(["self", "preferred"] as const).map(key => {
            const label = key === "self" ? "Bản thân" : "Mong muốn ở bạn ghép";
            if (criterion.choices) return <ChoiceField key={key} label={label} value={value[key]}
                choices={[["", key === "self" ? "Chưa chia sẻ" : "Không yêu cầu"], ...criterion.choices]}
                onChange={next => onChange({ ...value, [key]: next })} disabled={disabled} />;
            return <View key={key} style={styles.field}>
                <Text style={ui.text}>{label}</Text>
                <TextInput accessibilityLabel={`${criterion.name} · ${label}`} style={ui.input} value={value[key]}
                    autoCapitalize="none" keyboardType={criterion.valueType === "NUMBER" ? "decimal-pad" : "default"}
                    placeholder={criterion.valueType === "TIME" ? "HH:mm" : criterion.valueType === "RANGE" ? "Ví dụ 1, 3" : undefined}
                    editable={!disabled} onChangeText={next => onChange({ ...value, [key]: next })} />
            </View>;
        })}
        <ChoiceField label="Mức quan trọng" value={value.importance}
            choices={importanceChoices}
            onChange={importance => onChange({ ...value, importance })} disabled={disabled} />
        <View style={ui.between}><Text style={ui.text}>Bắt buộc</Text>
            <Switch accessibilityLabel={`${criterion.name} bắt buộc`} value={value.mandatory} disabled={disabled}
                onValueChange={mandatory => onChange({ ...value, mandatory })} />
        </View>
    </View>;
}

export function RoommateProfilePanel({ profile, onSaved }: { profile: Query; onSaved: () => void }) {
    const app = useApp();
    const current = profile.result?.data;
    const criteria = useApi(65, { all: true });
    const lifestyle = useApi(current ? 66 : null, { all: true });
    const [open, setOpen] = useState(false);
    const [searchingArea, setSearchingArea] = useState(false);
    const areas = useApi(open ? 186 : null);
    const [draft, setDraft] = useState<RoommateDraft>(() => roommateDraft(null, null));
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const inFlight = useRef(false);
    const options = criterionOptions(rows(criteria.result?.data));
    const loading = !criteria.result || (Boolean(current) && !lifestyle.result);
    const failed = criteria.error ?? lifestyle.error;
    const change = <K extends keyof RoommateDraft>(key: K, value: RoommateDraft[K]) => setDraft(previous => ({ ...previous, [key]: value }));
    const editLabel = current ? "Sửa hồ sơ ở ghép" : "Tạo hồ sơ ở ghép";
    const areaChoices = searchingArea ? searchRoommateAreas(roommateAreas(areas.result?.data), draft.preferredLocation) : [];

    function edit() {
        setDraft(roommateDraft(current, rows(lifestyle.result?.data)));
        setError("");
        setSearchingArea(false);
        setOpen(true);
    }
    async function save() {
        if (inFlight.current || failed || loading) return;
        inFlight.current = true;
        setSaving(true);
        setError("");
        try {
            await app.client.request(endpoint(63), { body: roommateProfileBody(draft, options), etag: profile.result?.etag });
            setOpen(false);
            profile.refresh();
            onSaved();
            app.notify("Đã lưu hồ sơ ở ghép.");
        } catch (e) {
            setError(e instanceof Error ? e.message : "Không lưu được hồ sơ ở ghép.");
        } finally {
            inFlight.current = false;
            setSaving(false);
        }
    }
    const profileFields = [
        ["availableFrom", "Có thể ở ghép từ", "YYYY-MM-DD"],
        ["budgetMin", "Ngân sách tối thiểu (đ/người/tháng)", ""],
        ["budgetMax", "Ngân sách tối đa (đ/người/tháng)", ""],
    ] as const;
    return <View style={current ? ui.card : undefined}>
        {isRecord(current) && <RecordDetails data={current} />}
        {failed ? <ErrorState error={failed} retry={() => { criteria.refresh(); lifestyle.refresh(); }} />
            : loading ? <Loading /> : <Button title={current ? editLabel : "Hồ sơ của tôi"}
                icon={current ? undefined : "plus"} compact={!current} secondary={Boolean(current)} onPress={edit} />}
        <Modal visible={open} transparent animationType="slide" onRequestClose={() => { if (!saving) setOpen(false); }}>
            <View style={styles.backdrop}>
                <ScrollView style={styles.sheet} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
                    <Heading title={editLabel}
                        accessory={<Pressable accessibilityRole="button" accessibilityLabel="Đóng hồ sơ ở ghép"
                            disabled={saving} hitSlop={8} onPress={() => setOpen(false)}
                            style={({ pressed }) => [styles.closeButton, { opacity: saving ? 0.5 : pressed ? 0.7 : 1 }]}>
                            <Icon name="x" size={22} />
                        </Pressable>} />
                    <ChoiceField label="Tình trạng chỗ ở" value={draft.housingStatus}
                        choices={isRecord(current) && current.housingStatus === "IN_SYSTEM"
                            ? [["IN_SYSTEM", "Có phòng trên Trọday"], ...housingChoices] : housingChoices}
                        disabled={saving} onChange={value => change("housingStatus", value)} />
                    <View style={styles.field}>
                        <Text style={ui.text}>Khu vực muốn ở</Text>
                        <TextInput accessibilityLabel="Khu vực muốn ở" style={ui.input} value={draft.preferredLocation}
                            placeholder="Tìm tỉnh, thành phố, phường hoặc xã" maxLength={500} editable={!saving}
                            onFocus={() => { if (!draft.preferredAreaCode) setSearchingArea(true); }}
                            onChangeText={value => {
                                setDraft(previous => ({ ...previous, preferredLocation: value, preferredAreaCode: "" }));
                                setSearchingArea(true);
                            }} />
                        {draft.preferredAreaCode ? <Text style={ui.text}>Đã chọn khu vực</Text>
                            : draft.preferredLocation ? <Text style={ui.text}>Vui lòng chọn khu vực từ danh sách.</Text> : null}
                        {searchingArea && (areas.error ? <ErrorState error={areas.error} retry={areas.refresh} />
                            : !areas.result ? <Loading />
                            : areaChoices.length ? areaChoices.map(area =>
                                <Button key={area.code} compact secondary title={area.label} disabled={saving} onPress={() => {
                                    setDraft(previous => ({ ...previous, preferredLocation: area.label, preferredAreaCode: area.code }));
                                    setSearchingArea(false);
                                }} />)
                            : <Text accessibilityLiveRegion="polite" style={ui.text}>Không tìm thấy khu vực.</Text>)}
                    </View>
                    {profileFields.map(([key, label, placeholder]) => <View key={key} style={styles.field}>
                        <Text style={ui.text}>{label}</Text>
                        <TextInput accessibilityLabel={label} style={ui.input} value={draft[key]} placeholder={placeholder}
                            keyboardType={key.startsWith("budget") ? "decimal-pad" : "default"}
                            maxLength={18} editable={!saving}
                            onChangeText={value => change(key, value)} />
                    </View>)}
                    <ChoiceField label="Giới tính bạn ở ghép mong muốn" value={draft.preferredGender} choices={genderChoices}
                        disabled={saving} onChange={value => change("preferredGender", value)} />
                    {draft.housingStatus === "EXTERNAL" && <TextInput accessibilityLabel="Mô tả chỗ ở"
                        style={[ui.input, styles.notes]} value={draft.externalContext} placeholder="Mô tả chỗ ở"
                        maxLength={1000} multiline editable={!saving} onChangeText={value => change("externalContext", value)} />}
                    <Text accessibilityRole="header" style={ui.section}>Nếp sinh hoạt</Text>
                    {options.map(criterion => <HabitField key={criterion.id} criterion={criterion} disabled={saving}
                        value={draft.habits[criterion.id] ?? blankHabit}
                        onChange={value => setDraft(previous => ({ ...previous, habits: { ...previous.habits, [criterion.id]: value } }))} />)}
                    <View style={ui.between}><Text style={ui.text}>Hiển thị hồ sơ trong gợi ý</Text>
                        <Switch accessibilityLabel="Hiển thị hồ sơ trong gợi ý" value={draft.active} disabled={saving}
                            onValueChange={value => change("active", value)} />
                    </View>
                    {error ? <Text accessibilityRole="alert" style={{ color: colors.red }}>{error}</Text> : null}
                    <Button title="Lưu hồ sơ" loading={saving} onPress={save} />
                    <Button secondary title="Hủy" disabled={saving} onPress={() => setOpen(false)} />
                </ScrollView>
            </View>
        </Modal>
    </View>;
}

const styles = StyleSheet.create({
    field: { gap: 6 },
    choices: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
    backdrop: { flex: 1, justifyContent: "flex-end", backgroundColor: "#15382E66" },
    sheet: { maxHeight: "90%", backgroundColor: colors.page, borderTopLeftRadius: 25, borderTopRightRadius: 25 },
    content: { padding: 20, gap: 14 },
    closeButton: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line },
    notes: { minHeight: 74, textAlignVertical: "top" },
});

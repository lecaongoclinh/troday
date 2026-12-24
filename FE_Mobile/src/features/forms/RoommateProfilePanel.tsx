import { updateDraft } from "../../../../shared/api/input.ts";
import React, { useRef, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from "react-native";
import { endpoint } from "../../api/catalog";
import { isRecord } from "../../api/types";
import { Button, ErrorState, Heading, Icon, Loading, Tag } from "../../components/common";
import { useApp } from "../../contexts/AppContext";
import { useApi } from "../../hooks/useApi";
import { colors, fonts, ui } from "../../theme";
import { money } from "../../utils/format";
import { dateLabel } from "../presentation";
import {
    activeHousingLabel, blankHabit, criterionOptions, roommateFilterGuide, habitGuide, sleepGuide, sleepTimeInput, genderChoices, housingChoices, importanceChoices, roommateAreas,
    roommateDraft, roommateHousingStatus, roommateProfileBody, searchRoommateAreas,
    type Choice, type HabitDraft, type LifestyleCriterion, type RoommateDraft,
} from "../../../../shared/api/roommate-profile.ts";

type Query = ReturnType<typeof useApi>;

function rows(value: unknown) {
    return isRecord(value) && Array.isArray(value.items) ? value.items : value;
}

function choiceLabel(choices: Choice[] | undefined, value: string) {
    return choices?.find(([key]) => key === value)?.[1] ?? value;
}

function Detail({ label, value }: { label: string; value: string }) {
    return <View style={styles.detail}>
        <Text style={[ui.muted, { flex: 1 }]}>{label}</Text>
        <Text style={styles.value}>{value || "Chưa chia sẻ"}</Text>
    </View>;
}

function HabitDetails({ criterion, habit }: { criterion: LifestyleCriterion; habit?: HabitDraft }) {
    const display = (value: string) => criterion.valueType === "RANGE"
        ? value.split(",").join(" – ") : choiceLabel(criterion.choices, value);
    return <View style={[ui.card, styles.detailsCard]}>
        <View style={ui.between}>
            <Text style={styles.criterion}>{criterion.name}</Text>
            {habit?.mandatory && <Tag text="Bắt buộc" tone="warning" />}
        </View>
        <Detail label="Bản thân" value={habit?.self ? display(habit.self) : "Chưa chia sẻ"} />
        <Detail label="Mong muốn ở bạn ghép" value={habit?.preferred ? display(habit.preferred) : "Không yêu cầu"} />
        <Detail label="Mức quan trọng" value={habit ? choiceLabel(importanceChoices, habit.importance) : "Chưa thiết lập"} />
        {!habit?.mandatory && <Detail label="Bắt buộc" value="Không" />}
    </View>;
}

function RoommateProfileDetails({ saved, housing, options, areas, onEdit }: {
    saved: RoommateDraft; housing: string; options: LifestyleCriterion[];
    areas: ReturnType<typeof roommateAreas>; onEdit: () => void;
}) {
    const area = areas.find(item => item.code === saved.preferredAreaCode);
    const province = areas.find(item => item.code === area?.provinceCode);
    const locality = area && province && area.code !== province.code
        ? area.label.replace(`, ${province.label}`, "") : "";
    return <View style={styles.summary} testID="roommate-profile-details">
        <View style={[ui.card, styles.detailsCard]}>
            <View style={ui.between}>
                <Text accessibilityRole="header" style={[ui.section, { flex: 1 }]}>Hồ sơ ở ghép</Text>
                <Button title="Sửa hồ sơ" icon="edit-2" compact secondary onPress={onEdit} />
            </View>
            <Detail label="Tình trạng chỗ ở" value={housing === "IN_SYSTEM" ? activeHousingLabel : choiceLabel(housingChoices, housing)} />
            {housing === "EXTERNAL" && <View style={styles.field}>
                <Text style={ui.muted}>Mô tả chỗ ở</Text>
                <Text style={ui.text}>{saved.externalContext || "Chưa chia sẻ"}</Text>
            </View>}
            {province ? <>
                <Detail label="Tỉnh / thành phố muốn ở" value={province.label} />
                <Detail label="Phường / xã" value={locality || "Chưa chọn"} />
            </> : <Detail label="Khu vực muốn ở" value={saved.preferredLocation} />}
            <Detail label="Có thể ở ghép từ" value={dateLabel(saved.availableFrom)} />
            <View style={styles.budget}>
                <Text style={ui.muted}>Ngân sách mỗi người / tháng</Text>
                <Detail label="Tối thiểu" value={saved.budgetMin && money(saved.budgetMin)} />
                <Detail label="Tối đa" value={saved.budgetMax && money(saved.budgetMax)} />
            </View>
            <Detail label="Giới tính bạn ở ghép mong muốn" value={choiceLabel(genderChoices, saved.preferredGender)} />
            <Detail label="Hiển thị hồ sơ trong gợi ý" value={saved.active ? "Có" : "Không"} />
        </View>
        <Text accessibilityRole="header" style={ui.section}>Nếp sinh hoạt</Text>
        {options.map(criterion => <HabitDetails key={criterion.id} criterion={criterion} habit={saved.habits[criterion.id]} />)}
        {!options.length && <Text style={ui.muted}>Chưa có tiêu chí sinh hoạt.</Text>}
    </View>;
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
        {criterion.code === "SLEEP_TIME" && <Text style={ui.muted}>{sleepGuide}</Text>}
        {(["self", "preferred"] as const).map(key => {
            const label = key === "self" ? "Bản thân" : "Mong muốn ở bạn ghép";
            if (criterion.choices) return <ChoiceField key={key} label={label} value={value[key]}
                choices={[["", key === "self" ? "Chưa chia sẻ" : "Không yêu cầu"], ...criterion.choices]}
                onChange={next => onChange({ ...value, [key]: next })} disabled={disabled} />;
            if (criterion.valueType === "TIME") return <View key={key} style={styles.field}>
                <Text style={ui.text}>{label}</Text>
                <TextInput accessibilityLabel={`${criterion.name} · ${label}`} style={ui.input}
                    value={value[key]} keyboardType="number-pad" placeholder="HH:mm" editable={!disabled}
                    onChangeText={next => onChange({ ...value, [key]: sleepTimeInput(next) })} />
            </View>;
            return <View key={key} style={styles.field}>
                <Text style={ui.text}>{label}</Text>
                <TextInput accessibilityLabel={`${criterion.name} · ${label}`} style={ui.input} value={value[key]}
                    autoCapitalize="none" keyboardType={criterion.valueType === "NUMBER" ? "decimal-pad" : "default"}
                    placeholder={criterion.valueType === "RANGE" ? "Ví dụ 1, 3" : undefined}
                    editable={!disabled} onChangeText={text => updateDraft(
                        criterion.valueType === "NUMBER" ? "number" : criterion.valueType === "RANGE" ? "range" : undefined,
                        text, next => onChange({ ...value, [key]: next }))} />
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

export function RoommateProfilePanel({ profile, contracts, onSaved }: { profile: Query; contracts: Query; onSaved: () => void }) {
    const app = useApp();
    const current = profile.result?.data;
    const criteria = useApi(65, { all: true });
    const lifestyle = useApi(current ? 66 : null, { all: true });
    const [open, setOpen] = useState(false);
    const [provinceQuery, setProvinceQuery] = useState<string | null>(null);
    const [localityQuery, setLocalityQuery] = useState<string | null>(null);
    const areas = useApi(current || open ? 186 : null);
    const [draft, setDraft] = useState<RoommateDraft>(() => roommateDraft(null, null));
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const inFlight = useRef(false);
    const options = criterionOptions(rows(criteria.result?.data));
    const loading = !contracts.result || !criteria.result || (Boolean(current) && !lifestyle.result);
    const failed = contracts.error ?? criteria.error ?? lifestyle.error;
    const retry = () => { contracts.refresh(); criteria.refresh(); lifestyle.refresh(); };
    const saved = roommateDraft(current, rows(lifestyle.result?.data));
    const selected = open ? draft.housingStatus : saved.housingStatus;
    const housingStatus = roommateHousingStatus(rows(contracts.result?.data), app.user?.id, selected);
    const change = <K extends keyof RoommateDraft>(key: K, value: RoommateDraft[K]) => setDraft(previous => ({ ...previous, [key]: value }));
    const editLabel = current ? "Sửa hồ sơ ở ghép" : "Tạo hồ sơ ở ghép";
    const areaRows = roommateAreas(areas.result?.data);
    const provinces = areaRows.filter(area => area.code === area.provinceCode);
    const selectedArea = areaRows.find(area => area.code === draft.preferredAreaCode);
    const selectedProvince = provinces.find(area => area.code === selectedArea?.provinceCode);
    const selectedLocality = selectedArea && selectedArea.code !== selectedArea.provinceCode ? selectedArea : undefined;
    const localities = areaRows.filter(area => area.provinceCode === selectedProvince?.code && area.code !== area.provinceCode);
    const provinceChoices = provinceQuery?.trim() ? searchRoommateAreas(provinces, provinceQuery) : [];
    const localityChoices = localityQuery?.trim() ? searchRoommateAreas(localities, localityQuery) : [];

    function edit() {
        setDraft(saved);
        setError("");
        setProvinceQuery(null);
        setLocalityQuery(null);
        setOpen(true);
    }
    async function save() {
        if (inFlight.current || failed || loading || !housingStatus) return;
        if (provinceQuery?.trim() || localityQuery?.trim()) {
            setError("Vui lòng chọn khu vực từ danh sách.");
            return;
        }
        inFlight.current = true;
        setSaving(true);
        setError("");
        try {
            const body = roommateProfileBody({ ...draft, housingStatus }, options);
            await app.client.request(endpoint(63), { body, etag: profile.result?.etag });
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
    return <View>
        {failed ? <ErrorState error={failed} retry={retry} />
            : loading ? <Loading />
            : !housingStatus ? <Button title="Kiểm tra lại tình trạng cư trú" onPress={contracts.refresh} />
            : current ? <RoommateProfileDetails saved={saved} housing={housingStatus} options={options} areas={areaRows} onEdit={edit} />
            : <Button title={editLabel} icon="plus" compact onPress={edit} />}
        <Modal visible={open} transparent animationType="slide" onRequestClose={() => { if (!saving) setOpen(false); }}>
            <View style={styles.backdrop}>
                <ScrollView style={styles.sheet} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
                    <Heading title={editLabel}
                        accessory={<Pressable accessibilityRole="button" accessibilityLabel="Đóng hồ sơ ở ghép"
                            disabled={saving} hitSlop={8} onPress={() => setOpen(false)}
                            style={({ pressed }) => [styles.closeButton, { opacity: saving ? 0.5 : pressed ? 0.7 : 1 }]}>
                            <Icon name="x" size={22} />
                        </Pressable>} />
                    {failed ? <ErrorState error={failed} retry={retry} />
                        : !housingStatus ? <Button title="Kiểm tra lại tình trạng cư trú" onPress={contracts.refresh} />
                        : housingStatus === "IN_SYSTEM" ? (
                            <View style={styles.field}>
                                <Text style={ui.text}>Tình trạng chỗ ở</Text>
                                <Text style={ui.section}>{activeHousingLabel}</Text>
                            </View>
                        ) : <ChoiceField label="Tình trạng chỗ ở" value={housingStatus}
                            choices={housingChoices} disabled={saving} onChange={value => change("housingStatus", value)} />}
                    <View style={styles.field}>
                        <Text style={ui.text}>Tỉnh / thành phố muốn ở</Text>
                        <TextInput accessibilityLabel="Tìm tỉnh / thành phố muốn ở" style={ui.input}
                            value={provinceQuery ?? selectedProvince?.label ?? (draft.preferredAreaCode ? "Tỉnh / thành phố đã lưu" : "")}
                            placeholder="Nhập tên tỉnh / thành phố để tìm" maxLength={120} editable={!saving} autoComplete="off"
                            onFocus={() => { if (provinceQuery === null) setProvinceQuery(""); }}
                            onBlur={() => { if (!provinceQuery?.trim()) setProvinceQuery(null); }}
                            onChangeText={value => { setProvinceQuery(value); setError(""); }} />
                        {provinceQuery?.trim() && <Text style={ui.muted}>Vui lòng chọn tỉnh / thành phố trong kết quả.</Text>}
                        {provinceQuery?.trim() && (areas.error ? <ErrorState error={areas.error} retry={areas.refresh} />
                            : !areas.result ? <Loading />
                            : provinceChoices.length ? provinceChoices.map(area => <Button key={area.code} secondary title={area.label}
                                disabled={saving} onPress={() => {
                                    setDraft(previous => ({ ...previous, preferredLocation: area.label, preferredAreaCode: area.code }));
                                    setProvinceQuery(null);
                                    setLocalityQuery(null);
                                    setError("");
                                }} />)
                            : <Text accessibilityLiveRegion="polite" style={ui.muted}>Không tìm thấy tỉnh / thành phố.</Text>)}
                        <Text style={ui.text}>Phường / xã (không bắt buộc)</Text>
                        <TextInput accessibilityLabel="Tìm phường / xã muốn ở" style={ui.input}
                            value={localityQuery ?? selectedLocality?.label ?? ""}
                            placeholder={selectedProvince ? "Nhập tên phường / xã để tìm" : "Chọn tỉnh / thành phố trước"}
                            maxLength={120} editable={!saving && Boolean(selectedProvince)} autoComplete="off"
                            onFocus={() => { if (localityQuery === null) setLocalityQuery(""); }}
                            onBlur={() => { if (!localityQuery?.trim()) setLocalityQuery(null); }}
                            onChangeText={value => { setLocalityQuery(value); setError(""); }} />
                        {localityQuery?.trim() && <Text style={ui.muted}>Vui lòng chọn phường / xã trong kết quả.</Text>}
                        {localityQuery?.trim() && (areas.error ? <ErrorState error={areas.error} retry={areas.refresh} />
                            : !areas.result ? <Loading />
                            : localityChoices.length ? localityChoices.map(area => <Button key={area.code} secondary title={area.label}
                                disabled={saving} onPress={() => {
                                    setDraft(previous => ({ ...previous, preferredLocation: area.label, preferredAreaCode: area.code }));
                                    setProvinceQuery(null);
                                    setLocalityQuery(null);
                                    setError("");
                                }} />)
                            : <Text accessibilityLiveRegion="polite" style={ui.muted}>Không tìm thấy phường / xã trong tỉnh đã chọn.</Text>)}
                        {selectedLocality && <Button compact secondary title="Bỏ chọn phường / xã" disabled={saving}
                            onPress={() => {
                                setDraft(previous => ({ ...previous, preferredLocation: selectedProvince?.label || "", preferredAreaCode: selectedProvince?.code || "" }));
                                setLocalityQuery(null);
                                setError("");
                            }} />}
                    </View>
                    {profileFields.map(([key, label, placeholder]) => <View key={key} style={styles.field}>
                        <Text style={ui.text}>{label}</Text>
                        <TextInput accessibilityLabel={label} style={ui.input} value={draft[key]} placeholder={placeholder}
                            keyboardType={key.startsWith("budget") ? "decimal-pad" : "default"}
                            maxLength={18} editable={!saving}
                            onChangeText={value => updateDraft(key.startsWith("budget") ? "money" : undefined, value, next => change(key, next))} />
                    </View>)}
                    <ChoiceField label="Giới tính bạn ở ghép mong muốn" value={draft.preferredGender} choices={genderChoices}
                        disabled={saving} onChange={value => change("preferredGender", value)} />
                    {housingStatus === "EXTERNAL" && <TextInput accessibilityLabel="Mô tả chỗ ở"
                        style={[ui.input, styles.notes]} value={draft.externalContext} placeholder="Mô tả chỗ ở"
                        maxLength={1000} multiline editable={!saving} onChangeText={value => change("externalContext", value)} />}
                    <Text style={ui.muted}>{roommateFilterGuide}</Text>
                    <Text accessibilityRole="header" style={ui.section}>Nếp sinh hoạt</Text>
                    <Text style={ui.muted}>{habitGuide}</Text>
                    {options.map(criterion => <HabitField key={criterion.id} criterion={criterion} disabled={saving}
                        value={draft.habits[criterion.id] ?? blankHabit}
                        onChange={value => setDraft(previous => ({ ...previous, habits: { ...previous.habits, [criterion.id]: value } }))} />)}
                    <View style={ui.between}><Text style={ui.text}>Hiển thị hồ sơ trong gợi ý</Text>
                        <Switch accessibilityLabel="Hiển thị hồ sơ trong gợi ý" value={draft.active} disabled={saving}
                            onValueChange={value => change("active", value)} />
                    </View>
                    {error ? <Text accessibilityRole="alert" style={{ color: colors.red }}>{error}</Text> : null}
                    <Button title="Lưu hồ sơ" loading={saving} disabled={loading || Boolean(failed) || !housingStatus} onPress={save} />
                    <Button secondary title="Hủy" disabled={saving} onPress={() => setOpen(false)} />
                </ScrollView>
            </View>
        </Modal>
    </View>;
}

const styles = StyleSheet.create({
    summary: { gap: 12 },
    detailsCard: { gap: 10 },
    detail: { flexDirection: "row", alignItems: "center", gap: 12 },
    value: { maxWidth: "56%", fontFamily: fonts.semibold, color: colors.ink, fontSize: 13, lineHeight: 20, textAlign: "right" },
    criterion: { flex: 1, color: colors.teal, fontFamily: fonts.semibold, fontSize: 15, lineHeight: 22 },
    budget: { gap: 5, padding: 12, borderRadius: 12, backgroundColor: colors.soft },
    field: { gap: 6 },
    choices: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
    backdrop: { flex: 1, justifyContent: "flex-end", backgroundColor: "#15382E66" },
    sheet: { maxHeight: "90%", backgroundColor: colors.page, borderTopLeftRadius: 25, borderTopRightRadius: 25 },
    content: { padding: 20, gap: 14 },
    closeButton: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line },
    notes: { minHeight: 74, textAlignVertical: "top" },
});

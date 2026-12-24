import PostEditor from "./PostEditor";
import { postText } from "../../../../shared/api/post-content.ts";
import { updateDraft } from "../../../../shared/api/input.ts";
import React, { useState } from "react";
import { Text, TextInput, View } from "react-native";
import { endpoint } from "../../api/catalog";
import type { RecordValue } from "../../api/types";
import { Button } from "../../components/common";
import { colors, ui } from "../../theme";
import { dateTime, money } from "../../utils/format";
import { ReferenceInput } from "./ReferenceInput";
import { ViewingTimeInput } from "./ViewingTimeInput";

const fields = endpoint(103).inputFields;
const viewingField = fields.find(field => field.name === "viewingId")!;
const templateField = { ...fields.find(field => field.name === "templateId")!, required: true };

export function NewContractFields({
    viewings, templates, viewingId, template, terms, rent, roomCode, values, errors, disabled,
    needsTemplate, onTemplate, onApplyTemplate, onChange, appliedTemplateId,
}: {
    viewings: RecordValue[];
    templates: RecordValue[];
    viewingId?: string;
    template?: RecordValue;
    terms: string;
    rent?: string;
    roomCode?: string;
    values: RecordValue;
    errors: Record<string, string>;
    disabled: boolean;
    needsTemplate: boolean;
    appliedTemplateId: string;
    onTemplate: (id: string) => void;
    onApplyTemplate: () => void;
    onChange: (field: string, value: string) => void;
}) {
    const [preview, setPreview] = useState(false);
    const viewingChoices = viewings.map(viewing => ({
        id: String(viewing.id),
        title: `Lịch #${viewing.id} · Phòng #${viewing.roomId} · Người thuê #${viewing.tenantId}`,
        subtitle: dateTime(viewing.startsAt),
    }));
    const templateChoices = [{ id: "self", title: "Tự soạn" }, ...templates.map(item => ({
        id: String(item.id), title: `${item.name} · Phiên bản mẫu ${item.version}`,
    }))];
    const selectedTemplate = template ? String(template.id) : "self";
    const fieldError = (field: string) => errors[field] ? <Text accessibilityRole="alert" style={ui.error}>{errors[field]}</Text> : null;
    const input = (field: string, title: string) => (
        <View style={{ gap: 5 }}>
            <Text style={ui.text}>{title}</Text>
            <TextInput accessibilityLabel={title} editable={!disabled}
                keyboardType={field === "depositAmount" ? "decimal-pad" : "default"}
                maxLength={field === "contractNumber" ? 100 : undefined}
                style={ui.input}
                value={String(values[field] ?? "")}
                onChangeText={value => updateDraft(field === "depositAmount" ? "money" : undefined, value, next => onChange(field, next))} />
            {fieldError(field)}
        </View>
    );

    return <View style={{ gap: 16 }}>
        <View style={{ gap: 6 }}>
            <Text style={ui.text}>Lịch đủ điều kiện</Text>
            <ReferenceInput schema="NewContract" field={viewingField} fieldLabel="Lịch đủ điều kiện" choices={viewingChoices}
                disabled={disabled} value={viewingId} onChange={id => onChange("viewingId", String(id))} />
            {fieldError("viewingId")}
        </View>
        <View style={{ gap: 6 }}>
            <Text style={ui.text}>Mẫu hợp đồng</Text>
            <ReferenceInput schema="NewContract" field={templateField} choices={templateChoices}
                disabled={disabled} value={selectedTemplate} onChange={id => { setPreview(false); onTemplate(String(id)); }} />
            {template && (
                <>
                    <Button compact secondary title={preview ? "Ẩn nội dung mẫu" : "Xem nội dung mẫu"}
                        icon={preview ? "chevron-up" : "chevron-down"} onPress={() => setPreview(current => !current)} />
                    {preview && <Text style={ui.text}>{postText(String(template.content ?? ""))}</Text>}
                </>
            )}
            {needsTemplate && <Button compact secondary title="Thay điều khoản bằng nội dung mẫu"
                disabled={disabled} onPress={onApplyTemplate} />}
            {fieldError("templateId")}
        </View>
        {input("contractNumber", "Số hợp đồng")}
        <View style={{ flexDirection: "row", gap: 10 }}>
            {([['startDate', 'Ngày bắt đầu'], ['endDate', 'Ngày kết thúc']] as const).map(([field, title]) => (
                <View key={field} style={{ flex: 1, minWidth: 0, gap: 5 }}>
                    <Text style={ui.text}>{title}</Text>
                    <ViewingTimeInput mode="date" label={title} value={String(values[field] ?? "")}
                        disabled={disabled} onChange={value => onChange(field, value)} />
                    {fieldError(field)}
                </View>
            ))}
        </View>
        <View style={{ gap: 5 }}>
            <Text style={ui.text}>Tiền phòng / tháng (đ)</Text>
            <Text accessibilityLabel="Tiền phòng / tháng (đ)" style={[ui.input, { backgroundColor: colors.soft }]}>
                {rent !== undefined ? money(rent) : "Chưa có giá phòng"}
            </Text>
            {roomCode && <Text style={ui.muted}>Theo giá phòng {roomCode}</Text>}
            {fieldError("rentAmount")}
        </View>
        {input("depositAmount", "Tiền đặt cọc (đ)")}
        <Text style={ui.text}>Điều khoản</Text>
        <PostEditor key={appliedTemplateId} contract value={terms} disabled={disabled}
            onChange={async content => onChange("content", content)} dom={{ matchContents: true }} />
        {fieldError("content")}
    </View>;
}

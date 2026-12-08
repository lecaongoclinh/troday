import React from "react";
import { Text, TextInput, View } from "react-native";
import { endpoint } from "../../api/catalog";
import type { RecordValue } from "../../api/types";
import { colors, ui } from "../../theme";
import type { ReferenceOption } from "../interaction";
import { ReferenceInput } from "./ReferenceInput";
import { ViewingTimeInput } from "./ViewingTimeInput";
import { label } from "./labels";

const fields = endpoint(118).inputFields;
const contractField = fields.find(field => field.name === "contractId")!;
const applicantField = fields.find(field => field.name === "applicantId")!;
const contactLabel = label("applicantContact");
const dateLabel = label("plannedMoveInDate");

export function RoommateMoveInFields({
    contract, contracts, fixedContract, roomCode, choices, values, minDate, moveInDate, errors, disabled, onChange,
}: {
    contract: RecordValue;
    contracts: RecordValue[];
    fixedContract: boolean;
    roomCode?: string;
    choices: ReferenceOption[];
    values: RecordValue;
    minDate: string;
    moveInDate: string;
    errors: Record<string, string>;
    disabled: boolean;
    onChange: (field: string, value: string) => void;
}) {
    const fieldError = (field: string) => errors[field] ? <Text accessibilityRole="alert" style={ui.error}>{errors[field]}</Text> : null;
    return <View style={ui.card}>
        {fixedContract ? (
            <Text style={ui.section}>{roomCode || `Phòng #${contract.roomId}`} · {String(contract.contractNumber)}</Text>
        ) : (
            <View style={{ gap: 5 }}>
                <Text style={ui.text}>Hợp đồng</Text>
                <ReferenceInput schema="JoinRequest" field={contractField} value={contract.id} disabled={disabled}
                    choices={contracts.map(item => ({ id: String(item.id), title: String(item.contractNumber) }))}
                    onChange={id => onChange("contractId", String(id))} />
                <Text style={ui.muted}>{roomCode || `Phòng #${contract.roomId}`}</Text>
                {fieldError("contractId")}
            </View>
        )}
        <Text style={ui.muted}>Người được mời cần đồng ý trước khi chủ trọ duyệt.</Text>
        {choices.length > 0 && (
            <View style={{ gap: 5 }}>
                <Text style={ui.text}>Bạn đã kết nối</Text>
                <ReferenceInput schema="JoinRequest" field={applicantField} fieldLabel="Bạn đã kết nối"
                    choices={choices} value={values.applicantId} disabled={disabled}
                    onChange={id => onChange("applicantId", typeof id === "string" ? id : "")} />
                {fieldError("applicantId")}
            </View>
        )}
        <View style={{ gap: 5 }}>
            <Text style={ui.text}>{contactLabel}</Text>
            <TextInput accessibilityLabel={contactLabel} value={String(values.applicantContact ?? "")}
                style={ui.input} autoCapitalize="none" autoCorrect={false} maxLength={150}
                editable={!disabled} onChangeText={value => onChange("applicantContact", value)} />
            {fieldError("applicantContact")}
        </View>
        <View style={{ gap: 5 }}>
            <Text style={ui.text}>{dateLabel}</Text>
            <ViewingTimeInput mode="date" label={dateLabel} value={moveInDate} disabled={disabled} minimumDate={minDate}
                maximumDate={String(contract.endDate)} onChange={value => onChange("plannedMoveInDate", value)} />
            {fieldError("plannedMoveInDate")}
        </View>
        <View style={{ gap: 5 }}>
            <Text style={ui.text}>Lời nhắn</Text>
            <TextInput accessibilityLabel="Lời nhắn" value={String(values.message ?? "")} placeholder="Không bắt buộc"
                placeholderTextColor={colors.muted} style={[ui.input, { minHeight: 84, textAlignVertical: "top" }]}
                editable={!disabled} multiline maxLength={2000} onChangeText={value => onChange("message", value)} />
            {fieldError("message")}
        </View>
    </View>;
}

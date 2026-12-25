import React, { useEffect, useState } from "react";
import { randomUUID } from "expo-crypto";
import { Text, TextInput, View } from "react-native";
import { endpoint } from "../../api/catalog";
import { isRecord, type RecordValue } from "../../api/types";
import { useApp } from "../../contexts/AppContext";
import { Button, ErrorState } from "../../components/common";
import { useApi } from "../../hooks/useApi";
import {
    candidateSearchLabel, candidateSearchPlaceholder, deliveryLabels, lookupCandidates, type CandidateResult,
} from "../../../../shared/api/occupant-invitations.ts";
import { colors, ui } from "../../theme";
import { ReferenceInput } from "./ReferenceInput";
import { ViewingTimeInput } from "./ViewingTimeInput";
import { label } from "./labels";

const fields = endpoint(118).inputFields;
const contractField = fields.find(field => field.name === "contractId")!;
const dateLabel = label("plannedMoveInDate");

export function useInviteSearch(contractId: string, query: string) {
    const { client } = useApp();
    const [version, setVersion] = useState(0);
    const [response, setResponse] = useState<{ key: string; result?: CandidateResult; error?: string }>();
    const key = JSON.stringify([contractId, query, version]);
    useEffect(() => {
        if (!contractId) return;
        return lookupCandidates(query, async signal => (await client.request(endpoint(187), {
            params: { contractId }, body: { query }, signal,
        })).data, result => setResponse({ key, result }), error => setResponse({ key, error }));
    }, [client, contractId, query, key]);
    return { ...(response?.key === key ? response : {}), refresh: () => setVersion(v => v + 1) };
}

function PendingEmails({ contractId, onChange, disabled }: {
    contractId: string; onChange: () => void; disabled: boolean;
}) {
    const { client, notify } = useApp();
    const pending = useApi(189, { params: { contractId } });
    const [busy, setBusy] = useState(false);
    const rows = Array.isArray(pending.result?.data) ? pending.result.data.filter(isRecord) : [];
    const waiting = rows.some(row => ["SENDING", "QUEUED"].includes(String(row.deliveryStatus)));
    useEffect(() => {
        if (!waiting || pending.loading || pending.error) return;
        const timer = setTimeout(pending.refresh, 4000);
        return () => clearTimeout(timer);
    }, [waiting, pending.loading, pending.error, pending.refresh, pending.result]);
    async function manage(id: string, action: number) {
        setBusy(true);
        try {
            await client.request(endpoint(action), { params: { id }, idempotencyKey: randomUUID() });
            onChange();
            notify(action === 190 ? "Đã xếp hàng gửi lại thư." : "Đã rút thư mời.");
        } catch (err) { notify(err instanceof Error ? err.message : "Chưa cập nhật được thư mời."); }
        finally { setBusy(false); pending.refresh(); }
    }
    if (pending.error) return <ErrorState error={pending.error} retry={pending.refresh} />;
    if (!rows.length) return null;
    return <View style={{ gap: 8 }}>
        <Text style={ui.section}>Thư mời đăng ký</Text>
        {rows.map(item => <View key={String(item.id)} style={{ gap: 6 }}>
            <Text style={ui.text}>{String(item.email)} · {deliveryLabels[String(item.deliveryStatus)]}</Text>
            <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
                <Button title="Gửi lại" compact secondary disabled={disabled || busy || ["QUEUED","SENDING"].includes(String(item.deliveryStatus))}
                    onPress={() => manage(String(item.id), 190)} />
                <Button title="Rút thư" compact secondary disabled={disabled || busy}
                    onPress={() => manage(String(item.id), 191)} />
            </View>
        </View>)}
    </View>;
}

export function RoommateMoveInFields({
    contract, contracts, fixedContract, roomCode, search, values, minDate, moveInDate, errors, disabled, onChange,
}: {
    contract: RecordValue;
    contracts: RecordValue[];
    fixedContract: boolean;
    roomCode?: string;
    search: ReturnType<typeof useInviteSearch>;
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
        <View style={{ gap: 5 }}>
            <Text style={ui.text}>{candidateSearchLabel}</Text>
            <TextInput accessibilityLabel={candidateSearchLabel} value={String(values.applicantContact ?? "")}
                placeholder={candidateSearchPlaceholder} placeholderTextColor={colors.muted}
                style={ui.input} autoCapitalize="none" autoCorrect={false} maxLength={150}
                editable={!disabled} onChangeText={value => onChange("applicantContact", value)} />
            {fieldError("applicantContact")}
            {fieldError("applicantId")}
            {search.error ? <>
                <Text style={ui.error} accessibilityRole="alert">{search.error}</Text>
                <Button secondary title="Thử lại" onPress={search.refresh} />
            </> : <Text accessibilityLiveRegion="polite" style={ui.muted}>{search.result?.hint || "Đang tìm…"}</Text>}
            {search.result?.items.map(person =>
                <View key={person.id} style={{ gap: 4 }}>
                    <Button title={(values.applicantId === person.id ? "✓ Đã chọn " : "Chọn ") + person.fullName}
                        secondary={values.applicantId !== person.id} disabled={disabled}
                        onPress={() => onChange("applicantId", person.id)} />
                    {!!person.maskedContact && <Text style={ui.muted}>{person.maskedContact}</Text>}
                </View>)}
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
        <PendingEmails key={String(contract.id)} contractId={String(contract.id)} onChange={search.refresh} disabled={disabled} />
    </View>;
}

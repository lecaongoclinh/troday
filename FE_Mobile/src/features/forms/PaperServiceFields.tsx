import React, { useEffect } from "react";
import { Switch, Text, View } from "react-native";
import { isRecord, type RecordValue } from "../../api/types";
import { schemas } from "../../api/catalog";
import { ErrorState, Loading } from "../../components/common";
import { useApi } from "../../hooks/useApi";
import { ui } from "../../theme";
import { paperTerms } from "../../../../shared/api/paper-terms.ts";
import { Fields } from "./Fields";

export function PaperServiceFields({ roomId, values, errors, disabled, onChange }: {
    roomId: string;
    values: unknown;
    errors: Record<string, string>;
    disabled: boolean;
    onChange: (rows: RecordValue[]) => void;
}) {
    const room = useApi(46, { params: { roomId } });
    const houseId = isRecord(room.result?.data) ? String(room.result.data.houseId) : "";
    const services = useApi(houseId ? 140 : null, { params: { houseId }, all: true });
    const settings = useApi(144, { params: { roomId }, all: true });
    const available = paperTerms(roomId, settings.result?.data, services.result?.data);
    const rows = Array.isArray(values) ? values.filter(isRecord) : undefined;

    useEffect(() => {
        if (available && !rows) onChange(available);
    }, [available, rows, onChange]);

    for (const source of [room, settings, services]) {
        if (source.error) return <ErrorState error={source.error} retry={source.refresh} />;
    }
    if (!services.result || !settings.result) return <Loading />;
    if (!available) return <Text style={ui.muted}>Chưa tải đủ thông tin dịch vụ của phòng.</Text>;
    if (!rows) return <Loading />;
    const fields = schemas.ServiceTerm.filter(field => field.type !== "id");
    const edit = (index: number, patch: RecordValue) =>
        onChange(rows.map((row, i) => i === index ? { ...row, ...patch } : row));
    let selectedIndex = 0;
    return (
        <View style={{ gap: 12 }}>
            <Text style={ui.section}>Dịch vụ trong hợp đồng giấy</Text>
            <Text style={ui.muted}>{rows.length
                ? "Chọn dịch vụ và đối chiếu đơn giá với bản đã ký."
                : "Phòng chưa có dịch vụ. Hãy cấu hình dịch vụ trước nếu hợp đồng có thu phí."}</Text>
            {rows.map((row, index) => (
                <View key={String(row.roomServiceId)} style={{ gap: 12 }}>
                    <View style={ui.between}>
                        <Text style={ui.text}>{String(row.name)}</Text>
                        <Switch accessibilityLabel={String(row.name)} disabled={disabled}
                            value={row.included === true}
                            onValueChange={included => edit(index, { included })} />
                    </View>
                    {row.included === true && <Fields schema="ServiceTerm" fields={fields}
                        values={row} errors={errors} prefix={`serviceTerms.${selectedIndex++}.`}
                        onChange={next => edit(index, next)} disabled={disabled} />}
                </View>
            ))}
        </View>
    );
}

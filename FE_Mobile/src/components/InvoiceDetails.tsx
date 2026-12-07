import React from "react";
import { Text, View } from "react-native";
import type { RecordValue } from "../api/types";
import { isRecord } from "../api/types";
import { colors, fonts, ui } from "../theme";
import { money } from "../utils/format";
import { dateLabel, roomName, text } from "../features/presentation";
import {
    parseSnapshot,
    periodLabel,
} from "../features/management-presentation";
import { displayFieldValue } from "../features/forms/labels";
import { StatusTag } from "./ResourceCards";

export function InvoiceDetails({ data }: { data: RecordValue }) {
    const items = Array.isArray(data.items) ? data.items.filter(isRecord) : [];
    const payer = parseSnapshot(data.payerSnapshot);
    const payerName = text(data.payerName, payer.fullName, payer.name);
    return (
        <View style={{ gap: 16 }}>
            <View style={ui.card}>
                <View style={[ui.between, { flexWrap: "wrap" }]}>
                    <Text style={ui.muted}>
                        Hóa đơn tháng{" "}
                        {periodLabel(data.billingPeriod ?? data.period)}
                    </Text>
                    <StatusTag status={data.status} />
                </View>
                <Text
                    accessibilityRole="header"
                    style={[ui.section, { fontSize: 21 }]}
                >
                    {roomName(data) ?? "Chi tiết thanh toán"}
                </Text>
                {data.total != null ? (
                    <Text
                        style={{
                            fontFamily: fonts.bold,
                            fontSize: 28,
                            lineHeight: 38,
                            color: colors.teal,
                        }}
                    >
                        {money(data.total)}
                    </Text>
                ) : null}
                <Text style={ui.muted}>Tổng tiền hóa đơn</Text>
                <View style={ui.divider} />
                {data.dueDate ? (
                    <View style={ui.between}>
                        <Text style={ui.muted}>Hạn thanh toán</Text>
                        <Text style={[ui.text, { fontFamily: fonts.medium }]}>
                            {dateLabel(data.dueDate)}
                        </Text>
                    </View>
                ) : null}
                {payerName ? (
                    <View style={[ui.between, { alignItems: "flex-start" }]}>
                        <Text style={ui.muted}>Người thanh toán</Text>
                        <Text
                            style={[ui.text, { flex: 1, textAlign: "right" }]}
                        >
                            {payerName}
                        </Text>
                    </View>
                ) : null}
                <Text style={[ui.muted, { fontSize: 11 }]}>
                    {data.invoiceNumber
                        ? `Số hóa đơn: ${data.invoiceNumber}`
                        : `Hóa đơn #${data.id ?? ""}`}
                </Text>
            </View>
            <View style={ui.card}>
                <Text style={ui.section}>Các khoản thu</Text>
                {items.length ? (
                    items.map((item, index) => (
                        <View key={String(item.id ?? index)} style={{ gap: 7 }}>
                            {index > 0 && (
                                <View
                                    style={[ui.divider, { marginVertical: 5 }]}
                                />
                            )}
                            <View
                                style={[
                                    ui.between,
                                    { alignItems: "flex-start" },
                                ]}
                            >
                                <Text
                                    style={[
                                        ui.text,
                                        { flex: 1, fontFamily: fonts.medium },
                                    ]}
                                >
                                    {text(item.name, item.nameSnapshot) ??
                                        displayFieldValue("type", item.type)}
                                </Text>
                                {item.amount != null ? (
                                    <Text
                                        style={[
                                            ui.text,
                                            {
                                                fontFamily: fonts.semibold,
                                                color:
                                                    item.type === "DISCOUNT"
                                                        ? colors.muted
                                                        : colors.ink,
                                            },
                                        ]}
                                    >
                                        {item.type === "DISCOUNT" ? "−" : ""}
                                        {money(item.amount)}
                                    </Text>
                                ) : null}
                            </View>
                            <Text style={ui.muted}>
                                {item.quantity != null
                                    ? `${item.quantity}${item.unit ? ` ${item.unit}` : ""}`
                                    : ""}
                                {item.unitPrice != null
                                    ? ` × ${money(item.unitPrice)}`
                                    : ""}
                            </Text>
                            {item.previousReading != null &&
                            item.currentReading != null ? (
                                <Text style={[ui.muted, { fontSize: 11 }]}>
                                    Chỉ số: {String(item.previousReading)} →{" "}
                                    {String(item.currentReading)}
                                    {item.unit ? ` ${item.unit}` : ""}
                                </Text>
                            ) : null}
                            {item.calculationMethod ? (
                                <Text style={[ui.muted, { fontSize: 11 }]}>
                                    {displayFieldValue(
                                        "calculationMethod",
                                        item.calculationMethod,
                                    )}
                                </Text>
                            ) : null}
                        </View>
                    ))
                ) : (
                    <Text style={ui.muted}>
                        Hóa đơn chưa có khoản thu. Chủ trọ có thể bổ sung khi
                        chỉnh sửa bản nháp.
                    </Text>
                )}
                <View style={ui.divider} />
                <View style={ui.between}>
                    <Text style={[ui.text, { fontFamily: fonts.semibold }]}>
                        Tổng thanh toán
                    </Text>
                    <Text
                        style={[
                            ui.text,
                            { fontFamily: fonts.bold, color: colors.teal },
                        ]}
                    >
                        {data.total != null
                            ? money(data.total)
                            : "Chưa có tổng tiền"}
                    </Text>
                </View>
            </View>
            {data.notes ? (
                <View style={ui.card}>
                    <Text style={ui.section}>Ghi chú</Text>
                    <Text style={ui.text}>{String(data.notes)}</Text>
                </View>
            ) : null}
        </View>
    );
}

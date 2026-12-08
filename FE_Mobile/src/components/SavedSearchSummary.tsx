import React from "react";
import { StyleSheet, Text, View } from "react-native";
import type { RoomSearchParams } from "../../../shared/api/room-saved-search.ts";
import { colors, fonts } from "../theme";
import { money } from "../utils/format";
import { Icon, type IconName } from "./common";

const provinceNames: Partial<Record<string, string>> = { "01": "Hà Nội", "79": "TP. Hồ Chí Minh" };

export function SavedSearchSummary({ filters }: { filters: RoomSearchParams }) {
    const details: { icon: IconName; text: string }[] = [];
    if (filters.provinceCode)
        details.push({ icon: "map-pin", text: provinceNames[filters.provinceCode] ?? `Tỉnh/thành ${filters.provinceCode}` });
    if (filters.maxRent)
        details.push({ icon: "credit-card", text: `Tối đa ${money(filters.maxRent)}/tháng` });
    if (filters.minArea)
        details.push({ icon: "maximize", text: `Từ ${filters.minArea} m²` });
    for (const amenity of filters.amenities?.split(",").map(value => value.trim()).filter(Boolean) ?? [])
        details.push({ icon: "check", text: amenity });
    if (filters.radiusKm)
        details.push({ icon: "navigation", text: `Trong ${filters.radiusKm} km` });

    return <View accessibilityLabel="Tìm kiếm đã lưu" style={styles.card}>
        <View style={styles.header}>
            <View style={styles.icon}><Icon name="bookmark" size={18} /></View>
            <View style={styles.heading}>
                <Text style={styles.title}>Tìm kiếm đã lưu</Text>
                <Text style={styles.subtitle}>Đang dùng tìm kiếm đã lưu</Text>
            </View>
            <Icon name="check-circle" size={18} />
        </View>
        {Boolean(filters.q) && <View style={styles.query}>
            <Icon name="search" size={14} color={colors.muted} />
            <Text numberOfLines={2} style={styles.queryText}>{filters.q}</Text>
        </View>}
        {details.length > 0 && <View style={styles.details}>
            {details.map((detail, index) => <View key={`${detail.icon}:${index}`} style={styles.chip}>
                <Icon name={detail.icon} size={13} />
                <Text style={styles.chipText}>{detail.text}</Text>
            </View>)}
        </View>}
    </View>;
}

const styles = StyleSheet.create({
    card: { padding: 14, gap: 12, backgroundColor: colors.soft, borderRadius: 16, borderWidth: 1, borderColor: "#D6E5DD" },
    header: { flexDirection: "row", alignItems: "center", gap: 10 },
    icon: { width: 36, height: 36, borderRadius: 12, backgroundColor: colors.white, alignItems: "center", justifyContent: "center" },
    heading: { flex: 1, minWidth: 0, gap: 2 },
    title: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 21, color: colors.teal },
    subtitle: { fontFamily: fonts.regular, fontSize: 11, lineHeight: 17, color: colors.muted },
    query: { flexDirection: "row", alignItems: "center", gap: 8 },
    queryText: { flex: 1, fontFamily: fonts.medium, fontSize: 12, lineHeight: 19, color: colors.ink },
    details: { flexDirection: "row", flexWrap: "wrap", gap: 7 },
    chip: { flexDirection: "row", alignItems: "center", maxWidth: "100%", gap: 6, paddingHorizontal: 9, paddingVertical: 7, borderRadius: 10, backgroundColor: colors.white },
    chipText: { flexShrink: 1, fontFamily: fonts.medium, fontSize: 11, lineHeight: 17, color: colors.teal },
});

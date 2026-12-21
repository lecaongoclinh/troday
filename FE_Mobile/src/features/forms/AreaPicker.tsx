import React, { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { Button, ErrorState, Loading } from "../../components/common";
import { useApi } from "../../hooks/useApi";
import { colors, ui } from "../../theme";
import {
    areaCatalogEndpoint, areaDisplayLabel, areaFields, areaSelectionError, readAreaFields, readAreas, searchAreas,
    type Area, type AreaFields,
} from "../../../../shared/api/areas.ts";

export function AreaPicker({ label, value, onChange, onPendingChange, required = false, disabled, error, mode = "search", provinceOnly = false }: {
    label: string;
    value: unknown;
    onChange: (area: AreaFields) => void;
    onPendingChange: (pending: boolean) => void;
    required?: boolean;
    disabled?: boolean;
    error?: string;
    mode?: "search" | "hierarchical";
    provinceOnly?: boolean;
}) {
    const [query, setQuery] = useState<string | null>(null);
    const [provinceQuery, setProvinceQuery] = useState<string | null>(null);
    const [localityQuery, setLocalityQuery] = useState<string | null>(null);
    const catalog = useApi(areaCatalogEndpoint);
    const areas = readAreas(catalog.result?.data);
    const saved = readAreaFields(value);
    const display = areaDisplayLabel(areas, saved);
    const provinces = areas.filter(area => area.code === area.provinceCode);
    const choices = query?.trim() ? searchAreas(provinceOnly ? provinces : areas, query) : [];
    const localities = areas.filter(area => area.provinceCode === saved.provinceCode && area.code !== area.provinceCode);
    const selectedProvince = provinces.find(area => area.code === saved.provinceCode);
    const selectedLocality = localities.find(area => area.code === saved.localityCode);

    function choose(area?: Area) {
        onChange(areaFields(area));
        onPendingChange(false);
        setQuery(null);
    }

    function chooseProvince(area?: Area) {
        onChange(areaFields(area));
        onPendingChange(false);
        setProvinceQuery(null);
        setLocalityQuery(null);
    }

    function chooseLocality(area?: Area) {
        onChange(areaFields(area || selectedProvince));
        onPendingChange(false);
        setProvinceQuery(null);
        setLocalityQuery(null);
    }

    if (mode === "hierarchical") {
        const provinceMatches = provinceQuery?.trim() ? searchAreas(provinces, provinceQuery) : [];
        const localityMatches = localityQuery?.trim() ? searchAreas(localities, localityQuery) : [];
        const chosenProvinceLabel = selectedProvince?.label || (saved.provinceCode ? "Tỉnh / thành phố đã lưu" : "");
        const chosenLocalityLabel = selectedLocality?.label || (saved.localityCode ? saved.areaLabel || "Phường / xã đã lưu" : "");

        return <View style={{ gap: 8 }}>
            <Text style={ui.text}>Tỉnh / thành phố</Text>
            <TextInput accessibilityLabel="Tìm tỉnh / thành phố" style={ui.input}
                value={provinceQuery ?? chosenProvinceLabel} maxLength={120} editable={!disabled}
                placeholder="Nhập tên tỉnh / thành phố để tìm" autoComplete="off"
                onFocus={() => { if (provinceQuery === null) setProvinceQuery(""); }}
                onBlur={() => { if (!provinceQuery?.trim()) setProvinceQuery(null); }}
                onChangeText={text => {
                    setProvinceQuery(text);
                    onPendingChange(Boolean(text.trim() || localityQuery?.trim()));
                }} />
            {provinceQuery?.trim() && <Text style={ui.muted}>{areaSelectionError}</Text>}
            {provinceQuery?.trim() && (catalog.error ? <ErrorState error={catalog.error} retry={catalog.refresh} />
                : !catalog.result ? <Loading />
                : provinceMatches.length ? provinceMatches.map(area => (
                    <Pressable key={area.code} accessibilityRole="button" accessibilityLabel={`Chọn ${area.label}`}
                        disabled={disabled} onPress={() => chooseProvince(area)}
                        style={({ pressed }) => [styles.option, pressed && styles.pressed]}>
                        <Text style={[ui.text, { flex: 1 }]}>{area.label}</Text>
                    </Pressable>
                )) : <Text accessibilityLiveRegion="polite" style={ui.muted}>Không tìm thấy tỉnh / thành phố.</Text>)}
            <Text style={ui.text}>Phường / xã (không bắt buộc)</Text>
            <TextInput accessibilityLabel="Tìm phường / xã" style={ui.input}
                value={localityQuery ?? chosenLocalityLabel} maxLength={120}
                editable={!disabled && Boolean(selectedProvince)}
                placeholder={selectedProvince ? "Nhập tên phường / xã để tìm" : "Chọn tỉnh / thành phố trước"}
                autoComplete="off"
                onFocus={() => { if (localityQuery === null) setLocalityQuery(""); }}
                onBlur={() => { if (!localityQuery?.trim()) setLocalityQuery(null); }}
                onChangeText={text => {
                    setLocalityQuery(text);
                    onPendingChange(Boolean(provinceQuery?.trim() || text.trim()));
                }} />
            {localityQuery?.trim() && <Text style={ui.muted}>{areaSelectionError}</Text>}
            {localityQuery?.trim() && (catalog.error ? <ErrorState error={catalog.error} retry={catalog.refresh} />
                : !catalog.result ? <Loading />
                : localityMatches.length ? localityMatches.map(area => (
                    <Pressable key={area.code} accessibilityRole="button" accessibilityLabel={`Chọn ${area.label}`}
                        disabled={disabled} onPress={() => chooseLocality(area)}
                        style={({ pressed }) => [styles.option, pressed && styles.pressed]}>
                        <Text style={[ui.text, { flex: 1 }]}>{area.label}</Text>
                    </Pressable>
                )) : <Text accessibilityLiveRegion="polite" style={ui.muted}>Không tìm thấy phường / xã trong tỉnh đã chọn.</Text>)}
            {selectedLocality && <Button compact secondary title="Bỏ chọn phường / xã"
                disabled={disabled} onPress={() => chooseLocality()} />}
            {error ? <Text accessibilityRole="alert" style={{ color: colors.red }}>{error}</Text> : null}
        </View>;
    }

    return <View style={{ gap: 6 }}>
        <Text style={ui.text}>{label}</Text>
        <TextInput accessibilityLabel={label} style={ui.input} value={query ?? display} maxLength={120} editable={!disabled}
            placeholder={saved.provinceCode && !display ? "Khu vực đã lưu" : "Tìm tỉnh, thành phố, phường hoặc xã"}
            onFocus={() => { if (query === null) { setQuery(""); onPendingChange(false); } }}
            onBlur={() => { if (!query?.trim()) setQuery(null); }}
            onChangeText={text => {
                const pending = Boolean(text.trim());
                if (!pending) onChange(areaFields());
                onPendingChange(pending);
                setQuery(text);
            }} />
        {error ? <Text accessibilityRole="alert" style={{ color: colors.red }}>{error}</Text>
            : query?.trim() ? <Text style={ui.muted}>{areaSelectionError}</Text> : null}
        {query?.trim() && (catalog.error ? <ErrorState error={catalog.error} retry={catalog.refresh} />
            : !catalog.result ? <Loading />
            : choices.length ? choices.map(area => <Button key={area.code} compact secondary title={area.label}
                disabled={disabled} onPress={() => choose(area)} />)
            : <Text accessibilityLiveRegion="polite" style={ui.muted}>Không tìm thấy khu vực.</Text>)}
        {!required && (saved.areaLabel || saved.provinceCode) && <Button compact secondary title="Bỏ chọn khu vực"
            disabled={disabled} onPress={() => choose()} />}
    </View>;
}

const styles = StyleSheet.create({
    option: { minHeight: 46, paddingHorizontal: 14, paddingVertical: 9, borderWidth: 1, borderColor: colors.line, borderRadius: 12, backgroundColor: colors.white },
    pressed: { opacity: 0.75 },
});

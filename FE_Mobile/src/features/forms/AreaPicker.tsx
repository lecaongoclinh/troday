import React, { useState } from "react";
import { Text, TextInput, View } from "react-native";
import { Button, ErrorState, Loading } from "../../components/common";
import { useApi } from "../../hooks/useApi";
import { colors, ui } from "../../theme";
import {
    areaCatalogEndpoint, areaDisplayLabel, areaFields, areaSelectionError, readAreaFields, readAreas, searchAreas,
    type Area, type AreaFields,
} from "../../../../shared/api/areas.ts";

export function AreaPicker({ label, value, onChange, onPendingChange, required = false, disabled, error }: {
    label: string;
    value: unknown;
    onChange: (area: AreaFields) => void;
    onPendingChange: (pending: boolean) => void;
    required?: boolean;
    disabled?: boolean;
    error?: string;
}) {
    const [query, setQuery] = useState<string | null>(null);
    const catalog = useApi(areaCatalogEndpoint);
    const areas = readAreas(catalog.result?.data);
    const saved = readAreaFields(value);
    const display = areaDisplayLabel(areas, saved);
    const choices = query === null ? [] : searchAreas(areas, query);

    function choose(area?: Area) {
        onChange(areaFields(area));
        onPendingChange(false);
        setQuery(null);
    }

    return <View style={{ gap: 6 }}>
        <Text style={ui.text}>{label}</Text>
        <TextInput accessibilityLabel={label} style={ui.input} value={query ?? display} maxLength={120} editable={!disabled}
            placeholder={saved.provinceCode && !display ? "Khu vực đã lưu" : "Tìm tỉnh, thành phố, phường hoặc xã"}
            onFocus={() => { if (query === null && !display) setQuery(""); }}
            onChangeText={text => {
                const pending = Boolean(text.trim());
                if (!pending) onChange(areaFields());
                onPendingChange(pending);
                setQuery(text);
            }} />
        {error ? <Text accessibilityRole="alert" style={{ color: colors.red }}>{error}</Text>
            : query?.trim() ? <Text style={ui.muted}>{areaSelectionError}</Text> : null}
        {query !== null && (catalog.error ? <ErrorState error={catalog.error} retry={catalog.refresh} />
            : !catalog.result ? <Loading />
            : choices.length ? choices.map(area => <Button key={area.code} compact secondary title={area.label}
                disabled={disabled} onPress={() => choose(area)} />)
            : <Text accessibilityLiveRegion="polite" style={ui.muted}>Không tìm thấy khu vực.</Text>)}
        {!required && (saved.areaLabel || saved.provinceCode) && <Button compact secondary title="Bỏ chọn khu vực"
            disabled={disabled} onPress={() => choose()} />}
    </View>;
}

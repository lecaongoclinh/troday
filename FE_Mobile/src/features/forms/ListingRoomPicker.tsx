import React, { useRef, useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { filterListingChoices, type ListingChoice, type ListingHouse } from "../../../../shared/api/listing-rooms.ts";
import { Icon } from "../../components/common";
import { colors, ui } from "../../theme";

function SearchChoice({ label, placeholder, choices, selected, disabled, onSelect }: {
    label: string;
    placeholder: string;
    choices: ListingChoice[];
    selected?: ListingChoice;
    disabled: boolean;
    onSelect: (id: string) => void;
}) {
    const input = useRef<React.ComponentRef<typeof TextInput>>(null);
    const choosing = useRef(false);
    const [query, setQuery] = useState<string | null>(null);
    const open = query !== null && !disabled;
    const matches = open ? filterListingChoices(choices, query) : [];
    const show = () => setQuery(current => current ?? "");

    return <View style={{ gap: 6 }}>
        <Text style={ui.text}>{label}</Text>
        <View style={{ justifyContent: "center", opacity: disabled ? 0.6 : 1 }}>
            <TextInput ref={input} style={[ui.input, { paddingRight: 38 }]} editable={!disabled}
                accessibilityLabel={`Tìm ${label.toLowerCase()}`} accessibilityState={{ expanded: open, disabled }}
                placeholder={placeholder} autoComplete="off" autoCorrect={false} selectTextOnFocus
                value={selected?.label ?? query ?? ""} onFocus={show} onPressIn={show}
                onChangeText={text => {
                    if (selected) onSelect("");
                    setQuery(text);
                }}
                onBlur={() => { if (!choosing.current) setQuery(null); }} />
            <View pointerEvents="none" style={{ position: "absolute", right: 12 }}>
                <Icon name={open ? "chevron-up" : "chevron-down"} size={17} />
            </View>
        </View>
        {open && <ScrollView nestedScrollEnabled keyboardShouldPersistTaps="handled"
            style={{ maxHeight: 190, borderRadius: 10, borderColor: colors.line, borderWidth: 1 }}>
            {matches.map(item => <Pressable key={item.id} accessibilityRole="button"
                accessibilityLabel={`Chọn ${item.label}`} accessibilityState={{ selected: selected?.id === item.id }}
                onPressIn={() => { choosing.current = true; }}
                onPressOut={() => { choosing.current = false; }}
                onPress={() => { onSelect(item.id); input.current?.blur(); setQuery(null); }}
                style={({ pressed }) => ({ padding: 12, backgroundColor: pressed || selected?.id === item.id ? colors.soft : colors.white })}>
                <Text style={ui.text}>{item.label}</Text>
                {!!item.detail && <Text style={ui.muted}>{item.detail}</Text>}
            </Pressable>)}
            {!matches.length && <Text style={[ui.muted, { padding: 12 }]}>Không tìm thấy {label.toLowerCase()} phù hợp.</Text>}
        </ScrollView>}
    </View>;
}

export function ListingRoomPicker({ houses, house, room, disabled, onSelect }: {
    houses: ListingHouse[];
    house?: ListingHouse;
    room?: ListingChoice;
    disabled: boolean;
    onSelect: (houseId: string, roomId: string) => void;
}) {
    if (!houses.length) return <Text style={ui.muted}>Bạn chưa có nhà trọ. Hãy thêm nhà trọ trước khi đăng tin.</Text>;
    return <>
        <SearchChoice label="Nhà trọ" placeholder="Tìm theo tên hoặc địa chỉ" choices={houses}
            selected={house} disabled={disabled} onSelect={id => { if (id !== house?.id) onSelect(id, ""); }} />
        <SearchChoice key={house?.id} label="Phòng" placeholder={house ? "Tìm theo mã phòng" : "Chọn nhà trọ trước"}
            choices={house?.rooms ?? []} selected={room} disabled={disabled || !house?.rooms.length}
            onSelect={id => { if (house) onSelect(house.id, id); }} />
        {house && !house.rooms.length && <Text style={ui.muted}>Nhà trọ này chưa có phòng. Hãy chọn nhà khác hoặc thêm phòng.</Text>}
    </>;
}

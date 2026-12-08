import React from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import type { RecordValue } from "../../api/types";
import { colors, ui } from "../../theme";
import { dateVN } from "../../utils/format";
import { ViewingTimeInput } from "./ViewingTimeInput";

const durations = [30, 60, 90, 120];

export function ViewingScheduleFields({ values, errors, disabled, onChange }: {
    values: RecordValue;
    errors: Record<string, string>;
    disabled: boolean;
    onChange: (field: "startsAt" | "durationMinutes" | "notes", value: string | number) => void;
}) {
    const [date = "", clock = ""] = String(values.startsAt ?? "").split("T");
    const time = clock.match(/^\d{2}:\d{2}/)?.[0] ?? "";
    const setStart = (day: string, hour: string) => onChange("startsAt", `${day}T${hour}:00+07:00`);

    return <View style={{ gap: 14 }}>
        <View style={{ flexDirection: "row", gap: 10 }}>
            <View style={{ flex: 1, minWidth: 0, gap: 5 }}>
                <Text style={ui.text}>Ngày xem</Text>
                <ViewingTimeInput mode="date" label="Ngày xem" value={date} disabled={disabled} minimumDate={dateVN()}
                    onChange={day => setStart(day, time)} />
            </View>
            <View style={{ flex: 1, minWidth: 0, gap: 5 }}>
                <Text style={ui.text}>Giờ hẹn</Text>
                <ViewingTimeInput mode="time" label="Giờ hẹn" value={time} disabled={disabled} onChange={hour => setStart(date, hour)} />
            </View>
        </View>
        {!!errors.startsAt && <Text accessibilityRole="alert" style={ui.error}>{errors.startsAt}</Text>}
        <View style={{ gap: 5 }}>
            <Text style={ui.text}>Thời lượng</Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                {durations.map(minutes => {
                    const selected = Number(values.durationMinutes) === minutes;
                    return <Pressable key={minutes} accessibilityRole="radio" accessibilityLabel={`${minutes} phút`}
                        accessibilityState={{ checked: selected, disabled }} disabled={disabled}
                        onPress={() => onChange("durationMinutes", minutes)}
                        style={{ minHeight: 44, justifyContent: "center", paddingHorizontal: 9, borderRadius: 9,
                            backgroundColor: selected ? colors.teal : colors.soft }}>
                        <Text style={[ui.text, { color: selected ? colors.white : colors.teal }]}>{minutes} phút</Text>
                    </Pressable>;
                })}
            </View>
            {!!errors.durationMinutes && <Text accessibilityRole="alert" style={ui.error}>{errors.durationMinutes}</Text>}
        </View>
        <View style={{ gap: 5 }}>
            <Text style={ui.text}>Lời nhắn</Text>
            <TextInput accessibilityLabel="Lời nhắn" placeholder="Lời nhắn cho người nhận (không bắt buộc)"
                placeholderTextColor={colors.muted} editable={!disabled} multiline maxLength={2000}
                style={[ui.input, { minHeight: 86, textAlignVertical: "top" }]}
                value={String(values.notes ?? "")} onChangeText={notes => onChange("notes", notes)} />
            {!!errors.notes && <Text accessibilityRole="alert" style={ui.error}>{errors.notes}</Text>}
        </View>
    </View>;
}

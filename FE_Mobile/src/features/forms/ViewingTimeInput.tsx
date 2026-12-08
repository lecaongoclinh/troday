import React, { useState } from "react";
import { Platform, Pressable, Text } from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { Icon } from "../../components/common";
import { ui } from "../../theme";
import { dateVN } from "../../utils/format";
import { dateLabel, timeLabel } from "../presentation";

export type ViewingTimeInputProps = {
    mode: "date" | "time";
    label: string;
    value: string;
    disabled: boolean;
    minimumDate?: string;
    maximumDate?: string;
    onChange: (value: string) => void;
};

export function ViewingTimeInput({ mode, label, value, disabled, minimumDate, maximumDate, onChange }: ViewingTimeInputProps) {
    const [open, setOpen] = useState(false);
    const ios = Platform.OS === "ios";
    const today = dateVN();
    const initial = mode === "date" ? `${value}T00:00:00+07:00` : `${today}T${value}:00+07:00`;
    const selected = Number.isFinite(Date.parse(initial)) ? new Date(initial) : new Date();
    const display = mode === "date" ? dateLabel(value) : value;

    return <>
        {!ios && (
            <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityValue={{ text: display }}
                disabled={disabled} onPress={() => setOpen(true)} style={[ui.input, ui.row, { paddingHorizontal: 9, gap: 6 }]}>
                <Icon name={mode === "date" ? "calendar" : "clock"} size={16} />
                <Text style={ui.text}>{display}</Text>
            </Pressable>
        )}
        {(ios || open) && (
            <DateTimePicker mode={mode} value={selected} accessibilityLabel={label}
                display={ios ? "compact" : "default"} disabled={disabled}
                minimumDate={mode === "date" && minimumDate ? new Date(`${minimumDate}T00:00:00+07:00`) : undefined}
                maximumDate={mode === "date" && maximumDate ? new Date(`${maximumDate}T23:59:59+07:00`) : undefined}
                timeZoneName="Asia/Ho_Chi_Minh" is24Hour
                onDismiss={() => setOpen(false)}
                onValueChange={(_, date) => {
                    setOpen(false);
                    onChange(mode === "date" ? dateVN(date) : timeLabel(date.toISOString()));
                }} />
        )}
    </>;
}

import React from "react";
import { colors } from "../../theme";
import type { ViewingTimeInputProps } from "./ViewingTimeInput";

export function ViewingTimeInput({ mode, label, value, disabled, minimumDate, maximumDate, onChange }: ViewingTimeInputProps) {
    return <input type={mode} aria-label={label} value={value} disabled={disabled}
        min={mode === "date" ? minimumDate : undefined} max={mode === "date" ? maximumDate : undefined}
        onChange={event => onChange(event.currentTarget.value)}
        style={{
            width: "100%", minWidth: 0, boxSizing: "border-box", minHeight: 46, padding: "8px 10px",
            border: `1px solid ${colors.line}`, borderRadius: 12, backgroundColor: colors.white,
            color: colors.ink, fontFamily: "inherit", fontSize: 14,
        }} />;
}

import { useCallback } from "react";
import { AppState } from "react-native";
import { useFocusEffect } from "@react-navigation/native";

export function useForegroundRefresh(enabled: boolean, refresh: () => void) {
    useFocusEffect(useCallback(() => {
        if (!enabled) return;
        const timer = setInterval(() => {
            if (AppState.currentState === "active" || AppState.currentState === null)
                refresh();
        }, 15000);
        return () => clearInterval(timer);
    }, [enabled, refresh]));
}

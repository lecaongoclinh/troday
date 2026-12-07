import React, { useEffect, useRef, useState } from "react";
import { Platform, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../navigation/types";
import { endpoint, allowed } from "../api/catalog";
import { useApp } from "../contexts/AppContext";
import { colors } from "../theme";

export function FavoriteButton({ postId, title, saved, loading, onReload }: {
    postId: string;
    title: string;
    saved?: boolean;
    loading?: boolean;
    onReload?: () => void;
}) {
    const { client, user, role, invalidate, notify } = useApp();
    const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
    const [isSaved, setSaved] = useState(saved ?? false);
    const [busy, setBusy] = useState(false);
    const pending = useRef(false);
    useEffect(() => {
        if (!pending.current || !user) setSaved(user ? saved ?? false : false);
    }, [saved, user?.id, client.baseUrl, postId]);

    async function toggle() {
        if (pending.current) return;
        if (!user) {
            navigation.navigate("Auth", { mode: "login" });
            return;
        }
        const operation = endpoint(isSaved ? 61 : 60);
        if (!allowed(operation, user.roles, role)) {
            notify("Vui lòng chọn vai trò người thuê để lưu tin phòng.");
            return;
        }
        if (saved === undefined) {
            notify("Chưa tải được danh sách tin đã lưu. Vui lòng thử lại.");
            onReload?.();
            return;
        }
        pending.current = true;
        setBusy(true);
        setSaved(!isSaved);
        try {
            await client.request(operation, { params: { postId } });
            invalidate();
            notify(isSaved ? "Đã bỏ lưu tin phòng." : "Đã lưu tin phòng.");
        } catch (error) {
            setSaved(isSaved);
            notify(error instanceof Error ? error.message : "Không cập nhật được tin đã lưu.");
            onReload?.();
        } finally {
            pending.current = false;
            setBusy(false);
        }
    }

    const disabled = busy || (Boolean(user) && Boolean(loading));
    return <Pressable
        accessibilityRole="button"
        accessibilityLabel={isSaved ? "Bỏ lưu tin" : "Lưu tin"}
        accessibilityHint={title}
        accessibilityState={{ selected: isSaved, busy: disabled, disabled }}
        {...(Platform.OS === "web" ? { "aria-pressed": isSaved, "aria-busy": disabled } : {})}
        disabled={disabled}
        onPress={() => void toggle()}
        hitSlop={6}
        style={({ pressed }) => ({
            position: "absolute", top: 12, right: 12,
            width: 44, height: 44, borderRadius: 22,
            alignItems: "center", justifyContent: "center",
            backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line,
            opacity: pressed ? 0.8 : 1,
        })}
    >
        <Ionicons name={isSaved ? "heart" : "heart-outline"} size={24} color={isSaved ? colors.red : colors.ink} />
    </Pressable>;
}

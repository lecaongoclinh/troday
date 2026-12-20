import React, { useRef, useState } from "react";
import { View, Text } from "react-native";
import { randomUUID } from "expo-crypto";
import { useApp } from "../contexts/AppContext";
import { endpoint } from "../api/catalog";
import { ApiError } from "../api/client";
import type { RecordValue } from "../api/types";
import { MutationAttempt } from "../features/forms/attempt";
import { Button } from "./common";
import type { IconName } from "./common";
import { ui } from "../theme";

export function QuickActionButton({
    id,
    title,
    shortTitle,
    stacked,
    params,
    body,
    onSuccess,
    announceSuccess = true,
    icon,
    secondary = true,
}: {
    id: number;
    title: string;
    shortTitle?: string;
    stacked?: boolean;
    params?: Record<string, string>;
    body?: RecordValue;
    onSuccess?: (data: unknown) => void;
    announceSuccess?: boolean;
    icon?: IconName;
    secondary?: boolean;
}) {
    const { client, invalidate, notify } = useApp();
    const attempt = useRef(new MutationAttempt(randomUUID));
    const [busy, setBusy] = useState(false),
        [error, setError] = useState<ApiError>();
    async function run() {
        if (attempt.current.busy) return;
        setError(undefined);
        setBusy(true);
        try {
            const key = attempt.current.begin({ id, params, body });
            const result = await client.request(endpoint(id), {
                params,
                body,
                idempotencyKey: key,
            });
            attempt.current.finish();
            attempt.current = new MutationAttempt(randomUUID);
            invalidate();
            if (announceSuccess)
                notify(
                    id === 60
                        ? "Đã lưu tin phòng."
                        : id === 61
                          ? "Đã bỏ lưu tin phòng."
                          : "Đã cập nhật.",
                );
            onSuccess?.(result.data);
        } catch (caught) {
            const err =
                caught instanceof ApiError
                    ? caught
                    : new ApiError(
                          "Chưa thực hiện được thao tác. Vui lòng thử lại.",
                      );
            attempt.current.finish(err.ambiguous);
            if (!err.ambiguous)
                attempt.current = new MutationAttempt(randomUUID);
            setError(err);
        } finally {
            setBusy(false);
        }
    }
    return (
        <View style={{ gap: 8 }}>
            <Button
                title={title}
                shortTitle={shortTitle}
                stacked={stacked}
                icon={icon}
                secondary={secondary}
                loading={busy}
                onPress={() => void run()}
            />
            {error && (
                <Text accessibilityRole="alert" style={ui.error}>
                    {error.ambiguous
                        ? "Chưa rõ kết quả do kết nối gián đoạn. Bạn có thể thử lại cùng thao tác."
                        : error.message}
                </Text>
            )}
        </View>
    );
}

import React, { useState } from "react";
import { Image, Pressable, Text, View } from "react-native";
import type { RecordValue } from "../api/types";
import { safeHttpUrl } from "../api/client";
import { useApp } from "../contexts/AppContext";
import { colors, fonts, ui } from "../theme";
import { managementModel } from "../features/management-presentation";
import { Icon, Tag } from "./common";
import type { IconName } from "./common";
import { StatusTag } from "./ResourceCards";

export function InlineActions({
    actions,
}: {
    actions: { id: number; title: string; onPress: () => void }[];
}) {
    if (!actions.length) return null;
    return (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {actions.map((action) => {
                const danger = [55, 74, 75, 94, 120, 122, 123, 125].includes(
                    action.id,
                );
                return (
                    <Pressable
                        key={`${action.id}:${action.title}`}
                        accessibilityRole="button"
                        accessibilityLabel={action.title}
                        onPress={action.onPress}
                        style={({ pressed }) => [
                            {
                                minHeight: 44,
                                justifyContent: "center",
                                paddingHorizontal: 12,
                                paddingVertical: 9,
                                borderRadius: 10,
                                backgroundColor: danger
                                    ? colors.redSoft
                                    : colors.soft,
                            },
                            pressed && { opacity: 0.7 },
                        ]}
                    >
                        <Text
                            style={{
                                fontFamily: fonts.medium,
                                fontSize: 12,
                                color: danger ? colors.red : colors.teal,
                            }}
                        >
                            {action.title}
                        </Text>
                    </Pressable>
                );
            })}
        </View>
    );
}
export function ManagementCard({
    data,
    kind,
    onPress,
    footer,
    details,
}: {
    data: RecordValue;
    kind: string;
    onPress?: () => void;
    footer?: React.ReactNode;
    details?: React.ReactNode;
}) {
    const [expanded, setExpanded] = useState(false);
    const { baseUrl } = useApp();
    const model = managementModel(kind, data);
    const image =
        kind === "post" && Array.isArray(data.images)
            ? data.images
                  .map((value) => safeHttpUrl(value, baseUrl))
                  .find(Boolean)
            : undefined;
    return (
        <View style={[ui.card, { gap: 12 }]}>
            <Pressable
                accessibilityRole="button"
                accessibilityLabel={
                    onPress
                        ? `Xem ${model.title}`
                        : `${expanded ? "Thu gọn" : "Xem thông tin"} ${model.title}`
                }
                accessibilityState={!onPress ? { expanded } : undefined}
                onPress={onPress ?? (() => setExpanded((value) => !value))}
                style={({ pressed }) => [
                    { gap: 10 },
                    pressed && { opacity: 0.75 },
                ]}
            >
                <View
                    style={{
                        flexDirection: "row",
                        gap: 10,
                        alignItems: "flex-start",
                    }}
                >
                    {image ? (
                        <Image
                            source={{ uri: image }}
                            style={{ width: 46, height: 46, borderRadius: 10 }}
                            accessibilityLabel="Ảnh tin đăng"
                        />
                    ) : (
                        <View
                            style={{
                                width: 34,
                                height: 34,
                                borderRadius: 10,
                                backgroundColor: colors.soft,
                                justifyContent: "center",
                                alignItems: "center",
                            }}
                        >
                            <Icon name={model.icon as IconName} size={17} />
                        </View>
                    )}
                    <View style={{ flex: 1, gap: 4, minWidth: 0 }}>
                        <Text
                            style={{
                                fontFamily: fonts.semibold,
                                fontSize: 15,
                                lineHeight: 22,
                                color: colors.ink,
                            }}
                        >
                            {model.title}
                        </Text>
                        {model.subtitle ? (
                            <Text style={[ui.muted, { fontSize: 11 }]}>
                                {model.subtitle}
                            </Text>
                        ) : null}
                    </View>
                </View>
                {(model.status || model.statusText) && (
                    <View style={{ alignSelf: "flex-start" }}>
                        {model.statusText ? (
                            <Tag
                                text={model.statusText}
                                tone={
                                    data.active === false ||
                                    data.isRead === true
                                        ? "muted"
                                        : "normal"
                                }
                            />
                        ) : (
                            <StatusTag status={model.status} />
                        )}
                    </View>
                )}
                {model.primary && (
                    <Text
                        style={{
                            fontFamily: fonts.semibold,
                            fontSize: kind === "invoice" ? 23 : 17,
                            lineHeight: 30,
                            color: colors.teal,
                        }}
                    >
                        {model.primary}
                    </Text>
                )}
                {model.lines.map(([label, value]) => (
                    <View
                        key={label}
                        style={{
                            flexDirection: "row",
                            alignItems: "flex-start",
                            gap: 12,
                        }}
                    >
                        <Text style={[ui.muted, { flex: 1, fontSize: 11 }]}>
                            {label}
                        </Text>
                        <Text
                            style={[
                                ui.text,
                                {
                                    flex: 1.4,
                                    fontSize: 12,
                                    lineHeight: 20,
                                    textAlign: "right",
                                },
                            ]}
                        >
                            {value}
                        </Text>
                    </View>
                ))}
                {model.caption ? (
                    <Text
                        style={[ui.muted, { fontSize: 11 }]}
                        numberOfLines={expanded ? undefined : 2}
                    >
                        {model.caption}
                    </Text>
                ) : null}
                <View style={[ui.between, { paddingTop: 2 }]}>
                    <Text
                        style={{
                            fontFamily: fonts.medium,
                            fontSize: 11,
                            color: colors.teal,
                        }}
                    >
                        {onPress
                            ? "Xem chi tiết"
                            : expanded
                              ? "Thu gọn"
                              : "Thông tin chi tiết"}
                    </Text>
                    <Icon
                        name={
                            onPress
                                ? "chevron-right"
                                : expanded
                                  ? "chevron-up"
                                  : "chevron-down"
                        }
                        size={15}
                    />
                </View>
            </Pressable>
            {!onPress && expanded && details ? (
                <>
                    <View style={ui.divider} />
                    {details}
                </>
            ) : null}
            {footer ? (
                <>
                    <View style={ui.divider} />
                    {footer}
                </>
            ) : null}
        </View>
    );
}

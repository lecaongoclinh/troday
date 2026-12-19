import React from "react";
import { View, Text, Image, Pressable, ScrollView } from "react-native";
import { isRecord } from "../api/types";
import { safeHttpUrl } from "../api/client";
import { label, displayFieldValue } from "../features/forms/labels";
import {
    localizeNotification,
    localizeSystemText,
} from "../../../shared/api/presentation.ts";
import { colors, fonts, ui } from "../theme";
import { money, dateTime } from "../utils/format";
import { Icon, Tag } from "./common";
import { useApp } from "../contexts/AppContext";
import { isDisplayField } from "../features/interaction";
import { ResourcePresentation } from "./ResourceCards";
import { dateLabel } from "../features/presentation";
import { ManagementCard } from "./ManagementCard";
import { managementKinds } from "../features/management-presentation";
import { FavoriteButton } from "./FavoriteButton";
const privateKey =
    /(password|token|secret|storageKey|sha256|uploadUrl|downloadUrl|resetGrant)/i;
const moneyKeys = new Set([
    "rentAmount",
    "depositAmount",
    "unitPrice",
    "total",
    "unpaidAmount",
    "budgetMin",
    "budgetMax",
    "unitPriceOverride",
]);
export function RecordDetails({
    data,
    depth = 0,
    fieldName = "",
}: {
    data: unknown;
    depth?: number;
    fieldName?: string;
}) {
    let displayData =
        isRecord(data) && typeof data.type === "string" && "isRead" in data
            ? localizeNotification(data)
            : data;
    if (isRecord(data) && typeof data.payerSnapshot === "string") {
        try {
            const payer = JSON.parse(data.payerSnapshot);
            if (isRecord(payer) && typeof payer.fullName === "string")
                displayData = {
                    ...(displayData as Record<string, unknown>),
                    payer: payer.fullName,
                };
        } catch {
            /* Older records may not include a readable payer snapshot. */
        }
    }
    if (data === null || data === undefined)
        return <Text style={ui.muted}>Chưa có thông tin.</Text>;
    if (!isRecord(data) && !Array.isArray(data))
        return (
            <Text selectable style={ui.text}>
                {displayFieldValue(fieldName, data)}
            </Text>
        );
    if (depth > 4)
        return (
            <Text style={ui.muted}>Xem thêm ở mục thông tin liên quan.</Text>
        );
    if (Array.isArray(data))
        return (
            <View style={{ gap: 12 }}>
                {data.length ? (
                    data.map((item, i) => (
                        <View
                            key={i}
                            style={
                                isRecord(item)
                                    ? [ui.card, { padding: 13 }]
                                    : undefined
                            }
                        >
                            <RecordDetails
                                data={item}
                                depth={depth + 1}
                                fieldName={fieldName}
                            />
                        </View>
                    ))
                ) : (
                    <Text style={ui.muted}>Chưa có dữ liệu.</Text>
                )}
            </View>
        );
    return (
        <View style={{ gap: 13 }}>
            {Object.entries(displayData as Record<string, unknown>)
                .filter(
                    ([key, value]) =>
                        !privateKey.test(key) && isDisplayField(key, value),
                )
                .map(([key, value]) => {
                    const title = label(key);
                    const nested = isRecord(value) || Array.isArray(value);
                    const stacked =
                        nested ||
                        (typeof value === "string" && value.length > 90);
                    return (
                        <View
                            key={key}
                            style={{
                                gap: stacked ? 8 : 14,
                                flexDirection: stacked ? "column" : "row",
                                alignItems: "flex-start",
                                paddingVertical: 4,
                            }}
                        >
                            <Text
                                style={[
                                    ui.muted,
                                    { fontSize: 12 },
                                    !stacked && { flex: 1 },
                                ]}
                            >
                                {title}
                            </Text>
                            {nested ? (
                                <RecordDetails
                                    data={value}
                                    depth={depth + 1}
                                    fieldName={key}
                                />
                            ) : (
                                <Text
                                    selectable
                                    style={[
                                        ui.text,
                                        {
                                            fontFamily: fonts.medium,
                                            fontSize: 13,
                                        },
                                        !stacked && {
                                            flex: 1.25,
                                            textAlign: "right",
                                        },
                                    ]}
                                >
                                    {moneyKeys.has(key)
                                        ? money(value)
                                        : /(At)$/.test(key) &&
                                            typeof value === "string"
                                          ? dateTime(value)
                                          : typeof value === "string" &&
                                              /^\d{4}-\d{2}-\d{2}$/.test(value)
                                            ? dateLabel(value)
                                            : key === "endReason" &&
                                                typeof value === "string"
                                              ? localizeSystemText(value)
                                              : displayFieldValue(key, value)}
                                </Text>
                            )}
                        </View>
                    );
                })}
        </View>
    );
}
export function ResourceCard({
    data,
    onPress,
    kind,
    explanations,
    footer,
}: {
    data: unknown;
    onPress?: () => void;
    kind?: string;
    explanations?: string[];
    footer?: React.ReactNode;
}) {
    const raw = isRecord(data) ? data : {};
    const item = "isRead" in raw ? localizeNotification(raw) : raw;
    if (managementKinds.has(kind ?? ""))
        return (
            <ManagementCard
                data={item}
                kind={kind!}
                onPress={onPress}
                footer={footer}
                details={<RecordDetails data={item} />}
            />
        );
    if (
        [
            "viewing",
            "viewing-proposal",
            "conversation",
            "contract",
            "roommate",
        ].includes(kind ?? "")
    )
        return (
            <ResourcePresentation
                data={item}
                kind={kind!}
                onPress={onPress}
                explanations={explanations}
                footer={footer}
            />
        );
    const title = String(
        item.title ??
            item.name ??
            item.fullName ??
            item.number ??
            item.contractNumber ??
            item.code ??
            (item.id ? `Thông tin #${item.id}` : "Thông tin"),
    );
    const subtitle =
        typeof item.address === "string"
            ? item.address
            : typeof item.content === "string"
              ? item.content
              : undefined;
    return (
        <Pressable
            accessibilityRole={onPress ? "button" : undefined}
            accessibilityLabel={onPress ? `Xem ${title}` : undefined}
            disabled={!onPress}
            onPress={onPress}
            style={[ui.card, { gap: 10 }]}
        >
            <View
                style={[
                    ui.between,
                    { alignItems: "flex-start", flexWrap: "wrap" },
                ]}
            >
                <View style={[ui.row, { flex: 1, minWidth: 120, gap: 9 }]}>
                    <Icon
                        name={
                            kind === "house"
                                ? "home"
                                : kind === "contract"
                                  ? "file-text"
                                  : kind === "invoice"
                                    ? "credit-card"
                                    : kind === "conversation"
                                      ? "message-circle"
                                      : "folder"
                        }
                        size={18}
                    />
                    <Text
                        style={[
                            ui.section,
                            { flex: 1, fontSize: 15, lineHeight: 23 },
                        ]}
                    >
                        {title}
                    </Text>
                </View>
                {typeof item.status === "string" && (
                    <Tag
                        text={displayFieldValue("status", item.status)}
                        tone={
                            ["PENDING", "PENDING_REVIEW", "UNPAID"].includes(
                                item.status,
                            )
                                ? "warning"
                                : "normal"
                        }
                    />
                )}
            </View>
            {subtitle && (
                <Text numberOfLines={2} style={ui.muted}>
                    {subtitle}
                </Text>
            )}
            <View style={ui.between}>
                <Text
                    style={[
                        ui.text,
                        { color: colors.teal, fontFamily: fonts.semibold },
                    ]}
                >
                    {item.total !== undefined
                        ? money(item.total)
                        : item.rentAmount !== undefined
                          ? money(item.rentAmount)
                          : item.startsAt
                            ? dateTime(item.startsAt)
                            : item.period
                              ? String(item.period)
                              : ""}
                </Text>
                {onPress && <Icon name="arrow-up-right" size={18} />}
            </View>
        </Pressable>
    );
}
export function PostCard({
    data,
    onPress,
    saved,
    favoriteLoading,
    onReloadFavorites,
}: {
    data: unknown;
    onPress: () => void;
    saved?: boolean;
    favoriteLoading?: boolean;
    onReloadFavorites?: () => void;
}) {
    const { baseUrl } = useApp();
    if (!isRecord(data)) return null;
    const room = isRecord(data.room) ? data.room : {};
    // images item DTO is not defined in the draft. Only literal URL strings are rendered.
    const image = Array.isArray(data.images)
        ? data.images.map((value) => safeHttpUrl(value, baseUrl)).find(Boolean)
        : undefined;
    return (
        <View
            style={{
                backgroundColor: colors.white,
                borderWidth: 1,
                borderColor: colors.line,
                borderRadius: 22,
                overflow: "hidden",
            }}
        >
            <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Xem ${String(data.title ?? "phòng")}`}
                onPress={onPress}
            >
                {image ? (
                    <Image
                        accessibilityLabel={String(data.title ?? "Ảnh phòng")}
                        source={{ uri: image }}
                        style={{
                            height: 200,
                            width: "100%",
                            backgroundColor: colors.soft,
                        }}
                    />
                ) : (
                    <View
                        style={{
                            height: 145,
                            backgroundColor: colors.soft,
                            alignItems: "center",
                            justifyContent: "center",
                            gap: 10,
                        }}
                    >
                        <Icon name="home" size={35} />
                        <Text style={ui.muted}>Chưa có ảnh hiển thị</Text>
                    </View>
                )}
                <View style={{ padding: 18, gap: 12 }}>
                    <Text style={[ui.section, { fontSize: 16 }]}>
                        {String(data.title ?? "Tin phòng")}
                    </Text>
                    <View style={ui.row}>
                        <Icon name="maximize" size={14} />
                        <Text style={ui.muted}>
                            {room.area !== undefined
                                ? `${room.area} m²`
                                : "Chưa có diện tích"}
                        </Text>
                        {room.capacity !== undefined && (
                            <>
                                <Text style={ui.muted}>·</Text>
                                <Text style={ui.muted}>
                                    {String(room.capacity)} người
                                </Text>
                            </>
                        )}
                    </View>
                    <View style={ui.divider} />
                    <View style={ui.between}>
                        <View style={ui.row}>
                            <Text
                                style={{
                                    fontFamily: fonts.bold,
                                    color: colors.teal,
                                    fontSize: 19,
                                }}
                            >
                                {money(room.rentAmount)}
                            </Text>
                            <Text style={ui.muted}>/ tháng</Text>
                        </View>
                        <Icon name="arrow-up-right" />
                    </View>
                </View>
            </Pressable>
            {typeof data.id === "string" && <FavoriteButton
                postId={data.id}
                title={String(data.title ?? "Tin phòng")}
                saved={saved}
                loading={favoriteLoading}
                onReload={onReloadFavorites}
            />}
        </View>
    );
}

export function PostDetails({ data, actions, reviewMode = false }: { data: Record<string, unknown>; actions?: React.ReactNode; reviewMode?: boolean }) {
    const { baseUrl } = useApp();
    const room = isRecord(data.room) ? data.room : {};
    const house = isRecord(data.house) ? data.house : {};
    const photos = Array.isArray(data.images)
        ? data.images
              .map((value) => safeHttpUrl(value, baseUrl))
              .filter(Boolean)
        : [];
    return (
        <View style={{ gap: 16 }}>
            {photos.length > 0 && (
                <ScrollView
                    horizontal
                    style={{ width: "100%", maxWidth: "100%", minWidth: 0, flexGrow: 0, flexShrink: 1 }}
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{ gap: 12 }}
                >
                    {photos.map((uri) => (
                        <Image
                            key={uri}
                            accessibilityLabel="Ảnh phòng trọ"
                            source={{ uri }}
                            style={{
                                width: 290,
                                height: 210,
                                borderRadius: 18,
                                backgroundColor: colors.soft,
                            }}
                        />
                    ))}
                </ScrollView>
            )}
            <View style={ui.card}>
                <Text style={ui.section}>{String(data.title ?? "Tin đăng")}</Text>
                {reviewMode && data.status != null && <Tag text={displayFieldValue("status", data.status)} />}
                {reviewMode && typeof data.createdAt === "string" && <Text style={ui.muted}>Ngày gửi: {dateTime(data.createdAt)}</Text>}
                {!reviewMode && !!house.address && <Text style={ui.muted}>{String(house.address)}</Text>}
                {!reviewMode && <Text style={[ui.section, { color: colors.teal }]}>{money(room.rentAmount ?? data.rentAmount)} / tháng</Text>}
                {!reviewMode && room.depositAmount != null && <Text style={ui.muted}>Tiền cọc: {money(room.depositAmount)}</Text>}
                {!reviewMode && <View style={ui.row}>
                    {room.area != null && <Tag text={`${room.area} m²`} />}
                    {room.capacity != null && <Tag text={`${room.capacity} người`} />}
                </View>}
                {actions}
                {reviewMode && !!data.content && <Text style={ui.text}>{String(data.content)}</Text>}
                {Array.isArray(data.amenities) && data.amenities.length > 0 && (
                    <View
                        style={{
                            flexDirection: "row",
                            flexWrap: "wrap",
                            gap: 8,
                        }}
                    >
                        {data.amenities.map((amenity, i) => (
                            <Tag key={i} text={String(amenity)} />
                        ))}
                    </View>
                )}
                {!reviewMode && !!data.content && <Text style={ui.text}>{String(data.content)}</Text>}
            </View>
            {reviewMode && (
                <View style={ui.card}>
                    <Text style={ui.section}>Phòng được liên kết</Text>
                    {(room.code ?? room.roomNumber) != null && <Text style={ui.muted}>Phòng: {String(room.code ?? room.roomNumber)}</Text>}
                    {!!house.address && <Text style={ui.muted}>{String(house.address)}</Text>}
                    <Text style={[ui.section, { color: colors.teal }]}>
                        {money(room.rentAmount ?? data.rentAmount)} / tháng
                    </Text>
                    {room.depositAmount != null && (
                        <Text style={ui.muted}>Tiền cọc: {money(room.depositAmount)}</Text>
                    )}
                    <View style={ui.row}>
                        {room.area != null && <Tag text={`${room.area} m²`} />}
                        {room.capacity != null && <Tag text={`${room.capacity} người`} />}
                    </View>
                </View>
            )}
        </View>
    );
}

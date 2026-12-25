import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { RecordValue } from "../api/types";
import { useApp } from "../contexts/AppContext";
import { colors, fonts, ui } from "../theme";
import { money } from "../utils/format";
import { displayFieldValue } from "../features/forms/labels";
import {
    contractLocation,
    conversationName,
    conversationPeer,
    conversationRole,
    dateLabel,
    dateTile,
    messagePreview,
    personName,
    record,
    roomName,
    text,
    timeLabel,
} from "../features/presentation";
import { Icon, Tag } from "./common";
import type { IconName } from "./common";

export function CurrentHomeCard({ contract, onPress }: { contract: RecordValue; onPress: () => void }) {
    const { title, address } = contractLocation(contract);
    const number = text(contract.contractNumber);
    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Xem hợp đồng đang hiệu lực ${number ?? title ?? ""}`.trim()}
            onPress={onPress}
            style={({ pressed }) => [ui.card, { backgroundColor: colors.soft, gap: 10, opacity: pressed ? 0.75 : 1 }]}
        >
            <View style={[ui.between, { flexWrap: "wrap", gap: 8 }]}>
                <View style={ui.row}>
                    <Icon name="home" size={17} color={colors.teal} />
                    <Text style={ui.muted}>Ngôi nhà hiện tại của bạn</Text>
                </View>
                <StatusTag status={contract.status} />
            </View>
            <Text style={[ui.section, { color: colors.teal }]}>
                {title || number || "Phòng đang thuê"}
            </Text>
            {address && <Text style={ui.text}>{address}</Text>}
            <View style={ui.row}>
                <Text style={[ui.text, { color: colors.teal, fontFamily: fonts.semibold, flexShrink: 1 }]}>
                    Xem hợp đồng {number}
                </Text>
                <Icon name="chevron-right" size={16} color={colors.teal} />
            </View>
        </Pressable>
    );
}

export function StatusTag({ status }: { status: unknown }) {
    if (typeof status !== "string" || !status) return null;
    const tone = [
        "PENDING",
        "PENDING_REVIEW",
        "PENDING_CONFIRMATION",
        "UNPAID",
        "WAITING",
        "PENDING_CONSENT",
        "PENDING_LANDLORD",
    ].includes(status)
        ? "warning"
        : [
                "CANCELLED",
                "REJECTED",
                "NO_SHOW",
                "OVERDUE",
                "LOCKED",
                "REVOKED",
            ].includes(status)
          ? "danger"
          : [
                  "EXPIRED",
                  "TERMINATED",
                  "WITHDRAWN",
                  "LEFT",
                  "HIDDEN",
                  "DISABLED",
                  "SUPERSEDED",
              ].includes(status)
            ? "muted"
            : "normal";
    return <Tag text={displayFieldValue("status", status)} tone={tone} />;
}
export function PersonAvatar({
    name,
    icon = "user",
    size = 44,
}: {
    name?: string;
    icon?: IconName;
    size?: number;
}) {
    const initials = name
        ?.trim()
        .split(/\s+/)
        .slice(-2)
        .map((word) => word[0])
        .join("")
        .toLocaleUpperCase("vi-VN");
    return (
        <View
            style={[
                s.avatar,
                { height: size, width: size, borderRadius: size / 2 },
            ]}
        >
            {initials ? (
                <Text style={s.initials}>{initials}</Text>
            ) : (
                <Icon name={icon} size={19} />
            )}
        </View>
    );
}
function Meta({
    icon,
    children,
}: {
    icon: IconName;
    children: React.ReactNode;
}) {
    return (
        <View
            style={{ flexDirection: "row", alignItems: "flex-start", gap: 5 }}
        >
            <View style={{ paddingTop: 3 }}>
                <Icon name={icon} size={13} color={colors.muted} />
            </View>
            <Text style={[ui.muted, { flex: 1, fontSize: 11 }]}>
                {children}
            </Text>
        </View>
    );
}
function Surface({
    title,
    onPress,
    children,
    footer,
}: {
    title: string;
    onPress?: () => void;
    children: React.ReactNode;
    footer?: React.ReactNode;
}) {
    return (
        <View style={ui.card}>
            <Pressable
                accessibilityRole={onPress ? "button" : undefined}
                accessibilityLabel={onPress ? `Xem ${title}` : undefined}
                disabled={!onPress}
                onPress={onPress}
                style={({ pressed }) => [
                    { gap: 13 },
                    pressed && { opacity: 0.72 },
                ]}
            >
                {children}
            </Pressable>
            {footer && (
                <>
                    <View style={ui.divider} />
                    {footer}
                </>
            )}
        </View>
    );
}
export function ResourcePresentation({
    data,
    kind,
    onPress,
    explanations = [],
    footer,
}: {
    data: RecordValue;
    kind: string;
    onPress?: () => void;
    explanations?: string[];
    footer?: React.ReactNode;
}) {
    const { user, role } = useApp();
    const room = record(data.room),
        house = record(data.house);
    const address = text(data.address, house.address, room.address);
    if (kind === "conversation") {
        const title = conversationName(data, user?.id);
        const peerName = text(data.peerName, data.participantName, personName(record(conversationPeer(data, user?.id))));
        const peerRole = conversationRole(data, user?.id, role);
        const message = record(data.lastMessage);
        const preview = Object.keys(message).length
            ? messagePreview(message)
            : (text(data.lastMessageContent) ??
              (data.lastMessageId
                  ? "Mở cuộc trò chuyện để xem tin nhắn"
                  : "Bắt đầu cuộc trò chuyện"));
        const unread = Number(data.unreadCount ?? 0);
        return (
            <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Xem ${title}`}
                accessibilityHint={unread > 0 ? `${unread} tin chưa đọc` : undefined}
                onPress={onPress}
                disabled={!onPress}
                style={({ pressed }) => [
                    s.conversation,
                    pressed && { backgroundColor: colors.soft },
                ]}
            >
                <PersonAvatar
                    name={peerName}
                    icon={data.type === "ROOMMATE" ? "users" : "message-circle"}
                />
                <View style={{ flex: 1, gap: 3, minWidth: 0 }}>
                    <Text style={s.title} numberOfLines={1}>
                        {title}
                    </Text>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                        <Tag text={peerRole} tone={peerRole === "Chủ trọ" ? "warning" : "normal"} />
                        {Number(data.roomCount) > 1
                            ? <Text style={[ui.muted, { fontSize: 11 }]}>{String(data.roomCount)} phòng</Text>
                            : roomName(data) && <Text style={[ui.muted, { fontSize: 11 }]}>{roomName(data)}</Text>}
                    </View>
                    <Text
                        style={[
                            ui.muted,
                            unread > 0 && {
                                color: colors.ink,
                                fontFamily: fonts.bold,
                            },
                        ]}
                        numberOfLines={1}
                    >
                        {preview}
                    </Text>
                </View>
                <View style={{ alignItems: "flex-end", gap: 9 }}>
                    {data.lastMessageAt != null && (
                        <Text style={[ui.muted, { fontSize: 10 }]}>
                            {dateLabel(data.lastMessageAt)}
                        </Text>
                    )}
                    {unread > 0 ? (
                        <View testID="conversation-unread-dot" style={s.unread} />
                    ) : (
                        <Icon
                            name="chevron-right"
                            size={16}
                            color={colors.muted}
                        />
                    )}
                </View>
            </Pressable>
        );
    }
    if (kind === "viewing" || kind === "viewing-proposal") {
        const tile = dateTile(data.startsAt);
        const title = roomName(data) ?? text(data.title) ?? "Lịch xem phòng";
        const contact =
            personName(record(data.tenant)) ??
            personName(record(data.landlord));
        return (
            <Surface
                title={`lịch xem phòng ${dateLabel(data.startsAt)} ${timeLabel(data.startsAt)}`}
                onPress={onPress}
                footer={footer}
            >
                <View style={{ flexDirection: "row", gap: 12 }}>
                    <View style={s.dateTile}>
                        <Text style={s.day}>{tile.day}</Text>
                        <Text style={s.month}>{tile.month}</Text>
                    </View>
                    <View style={{ flex: 1, minWidth: 0, gap: 5 }}>
                        <Text style={[s.title, { color: colors.teal }]}>
                            {timeLabel(data.startsAt)}
                            {data.endsAt ? ` – ${timeLabel(data.endsAt)}` : ""}
                        </Text>
                        <Text style={s.title}>{title}</Text>
                        <Text style={ui.muted}>
                            {address ?? dateLabel(data.startsAt)}
                        </Text>
                    </View>
                </View>
                <View style={ui.divider} />
                <View style={[ui.between, { flexWrap: "wrap", gap: 8 }]}>
                    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                        <StatusTag status={data.status} />
                        {kind === "viewing" && data.status === "COMPLETED" && Boolean(data.rentalDecision) && (
                            <Tag text={displayFieldValue("rentalDecision", data.rentalDecision)} tone="muted" />
                        )}
                    </View>
                    <View style={[ui.row, { gap: 5 }]}>
                        {contact && (
                            <Text style={[ui.muted, { fontSize: 11 }]}>
                                {contact}
                            </Text>
                        )}
                        {onPress && (
                            <>
                                <Text style={s.link}>Chi tiết</Text>
                                <Icon name="chevron-right" size={15} />
                            </>
                        )}
                    </View>
                </View>
            </Surface>
        );
    }
    if (kind === "contract") {
        const location = contractLocation(data);
        const number =
            text(data.contractNumber, data.number) ?? "Hợp đồng thuê phòng";
        return (
            <Surface title={number} onPress={onPress} footer={footer}>
                <View style={[ui.between, { flexWrap: "wrap" }]}>
                    <Text style={s.overline}>Hợp đồng thuê phòng</Text>
                    <StatusTag status={data.status} />
                </View>
                <View style={{ gap: 4 }}>
                    <Text style={[s.title, { fontSize: 16 }]}>
                        {location.title || number}
                    </Text>
                    {location.title && <Text style={ui.muted}>{number}</Text>}
                    {location.address && <Text style={ui.muted}>{location.address}</Text>}
                </View>
                {data.rentAmount != null && (
                    <View
                        style={{
                            flexDirection: "row",
                            alignItems: "baseline",
                            flexWrap: "wrap",
                            gap: 5,
                        }}
                    >
                        <Text style={s.price}>{money(data.rentAmount)}</Text>
                        <Text style={ui.muted}>/ tháng</Text>
                    </View>
                )}
                {(data.startDate != null || data.endDate != null) && (
                    <Meta icon="calendar">
                        {dateLabel(data.startDate)} – {dateLabel(data.endDate)}
                    </Meta>
                )}
                <View style={ui.divider} />
                <View style={ui.between}>
                    <Text style={[ui.muted, { flex: 1 }]}>
                        {data.depositAmount != null
                            ? `Tiền cọc: ${money(data.depositAmount)}`
                            : "Xem điều khoản và người ở"}
                    </Text>
                    <Icon name="chevron-right" size={17} />
                </View>
            </Surface>
        );
    }
    const name = personName(data);
    const location = text(data.preferredLocation);
    const title =
        name ?? (location ? `Tìm bạn tại ${location}` : "Hồ sơ tìm bạn ở ghép");
    const budget =
        data.budgetMin != null && data.budgetMax != null
            ? `${money(data.budgetMin).replace(/ đ$/, "")} – ${money(data.budgetMax)}`
            : data.budgetMax != null
              ? `Đến ${money(data.budgetMax)}`
              : data.budgetMin != null
                ? `Từ ${money(data.budgetMin)}`
                : "Chưa cập nhật ngân sách";
    return (
        <Surface title={title} onPress={onPress} footer={footer}>
            <View style={ui.row}>
                <PersonAvatar name={name} icon="users" size={48} />
                <View style={{ flex: 1, gap: 3 }}>
                    <Text style={[s.title, { fontSize: 16 }]}>{title}</Text>
                    <Text style={ui.muted}>
                        {text(data.occupation, data.university) ??
                            displayFieldValue(
                                "housingStatus",
                                data.housingStatus,
                            )}
                    </Text>
                </View>
            </View>
            <View style={{ gap: 4 }}>
                <Text style={s.overline}>Ngân sách mỗi tháng</Text>
                <Text style={[s.title, { color: colors.teal, fontSize: 16 }]}>
                    {budget}
                </Text>
            </View>
            {name && location && <Meta icon="map-pin">{location}</Meta>}
            {explanations.length > 0 && (
                <View style={{ gap: 6 }}>
                    {explanations.slice(0, 3).map((reason) => (
                        <View
                            key={reason}
                            style={{ flexDirection: "row", gap: 6 }}
                        >
                            <View style={{ paddingTop: 3 }}>
                                <Icon name="check" size={13} />
                            </View>
                            <Text style={[ui.muted, { flex: 1, fontSize: 11 }]}>
                                {reason}
                            </Text>
                        </View>
                    ))}
                </View>
            )}
            <View style={ui.divider} />
            <View style={[ui.between, { alignItems: "flex-start" }]}>
                <Text style={[ui.muted, { fontSize: 11, flex: 1 }]}>
                    {data.availableFrom
                        ? `Có thể vào ở từ ${dateLabel(data.availableFrom)}`
                        : "Xem nhu cầu và thông tin hồ sơ"}
                </Text>
                <Icon name="arrow-up-right" size={17} />
            </View>
        </Surface>
    );
}
const s = StyleSheet.create({
    title: {
        fontFamily: fonts.semibold,
        fontSize: 14,
        lineHeight: 21,
        color: colors.ink,
    },
    overline: {
        fontFamily: fonts.regular,
        fontSize: 11,
        lineHeight: 17,
        color: colors.muted,
    },
    link: { fontFamily: fonts.medium, color: colors.teal, fontSize: 12 },
    price: {
        fontFamily: fonts.bold,
        fontSize: 24,
        lineHeight: 32,
        letterSpacing: -0.5,
        color: colors.teal,
    },
    dateTile: {
        width: 50,
        minHeight: 59,
        borderRadius: 12,
        backgroundColor: colors.soft,
        justifyContent: "center",
        alignItems: "center",
        alignSelf: "flex-start",
        paddingVertical: 8,
    },
    day: {
        fontFamily: fonts.bold,
        fontSize: 23,
        lineHeight: 28,
        color: colors.teal,
    },
    month: {
        fontFamily: fonts.medium,
        fontSize: 10,
        lineHeight: 16,
        color: colors.teal,
    },
    avatar: {
        backgroundColor: colors.soft,
        justifyContent: "center",
        alignItems: "center",
        flexShrink: 0,
    },
    initials: { color: colors.teal, fontFamily: fonts.semibold, fontSize: 15 },
    conversation: {
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        padding: 16,
        minHeight: 96,
        borderBottomWidth: 1,
        borderBottomColor: colors.line,
    },
    unread: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: colors.red,
    },
});

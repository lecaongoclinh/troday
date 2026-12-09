import React, { useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { endpoint } from "../api/catalog";
import { isRecord, type RecordValue } from "../api/types";
import { useApp } from "../contexts/AppContext";
import type { RootStackParamList } from "../navigation/types";
import { colors, fonts, ui } from "../theme";
import { dateTime } from "../utils/format";
import { localizeNotification } from "../../../shared/api/presentation.ts";
import { Icon } from "./common";

export function NotificationCard({ notification }: { notification: RecordValue }) {
    const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
    const { client, invalidate, notify } = useApp();
    const markingRead = useRef(false);
    const [busy, setBusy] = useState(false);
    const [markedRead, setMarkedRead] = useState(false);
    const item = localizeNotification(notification);
    const unread = item.isRead === false && !markedRead;
    const chat = item.resourceType === "CONVERSATION" && typeof item.resourceId === "string"
        ? item.resourceId : undefined;
    const preview = isRecord(item.messagePreview) ? item.messagePreview : undefined;
    const title = typeof preview?.senderName === "string" ? preview.senderName
        : typeof item.title === "string" && item.title.trim() ? item.title : "Thông báo";
    const content = typeof preview?.content === "string" ? preview.content
        : typeof item.content === "string" ? item.content : "";
    const canRead = unread && typeof item.id === "string";

    async function open() {
        if (markingRead.current) return;
        if (unread && typeof item.id === "string") {
            markingRead.current = true;
            setBusy(true);
            try {
                await client.request(endpoint(88), {
                    params: { notificationId: item.id },
                    body: { isRead: true },
                });
                setMarkedRead(true);
                invalidate();
            } catch (error) {
                notify(error instanceof Error ? error.message : "Chưa đánh dấu được thông báo đã đọc.");
                return;
            } finally {
                markingRead.current = false;
                setBusy(false);
            }
        }
        if (chat) navigation.navigate("Resource", {
            endpointId: 78, params: { conversationId: chat }, title: "Cuộc trò chuyện", kind: "conversation",
        });
    }

    const row = (
        <>
            <View style={styles.icon}>
                <Icon name={item.type === "NEW_MESSAGE" ? "message-circle" : "bell"} size={19} />
            </View>
            <View style={styles.copy}>
                <Text style={[styles.title, unread && styles.unreadTitle]}>{title}</Text>
                {content && content !== title ? (
                    <Text style={styles.content} numberOfLines={chat ? 3 : undefined}>{content}</Text>
                ) : null}
                {typeof item.createdAt === "string" && <Text style={ui.muted}>{dateTime(item.createdAt)}</Text>}
            </View>
            {unread && <View accessibilityLabel="Chưa đọc" testID="notification-unread-dot" style={styles.dot} />}
            {chat && <Icon name="chevron-right" size={16} color={colors.muted} />}
        </>
    );

    if (!chat && !canRead) return <View style={styles.row}>{row}</View>;
    return (
        <Pressable
            testID={typeof item.id === "string" ? `notification-${item.id}` : undefined}
            accessibilityRole="button"
            accessibilityHint={chat ? "Mở cuộc trò chuyện" : "Đánh dấu đã đọc"}
            accessibilityState={{ busy }}
            disabled={busy}
            onPress={() => void open()}
            style={({ pressed }) => [styles.row, unread && styles.unreadRow, pressed && styles.pressed]}
        >
            {row}
        </Pressable>
    );
}

const styles = StyleSheet.create({
    row: { ...ui.card, flexDirection: "row", alignItems: "flex-start", padding: 12, gap: 10 },
    unreadRow: { backgroundColor: colors.soft },
    pressed: { opacity: 0.75 },
    icon: { ...ui.iconBox, width: 38, height: 38, borderRadius: 11, backgroundColor: colors.page },
    copy: { flex: 1, minWidth: 0, gap: 2 },
    title: { ...ui.text, fontFamily: fonts.semibold, lineHeight: 21 },
    unreadTitle: { fontFamily: fonts.bold },
    content: { ...ui.text, fontSize: 13, lineHeight: 20 },
    dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.red, marginTop: 7 },
});

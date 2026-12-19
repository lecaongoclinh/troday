import React, { useEffect, useState } from "react";
import {
    View,
    Text,
    Pressable,
    Modal,
    ScrollView,
    StyleSheet,
} from "react-native";
import {
    SafeAreaView,
    useSafeAreaInsets,
} from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { FeatureKey, RootStackParamList } from "../navigation/types";
import { useApp } from "../contexts/AppContext";
import { features, roleNavigation } from "../features/config";
import { FeatureScreen } from "../features/screens/FeatureScreen";
import { colors, fonts, ui } from "../theme";
import { Icon } from "./common";
import { useApi } from "../hooks/useApi";
import { useForegroundRefresh } from "../hooks/useForegroundRefresh";
import { isRecord } from "../api/types";
import { chatUnreadCount } from "../../../shared/api/chat.ts";

export function AppShell() {
    const app = useApp(),
        insets = useSafeAreaInsets(),
        navigation =
            useNavigation<NativeStackNavigationProp<RootStackParamList>>();
    const [active, setActive] = useState<FeatureKey>("discover"),
        [menu, setMenu] = useState(false);
    const nav = roleNavigation[app.role];
    const primary: FeatureKey[] =
        app.role === "landlord"
            ? ["dashboard", "properties", "chats", "invoices"]
            : app.role === "admin"
              ? ["dashboard", "verifications", "moderation", "profile"]
              : app.role === "tenant"
                ? ["discover", "favorites", "chats", "roommates"]
                : ["discover", "favorites", "chats", "profile"];
    const signedIn = Boolean(app.user);
    const counts = useApi(signedIn ? 87 : null);
    useForegroundRefresh(signedIn, counts.refresh);
    const unreadCounts = signedIn && isRecord(counts.result?.data) ? counts.result.data : undefined;
    const unread = nav.includes("chats") ? chatUnreadCount(unreadCounts?.messagesUnread) : 0;
    const unreadNotifications = chatUnreadCount(unreadCounts?.notificationsUnread);
    useEffect(() => {
        setActive(
            app.role === "landlord" || app.role === "admin"
                ? "dashboard"
                : "discover",
        );
        setMenu(false);
    }, [app.role]);
    return (
        <SafeAreaView edges={["top"]} style={s.app}>
            <View style={s.header}>
                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Trọday, trang chủ"
                    style={ui.row}
                    onPress={() => setActive(primary[0])}
                >
                    <View>
                        <Text style={s.wordmark}>
                            trọ<Text style={{ color: colors.coral }}>day</Text>
                            <Text style={{ color: colors.teal }}>.</Text>
                        </Text>
                    </View>
                </Pressable>
                <View
                    style={{
                        flexDirection: "row",
                        gap: 8,
                        alignItems: "center",
                    }}
                >
                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Thông báo"
                        accessibilityHint={unreadNotifications > 0 ? `${unreadNotifications} thông báo chưa đọc` : undefined}
                        style={s.headerButton}
                        onPress={() =>
                            navigation.navigate("Feature", {
                                feature: "notifications",
                            })
                        }
                    >
                        <Icon name="bell" size={22} color={colors.ink} />
                        {unreadNotifications > 0 && (
                            <UnreadCountBadge count={unreadNotifications} testID="notification-unread-badge" />
                        )}
                    </Pressable>
                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Tài khoản"
                        onPress={() => setActive("profile")}
                        style={s.avatar}
                    >
                        <Icon name="user" size={19} />
                    </Pressable>
                </View>
            </View>
            <View style={{ flex: 1, minWidth: 0, width: "100%" }}>
                <FeatureScreen key={`${app.role}:${active}`} feature={active} />
            </View>
            <View
                style={[
                    s.bottom,
                    { paddingBottom: Math.max(insets.bottom, 12) },
                ]}
            >
                {primary.map((key) => (
                    <Pressable
                        key={key}
                        accessibilityRole="tab"
                        accessibilityLabel={features[key].title}
                        accessibilityHint={key === "chats" && unread > 0 ? `${unread} tin chưa đọc` : undefined}
                        accessibilityState={{ selected: active === key }}
                        onPress={() => setActive(key)}
                        style={s.tab}
                    >
                        <View
                            style={[
                                s.tabIcon,
                                active === key && {
                                    backgroundColor: colors.soft,
                                },
                            ]}
                        >
                            <Icon
                                name={features[key].icon}
                                color={active === key ? colors.teal : "#97A291"}
                            />
                            {key === "chats" && unread > 0 && <UnreadCountBadge count={unread} testID="chat-unread-badge" />}
                        </View>
                        <Text
                            style={[
                                s.tabText,
                                active === key && {
                                    color: colors.teal,
                                    fontFamily: fonts.semibold,
                                },
                            ]}
                        >
                            {key === "verifications"
                                ? "Xác minh"
                                : key === "dashboard"
                                  ? "Trang chủ"
                                  : key === "favorites"
                                    ? "Đã lưu"
                                    : key === "roommates"
                                      ? "Ở ghép"
                                    : features[key].title}
                        </Text>
                    </Pressable>
                ))}
                <Pressable
                    accessibilityRole="tab"
                    accessibilityLabel="Tiện ích"
                    accessibilityState={{ selected: false }}
                    onPress={() => setMenu(true)}
                    style={s.tab}
                >
                    <View style={s.tabIcon}>
                        <Icon name="grid" color="#97A291" />
                    </View>
                    <Text style={s.tabText}>Tiện ích</Text>
                </Pressable>
            </View>
            <Modal
                visible={menu}
                transparent
                animationType="slide"
                onRequestClose={() => setMenu(false)}
            >
                <View
                    style={{
                        flex: 1,
                        justifyContent: "flex-end",
                        backgroundColor: "#183A3266",
                    }}
                >
                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Đóng tiện ích"
                        style={StyleSheet.absoluteFill}
                        onPress={() => setMenu(false)}
                    />
                    <SafeAreaView
                        edges={["bottom"]}
                        style={{
                            backgroundColor: colors.page,
                            borderTopLeftRadius: 27,
                            borderTopRightRadius: 27,
                            padding: 24,
                            maxHeight: "85%",
                        }}
                    >
                        <View style={ui.between}>
                            <Text style={ui.title}>Tiện ích của bạn</Text>
                            <Pressable
                                accessibilityRole="button"
                                accessibilityLabel="Đóng"
                                onPress={() => setMenu(false)}
                            >
                                <Icon name="x" />
                            </Pressable>
                        </View>
                        <Text
                            style={[
                                ui.muted,
                                { marginTop: 5, marginBottom: 20 },
                            ]}
                        >
                            Mọi thứ bạn cần, ngay trong Trọday.
                        </Text>
                        <ScrollView
                            contentContainerStyle={{
                                flexDirection: "row",
                                flexWrap: "wrap",
                                gap: 12,
                            }}
                        >
                            {nav.map((key) => (
                                <Pressable
                                    key={key}
                                    accessibilityRole="button"
                                    accessibilityLabel={`Mở ${features[key].title}`}
                                    accessibilityHint={key === "chats" && unread > 0 ? `${unread} tin chưa đọc` : undefined}
                                    style={[
                                        ui.card,
                                        {
                                            width: "47%",
                                            flexGrow: 1,
                                            padding: 18,
                                        },
                                    ]}
                                    onPress={() => {
                                        setActive(key);
                                        setMenu(false);
                                    }}
                                >
                                    <View style={s.menuIcon}>
                                        <Icon name={features[key].icon} size={24} />
                                        {key === "chats" && unread > 0 && <UnreadCountBadge count={unread} testID="chat-unread-badge" />}
                                    </View>
                                    <Text style={[ui.text, { fontSize: 12 }]}>
                                        {features[key].title}
                                    </Text>
                                </Pressable>
                            ))}
                        </ScrollView>
                    </SafeAreaView>
                </View>
            </Modal>
        </SafeAreaView>
    );
}
function UnreadCountBadge({ count, testID }: { count: number; testID: string }) {
    return <View testID={testID} accessible={false} pointerEvents="none" style={s.unreadBadge}>
        <Text style={s.unreadBadgeText}>{count > 99 ? "99+" : count}</Text>
    </View>;
}
const s = StyleSheet.create({
    app: { flex: 1, minWidth: 0, width: "100%", backgroundColor: colors.page },
    header: {
        paddingHorizontal: 18,
        paddingTop: 9,
        paddingBottom: 9,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        minHeight: 62,
    },
    logo: {
        height: 41,
        width: 39,
        backgroundColor: colors.teal,
        borderRadius: 13,
        alignItems: "center",
        justifyContent: "center",
    },
    wordmark: {
        fontFamily: fonts.bold,
        fontSize: 25,
        color: colors.ink,
        letterSpacing: -1,
        lineHeight: 32,
    },
    avatar: {
        height: 44,
        width: 44,
        borderRadius: 22,
        backgroundColor: colors.soft,
        alignItems: "center",
        justifyContent: "center",
    },
    headerButton: {
        height: 44,
        width: 44,
        borderRadius: 22,
        borderWidth: 1,
        borderColor: colors.line,
        backgroundColor: colors.white,
        alignItems: "center",
        justifyContent: "center",
    },
    bottom: {
        flexDirection: "row",
        paddingTop: 9,
        paddingHorizontal: 7,
        borderTopWidth: 1,
        borderColor: colors.line,
        backgroundColor: colors.white,
    },
    tab: {
        flex: 1,
        alignItems: "center",
        gap: 5,
        minHeight: 52,
        paddingVertical: 3,
    },
    tabIcon: {
        width: 44,
        height: 32,
        borderRadius: 16,
        alignItems: "center",
        justifyContent: "center",
    },
    menuIcon: { alignSelf: "flex-start" },
    unreadBadge: {
        position: "absolute", top: -4, right: -3, minWidth: 17, height: 17,
        paddingHorizontal: 3, borderRadius: 9, backgroundColor: colors.red,
        borderColor: colors.white, borderWidth: 1, justifyContent: "center", alignItems: "center",
    },
    unreadBadgeText: { color: colors.white, fontFamily: fonts.bold, fontSize: 9, lineHeight: 12 },
    tabText: {
        fontFamily: fonts.medium,
        color: colors.muted,
        fontSize: 10,
        textAlign: "center",
    },
});

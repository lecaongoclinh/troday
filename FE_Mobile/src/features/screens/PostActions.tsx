import React, { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { allowed, endpoint } from "../../api/catalog";
import { ApiError } from "../../api/client";
import { isRecord, type RecordValue } from "../../api/types";
import { Button, ErrorState } from "../../components/common";
import { QuickActionButton } from "../../components/QuickActionButton";
import { SharePostButton } from "../../components/SharePostButton";
import { useApp } from "../../contexts/AppContext";
import { useApi } from "../../hooks/useApi";
import type { RootStackParamList } from "../../navigation/types";
import { ui } from "../../theme";
import { canViewPost, postRoomLabel } from "./ConversationThread";

export function PostActions({
    post,
    postId,
    navigation,
}: {
    post: RecordValue;
    postId: string;
    navigation: NativeStackNavigationProp<RootStackParamList, "Resource">;
}) {
    const { role, user } = useApp();
    const tenant = Boolean(user && role === "tenant" && allowed(endpoint(59), user.roles, role));
    const favorites = useApi(tenant ? 59 : null, { all: true });
    const [saved, setSaved] = useState<boolean>();
    const favoriteRows = favorites.result?.data;

    useEffect(() => {
        if (Array.isArray(favoriteRows))
            setSaved(favoriteRows.some((item) => isRecord(item) && item.postId === postId));
    }, [favoriteRows, postId]);

    if (!user)
        return (
            <Button
                title="Đăng nhập để lưu tin hoặc nhắn tin"
                onPress={() => navigation.navigate("Auth", { mode: "login" })}
            />
        );
    if (!tenant) return null;

    const publicPost =
        post.status === "APPROVED" && (post.availabilityStatus == null || post.availabilityStatus === "OPEN");
    const roomId = typeof post.roomId === "string" ? post.roomId : undefined;
    const canView = Boolean(roomId && canViewPost(post));

    return (
        <View style={{ gap: 8 }}>
            <View style={ui.divider} />
            <View style={styles.row}>
                {publicPost && (
                    <View style={styles.primary}>
                        <QuickActionButton
                            id={76}
                            title="Nhắn tin chủ trọ"
                            shortTitle="Nhắn tin"
                            icon="message-circle"
                            secondary={false}
                            body={{ postId }}
                            announceSuccess={false}
                            onSuccess={(data) => {
                                if (!isRecord(data) || typeof data.id !== "string")
                                    throw new ApiError("Máy chủ chưa trả về cuộc trò chuyện với chủ trọ.");
                                navigation.replace("Resource", {
                                    endpointId: 78,
                                    params: { conversationId: data.id },
                                    title: "Tin nhắn",
                                    kind: "conversation",
                                });
                            }}
                        />
                    </View>
                )}
                <View style={styles.primary}>
                    <Button
                        secondary
                        title="Đề nghị lịch xem"
                        shortTitle="Hẹn xem"
                        icon="calendar"
                        disabled={!canView}
                        onPress={() =>
                            navigation.navigate("Operation", {
                                endpointId: 92,
                                initial: { roomId, durationMinutes: 60 },
                                viewingContext: { postId, roomLabel: postRoomLabel(post) },
                                title: "Đề nghị lịch xem phòng",
                            })
                        }
                    />
                </View>
            </View>
            <View style={styles.row}>
                {saved !== undefined && (publicPost || saved) && (
                    <View style={styles.tool}>
                        <QuickActionButton
                            key={saved ? "saved" : "unsaved"}
                            id={saved ? 61 : 60}
                            params={{ postId }}
                            title={saved ? "Bỏ lưu tin" : "Lưu tin phòng"}
                            shortTitle={saved ? "Bỏ lưu" : "Lưu tin"}
                            icon="heart"
                            stacked
                            onSuccess={() => setSaved(!saved)}
                        />
                    </View>
                )}
                <View style={styles.tool}>
                    <SharePostButton postId={postId} disabled={!publicPost} />
                </View>
                <View style={styles.tool}>
                    <Button
                        secondary
                        title="Báo cáo tin đăng"
                        shortTitle="Báo cáo"
                        stacked
                        icon="flag"
                        onPress={() =>
                            navigation.navigate("Operation", {
                                endpointId: 156,
                                params: { postId, ...(roomId ? { roomId } : {}) },
                                initial: { type: "VIOLATION", reportedPostId: postId },
                                lockedFields: [
                                    "type",
                                    "reportedUserId",
                                    "reportedPostId",
                                    "contractId",
                                    "roommateRequestId",
                                ],
                            })
                        }
                    />
                </View>
            </View>
            {favorites.error && <ErrorState error={favorites.error} retry={favorites.refresh} />}
        </View>
    );
}

const styles = StyleSheet.create({
    row: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    primary: { flexBasis: 105, flexGrow: 1 },
    tool: { flex: 1, minWidth: 64 },
});

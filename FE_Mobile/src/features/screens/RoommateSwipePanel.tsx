import React, { useEffect, useMemo, useRef, useState } from "react";
import { Animated, Modal, PanResponder, Platform, StyleSheet, Text, View, type ViewStyle } from "react-native";
import { File, Paths } from "expo-file-system";
import { endpoint } from "../../api/catalog";
import { isRecord, type RecordValue } from "../../api/types";
import { Button, EmptyState, ErrorState, Icon, Loading, Tag } from "../../components/common";
import { useApp } from "../../contexts/AppContext";
import { useApi } from "../../hooks/useApi";
import { colors, fonts, ui } from "../../theme";
import { money } from "../../utils/format";
import { lifestyleDisplay, lifestyleName, roommateSwipeBody, roommateSwipeGuide, roommateSwipeMessage, swipeDecision } from "../../../../shared/api/roommate-profile.ts";

const guidesSeen = new Set<string>();

export function RoommateSwipeGuide() {
    const { user, baseUrl } = useApp();
    const key = user ? `troday-roommate-guide-v1:${baseUrl}:${user.id}` : null;
    const [visible, setVisible] = useState(false);
    const marker = (value: string) => new File(Paths.document, encodeURIComponent(value));

    useEffect(() => {
        if (!key || guidesSeen.has(key)) {
            setVisible(false);
            return;
        }
        try {
            setVisible(Platform.OS === "web" ? localStorage.getItem(key) !== "seen" : !marker(key).exists);
        } catch {
            setVisible(true);
        }
    }, [key]);

    function dismiss() {
        if (key) {
            guidesSeen.add(key);
            try {
                if (Platform.OS === "web") localStorage.setItem(key, "seen");
                else marker(key).create({ overwrite: true });
            } catch { /* Keep the in-memory acknowledgement. */ }
        }
        setVisible(false);
    }

    return <Modal visible={visible} transparent animationType="fade" onRequestClose={dismiss} statusBarTranslucent>
        <View style={styles.guideBackdrop}>
            <View style={[ui.card, styles.guide]} accessibilityViewIsModal>
                <Text accessibilityRole="header" style={styles.name}>{roommateSwipeGuide.title}</Text>
                <View style={ui.row}><Icon name="arrow-left" /><Text style={ui.text}>{roommateSwipeGuide.left}</Text></View>
                <View style={ui.row}><Icon name="arrow-right" /><Text style={ui.text}>{roommateSwipeGuide.right}</Text></View>
                <Button title={roommateSwipeGuide.dismiss} onPress={dismiss} />
            </View>
        </View>
    </Modal>;
}

function matchList(value: unknown) {
    const rows = isRecord(value) ? value.items : value;
    return Array.isArray(rows) ? rows.filter(isRecord) : [];
}

function Card({ match, onOpen, onVote }: {
    match: RecordValue; onOpen: (value: RecordValue) => void; onVote?: (suitable: boolean) => Promise<void>;
}) {
    const profile = isRecord(match.profile) ? match.profile : {};
    const name = String(profile.displayName || "Người thuê");
    const location = String(profile.preferredLocation || "");
    const budget = [profile.budgetMin, profile.budgetMax].filter(value => value != null).map(value => money(String(value)));
    const habits = Array.isArray(profile.lifestyles) ? profile.lifestyles.filter(isRecord) : [];
    const offset = useRef(new Animated.Value(0)).current;
    const vote = useRef(onVote);
    vote.current = onVote;
    const pan = useMemo(() => PanResponder.create({
        onMoveShouldSetPanResponder: (_, gesture) => Boolean(vote.current) && Math.abs(gesture.dx) > 12
            && Math.abs(gesture.dx) > 1.35 * Math.abs(gesture.dy),
        onPanResponderMove: (_, gesture) => offset.setValue(Math.max(-120, Math.min(120, gesture.dx))),
        onPanResponderRelease: (_, gesture) => {
            const value = swipeDecision(gesture.dx, gesture.dy);
            if (value !== undefined && vote.current)
                void vote.current(value).then(() => offset.setValue(0));
            else
                Animated.spring(offset, { toValue: 0, useNativeDriver: false }).start();
        },
        onPanResponderTerminate: () => offset.setValue(0),
    }), [offset]);
    const badge = profile.housingStatus === "IN_SYSTEM" ? "Có phòng trên Trọday"
        : profile.housingStatus === "EXTERNAL" ? "Có chỗ ở ngoài Trọday" : "Đang tìm chỗ ở";
    const webSwipeStyle = Platform.OS === "web" && onVote
        ? ({ touchAction: "pan-y", userSelect: "none" } as ViewStyle)
        : undefined;
    return <Animated.View
        style={[ui.card, styles.card, webSwipeStyle, { transform: [{ translateX: offset }] }]} {...pan.panHandlers}>
        <View style={ui.between}><View style={styles.avatar}><Icon name="user" size={26} /></View><Tag text={badge} /></View>
        <Text accessibilityRole="header" style={styles.name}>{name}</Text>
        {location ? <Text style={ui.text}>{location}</Text> : null}
        {budget.length ? <Text style={ui.text}>{budget.join(" – ")} / người / tháng</Text> : null}
        {typeof profile.availableFrom === "string" && <Text style={ui.muted}>Có thể ở ghép từ {profile.availableFrom.split("-").reverse().join("/")}</Text>}
        <View style={styles.tags}>{habits.map(habit =>
            <Tag key={String(habit.code)} text={`${lifestyleName(habit.code, habit.label)} · ${lifestyleDisplay(habit.value, habit.code)}`} />)}</View>
        {Array.isArray(match.explanations) && match.explanations.filter(value => typeof value === "string")
            .map(reason => <Text key={reason} style={ui.muted}>{reason}</Text>)}
        <Button secondary title="Xem hồ sơ" onPress={() => onOpen(match)} />
    </Animated.View>;
}

export function RoommateSwipePanel({ state, onOpen, onEdit }: {
    state: ReturnType<typeof useApi>; onOpen: (value: RecordValue) => void; onEdit: () => void;
}) {
    const app = useApp();
    const [showLiked, setShowLiked] = useState(false);
    const [completed, setCompleted] = useState(new Set<string>());
    const [nextRevision, setNextRevision] = useState<string>();
    const [error, setError] = useState("");
    const [saving, setSaving] = useState<"left" | "right">();
    const pending = useRef(false);
    const liked = useApi(showLiked ? 68 : null, { all: true, query: { reviewed: "liked" } });
    const available = matchList(state.result?.data).filter(match => !completed.has(String(match.feedbackRevision)));
    const next = available.find(match => match.feedbackRevision === nextRevision) || available[0];
    async function vote(suitable: boolean) {
        if (pending.current || !next || typeof next.feedbackRevision !== "string" || !isRecord(next.profile)) return;
        const revision = next.feedbackRevision;
        pending.current = true;
        setSaving(suitable ? "right" : "left");
        setError("");
        try {
            const result = await app.client.request(endpoint(181), {
                params: { profileId: String(next.profile.id) }, body: roommateSwipeBody(suitable, revision),
                idempotencyKey: `roommate-swipe-${suitable ? "right" : "left"}-${revision}`,
            });
            setCompleted(previous => new Set([...previous, revision]));
            const nextMatch = available.find(match => match.feedbackRevision !== revision);
            setNextRevision(typeof nextMatch?.feedbackRevision === "string" ? nextMatch.feedbackRevision : undefined);
            state.refresh();
            if (suitable) app.notify(roommateSwipeMessage(result.data));
        } catch (e) {
            setError(e instanceof Error ? e.message : "Không lưu được phản hồi.");
        } finally {
            pending.current = false;
            setSaving(undefined);
        }
    }
    if (state.error?.status === 404) return <View style={styles.stack}>
        <EmptyState icon="users" title="Tạo hồ sơ để nhận gợi ý" description="Thêm khu vực, ngân sách và nếp sinh hoạt của bạn." />
        <Button title="Tạo hồ sơ ở ghép" onPress={onEdit} />
    </View>;
    const selected = matchList(liked.result?.data);
    return <View style={styles.stack}>
        <View style={styles.actions}>
            <Button compact secondary={showLiked} disabled={!!saving} title="Gợi ý" onPress={() => setShowLiked(false)} />
            <Button compact secondary={!showLiked} disabled={!!saving} title="Bạn quan tâm" onPress={() => setShowLiked(true)} />
        </View>
        {showLiked ? (liked.error ? <ErrorState error={liked.error} retry={liked.refresh} />
            : !liked.result ? <Loading />
                : selected.length ? selected.map(match => <Card key={String(match.feedbackRevision)} match={match} onOpen={onOpen} />)
                    : <EmptyState icon="users" title="Chưa có hồ sơ bạn quan tâm" description={roommateSwipeGuide.right} />)
            : next ? <>
                <Card key={String(next.feedbackRevision)} match={next} onOpen={onOpen}
                    onVote={saving || typeof next.feedbackRevision !== "string" ? undefined : vote} />
                {saving ? (
                    <Text accessibilityLiveRegion="polite" style={ui.muted}>
                        {saving === "right" ? "Đang gửi lời mời…" : "Đang lưu lựa chọn…"}
                    </Text>
                ) : (
                    <Text style={[ui.muted, { textAlign: "center" }]}>
                        ← Vuốt trái để bỏ qua · Vuốt phải để gửi lời mời →
                    </Text>
                )}
                {error ? <Text accessibilityRole="alert" style={{ color: colors.red }}>{error}</Text> : null}
            </> : state.loading ? <Loading /> : state.error ? <ErrorState error={state.error} retry={state.refresh} />
                : <EmptyState icon="users" title="Bạn đã xem hết gợi ý hiện tại" description="Cập nhật hồ sơ để nhận gợi ý theo nhu cầu mới." />}
    </View>;
}

const styles = StyleSheet.create({
    stack: { gap: 12 },
    card: { borderColor: colors.line },
    avatar: { width: 52, height: 52, alignItems: "center", justifyContent: "center", borderRadius: 18, backgroundColor: "#E4F0E6" },
    actions: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    name: { fontFamily: fonts.bold, fontSize: 22, color: colors.ink },
    tags: { flexDirection: "row", gap: 5, flexWrap: "wrap" },
    guideBackdrop: { flex: 1, alignItems: "center", justifyContent: "center", padding: 16, backgroundColor: "#16372E66" },
    guide: { width: "100%", maxWidth: 382, padding: 22, gap: 14 },
});

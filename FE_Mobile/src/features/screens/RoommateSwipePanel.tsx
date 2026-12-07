import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Easing, Modal, PanResponder, Platform, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { File, Paths } from "expo-file-system";
import { LinearGradient } from "expo-linear-gradient";
import { endpoint } from "../../api/catalog";
import { isRecord, type RecordValue } from "../../api/types";
import { Button, EmptyState, ErrorState, Icon, Loading, Tag } from "../../components/common";
import { useApp } from "../../contexts/AppContext";
import { useApi } from "../../hooks/useApi";
import { colors, fonts, ui } from "../../theme";
import { money } from "../../utils/format";
import { lifestyleDisplay, lifestyleName, roommateSwipeBody, roommateSwipeGuide, roommateSwipeMessage, swipeAxis, swipeDecision, swipeThreshold } from "../../../../shared/api/roommate-profile.ts";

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

type CardProps = {
    match: RecordValue; onOpen: (value: RecordValue) => void;
};
type Vote = (suitable: boolean, animateAway: () => Promise<void>) => Promise<boolean>;

function CardContent({ match, onOpen, disabled }: CardProps & { disabled?: boolean }) {
    const profile = isRecord(match.profile) ? match.profile : {};
    const name = String(profile.displayName || "Người thuê");
    const location = String(profile.preferredLocation || "");
    const budget = [profile.budgetMin, profile.budgetMax].filter(value => value != null).map(value => money(String(value)));
    const habits = Array.isArray(profile.lifestyles) ? profile.lifestyles.filter(isRecord) : [];
    const badge = profile.housingStatus === "IN_SYSTEM" ? "Có phòng trên Trọday"
        : profile.housingStatus === "EXTERNAL" ? "Có chỗ ở ngoài Trọday" : "Đang tìm chỗ ở";
    return <>
        <View style={ui.between}><View style={styles.avatar}><Icon name="user" size={26} /></View><Tag text={badge} /></View>
        <Text accessibilityRole="header" style={styles.name}>{name}</Text>
        {location ? <Text style={ui.text}>{location}</Text> : null}
        {budget.length ? <Text style={ui.text}>{budget.join(" – ")} / người / tháng</Text> : null}
        {typeof profile.availableFrom === "string" && <Text style={ui.muted}>Có thể ở ghép từ {profile.availableFrom.split("-").reverse().join("/")}</Text>}
        <View style={styles.tags}>{habits.map(habit =>
            <Tag key={String(habit.code)} text={`${lifestyleName(habit.code, habit.label)} · ${lifestyleDisplay(habit.value, habit.code)}`} />)}</View>
        {Array.isArray(match.explanations) && match.explanations.filter(value => typeof value === "string")
            .map(reason => <Text key={reason} style={ui.muted}>{reason}</Text>)}
        <Button secondary disabled={disabled} title="Xem hồ sơ" onPress={() => onOpen(match)} />
    </>;
}

const useNativeDriver = Platform.OS !== "web";

function SwipeCard({ match, onOpen, onVote, hasMore, saving }: CardProps & {
    onVote?: Vote; hasMore: boolean; saving: boolean;
}) {
    const { width } = useWindowDimensions();
    const exitDistance = Math.max(240, width + 40);
    const [offset] = useState(() => new Animated.Value(0));
    const vote = useRef(onVote);
    const locked = useRef(false);
    const reducedMotion = useRef(false);
    const initialDistance = useRef({ x: 0, y: 0 });
    const pointer = useRef<{ id: number; x: number; y: number; horizontal: boolean } | null>(null);
    vote.current = onVote;

    useEffect(() => {
        let active = true;
        void AccessibilityInfo.isReduceMotionEnabled().then(enabled => {
            if (active) reducedMotion.current = enabled;
        });
        const subscription = AccessibilityInfo.addEventListener("reduceMotionChanged", enabled => {
            reducedMotion.current = enabled;
        });
        return () => {
            active = false;
            subscription.remove();
            offset.stopAnimation();
        };
    }, [offset]);

    const reset = useCallback(() => {
        if (reducedMotion.current) offset.setValue(0);
        else Animated.spring(offset, { toValue: 0, speed: 22, bounciness: 7, useNativeDriver }).start();
    }, [offset]);

    const finish = useCallback((dx: number, dy: number) => {
        if (locked.current) return;
        const suitable = swipeDecision(dx, dy);
        if (suitable === undefined || !vote.current) {
            reset();
            return;
        }
        locked.current = true;
        void vote.current(suitable, async () => {
            if (reducedMotion.current) return;
            await new Promise<void>(resolve => {
                Animated.timing(offset, {
                    toValue: suitable ? exitDistance : -exitDistance,
                    duration: 240,
                    easing: Easing.in(Easing.cubic),
                    useNativeDriver,
                }).start(() => resolve());
            });
        }).then(saved => {
            if (saved) return;
            locked.current = false;
            reset();
        });
    }, [exitDistance, offset, reset]);

    const pan = useMemo(() => PanResponder.create({
        onMoveShouldSetPanResponderCapture: (_, gesture) => {
            if (!vote.current || locked.current || gesture.numberActiveTouches !== 1
                || swipeAxis(gesture.dx, gesture.dy) !== "horizontal") return false;
            // PanResponder resets the deltas when the card takes over the gesture.
            initialDistance.current = { x: gesture.dx, y: gesture.dy };
            return true;
        },
        onPanResponderGrant: () => offset.setValue(initialDistance.current.x),
        onPanResponderMove: (_, gesture) => offset.setValue(initialDistance.current.x + gesture.dx),
        onPanResponderRelease: (_, gesture) => finish(initialDistance.current.x + gesture.dx, initialDistance.current.y + gesture.dy),
        onPanResponderTerminationRequest: () => false,
        onPanResponderTerminate: reset,
    }), [finish, offset, reset]);

    function startPointer(event: React.PointerEvent<HTMLDivElement>) {
        if (!onVote || locked.current || pointer.current || event.button !== 0
            || (event.target as Element).closest("button, a, [role=button]")) return;
        pointer.current = { id: event.pointerId, x: event.clientX, y: event.clientY, horizontal: false };
        if (event.isTrusted) event.currentTarget.setPointerCapture(event.pointerId);
    }

    function movePointer(event: React.PointerEvent<HTMLDivElement>) {
        const start = pointer.current;
        if (start?.id !== event.pointerId) return;
        const dx = event.clientX - start.x;
        if (!start.horizontal) {
            const axis = swipeAxis(dx, event.clientY - start.y);
            if (axis === "vertical") pointer.current = null;
            if (axis !== "horizontal") return;
            start.horizontal = true;
        }
        offset.setValue(dx);
    }

    function endPointer(event: React.PointerEvent<HTMLDivElement>) {
        const start = pointer.current;
        if (start?.id !== event.pointerId) return;
        pointer.current = null;
        finish(event.clientX - start.x, event.clientY - start.y);
    }

    function cancelPointer(event: React.PointerEvent<HTMLDivElement>) {
        if (pointer.current?.id !== event.pointerId) return;
        pointer.current = null;
        reset();
    }

    const rotate = offset.interpolate({
        inputRange: [-126, 0, 126], outputRange: ["-14deg", "0deg", "14deg"], extrapolate: "clamp",
    });
    const opacity = offset.interpolate({
        inputRange: [-exitDistance, -140, 140, exitDistance], outputRange: [0, 1, 1, 0], extrapolate: "clamp",
    });
    const skipOpacity = offset.interpolate({
        inputRange: [-swipeThreshold, -10], outputRange: [1, 0], extrapolate: "clamp",
    });
    const inviteOpacity = offset.interpolate({
        inputRange: [10, swipeThreshold], outputRange: [0, 1], extrapolate: "clamp",
    });
    const card = (
        <Animated.View style={[ui.card, styles.swipeCard, { opacity, transform: [{ translateX: offset }, { rotate }] }]}
            {...(Platform.OS === "web" ? {} : pan.panHandlers)}>
            <View pointerEvents="none" style={StyleSheet.absoluteFill}>
                <LinearGradient colors={["#EDF7EE", colors.white]} end={{ x: 0.45, y: 0.72 }} style={[StyleSheet.absoluteFill, styles.cardGradient]} />
            </View>
            <CardContent match={match} onOpen={onOpen} disabled={saving} />
            <Animated.View pointerEvents="none" aria-hidden style={[styles.swipeLabel, styles.skipLabel, { opacity: skipOpacity }]}>
                <Icon name="x" size={16} color="#9B423A" />
                <Text style={[styles.labelText, { color: "#9B423A" }]}>Bỏ qua</Text>
            </Animated.View>
            <Animated.View pointerEvents="none" aria-hidden style={[styles.swipeLabel, styles.inviteLabel, { opacity: inviteOpacity }]}>
                <Icon name="heart" size={16} />
                <Text style={styles.labelText}>Gửi lời mời</Text>
            </Animated.View>
        </Animated.View>
    );

    return <View style={[styles.stage, hasMore && styles.stackedStage]}>
        {hasMore && <>
            <View pointerEvents="none" style={[styles.backCard, styles.backCardFar]} />
            <View pointerEvents="none" style={styles.backCard} />
        </>}
        {Platform.OS === "web" ? (
            <div style={{ touchAction: "pan-y", userSelect: "none", cursor: onVote ? "grab" : undefined }}
                onPointerDown={startPointer} onPointerMove={movePointer} onPointerUp={endPointer}
                onPointerCancel={cancelPointer} onLostPointerCapture={cancelPointer}>
                {card}
            </div>
        ) : card}
    </View>;
}

export function RoommateSwipePanel({ state, onOpen, onEdit }: {
    state: ReturnType<typeof useApi>; onOpen: (value: RecordValue) => void; onEdit: () => void;
}) {
    const app = useApp();
    const [showLiked, setShowLiked] = useState(false);
    const [completed, setCompleted] = useState(new Set<string>());
    const [nextRevision, setNextRevision] = useState<string>();
    const [error, setError] = useState("");
    const [saving, setSaving] = useState<{ match: RecordValue; suitable: boolean; hasMore: boolean }>();
    const pending = useRef(false);
    const liked = useApi(showLiked ? 68 : null, { all: true, query: { reviewed: "liked" } });
    const available = matchList(state.result?.data).filter(match => !completed.has(String(match.feedbackRevision)));
    const next = saving?.match ?? (available.find(match => match.feedbackRevision === nextRevision) || available[0]);
    const vote: Vote = async (suitable, animateAway) => {
        if (pending.current || !next || typeof next.feedbackRevision !== "string" || !isRecord(next.profile)) return false;
        const revision = next.feedbackRevision;
        pending.current = true;
        setSaving({ match: next, suitable, hasMore: available.length > 1 });
        setError("");
        try {
            const animation = animateAway();
            const result = await app.client.request(endpoint(181), {
                params: { profileId: String(next.profile.id) }, body: roommateSwipeBody(suitable, revision),
                idempotencyKey: `roommate-swipe-${suitable ? "right" : "left"}-${revision}`,
            });
            await animation;
            setCompleted(previous => new Set([...previous, revision]));
            const nextMatch = available.find(match => match.feedbackRevision !== revision);
            setNextRevision(typeof nextMatch?.feedbackRevision === "string" ? nextMatch.feedbackRevision : undefined);
            state.refresh();
            if (suitable) app.notify(roommateSwipeMessage(result.data));
            return true;
        } catch (e) {
            setError(e instanceof Error ? e.message : "Không lưu được phản hồi.");
            return false;
        } finally {
            pending.current = false;
            setSaving(undefined);
        }
    };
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
                : selected.length ? selected.map(match => (
                    <View key={String(match.feedbackRevision)} style={ui.card}>
                        <CardContent match={match} onOpen={onOpen} />
                    </View>
                ))
                    : <EmptyState icon="users" title="Chưa có hồ sơ bạn quan tâm" description={roommateSwipeGuide.right} />)
            : next ? <>
                <SwipeCard key={String(next.feedbackRevision)} match={next} onOpen={onOpen} saving={!!saving}
                    hasMore={saving?.hasMore ?? available.length > 1}
                    onVote={saving || typeof next.feedbackRevision !== "string" ? undefined : vote} />
                <Text accessibilityLiveRegion="polite" style={[ui.muted, styles.hint]}>
                    {saving ? (saving.suitable ? "Đang gửi lời mời…" : "Đang lưu lựa chọn…")
                        : "← Vuốt trái để bỏ qua · Vuốt phải để gửi lời mời →"}
                </Text>
                {error ? <Text accessibilityRole="alert" style={{ color: colors.red }}>{error}</Text> : null}
            </> : state.loading ? <Loading /> : state.error ? <ErrorState error={state.error} retry={state.refresh} />
                : <EmptyState icon="users" title="Bạn đã xem hết gợi ý hiện tại" description="Cập nhật hồ sơ để nhận gợi ý theo nhu cầu mới." />}
    </View>;
}

const styles = StyleSheet.create({
    stack: { gap: 12 },
    stage: { overflow: "hidden", marginHorizontal: -12, paddingHorizontal: 12, paddingTop: 5, paddingBottom: 13 },
    stackedStage: { paddingBottom: 22 },
    backCard: {
        position: "absolute", top: 18, bottom: 13, left: 21, right: 21, borderWidth: 1,
        borderColor: "#DCE9E0", borderRadius: 21, backgroundColor: "#F1F7F2",
    },
    backCardFar: { top: 29, bottom: 6, left: 29, right: 29, backgroundColor: "#E5EEE6" },
    swipeCard: {
        borderColor: "#DCE9E0", borderRadius: 22, boxShadow: "0px 5px 15px #17423516",
        transformOrigin: "center 85%",
    },
    cardGradient: { borderRadius: 21 },
    swipeLabel: {
        flexDirection: "row", alignItems: "center", gap: 6, position: "absolute", top: 74,
        borderWidth: 1, borderRadius: 10, paddingHorizontal: 11, paddingVertical: 7,
        boxShadow: "0px 4px 12px #20352D1A",
    },
    skipLabel: { right: 16, borderColor: "#9B423A", backgroundColor: "#FFF1ED", transform: [{ rotate: "9deg" }] },
    inviteLabel: { left: 16, borderColor: colors.teal, backgroundColor: "#E6F4E7", transform: [{ rotate: "-9deg" }] },
    labelText: { color: colors.teal, fontFamily: fonts.bold, fontSize: 13 },
    hint: { textAlign: "center" },
    avatar: { width: 52, height: 52, alignItems: "center", justifyContent: "center", borderRadius: 18, backgroundColor: "#E4F0E6" },
    actions: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    name: { fontFamily: fonts.bold, fontSize: 22, color: colors.ink },
    tags: { flexDirection: "row", gap: 5, flexWrap: "wrap" },
    guideBackdrop: { flex: 1, alignItems: "center", justifyContent: "center", padding: 16, backgroundColor: "#16372E66" },
    guide: { width: "100%", maxWidth: 382, padding: 22, gap: 14 },
});

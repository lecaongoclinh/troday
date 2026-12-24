import React, { useEffect, useMemo, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Easing, Modal, PanResponder, Platform, Pressable, StyleSheet, Text, View, type ViewStyle } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { File, Paths } from "expo-file-system";
import { endpoint } from "../../api/catalog";
import { isRecord, type RecordValue } from "../../api/types";
import { Button, EmptyState, ErrorState, Icon, Loading, Tag } from "../../components/common";
import { useApp } from "../../contexts/AppContext";
import type { useApi } from "../../hooks/useApi";
import { colors, fonts, ui } from "../../theme";
import { roommateCardData, roommateFlip, roommateSwipeBody, roommateSwipeGuide, roommateSwipeMessage, swipeDecision, swipeThreshold } from "../../../../shared/api/roommate-profile.ts";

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
                <View style={ui.row}><Icon name="refresh-cw" /><Text style={[ui.text, { flex: 1 }]}>{roommateSwipeGuide.flip}</Text></View>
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

function useReducedMotion() {
    const [reduced, setReduced] = useState(false);
    useEffect(() => {
        if (Platform.OS === "web") {
            const query = window.matchMedia("(prefers-reduced-motion: reduce)");
            setReduced(query.matches);
            const update = () => setReduced(query.matches);
            query.addEventListener("change", update);
            return () => query.removeEventListener("change", update);
        }
        let active = true;
        void AccessibilityInfo.isReduceMotionEnabled().then(value => { if (active) setReduced(value); }).catch(() => {});
        const subscription = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduced);
        return () => { active = false; subscription.remove(); };
    }, []);
    return reduced;
}

function Fact({ label, value }: { label: string; value: string }) {
    return <View style={styles.fact}>
        <Text style={[ui.muted, styles.factLabel]}>{label}</Text>
        <Text style={[ui.text, styles.factValue]}>{value}</Text>
    </View>;
}

function ProfileContent({ match, onOpen, reducedMotion, disabled = false, liked = false }: {
    match: RecordValue; onOpen: (value: RecordValue) => void; reducedMotion: boolean; disabled?: boolean; liked?: boolean;
}) {
    const card = roommateCardData(isRecord(match.profile) ? match.profile : {});
    const [back, setBack] = useState(false);
    const angle = useRef(new Animated.Value(0)).current;
    const turning = useRef(false);
    useEffect(() => () => angle.stopAnimation(), [angle]);
    function flip() {
        if (disabled || turning.current) return;
        if (reducedMotion) { setBack(!back); return; }
        turning.current = true;
        const edge = back ? -90 : 90;
        const timing = (toValue: number, duration: number, easing: (t: number) => number) =>
            Animated.timing(angle, { toValue, duration, easing, useNativeDriver: Platform.OS !== "web" });
        timing(edge, 150, Easing.in(Easing.quad)).start(({ finished }) => {
            if (!finished) return;
            angle.setValue(-edge);
            setBack(!back);
            timing(0, 170, Easing.out(Easing.quad)).start(() => { turning.current = false; });
        });
    }
    const rotateY = angle.interpolate({ inputRange: [-90, 90], outputRange: ["-90deg", "90deg"] });
    return <Animated.View style={[styles.panel, { transform: [{ perspective: 1050 }, { rotateY }] }]}>
        <Pressable accessibilityRole="button" accessibilityState={{ expanded: back }} style={styles.face}
            onPress={flip} disabled={disabled}>
            <View style={ui.between}>
                <View style={styles.avatar}><Text style={[ui.section, { color: colors.teal }]}>{card.initials}</Text></View>
                <Tag text={card.housing} />
            </View>
            <Text accessibilityRole="header" style={[styles.name, { marginTop: 14, marginBottom: 6 }]}>{card.name}</Text>
            {back ? <>
                <Fact label={roommateFlip.gender} value={card.gender} />
                <Text style={styles.subheading}>{roommateFlip.habits}</Text>
                {card.habits.length ? card.habits.map((habit, i) =>
                    <View key={habit.code}>
                        {i > 0 && <View style={ui.divider} />}
                        <Fact label={habit.label} value={habit.value} />
                    </View>) : <Text style={ui.muted}>{roommateFlip.empty}</Text>}
            </> : <>
                <View style={ui.row}><Icon name="map-pin" size={16} /><Text style={[ui.muted, styles.factLabel]}>{card.location}</Text></View>
                <View style={styles.budget}>
                    <Text style={ui.muted}>{roommateFlip.budget}</Text>
                    <Text style={styles.amount}>{card.budget}</Text>
                </View>
                <View style={ui.row}><Icon name="calendar" size={16} /><Text style={[ui.muted, styles.factLabel]}>Có thể ở ghép từ {card.available}</Text></View>
            </>}
            <View style={styles.flipHint}>
                <Icon name="refresh-cw" size={16} />
                <Text style={styles.flipText}>{back ? roommateFlip.back : roommateFlip.front}</Text>
            </View>
        </Pressable>
        {(liked || back) && <View style={{ paddingHorizontal: 16, paddingBottom: 16 }}>
            <Button secondary title="Xem hồ sơ" disabled={disabled} onPress={() => onOpen(match)} />
        </View>}
    </Animated.View>;
}

type SwipeVote = (suitable: boolean, animation: Promise<void>) => Promise<boolean>;

function Card({ match, nextMatch, onOpen, onVote, reducedMotion, disabled }: {
    match: RecordValue;
    nextMatch?: RecordValue;
    onOpen: (value: RecordValue) => void;
    onVote?: SwipeVote;
    reducedMotion: boolean;
    disabled: boolean;
}) {
    const position = useRef(new Animated.ValueXY()).current;
    const opacity = useRef(new Animated.Value(1)).current;
    const cardWidth = useRef(360);
    const busy = useRef(false);
    const settings = useRef({ onVote, reducedMotion });
    settings.current = { onVote, reducedMotion };
    const nativeDriver = Platform.OS !== "web";
    useEffect(() => () => { position.stopAnimation(); opacity.stopAnimation(); }, [position, opacity]);

    const pan = useMemo(() => {
        const center = () => new Promise<void>(resolve => {
            opacity.setValue(1);
            if (settings.current.reducedMotion) { position.setValue({ x: 0, y: 0 }); resolve(); return; }
            Animated.spring(position, { toValue: { x: 0, y: 0 }, stiffness: 240, damping: 24, mass: 0.9, useNativeDriver: nativeDriver }).start(() => resolve());
        });
        const release = async (dx: number, dy: number) => {
            const suitable = swipeDecision(dx, dy);
            const vote = settings.current.onVote;
            if (busy.current) return;
            if (suitable === undefined || !vote) { await center(); return; }
            busy.current = true;
            const animation = new Promise<void>(resolve => {
                const duration = settings.current.reducedMotion ? 0 : 280;
                Animated.parallel([
                    Animated.timing(position, { toValue: { x: (suitable ? 1 : -1) * (cardWidth.current + 100), y: 15 }, duration, easing: Easing.out(Easing.cubic), useNativeDriver: nativeDriver }),
                    Animated.timing(opacity, { toValue: 0, duration, useNativeDriver: nativeDriver }),
                ]).start(() => resolve());
            });
            try {
                if (!await vote(suitable, animation)) await center();
            } catch { await center(); }
            finally { busy.current = false; }
        };
        const responder = PanResponder.create({
            onMoveShouldSetPanResponder: (_, gesture) => !busy.current && Boolean(settings.current.onVote)
                && Math.abs(gesture.dx) > 12 && Math.abs(gesture.dx) > 1.35 * Math.abs(gesture.dy),
            onPanResponderGrant: () => position.stopAnimation(),
            onPanResponderMove: (_, gesture) => {
                if (!busy.current) position.setValue({ x: gesture.dx, y: Math.max(-28, Math.min(28, gesture.dy * 0.18)) });
            },
            onPanResponderRelease: (_, gesture) => { void release(gesture.dx, gesture.dy); },
            onPanResponderTerminate: () => { if (!busy.current) void center(); },
        });
        return { responder, release };
    }, [position, opacity, nativeDriver]);

    const rotation = position.x.interpolate({ inputRange: [-240, 0, 240], outputRange: ["-15deg", "0deg", "15deg"], extrapolate: "clamp" });
    const previewScale = position.x.interpolate({ inputRange: [-swipeThreshold, 0, swipeThreshold], outputRange: [1, 0.96, 1], extrapolate: "clamp" });
    const previewOffset = position.x.interpolate({ inputRange: [-swipeThreshold, 0, swipeThreshold], outputRange: [0, 11, 0], extrapolate: "clamp" });
    const inviteOpacity = position.x.interpolate({ inputRange: [12, swipeThreshold], outputRange: [0, 1], extrapolate: "clamp" });
    const skipOpacity = position.x.interpolate({ inputRange: [-swipeThreshold, -12], outputRange: [1, 0], extrapolate: "clamp" });
    const webSwipeStyle = Platform.OS === "web" && onVote
        ? ({ touchAction: "pan-y", userSelect: "none" } as ViewStyle)
        : undefined;
    return <>
    <View style={styles.stage}>
        {nextMatch && <Animated.View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden
            style={[styles.preview, { transform: [{ translateY: previewOffset }, { scale: previewScale }] }]}>
            <ProfileContent match={nextMatch} onOpen={onOpen} reducedMotion={reducedMotion} disabled />
        </Animated.View>}
        <Animated.View testID="roommate-swipe-card" onLayout={event => { cardWidth.current = event.nativeEvent.layout.width; }}
            style={[styles.card, webSwipeStyle, {
                opacity,
                transform: [{ translateX: position.x }, { translateY: position.y }, { rotate: reducedMotion ? "0deg" : rotation }],
            }]} {...pan.responder.panHandlers}>
            <ProfileContent match={match} onOpen={onOpen} reducedMotion={reducedMotion} disabled={disabled} />
            <Animated.View testID="roommate-swipe-invite" pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden
                style={[styles.stamp, styles.inviteStamp, { opacity: inviteOpacity }]}>
                <View style={styles.stampIcon}><Ionicons name="heart" size={64} color="#E84F69" /></View>
                <Text style={[styles.stampText, { color: "#D83B57" }]}>Gửi lời mời</Text>
            </Animated.View>
            <Animated.View testID="roommate-swipe-skip" pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden
                style={[styles.stamp, styles.skipStamp, { opacity: skipOpacity }]}>
                <View style={styles.stampIcon}><Icon name="x" size={64} color={colors.ink} /></View>
                <Text style={styles.stampText}>Bỏ qua</Text>
            </Animated.View>
        </Animated.View>
    </View>
    <View style={ui.row}>
        <View style={{ flex: 1 }}><Button secondary icon="x" title="Không phù hợp" disabled={!onVote}
            onPress={() => void pan.release(-swipeThreshold, 0)} /></View>
        <View style={{ flex: 1 }}><Button icon="heart" title="Gửi lời mời" disabled={!onVote}
            onPress={() => void pan.release(swipeThreshold, 0)} /></View>
    </View>
    </>;
}

export function RoommateSwipePanel({ state, onOpen, onEdit, liked }: {
    liked: boolean;
    state: ReturnType<typeof useApi>; onOpen: (value: RecordValue) => void; onEdit: () => void;
}) {
    const app = useApp();
    const reducedMotion = useReducedMotion();
    const [completed, setCompleted] = useState(new Set<string>());
    const [nextRevision, setNextRevision] = useState<string>();
    const [error, setError] = useState("");
    const [saving, setSaving] = useState<"left" | "right">();
    const pending = useRef(false);
    const available = matchList(state.result?.data).filter(match => !completed.has(String(match.feedbackRevision)));
    const next = available.find(match => match.feedbackRevision === nextRevision) || available[0];
    const preview = available.find(match => match.feedbackRevision !== next?.feedbackRevision);
    async function vote(suitable: boolean, animation: Promise<void>): Promise<boolean> {
        if (pending.current || !next || typeof next.feedbackRevision !== "string" || !isRecord(next.profile)) return false;
        const revision = next.feedbackRevision;
        pending.current = true;
        setSaving(suitable ? "right" : "left");
        setError("");
        try {
            const [result] = await Promise.all([
                app.client.request(endpoint(181), {
                    params: { profileId: String(next.profile.id) }, body: roommateSwipeBody(suitable, revision),
                    idempotencyKey: `roommate-swipe-${suitable ? "right" : "left"}-${revision}`,
                }),
                animation,
            ]);
            setCompleted(previous => new Set([...previous, revision]));
            const nextMatch = available.find(match => match.feedbackRevision !== revision);
            setNextRevision(typeof nextMatch?.feedbackRevision === "string" ? nextMatch.feedbackRevision : undefined);
            state.refresh();
            if (suitable) app.notify(roommateSwipeMessage(result.data));
            return true;
        } catch (e) {
            await animation;
            setError(e instanceof Error ? e.message : "Không lưu được phản hồi.");
            return false;
        } finally {
            pending.current = false;
            setSaving(undefined);
        }
    }
    if (state.error?.status === 404) return <View style={styles.stack}>
        <EmptyState icon="users" title="Tạo hồ sơ để nhận gợi ý" description="Thêm khu vực, ngân sách và nếp sinh hoạt của bạn." />
        <Button title="Tạo hồ sơ ở ghép" onPress={onEdit} />
    </View>;
    if (liked) return <View style={styles.stack}>
        {available.length ? available.map(match =>
            <ProfileContent key={String(match.feedbackRevision)} match={match} onOpen={onOpen}
                reducedMotion={reducedMotion} liked />) : <EmptyState icon="users" title="Chưa có hồ sơ bạn quan tâm"
                description="Vuốt phải ở mục Gợi ý để thêm bạn và gửi lời mời." />}
    </View>;
    return <View style={styles.stack}>
        {next ? <>
                <Card key={String(next.feedbackRevision)} match={next} nextMatch={preview} onOpen={onOpen}
                    disabled={Boolean(saving)} reducedMotion={reducedMotion}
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
    stage: { marginHorizontal: -18, paddingHorizontal: 18, paddingTop: 12, paddingBottom: 20, overflow: "hidden" },
    card: { zIndex: 2 },
    panel: { borderWidth: 1, backgroundColor: colors.white, borderColor: colors.line, borderRadius: 22, shadowColor: colors.dark, shadowOpacity: 0.09, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 3 },
    preview: { position: "absolute", top: 12, left: 18, right: 18, bottom: 20, borderRadius: 22, backgroundColor: "#E5EEE8", borderColor: "#D4E2D9", overflow: "hidden" },
    stamp: { position: "absolute", top: 62, alignItems: "center", gap: 4 },
    inviteStamp: { left: 22, transform: [{ rotate: "-14deg" }] },
    skipStamp: { right: 22, transform: [{ rotate: "14deg" }] },
    stampIcon: { width: 92, height: 92, borderRadius: 46, backgroundColor: "#FFFFFFF2", alignItems: "center", justifyContent: "center", shadowColor: colors.dark, shadowOpacity: 0.12, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 4 },
    stampText: { fontFamily: fonts.bold, fontSize: 13, color: colors.ink, backgroundColor: colors.white, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
    avatar: { width: 52, height: 52, alignItems: "center", justifyContent: "center", borderRadius: 18, backgroundColor: "#E4F0E6" },
    name: { fontFamily: fonts.bold, fontSize: 22, color: colors.ink },
    face: { paddingHorizontal: 16, paddingTop: 16 },
    budget: { marginVertical: 16, paddingHorizontal: 14, paddingVertical: 13, gap: 4, backgroundColor: colors.soft, borderRadius: 14 },
    amount: { fontFamily: fonts.bold, color: colors.teal, fontSize: 17 },
    fact: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8 },
    factLabel: { flex: 1, fontSize: 13 },
    factValue: { flex: 1, fontSize: 13, textAlign: "right", fontFamily: fonts.semibold },
    subheading: { fontFamily: fonts.bold, fontSize: 15, color: colors.ink, marginTop: 14, marginBottom: 2 },
    flipHint: { flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 8, minHeight: 48, borderTopWidth: 1, borderColor: colors.line, marginTop: 16 },
    flipText: { fontSize: 13, fontFamily: fonts.semibold, color: colors.teal },
    guideBackdrop: { flex: 1, alignItems: "center", justifyContent: "center", padding: 16, backgroundColor: "#16372E66" },
    guide: { width: "100%", maxWidth: 382, padding: 22, gap: 14 },
});

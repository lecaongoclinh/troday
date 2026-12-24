import React, { useEffect, useMemo, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Easing, Modal, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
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

function ProfileContent({ match, onOpen, reducedMotion, disabled = false }: {
    match: RecordValue; onOpen: (value: RecordValue) => void; reducedMotion: boolean; disabled?: boolean;
}) {
    const card = useMemo(() => roommateCardData(isRecord(match.profile) ? match.profile : {}), [match.profile]);
    const preference = <Fact label={roommateFlip.gender} value={card.gender} />;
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
    function face(isBack: boolean) {
        const hidden = back !== isBack;
        return <View style={[styles.side, isBack && styles.overlay, hidden ? styles.hidden : styles.visible]}
            testID={hidden ? undefined : "roommate-active-face"}
            pointerEvents={hidden ? "none" : "auto"} accessibilityElementsHidden={hidden}
            importantForAccessibility={hidden ? "no-hide-descendants" : "auto"} aria-hidden={hidden}>
            <Pressable accessibilityRole="button" accessibilityState={{ expanded: isBack }} style={styles.face}
                onPress={flip} disabled={disabled || hidden}>
                <View style={ui.between}>
                    <View style={[ui.row, { flex: 1 }]}>
                        <View style={styles.avatar}><Text style={[ui.section, { color: colors.teal }]}>{card.initials}</Text></View>
                        <View style={{ flex: 1 }}>
                            <Text style={ui.muted}>Giới tính</Text>
                            <Text testID="roommate-personal-gender" style={[ui.text, { fontFamily: fonts.semibold }]}>{card.personalGender}</Text>
                        </View>
                    </View>
                    <Tag text={card.housing} />
                </View>
                <Text accessibilityRole="header" style={[styles.name, { marginTop: 14, marginBottom: 6 }]}>{card.name}</Text>
                {isBack ? <>
                    {preference}
                    <Text style={styles.subheading}>{roommateFlip.habits}</Text>
                    {card.habits.length ? card.habits.map((habit, i) =>
                        <View key={habit.code} style={i > 0 && styles.habitDivider}>
                            <Fact label={habit.label} value={habit.value} />
                        </View>) : <Text style={ui.muted}>{roommateFlip.empty}</Text>}
                </> : <>
                    <View style={ui.row}><Icon name="map-pin" size={16} /><Text style={[ui.muted, styles.factLabel]}>{card.location}</Text></View>
                    <View style={styles.budget}>
                        <Text style={ui.muted}>{roommateFlip.budget}</Text>
                        <Text style={styles.amount}>{card.budget}</Text>
                    </View>
                    <View style={ui.row}><Icon name="calendar" size={16} /><Text style={[ui.muted, styles.factLabel]}>Có thể ở ghép từ {card.available}</Text></View>
                    {!card.genderRequired && preference}
                    {(card.genderRequired || card.mandatoryCriteria.length > 0) && <View style={styles.requirements}>
                        <Text style={styles.requirementsTitle}>Tiêu chí bắt buộc</Text>
                        {card.genderRequired && preference}
                        {card.mandatoryCriteria.map(item =>
                            <Fact key={item.code} label={item.label} value={item.value} />)}
                    </View>}
                </>}
                <View style={{ flexGrow: 1 }} />
                <View style={styles.flipHint}>
                    <Icon name="refresh-cw" size={16} />
                    <Text style={styles.flipText}>{isBack ? roommateFlip.back : roommateFlip.front}</Text>
                </View>
            </Pressable>
            {isBack && <View style={{ paddingHorizontal: 16, paddingBottom: 16 }}>
                <Button secondary title="Xem hồ sơ" disabled={disabled || hidden} onPress={() => onOpen(match)} />
            </View>}
        </View>;
    }
    // Both faces participate in the same flex row, so the taller one sets the height before the flip.
    return <Animated.View style={[styles.panel, { transform: [{ perspective: 1050 }, { rotateY }] }]}>
        {face(false)}
        {face(true)}
    </Animated.View>;
}

type SwipeVote = (suitable: boolean, animation: Promise<void>) => void;

function Card({ match, nextMatch, onOpen, onVote, reducedMotion }: {
    match: RecordValue;
    nextMatch?: RecordValue;
    onOpen: (value: RecordValue) => void;
    onVote?: SwipeVote;
    reducedMotion: boolean;
}) {
    // Keep the preview mounted as it becomes the front card. Each revision starts at x = 0.
    const motion = useMemo(() => ({ x: new Animated.Value(0), exiting: false }), [match.feedbackRevision]);
    const { x } = motion;
    const cardWidth = useRef(360);
    const nativeDriver = Platform.OS !== "web";
    useEffect(() => () => x.stopAnimation(), [x]);
    const followFinger = useMemo(() => Animated.event(
        [{ nativeEvent: { handlerData: { translationX: x } } }],
        { useNativeDriver: nativeDriver },
    ), [x, nativeDriver]);

    function center() {
        if (reducedMotion) x.setValue(0);
        else Animated.spring(x, {
            toValue: 0, stiffness: 320, damping: 32, mass: 0.85,
            overshootClamping: true, useNativeDriver: nativeDriver,
        }).start();
    }
    function release(suitable: boolean | undefined, dx = 0, velocity = 0) {
        if (motion.exiting) return;
        if (!onVote || suitable === undefined) return center();
        motion.exiting = true;
        const target = (suitable ? 1 : -1) * (cardWidth.current + 80);
        const remaining = Math.abs(target - dx);
        const duration = Math.min(230, Math.max(110, 1000 * remaining / Math.max(1600, Math.abs(velocity))));
        const animation = new Promise<void>(resolve => {
            if (reducedMotion) return resolve();
            Animated.timing(x, {
                toValue: target, duration, easing: Easing.out(Easing.quad),
                useNativeDriver: nativeDriver,
            }).start(() => resolve());
        });
        onVote(suitable, animation);
    }
    const pan = usePanGesture({
        enabled: Boolean(onVote) && !motion.exiting,
        activeOffsetX: [-9, 9],
        failOffsetY: [-10, 10],
        useAnimated: true,
        onUpdate: followFinger,
        onDeactivate: ({ translationX, translationY, velocityX, canceled }) =>
            release(canceled ? undefined : swipeDecision(translationX, translationY), translationX, velocityX),
    });

    const rotation = x.interpolate({ inputRange: [-240, 0, 240], outputRange: ["-15deg", "0deg", "15deg"], extrapolate: "clamp" });
    const previewScale = x.interpolate({ inputRange: [-swipeThreshold, 0, swipeThreshold], outputRange: [1, 0.96, 1], extrapolate: "clamp" });
    // Keep the next profile hidden at rest, including while the front card flips.
    const previewOpacity = x.interpolate({ inputRange: [-24, -1, 1, 24], outputRange: [1, 0, 0, 1], extrapolate: "clamp" });
    const inviteOpacity = x.interpolate({ inputRange: [12, swipeThreshold], outputRange: [0, 1], extrapolate: "clamp" });
    const skipOpacity = x.interpolate({ inputRange: [-swipeThreshold, -12], outputRange: [1, 0], extrapolate: "clamp" });
    return <>
    <GestureDetector gesture={pan} touchAction="pan-y" userSelect="none">
    <View style={styles.stage}>
        {nextMatch && <Animated.View key={String(nextMatch.feedbackRevision)} testID="roommate-swipe-preview" pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden
            style={[styles.preview, { opacity: previewOpacity, transform: [{ scale: previewScale }] }]}>
            <ProfileContent match={nextMatch} onOpen={onOpen} reducedMotion={reducedMotion} disabled />
        </Animated.View>}
        <Animated.View key={String(match.feedbackRevision)} testID="roommate-swipe-card" onLayout={event => { cardWidth.current = event.nativeEvent.layout.width; }}
            style={[styles.card, {
                transform: [{ translateX: x }, { rotate: reducedMotion ? "0deg" : rotation }],
            }]}>
            <ProfileContent match={match} onOpen={onOpen} reducedMotion={reducedMotion} />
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
    </GestureDetector>
    <View style={ui.row}>
        <View style={{ flex: 1 }}><Button secondary icon="x" title="Không phù hợp" disabled={!onVote}
            onPress={() => release(false)} /></View>
        <View style={{ flex: 1 }}><Button icon="heart" title="Gửi lời mời" disabled={!onVote}
            onPress={() => release(true)} /></View>
    </View>
    </>;
}

export function RoommateSwipePanel({ state, onOpen, onEdit }: {
    state: ReturnType<typeof useApi>; onOpen: (value: RecordValue) => void; onEdit: () => void;
}) {
    const app = useApp();
    const reducedMotion = useReducedMotion();
    const [completed, setCompleted] = useState(new Set<string>());
    const [frontRevision, setFrontRevision] = useState<string>();
    const [failures, setFailures] = useState(new Map<string, { message: string; attempt: number }>());
    const pending = useRef(new Set<string>());
    const refill = useRef(false);
    const available = matchList(state.result?.data).filter(match => !completed.has(String(match.feedbackRevision)));
    // A delayed failure must not replace the card currently under the user's finger.
    const next = available.find(match => match.feedbackRevision === frontRevision) ?? available[0];
    const preview = available.find(match => match.feedbackRevision !== next?.feedbackRevision);
    const failure = failures.get(String(next?.feedbackRevision));

    async function vote(suitable: boolean, animation: Promise<void>) {
        if (!next || typeof next.feedbackRevision !== "string" || !isRecord(next.profile)) return;
        const revision = next.feedbackRevision;
        if (pending.current.has(revision)) return;
        pending.current.add(revision);
        // Advance after the exit animation even if the server is still saving the vote.
        const request = app.client.request(endpoint(181), {
            params: { profileId: String(next.profile.id) }, body: roommateSwipeBody(suitable, revision),
            idempotencyKey: `roommate-swipe-${suitable ? "right" : "left"}-${revision}`,
        }).then(result => ({ result }), (error: unknown) => ({ error }));
        await animation;
        setCompleted(previous => new Set(previous).add(revision));
        setFrontRevision(typeof preview?.feedbackRevision === "string" ? preview.feedbackRevision : undefined);
        if (!preview) refill.current = true;
        const response = await request;
        pending.current.delete(revision);
        if ("error" in response) {
            setCompleted(previous => {
                const updated = new Set(previous);
                updated.delete(revision);
                return updated;
            });
            const message = response.error instanceof Error ? response.error.message : "Không lưu được phản hồi.";
            setFailures(previous => new Map(previous).set(revision, {
                message, attempt: (previous.get(revision)?.attempt ?? 0) + 1,
            }));
            refill.current = false;
        } else if (suitable) {
            app.notify(roommateSwipeMessage(response.result.data));
        }
        if (refill.current && !pending.current.size) {
            refill.current = false;
            state.refresh();
        }
    }
    if (state.error?.status === 404) return <View style={styles.stack}>
        <EmptyState icon="users" title="Tạo hồ sơ để nhận gợi ý" description="Thêm khu vực, ngân sách và nếp sinh hoạt của bạn." />
        <Button title="Tạo hồ sơ ở ghép" onPress={onEdit} />
    </View>;
    return <View style={styles.stack}>
        {next ? <>
                <Card key={failure?.attempt ?? 0}
                    match={next} nextMatch={preview} onOpen={onOpen} reducedMotion={reducedMotion}
                    onVote={typeof next.feedbackRevision === "string" && isRecord(next.profile) ? vote : undefined} />
                <Text style={[ui.muted, { textAlign: "center" }]}>
                    ← Vuốt trái để bỏ qua · Vuốt phải để gửi lời mời →
                </Text>
                {failure && <Text accessibilityRole="alert" style={{ color: colors.red }}>{failure.message}</Text>}
            </> : state.loading || pending.current.size > 0 ? <Loading /> : state.error ? <ErrorState error={state.error} retry={state.refresh} />
                : <EmptyState icon="users" title="Bạn đã xem hết gợi ý hiện tại" description="Cập nhật hồ sơ để nhận gợi ý theo nhu cầu mới." />}
    </View>;
}

const styles = StyleSheet.create({
    stack: { gap: 12 },
    stage: { marginHorizontal: -18, paddingHorizontal: 18, paddingTop: 12, paddingBottom: 20, overflow: "hidden" },
    card: { zIndex: 2 },
    panel: { flexDirection: "row", borderWidth: 1, backgroundColor: colors.white, borderColor: colors.line, borderRadius: 22, shadowColor: colors.dark, shadowOpacity: 0.09, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 3 },
    side: { width: "100%" },
    overlay: { marginLeft: "-100%" },
    visible: { zIndex: 1 },
    hidden: { opacity: 0, ...(Platform.OS === "web" && { visibility: "hidden" }) },
    habitDivider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line },
    preview: { position: "absolute", top: 12, left: 18, right: 18, bottom: 20, borderRadius: 22, overflow: "hidden" },
    stamp: { position: "absolute", top: 62, alignItems: "center", gap: 4 },
    inviteStamp: { left: 22, transform: [{ rotate: "-14deg" }] },
    skipStamp: { right: 22, transform: [{ rotate: "14deg" }] },
    stampIcon: { width: 92, height: 92, borderRadius: 46, backgroundColor: "#FFFFFFF2", alignItems: "center", justifyContent: "center", shadowColor: colors.dark, shadowOpacity: 0.12, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 4 },
    stampText: { fontFamily: fonts.bold, fontSize: 13, color: colors.ink, backgroundColor: colors.white, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
    avatar: { width: 52, height: 52, alignItems: "center", justifyContent: "center", borderRadius: 18, backgroundColor: "#E4F0E6" },
    name: { fontFamily: fonts.bold, fontSize: 22, color: colors.ink },
    face: { flexGrow: 1, paddingHorizontal: 16, paddingTop: 16 },
    budget: { marginVertical: 16, paddingHorizontal: 14, paddingVertical: 13, gap: 4, backgroundColor: colors.soft, borderRadius: 14 },
    amount: { fontFamily: fonts.bold, color: colors.teal, fontSize: 17 },
    requirements: { marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderColor: colors.line },
    requirementsTitle: { fontFamily: fonts.semibold, fontSize: 14, color: colors.teal, marginBottom: 2 },
    fact: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 5 },
    factLabel: { flex: 1, fontSize: 13 },
    factValue: { maxWidth: "45%", fontSize: 13, textAlign: "right", fontFamily: fonts.semibold },
    subheading: { fontFamily: fonts.bold, fontSize: 15, color: colors.ink, marginTop: 14, marginBottom: 2 },
    flipHint: { flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 8, minHeight: 48, borderTopWidth: 1, borderColor: colors.line, marginTop: 16 },
    flipText: { fontSize: 13, fontFamily: fonts.semibold, color: colors.teal },
    guideBackdrop: { flex: 1, alignItems: "center", justifyContent: "center", padding: 16, backgroundColor: "#16372E66" },
    guide: { width: "100%", maxWidth: 382, padding: 22, gap: 14 },
});

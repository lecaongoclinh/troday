import { FormScrollView } from "../../components/KeyboardForm";
import React, { useEffect, useRef, useState } from "react";
import { Platform, Pressable, RefreshControl, ScrollView, Text, TextInput, View } from "react-native";
import { filterResidents, preferredHouse, residentHouses, residentStatuses, searchResidentHouses, type ResidentHouse } from "../../../../shared/api/residents.ts";
import { isRecord, type RecordValue } from "../../api/types";
import { Button, EmptyState, ErrorState, Icon, Loading } from "../../components/common";
import { ResourceCard } from "../../components/DataView";
import { useApp } from "../../contexts/AppContext";
import { useApi } from "../../hooks/useApi";
import { useForegroundRefresh } from "../../hooks/useForegroundRefresh";
import { colors, fonts, ui } from "../../theme";
import { downloadResidents } from "../files/transfers";
import { dateLabel } from "../presentation";

type Props = {
    footerFor: (item: RecordValue, endpointId: number) => React.ReactNode;
    initialStatus?: string;
};

function rows(value: unknown): RecordValue[] {
    return Array.isArray(value) ? value.filter(isRecord) : [];
}

function HousePicker({ houses, house, select }: {
    houses: ResidentHouse[];
    house: ResidentHouse;
    select: (id: string) => void;
}) {
    const input = useRef<React.ComponentRef<typeof TextInput>>(null);
    const choosing = useRef(false);
    const [query, setQuery] = useState<string | null>(null);
    const open = query !== null;
    const matches = open ? searchResidentHouses(houses, query) : [];
    const show = () => setQuery(current => current ?? "");
    const choose = (item: ResidentHouse) => {
        select(item.id);
        input.current?.blur();
        setQuery(null);
    };
    return <View style={{ gap: 5 }}>
        <View style={[ui.card, { justifyContent: "center", padding: 0, gap: 0, borderColor: open ? colors.teal : colors.line }]}>
            <TextInput ref={input} accessibilityLabel="Tìm nhà trọ" accessibilityState={{ expanded: open }}
                placeholder="Tìm theo tên hoặc địa chỉ" placeholderTextColor={colors.muted} autoCorrect={false} autoComplete="off"
                style={[ui.text, { borderRadius: 15, outlineWidth: 0, minHeight: 48, paddingHorizontal: 42, paddingVertical: 12, fontFamily: fonts.semibold }]}
                value={query ?? house.name} onFocus={show} onPressIn={show} onChangeText={setQuery}
                onBlur={() => { if (!choosing.current) setQuery(null); }}
                returnKeyType="search" onSubmitEditing={() => { if (query?.trim() && matches.length) choose(matches[0]); }} />
            {!open && !!house.address && <Text pointerEvents="none" numberOfLines={1}
                style={[ui.muted, { paddingHorizontal: 42, marginTop: -10, paddingBottom: 9 }]}>{house.address}</Text>}
            <View pointerEvents="none" style={{ position: "absolute", left: 12 }}>
                <Icon name={open ? "search" : "home"} />
            </View>
            <View pointerEvents="none" style={{ position: "absolute", right: 12 }}>
                <Icon name={open ? "chevron-up" : "chevron-down"} />
            </View>
        </View>
        {open && <ScrollView nestedScrollEnabled keyboardShouldPersistTaps="handled"
            style={[ui.card, { maxHeight: 210, padding: 0 }]} contentContainerStyle={{ padding: 4 }}>
            {matches.map(h => <Pressable key={h.id} accessibilityRole="button" accessibilityLabel={"Chọn " + h.name}
                accessibilityState={{ selected: h.id === house.id }} onPress={() => choose(h)}
                onPointerDown={event => { if (Platform.OS === "web") event.preventDefault(); }}
                onPressIn={() => { choosing.current = true; }} onPressOut={() => { choosing.current = false; }}
                style={({ pressed }) => ({ padding: 11, borderRadius: 12, backgroundColor: pressed || h.id === house.id ? colors.soft : colors.white })}>
                <Text style={[ui.text, { fontFamily: fonts.semibold }]}>{h.name}{h.pending.length ? " · " + h.pending.length + " cần xử lý" : ""}</Text>
                {!!h.address && <Text style={ui.muted}>{h.address}</Text>}
            </Pressable>)}
            {!matches.length && <Text accessibilityLiveRegion="polite" style={[ui.muted, { padding: 12 }]}>Không tìm thấy nhà trọ phù hợp.</Text>}
        </ScrollView>}
    </View>;
}

function Requests({ house, footerFor }: Props & { house: ResidentHouse }) {
    const [history, setHistory] = useState(false);
    const [index, setIndex] = useState(0);
    const [details, setDetails] = useState(false);
    const list = history ? house.history : house.pending;
    const position = Math.min(index, list.length - 1);
    const request = list[position];
    const move = (next: number) => { setIndex(next); setDetails(false); };
    return <View style={[ui.card, { padding: 12, gap: 8 }]}>
        <View style={[ui.between, { flexWrap: "wrap" }]}>
            <Text style={ui.section}>Yêu cầu vào ở ({house.pending.length})</Text>
            {(history || house.history.length > 0) && <Pressable accessibilityRole="button" hitSlop={6}
                onPress={() => { setHistory(!history); move(0); }}>
                <Text style={[ui.muted, { color: colors.teal, fontFamily: fonts.semibold }]}>
                    {history ? "Cần xử lý" : "Lịch sử (" + house.history.length + ")"}
                </Text>
            </Pressable>}
        </View>
        {!request ? <Text style={ui.muted}>{history ? "Chưa có lịch sử." : "Không có yêu cầu cần xử lý tại nhà này."}</Text>
            : history ? <ResourceCard key={String(request.id)} data={request} kind="join" />
            : <>
                <Pressable accessibilityRole="button" accessibilityState={{ expanded: details }} onPress={() => setDetails(!details)}
                    style={[ui.row, { backgroundColor: colors.soft, padding: 10, borderRadius: 10 }]}>
                    <View style={{ flex: 1 }}>
                        <Text style={[ui.text, { fontFamily: fonts.semibold }]} numberOfLines={details ? undefined : 1}>
                            {String(request.applicantName || "Người được mời")} · {String(request.roomCode || request.contractNumber || "")}
                        </Text>
                        <Text style={ui.muted}>{request.status === "APPROVED" ? "Đang giữ chỗ" : "Chờ duyệt"} · Dự kiến {dateLabel(request.plannedMoveInDate)}</Text>
                    </View>
                    <Icon name={details ? "chevron-up" : "chevron-down"} size={16} />
                </Pressable>
                {details && <ResourceCard key={String(request.id)} data={request} kind="join" />}
                {footerFor(request, 117)}
            </>}
        {list.length > 1 && <View style={ui.between}>
            <Button compact secondary title="Trước" disabled={position === 0} onPress={() => move(position - 1)} />
            <Text style={ui.muted}>{position + 1} / {list.length}</Text>
            <Button compact secondary title="Sau" disabled={position === list.length - 1} onPress={() => move(position + 1)} />
        </View>}
    </View>;
}

function Residents({ house, footerFor, initialStatus }: Props & { house: ResidentHouse }) {
    const members = useApi(114, { query: { houseId: house.id }, all: true });
    const [status, setStatus] = useState(initialStatus ?? "ACTIVE");
    const [query, setQuery] = useState("");
    const [limit, setLimit] = useState(10);
    const filtered = filterResidents(house, rows(members.result?.data), status, query);
    return <View style={{ gap: 10 }}>
        <Text style={ui.section}>Danh sách người ở{members.result ? " (" + filtered.length + ")" : ""}</Text>
        <View style={[ui.row, { flexWrap: "wrap", gap: 4 }]}>
            {residentStatuses.map(([value, label]) => <Pressable key={value} accessibilityRole="button"
                accessibilityState={{ selected: status === value }} onPress={() => { setStatus(value); setLimit(10); }}
                style={{ backgroundColor: status === value ? colors.teal : colors.white, borderRadius: 8, padding: 7 }}>
                <Text style={[ui.muted, { color: status === value ? colors.white : colors.ink }]}>{label}</Text>
            </Pressable>)}
        </View>
        <TextInput accessibilityLabel="Tìm người ở" style={ui.input} placeholder="Tên, phòng, mã hợp đồng…"
            placeholderTextColor={colors.muted} value={query} onChangeText={text => { setQuery(text); setLimit(10); }} />
        {members.error ? <ErrorState error={members.error} retry={members.refresh} />
            : !members.result ? <Loading />
            : !filtered.length ? <Text style={ui.muted}>{query.trim() ? "Không tìm thấy người ở phù hợp." : "Nhà này chưa có người ở thuộc nhóm đã chọn."}</Text>
            : filtered.slice(0, limit).map(member => <ResourceCard key={String(member.id)}
                data={member} kind="resident" footer={footerFor(member, 114)} />)}
        {filtered.length > limit && <Button secondary title="Xem thêm" onPress={() => setLimit(limit + 10)} />}
    </View>;
}

export function ResidentsScreen(props: Props) {
    const { user, client, notify, invalidate } = useApp();
    const homes = useApi(29, { all: true });
    const contracts = useApi(101, { all: true });
    const joins = useApi(117, { all: true });
    useForegroundRefresh(true, joins.refresh);
    const [selected, select] = useState<string>();
    const [exporting, setExporting] = useState(false);
    const ready = homes.result && contracts.result && joins.result;
    const houses = residentHouses(rows(homes.result?.data), rows(contracts.result?.data), rows(joins.result?.data), String(user?.id));
    const house = ready && preferredHouse(houses, selected);
    useEffect(() => { if (house) select(house.id); }, [house?.id]);
    const error = homes.error || contracts.error || joins.error;
    if (error) return <ErrorState error={error} retry={invalidate} />;
    if (!ready) return <Loading />;
    if (!house) return <EmptyState title="Chưa có nhà trọ" description="Thêm nhà trọ để quản lý người ở và yêu cầu vào ở." />;
    const download = async () => {
        setExporting(true);
        try {
            await downloadResidents(client, house.id);
            notify("Đã chuẩn bị danh sách người đang ở tại " + house.name + ".");
        } catch (error) {
            notify(error instanceof Error ? error.message : "Không xuất được danh sách.");
        } finally { setExporting(false); }
    };
    return <FormScrollView contentContainerStyle={[ui.body, { gap: 12 }]} keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={homes.loading} onRefresh={invalidate} />}>
        <View style={[ui.between, { flexWrap: "wrap" }]}>
            <Text style={ui.title}>Người ở</Text>
            <Button compact secondary title="Xuất danh sách" loading={exporting} icon="download" onPress={download} />
        </View>
        <HousePicker houses={houses} house={house} select={select} />
        <Requests key={"requests-" + house.id} {...props} house={house} />
        <Residents key={house.id} {...props} house={house} />
    </FormScrollView>;
}

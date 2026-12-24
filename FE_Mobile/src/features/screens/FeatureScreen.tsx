import { inputKind, updateDraft } from "../../../../shared/api/input.ts";
import React, { useState } from "react";
import {
    ScrollView,
    View,
    Text,
    TextInput,
    Pressable,
    RefreshControl,
    Modal,
} from "react-native";
import { useNavigation, useRoute } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { LinearGradient } from "expo-linear-gradient";
import { getCurrentPositionAsync, requestForegroundPermissionsAsync } from "expo-location";
import type { FeatureKey, RootStackParamList } from "../../navigation/types";
import type { RecordValue } from "../../api/types";
import { isRecord, resourceEtag } from "../../api/types";
import { ApiError } from "../../api/client";
import { useApp } from "../../contexts/AppContext";
import { ResidentsScreen } from "./ResidentsScreen";
import { useApi } from "../../hooks/useApi";
import { useForegroundRefresh } from "../../hooks/useForegroundRefresh";
import { endpoint, allowed } from "../../api/catalog";
import { features, roleNavigation } from "../config";
import { colors, fonts, ui } from "../../theme";
import {
    Button,
    EmptyState,
    ErrorState,
    Heading,
    Icon,
    Loading,
    Tag,
} from "../../components/common";
import type { IconName } from "../../components/common";
import {
    PostCard,
    RecordDetails,
    ResourceCard,
} from "../../components/DataView";
import { money } from "../../utils/format";
import { CurrentHomeCard } from "../../components/ResourceCards";
import { DashboardOverview } from "../../components/DashboardOverview";
import { InlineActions } from "../../components/ManagementCard";
import { canInviteRoommate, listActions } from "../resource-actions";
import { displayValue } from "../forms/labels";
import { WorkflowActions } from "../../components/WorkflowActions";
import { QuickActionButton } from "../../components/QuickActionButton";
import { NotificationCard } from "../../components/NotificationCard";
import { InvitationResponse, RoommateInvitation } from "../../components/RoommateInvitation";
import { ViewingActions, viewingActionsAvailable } from "../../components/ViewingActions";
import { actionTitle, profileFormValues } from "../interaction";
import { useListPreviews } from "../../hooks/useListPreviews";
import {
    currentHome,
    conversationName,
    roomName,
    messagePreview,
    record as asRecord,
} from "../presentation";
import { RoomSearchProfilePanel } from "../forms/RoomSearchProfilePanel";
import { AreaPicker } from "../forms/AreaPicker";
import { RoommateProfilePanel } from "../forms/RoommateProfilePanel";
import { RoommateSwipeGuide, RoommateSwipePanel } from "./RoommateSwipePanel";
import { roomSearchParams, validateQuickRoomSearch } from "../../../../shared/api/room-saved-search.ts";
import { areaSelectionError } from "../../../../shared/api/areas.ts";
import { SavedSearchSummary } from "../../components/SavedSearchSummary";
import { compareChatRecency, groupChatConversations } from "../../../../shared/api/chat.ts";

const roomSortOptions = [
    ["", "Phù hợp nhất"],
    ["rentAsc", "Giá thấp đến cao"],
    ["rentDesc", "Giá cao đến thấp"],
    ["areaDesc", "Diện tích lớn nhất"],
] as const;

async function roomSearchWithLocation(values: RecordValue, q: string) {
    const params = validateQuickRoomSearch(roomSearchParams({ ...values, q }));
    if (!params.radiusKm || (params.lat && params.lng)) return params;
    const permission = await requestForegroundPermissionsAsync();
    if (!permission.granted) throw new Error("Cần cho phép vị trí để tìm trong bán kính.");
    const { coords } = await getCurrentPositionAsync();
    return { ...params, lat: String(coords.latitude), lng: String(coords.longitude) };
}

export function FeatureScreen({
    feature,
    initialTab,
    initialStatus,
}: {
    feature: FeatureKey;
    initialTab?: number;
    initialStatus?: string;
}) {
    const route = useRoute();
    const navigation =
        useNavigation<NativeStackNavigationProp<RootStackParamList>>();
    const app = useApp(),
        config = features[feature];
    const [tab, setTab] = useState<number | undefined>(initialTab),
        [page, setPage] = useState(1),
        [searchInput, setSearch] = useState<string>(),
        [appliedFilters, setFilters] = useState<RecordValue | undefined>(() => feature === "discover" ? undefined : ({
            status:
                initialStatus ??
                (feature === "moderation"
                    ? "PENDING_REVIEW"
                    : feature === "verifications"
                      ? "PENDING"
                      : ""),
        })),
        [filterOpen, setFilterOpen] = useState(false);
    const [draftFilters, setDraftFilters] = useState<RecordValue>({});
    const [areaSelectionPending, setAreaSelectionPending] = useState(false);
    const [savingSearch, setSavingSearch] = useState(false);
    const [applyingSearch, setApplyingSearch] = useState(false);
    const [roomSort, setRoomSort] = useState("");
    const canSaveSearch = feature === "discover" && app.role === "tenant" && Boolean(app.user);
    const savedSearch = useApi(canSaveSearch ? 184 : null);
    const roomProfile = useApi(canSaveSearch ? 182 : null);
    const saved = savedSearch.result?.data;
    const restoring = canSaveSearch && !appliedFilters && ((!savedSearch.result && !savedSearch.error)
        || (!saved && !roomProfile.result && !roomProfile.error));
    const filters = appliedFilters ?? (saved ? { ...roomSearchParams(saved), useSavedSearch: true }
        : roomProfile.result?.data ? { useProfile: true } : {});
    const quickFilters = roomSearchParams(filters);
    const search = searchInput ?? quickFilters.q ?? "";
    let read = tab ?? config.read;
    if (feature === "discover" && !roomSort && (filters.q || filters.useProfile || filters.useSavedSearch)) read = 180;
    if (feature === "dashboard" && app.role === "admin") read = 176;
    if (feature === "reports" && app.role === "admin") read = 158;
    const invitationDirection = filters.direction === "outgoing" ? "outgoing" : "incoming";
    const liked = feature === "roommates" && read === 68 && filters.reviewed === "liked";
    const isTabSelected = (item: { id: number; status: string; direction?: string; reviewed?: string }) =>
        read === item.id &&
        (feature !== "viewings" || String(filters.status ?? "") === item.status) &&
        (feature !== "roommates" || item.id !== 68 || liked === (item.reviewed === "liked")) &&
        (feature !== "roommates" || item.id !== 71 || invitationDirection === item.direction);
    const e = endpoint(read);
    const query: RecordValue = {
        ...(filters.useSavedSearch ? { useSavedSearch: true } : filters),
        ...(feature === "invoices" && app.role === "tenant" ? { audience: "tenant" } : {}),
        ...(feature === "roommates" && read === 71 ? { direction: invitationDirection } : {}),
        ...(feature === "discover" && read === 57 && roomSort ? { sort: roomSort } : {}),
        ...(e.pagination === "page" && feature !== "chats"
            ? { page, pageSize: read === 180 ? 10 : 20 }
            : {}),
    };
    const houseResidents = feature === "residents" && app.role === "landlord" && !!app.user;
    const state = useApi(feature === "files" || houseResidents || restoring ? null : read, {
        query,
        all: feature === "verifications" || feature === "chats" || liked,
    });
    useForegroundRefresh((read === 71 || read === 77 || read === 86 || read === 95 || read === 117) && Boolean(app.user), state.refresh);
    // An active stay can outlast the lease. Only invitations require an active contract.
    const showHome = feature === "contracts" && app.role === "tenant" && !!app.user;
    const tenantContracts = useApi((feature === "roommates" || feature === "changes" || showHome) && app.role === "tenant" ? 101 : null,
        { query: feature === "roommates" ? undefined : { status: "ACTIVE" }, all: true });
    const home = showHome && (currentHome(tenantContracts.result?.data, app.user?.id)
        ?? currentHome(state.result?.data, app.user?.id));
    const canInvite = Array.isArray(tenantContracts.result?.data) && tenantContracts.result.data.filter(isRecord)
        .some(item => canInviteRoommate(item, app.user?.id, app.role));
    const favorites = useApi(
        feature === "discover" && app.user && allowed(endpoint(59), app.user.roles, app.role) ? 59 : null,
        { all: true },
    );
    const favoriteRows = Array.isArray(favorites.result?.data) ? favorites.result.data : undefined;
    const savedPostIds = favoriteRows && new Set(favoriteRows.filter(isRecord).map(row => row.postId));
    const applyQuickSearch = async (values: RecordValue) => {
        if (savingSearch || applyingSearch) return;
        if (areaSelectionPending) {
            app.notify(areaSelectionError);
            return;
        }
        setApplyingSearch(true);
        try {
            setFilters(await roomSearchWithLocation(values, search));
            setPage(1);
            setFilterOpen(false);
        } catch (error) {
            app.notify(error instanceof Error ? error.message : "Bộ lọc tìm phòng không hợp lệ.");
        } finally {
            setApplyingSearch(false);
        }
    };
    const searchQuickly = () => applyQuickSearch(quickFilters);
    const saveSearch = async (values: RecordValue) => {
        if (!canSaveSearch) { navigation.navigate("Auth", { mode: "login" }); return; }
        if (savingSearch || applyingSearch) return;
        if (areaSelectionPending) {
            app.notify(areaSelectionError);
            return;
        }
        setSavingSearch(true);
        try {
            const body = await roomSearchWithLocation(values, search);
            if (!Object.keys(body).length) throw new Error("Nhập mô tả hoặc chọn ít nhất một bộ lọc để lưu.");
            const response = await app.client.request(endpoint(185), { body });
            const stored = roomSearchParams(response.data);
            if (filters.useSavedSearch && page === 1) state.refresh();
            setFilters({ ...stored, useSavedSearch: true });
            setSearch(stored.q ?? "");
            setPage(1);
            setFilterOpen(false);
            savedSearch.refresh();
            app.notify("Đã lưu tìm kiếm cho lần mở Khám phá sau.");
        } catch (error) {
            app.notify(error instanceof Error ? error.message : "Không lưu được tìm kiếm.");
        } finally {
            setSavingSearch(false);
        }
    };
    const searchByProfile = () => {
        if (filters.useProfile && page === 1) state.refresh();
        setFilters({ useProfile: true });
        setRoomSort("");
        setSearch("");
        setPage(1);
    };
    const create = feature === "viewings" ? (app.role === "landlord" ? 97 : undefined)
        : feature === "changes" && !canInvite ? undefined : config.create;
    const createAllowed =
        create && allowed(endpoint(create), app.user?.roles ?? [], app.role);
    const open = (
        endpointId: number,
        params: Record<string, string> = {},
        title?: string,
        kind?: string,
        relatedId?: number,
        postPreview?: RecordValue,
        postReview?: boolean,
    ) =>
        navigation.navigate("Resource", {
            endpointId,
            params,
            title: title ?? config.title,
            kind,
            relatedId,
            postPreview,
            postReview,
        });
    function openItem(value: unknown) {
        if (!isRecord(value)) return;
        if (
            feature === "roommates" &&
            read === 68 &&
            isRecord(value.profile) &&
            typeof value.profile.id === "string"
        ) {
            open(
                64,
                { profileId: value.profile.id },
                String(value.profile.displayName || "Hồ sơ ở ghép"),
                "roommate",
            );
            return;
        }
        if (typeof value.id !== "string") return;
        if (feature === "roommates" && read !== 68) return;
        if (feature === "verifications") {
            const detail = read === 12 ? 13 : read === 15 ? 16 : 38;
            open(
                detail,
                { verificationId: value.id },
                "Hồ sơ xác minh",
                read === 12
                    ? "identity-verification"
                    : read === 15
                      ? "landlord-verification"
                      : "house-verification",
            );
            return;
        }
        if (feature === "reports" && app.role === "admin") {
            open(159, { reportId: value.id }, "Chi tiết báo cáo", "report");
            return;
        }
        if (read === 91 || read === 117) return;
        if (config.detail && config.param)
            open(
                config.detail,
                { [config.param]: value.id },
                feature === "moderation"
                    ? "Chi tiết tin đăng"
                    : config.kind === "post"
                      ? "Chi tiết phòng"
                      : config.title,
                config.kind,
                feature === "services" ? 140 : undefined,
                feature === "listings" || feature === "moderation" ? value : undefined,
                feature === "moderation",
            );
    }
    const data = state.result?.data;
    const list = Array.isArray(data)
        ? data
        : read === 71 && isRecord(data) && Array.isArray(data.items)
          ? data.items
          : undefined;
    const statusList = filters.status
        ? list?.filter(
              (value) => isRecord(value) && value.status === filters.status,
          )
        : list;
    const chatGroups = feature === "chats" && statusList
        ? groupChatConversations(statusList.filter(isRecord).sort((a, b) => compareChatRecency(b, a)), app.user?.id)
        : undefined;
    const chatPageSize = 20;
    const enrich = useListPreviews(
        chatGroups
            ? chatGroups.slice((page - 1) * chatPageSize, page * chatPageSize).flatMap(group => group.conversations)
            : feature === "verifications" ? statusList?.slice((page - 1) * 20, page * 20) : list,
        cardKind(),
        state.result?.meta.timestamp,
    );
    const chatQuery = search.trim().toLocaleLowerCase("vi-VN");
    const matchingChats = chatGroups?.filter(group => !chatQuery || group.conversations.some(conversation => {
        const item = enrich(conversation);
        const searchable = [conversationName(item, app.user?.id), roomName(item), messagePreview(asRecord(item.lastMessage))];
        return searchable.join(" ").toLocaleLowerCase("vi-VN").includes(chatQuery);
    }));
    const chatPages = Math.ceil((matchingChats?.length ?? 0) / chatPageSize);
    const chatPage = Math.min(page, Math.max(1, chatPages));
    const pagination =
        matchingChats ? { page: chatPage, totalPages: chatPages }
        : feature === "verifications" && statusList
            ? {
                  page,
                  pageSize: 20,
                  total: statusList.length,
                  totalPages: Math.ceil(statusList.length / 20),
              }
            : state.result?.meta.pagination;
    const visibleList =
        matchingChats
            ? matchingChats.slice((chatPage - 1) * chatPageSize, chatPage * chatPageSize).map(({ conversations }) => ({
                ...conversations[0],
                unreadCount: conversations.reduce((total, conversation) => total + Number(conversation.unreadCount ?? 0), 0),
                roomCount: new Set(conversations.map(conversation => conversation.roomId).filter(Boolean)).size,
            }))
            : feature === "verifications"
              ? statusList?.slice((page - 1) * 20, page * 20)
              : statusList;
    const statusOptions: [string, string][] =
        feature === "invoices"
            ? [
                  ["", "Tất cả"],
                  ["UNPAID", "Chưa thanh toán"],
                  ["OVERDUE", "Quá hạn"],
                  ["PAID", "Đã thanh toán"],
                  ...(app.role === "landlord" ? [["DRAFT", "Bản nháp"] as [string, string]] : []),
                  ["CANCELLED", "Đã hủy"],
              ]
            : feature === "verifications"
              ? [
                    ["PENDING", "Chờ duyệt"],
                    ["APPROVED", "Đã duyệt"],
                    ["REJECTED", "Từ chối"],
                    ["", "Tất cả"],
                ]
              : feature === "moderation" || feature === "listings"
                ? [
                      ["PENDING_REVIEW", "Chờ duyệt"],
                      ["APPROVED", "Đã duyệt"],
                      ["HIDDEN", "Đã ẩn"],
                      ["REJECTED", "Từ chối"],
                      ["", "Tất cả"],
                  ]
                : feature === "users"
                  ? [
                        ["", "Tất cả"],
                        ["ACTIVE", "Hoạt động"],
                        ["LOCKED", "Đã khóa"],
                    ]
                  : feature === "residents" && read === 114
                    ? [["ACTIVE", "Đang ở"], ["PLANNED", "Chờ vào ở"], ["LEFT", "Đã rời phòng"], ["", "Tất cả"]]
                    : feature === "reports" && app.role === "admin"
                      ? [["", "Tất cả"], ["PENDING", "Chờ xử lý"], ["INVESTIGATING", "Đang xử lý"], ["RESOLVED", "Đã xử lý"], ["DISMISSED", "Đã bác bỏ"]]
                      : feature === "contracts"
                        ? [["", "Tất cả"], ["PENDING_CONFIRMATION", "Chờ xác nhận"], ["CONFIRMED", "Đã xác nhận"], ["ACTIVE", "Đang hiệu lực"], ["TERMINATED", "Đã kết thúc"], ["EXPIRED", "Hết hạn"], ["CANCELLED", "Đã hủy"]]
                        : [];
    const refreshAction = (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel="Tải lại"
            disabled={state.loading}
            onPress={state.refresh}
            style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                backgroundColor: colors.white,
                borderWidth: 1,
                borderColor: colors.line,
                alignItems: "center",
                justifyContent: "center",
                opacity: state.loading ? 0.5 : 1,
            }}
        >
            <Icon name="refresh-cw" size={17} />
        </Pressable>
    );
    const loginAction = (
        <Button
            title="Đăng nhập"
            onPress={() => navigation.navigate("Auth", { mode: "login" })}
        />
    );
    function operation(
        id: number,
        params: Record<string, string> = {},
        initial: RecordValue = {},
        etag?: string,
        createOnly = false,
        options?: { title?: string; lockedFields?: string[] },
    ) {
        navigation.navigate("Operation", {
            endpointId: id,
            params,
            initial,
            etag,
            createOnly,
            ...options,
        });
    }
    function footerFor(item: RecordValue, endpointId = read) {
        if ((read === 91 || read === 95) && viewingActionsAvailable(item, app.user?.id, app.role, read === 91))
            return <ViewingActions key={String(item.id)} viewing={item} proposal={read === 91} navigation={navigation} />;
        const allowedActions = listActions(feature, endpointId, item, app.user?.id, app.role)
            .filter((action) =>
                allowed(endpoint(action.id), app.user?.roles ?? [], app.role),
            );
        const responseAction = allowedActions.find(action => action.id === 73);
        if (responseAction) return <InvitationResponse requestId={responseAction.params.requestId} />;
        const chatAction = allowedActions.find(action => action.id === 84);
        const actions = allowedActions.filter(action => action !== chatAction)
            .map((action) => ({
                id: action.id,
                title: action.title,
                onPress: () =>
                    operation(
                        action.id,
                        action.params,
                        action.initial,
                        resourceEtag(item),
                        false,
                        { lockedFields: action.lockedFields, title: action.title },
                    ),
            }));
        if (chatAction) return (
            <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "flex-start", gap: 8 }}>
                <QuickActionButton
                    id={chatAction.id}
                    title={chatAction.title}
                    params={chatAction.params}
                    announceSuccess={false}
                    onSuccess={data => {
                        if (!isRecord(data) || typeof data.id !== "string" || data.type !== "ROOMMATE")
                            throw new ApiError("Máy chủ chưa trả về cuộc trò chuyện ở ghép.");
                        open(78, { conversationId: data.id }, "Cuộc trò chuyện", "conversation");
                    }}
                />
                <InlineActions actions={actions} />
            </View>
        );
        return actions.length ? <InlineActions actions={actions} /> : undefined;
    }
    function cardKind() {
        if (feature === "verifications")
            return read === 12
                ? "identity-verification"
                : read === 15
                  ? "landlord-verification"
                  : "house-verification";
        if (read === 91) return "viewing-proposal";
        if (read === 65) return "criterion";
        if (read === 71) return "connection";
        if (read === 117) return "join";
        return config.kind;
    }
    if (houseResidents) return <ResidentsScreen footerFor={footerFor} initialStatus={initialStatus} />;
    if (feature === "profile")
        return (
            <ScrollView style={{ width: "100%", minWidth: 0 }} contentContainerStyle={ui.body}>
                <Heading
                    title="Tài khoản của bạn"
                    description="Thông tin, bảo mật và kết nối."
                />
                <View
                    style={[
                        ui.card,
                        { alignItems: "center", paddingVertical: 28 },
                    ]}
                >
                    <View
                        style={{
                            height: 72,
                            width: 72,
                            borderRadius: 26,
                            backgroundColor: colors.soft,
                            alignItems: "center",
                            justifyContent: "center",
                        }}
                    >
                        <Icon name="user" size={32} />
                    </View>
                    <Text style={ui.section}>
                        {app.user?.fullName ?? "Chào bạn, người bạn mới"}
                    </Text>
                    <Text style={ui.muted}>
                        {app.user
                            ? "Quản lý thông tin tài khoản của bạn."
                            : "Đăng nhập để bắt đầu hành trình cùng trọDay"}
                    </Text>
                    {!app.user && loginAction}
                </View>
                {app.user && (
                    <>
                        <Text style={ui.eyebrow}>Không gian của bạn</Text>
                        {app.roles.map((role) => (
                            <Pressable
                                accessibilityRole="radio"
                                accessibilityState={{
                                    selected: app.role === role,
                                }}
                                key={role}
                                onPress={() => app.selectRole(role)}
                                style={[ui.card, ui.between]}
                            >
                                <Text style={ui.text}>
                                    {displayValue(role.toUpperCase())}
                                </Text>
                                <Icon
                                    name={
                                        app.role === role
                                            ? "check-circle"
                                            : "circle"
                                    }
                                />
                            </Pressable>
                        ))}
                        <Button
                            secondary
                            title="Sửa thông tin cá nhân"
                            icon="edit-2"
                            onPress={() =>
                                operation(
                                    4,
                                    {},
                                    profileFormValues(
                                        app.user as unknown as RecordValue,
                                    ),
                                )
                            }
                        />
                        <Button
                            secondary
                            title="Cài đặt thông báo"
                            icon="bell"
                            onPress={() =>
                                operation(
                                    5,
                                    {},
                                    isRecord(app.user?.settings)
                                        ? app.user.settings
                                        : {},
                                )
                            }
                        />
                        <Button
                            secondary
                            title="Phiên đăng nhập"
                            icon="smartphone"
                            onPress={() =>
                                open(20, {}, "Phiên đăng nhập", "sessions")
                            }
                        />
                        <Button
                            secondary
                            title="Xác minh số điện thoại"
                            onPress={() => operation(22)}
                        />
                        {app.role === "tenant" && (
                            <>
                                <Button
                                    secondary
                                    title="Xác minh danh tính"
                                    onPress={() =>
                                        open(
                                            7,
                                            {},
                                            "Xác minh danh tính",
                                            "my-identity",
                                        )
                                    }
                                />
                                <Button
                                    secondary
                                    title="Đăng ký trở thành chủ trọ"
                                    onPress={() =>
                                        open(
                                            10,
                                            {},
                                            "Hồ sơ chủ trọ",
                                            "my-landlord",
                                        )
                                    }
                                />
                            </>
                        )}
                        <Button
                            secondary
                            title="Tệp đính kèm"
                            icon="upload-cloud"
                            onPress={() => navigation.navigate("Upload")}
                        />
                    </>
                )}
                <WorkflowActions feature="profile" />
                <Text style={ui.eyebrow}>Thiết lập</Text>
                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Kết nối máy chủ"
                    onPress={() => navigation.navigate("Connection")}
                    style={[ui.card, ui.between]}
                >
                    <View style={ui.row}>
                        <Icon name="server" />
                        <View>
                            <Text style={ui.text}>Kết nối máy chủ</Text>
                            <Text style={ui.muted}>
                                {app.baseUrl
                                    ? "Đã cấu hình địa chỉ"
                                    : "Chưa cấu hình"}
                            </Text>
                        </View>
                    </View>
                    <Icon name="chevron-right" size={17} />
                </Pressable>
                {app.user && (
                    <Button
                        danger
                        secondary
                        title="Đăng xuất"
                        onPress={() => {
                            void app
                                .logout()
                                .catch(() =>
                                    app.notify(
                                        "Đã xóa phiên trên thiết bị. Chưa xác minh việc thu hồi phiên tại máy chủ.",
                                    ),
                                );
                        }}
                    />
                )}
                <Text style={[ui.muted, { textAlign: "center", fontSize: 10 }]}>
                    trọDay · Phiên bản 0.1.0
                </Text>
            </ScrollView>
        );
    if (feature === "files")
        return (
            <EmptyState
                icon="upload-cloud"
                title="Tệp của bạn"
                description="Tải giấy tờ, hình ảnh và minh chứng qua kho tệp riêng tư."
                action={
                    <Button
                        title="Tải tệp lên"
                        onPress={() => navigation.navigate("Upload")}
                    />
                }
            />
        );
    return (
        <ScrollView
            style={{ width: "100%", minWidth: 0 }}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={[ui.body, { width: "100%", minWidth: 0 }]}
            refreshControl={
                <RefreshControl
                    refreshing={state.loading && !!state.result}
                    onRefresh={() => {
                        state.refresh();
                        if (showHome) tenantContracts.refresh();
                    }}
                    tintColor={colors.teal}
                />
            }
        >
            {feature === "roommates" && <RoommateSwipeGuide />}
            {feature === "discover" ? (
                <>
                    <View style={{ gap: 8 }}>
                        <Text style={ui.muted}>
                            Chào {app.user?.fullName ?? "bạn"}{" "}
                            <Text style={{ color: colors.coral }}>☀</Text>
                        </Text>
                        <Text
                            style={{
                                fontFamily: fonts.bold,
                                fontSize: 28,
                                lineHeight: 38,
                                color: colors.ink,
                                letterSpacing: -0.8,
                            }}
                        >
                            Tìm phòng phù hợp.{"\n"}
                            <Text style={{ color: colors.teal }}>
                                An tâm bắt đầu.
                            </Text>
                        </Text>
                        <Text style={ui.muted}>
                            Không gian phù hợp, cuộc sống dễ dàng hơn.
                        </Text>
                    </View>
                    <View
                        style={[
                            ui.input,
                            ui.row,
                            { paddingVertical: 5, paddingRight: 6 },
                        ]}
                    >
                        <Icon name="search" size={18} />
                        <TextInput
                            accessibilityLabel="Tìm phòng"
                            value={search}
                            onChangeText={setSearch}
                            onSubmitEditing={searchQuickly}
                            placeholder="Mô tả phòng bạn muốn"
                            maxLength={1000}
                            style={
                                {
                                    flex: 1,
                                    fontFamily: fonts.regular,
                                    color: colors.ink,
                                    fontSize: 12,
                                    minHeight: 42,
                                    outlineWidth: 0,
                                } as never
                            }
                        />
                        <Pressable
                            accessibilityRole="button"
                            accessibilityLabel="Tìm kiếm phòng"
                            onPress={searchQuickly}
                            style={{
                                backgroundColor: colors.teal,
                                padding: 12,
                                borderRadius: 11,
                            }}
                        >
                            <Icon
                                name="arrow-right"
                                color={colors.white}
                                size={18}
                            />
                        </Pressable>
                    </View>
                    <View style={[ui.between, { flexWrap: "wrap", gap: 8 }]}>
                        <Pressable
                            accessibilityRole="button"
                            accessibilityLabel="Tất cả khu vực"
                            onPress={() => {
                                setFilters({});
                                setSearch("");
                                setPage(1);
                            }}
                        >
                            <Tag text="Tất cả khu vực" />
                        </Pressable>
                        <Pressable
                            accessibilityRole="button"
                            accessibilityLabel="Bộ lọc phòng"
                            onPress={() => {
                                setDraftFilters(quickFilters);
                                setAreaSelectionPending(false);
                                setFilterOpen(true);
                            }}
                            style={ui.row}
                        >
                            <Icon name="sliders" size={14} />
                            <Text style={[ui.muted, { color: colors.teal }]}>
                                Bộ lọc
                            </Text>
                        </Pressable>
                        <Button secondary title="Lưu tìm kiếm" loading={savingSearch && !filterOpen}
                            disabled={restoring} onPress={() => saveSearch(quickFilters)} />
                    </View>
                    {filters.useSavedSearch && <SavedSearchSummary filters={quickFilters} />}
                    {savedSearch.error && <ErrorState error={savedSearch.error} retry={savedSearch.refresh} />}
                    {canSaveSearch && (
                        <RoomSearchProfilePanel active={filters.useProfile === true} onApply={searchByProfile} profile={roomProfile} />
                    )}
                    <LinearGradient
                        colors={["#E3EDCE", "#F0F3DF"]}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={{
                            padding: 16,
                            borderRadius: 16,
                            minHeight: 110,
                            overflow: "hidden",
                            flexDirection: "row",
                            alignItems: "center",
                        }}
                    >
                        <View style={{ flex: 1, gap: 10, zIndex: 1 }}>
                            <Text
                                style={{
                                    fontFamily: fonts.bold,
                                    fontSize: 17,
                                    lineHeight: 25,
                                    color: colors.teal,
                                    letterSpacing: -0.6,
                                }}
                            >
                                Tìm bạn ở ghép
                            </Text>
                            <Pressable
                                accessibilityRole="button"
                                accessibilityLabel="Khám phá ở ghép"
                                onPress={() =>
                                    navigation.navigate("Feature", {
                                        feature: "roommates",
                                    })
                                }
                                style={ui.row}
                            >
                                <Text
                                    style={{
                                        fontFamily: fonts.semibold,
                                        fontSize: 11,
                                        color: colors.teal,
                                    }}
                                >
                                    Khám phá ngay
                                </Text>
                                <Icon name="arrow-right" size={14} />
                            </Pressable>
                        </View>
                        <View
                            style={{
                                width: 64,
                                alignItems: "center",
                                gap: 10,
                                transform: [{ rotate: "-8deg" }],
                            }}
                        >
                            <View
                                style={{
                                    backgroundColor: colors.teal,
                                    padding: 14,
                                    borderRadius: 18,
                                }}
                            >
                                <Icon
                                    name="users"
                                    size={28}
                                    color={colors.lime}
                                />
                            </View>
                            <View
                                style={{
                                    position: "absolute",
                                    right: -7,
                                    top: -10,
                                    backgroundColor: colors.white,
                                    borderRadius: 12,
                                    padding: 8,
                                }}
                            >
                                <Icon
                                    name="heart"
                                    size={16}
                                    color={colors.coral}
                                />
                            </View>
                        </View>
                    </LinearGradient>
                    <View style={{ flexDirection: "row", gap: 9 }}>
                        {(
                            [
                                {
                                    key: "viewings",
                                    icon: "calendar",
                                    title: "Lịch xem",
                                },
                                {
                                    key: "contracts",
                                    icon: "file-text",
                                    title: "Hợp đồng",
                                },
                                {
                                    key: "invoices",
                                    icon: "credit-card",
                                    title: "Hóa đơn",
                                },
                                {
                                    key: "roommates",
                                    icon: "users",
                                    title: "Ở ghép",
                                },
                            ] as const
                        ).map((item) => (
                            <Pressable
                                key={item.key}
                                accessibilityRole="button"
                                accessibilityLabel={item.title}
                                onPress={() =>
                                    navigation.navigate("Feature", {
                                        feature: item.key,
                                    })
                                }
                                style={{
                                    flex: 1,
                                    alignItems: "center",
                                    gap: 9,
                                }}
                            >
                                <View
                                    style={{
                                        width: 53,
                                        height: 53,
                                        backgroundColor:
                                            item.key === "roommates"
                                                ? colors.peach
                                                : colors.soft,
                                        borderRadius: 18,
                                        alignItems: "center",
                                        justifyContent: "center",
                                    }}
                                >
                                    <Icon name={item.icon} />
                                </View>
                                <Text
                                    style={{
                                        fontFamily: fonts.medium,
                                        color: colors.ink,
                                        fontSize: 10,
                                    }}
                                >
                                    {item.title}
                                </Text>
                            </Pressable>
                        ))}
                    </View>
                    <View style={ui.between}>
                        <Text style={ui.section}>Không gian dành cho bạn</Text>
                        <Icon name="home" size={19} />
                    </View>
                    <ScrollView horizontal style={{ width: "100%", maxWidth: "100%", minWidth: 0, flexGrow: 0, flexShrink: 1 }} showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                        {roomSortOptions.map(([key, title]) => <Button key={key} compact title={title}
                            secondary={roomSort !== key} onPress={() => { setRoomSort(key); setPage(1); }} />)}
                    </ScrollView>
                </>
            ) : feature === "dashboard" ? null : (
                <Heading
                    title={config.title}
                    description={config.subtitle}
                    compact={route.name === "Feature"}
                    accessory={refreshAction}
                    action={
                        createAllowed && feature !== "roommates" ? (
                            <Button
                                compact
                                title={
                                    feature === "viewings"
                                        ? "Tạo lịch xem"
                                        : actionTitle(endpoint(create))
                                }
                                icon="plus"
                                onPress={() => {
                                    operation(
                                        create as number,
                                        {},
                                        {},
                                        undefined,
                                        create === 63,
                                    );
                                }}
                            />
                        ) : undefined
                    }
                />
            )}
            {feature === "invoices" && app.role === "landlord" && app.user && (
                <Button
                    secondary
                    title="Nhập chỉ số theo nhà"
                    onPress={() => navigation.navigate("InvoiceBatch")}
                />
            )}
            {feature === "contracts" && app.role === "landlord" && app.user && (
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                    <Button compact secondary title="Xem mẫu hợp đồng" onPress={() => navigation.navigate("Feature", { feature: "templates" })} />
                    <Button compact secondary title="Nhập hợp đồng giấy" onPress={() => operation(113)} />
                </View>
            )}
            {home && <CurrentHomeCard contract={home} />}
            {showHome && (
                <Button secondary title="Yêu cầu vào ở" onPress={() => navigation.navigate("Feature", { feature: "changes" })} />
            )}
            {config.alternate && (
                <ScrollView
                    horizontal
                    style={{ width: "100%", maxWidth: "100%", minWidth: 0, flexGrow: 0, flexShrink: 1 }}
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{
                        gap: 4,
                        padding: 4,
                        backgroundColor: "#E9EFEB",
                        borderRadius: 12,
                    }}
                >
                    {(feature === "viewings"
                        ? [
                              { id: 95, title: "Tất cả", status: "" },
                              { id: 95, title: "Sắp tới", status: "SCHEDULED" },
                              { id: 91, title: "Đề nghị", status: "" },
                              { id: 95, title: "Đã xem", status: "COMPLETED" },
                              { id: 95, title: "Đã hủy", status: "CANCELLED" },
                              { id: 95, title: "Không đến", status: "NO_SHOW" },
                          ]
                        : [
                              {
                                  id: config.read,
                                  title:
                                      feature === "roommates"
                                          ? "Gợi ý"
                                          : feature === "verifications"
                                            ? "Quyền cho thuê"
                                            : "Tất cả",
                                  status: "",
                              },
                              ...config.alternate.map((item) => ({
                                  ...item,
                                  status: "",
                                  title:
                                      feature === "roommates"
                                          ? ((
                                                {
                                                    62: "Hồ sơ",
                                                } as Record<number, string>
                                            )[item.id] ?? item.title)
                                          : feature === "verifications"
                                            ? item.id === 12
                                                ? "Danh tính"
                                                : "Chủ trọ"
                                            : item.title,
                              })),
                          ]
                    ).map((item) => (
                        <Pressable
                            accessibilityRole="tab"
                            accessibilityLabel={item.title}
                            accessibilityState={{
                                selected: isTabSelected(item),
                            }}
                            aria-selected={isTabSelected(item)}
                            key={`${item.id}:${item.status}:${"direction" in item ? item.direction : ""}:${"reviewed" in item ? item.reviewed : ""}`}
                            onPress={() => {
                                setTab(item.id);
                                setPage(1);
                                setFilters(
                                    feature === "verifications"
                                        ? filters
                                        : "reviewed" in item && item.reviewed
                                          ? { reviewed: item.reviewed }
                                        : "direction" in item && item.direction
                                          ? { direction: item.direction }
                                          : item.status
                                          ? { status: item.status }
                                          : {},
                                );
                            }}
                            style={{
                                borderRadius: 9,
                                minHeight: 40,
                                paddingVertical: 10,
                                paddingHorizontal: 12,
                                backgroundColor:
                                    isTabSelected(item)
                                        ? colors.white
                                        : "transparent",
                            }}
                        >
                            <Text
                                style={{
                                    fontFamily: fonts.medium,
                                    fontSize: 12,
                                    color:
                                        isTabSelected(item)
                                            ? colors.teal
                                            : colors.muted,
                                }}
                            >
                                {item.title}
                            </Text>
                        </Pressable>
                    ))}
                </ScrollView>
            )}
            {!!statusOptions.length && (
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    style={{ width: "100%", maxWidth: "100%", minWidth: 0, flexGrow: 0, flexShrink: 1 }}
                    contentContainerStyle={{ gap: 8 }}
                >
                    {statusOptions.map(([value, title]) => (
                        <Pressable
                            key={value}
                            accessibilityRole="tab"
                            accessibilityLabel={title}
                            accessibilityState={{
                                selected:
                                    String(filters.status ?? "") === value,
                            }}
                            onPress={() => {
                                setFilters((f) => ({ ...f, status: value }));
                                setPage(1);
                            }}
                            style={{
                                minHeight: 40,
                                justifyContent: "center",
                                paddingHorizontal: 13,
                                borderRadius: 20,
                                backgroundColor:
                                    String(filters.status ?? "") === value
                                        ? colors.teal
                                        : colors.white,
                                borderWidth: 1,
                                borderColor:
                                    String(filters.status ?? "") === value
                                        ? colors.teal
                                        : colors.line,
                            }}
                        >
                            <Text
                                style={{
                                    fontFamily: fonts.medium,
                                    fontSize: 12,
                                    color:
                                        String(filters.status ?? "") === value
                                            ? colors.white
                                            : colors.muted,
                                }}
                            >
                                {title}
                            </Text>
                        </Pressable>
                    ))}
                </ScrollView>
            )}
            {feature === "chats" && app.user && (
                <View
                    style={[
                        ui.input,
                        ui.row,
                        { minHeight: 44, paddingVertical: 9 },
                    ]}
                >
                    <Icon name="search" size={17} color={colors.muted} />
                    <TextInput
                        accessibilityLabel="Tìm cuộc trò chuyện"
                        placeholder="Tìm cuộc trò chuyện hoặc phòng"
                        placeholderTextColor={colors.muted}
                        value={search}
                        onChangeText={value => { setSearch(value); setPage(1); }}
                        style={{
                            flex: 1,
                            minWidth: 0,
                            fontFamily: fonts.regular,
                            fontSize: 13,
                            color: colors.ink,
                            padding: 0,
                        }}
                    />
                </View>
            )}
            {read === 62 && (state.result || state.error?.status === 404) ? (
                <RoommateProfilePanel profile={state} contracts={tenantContracts} onSaved={() => { setTab(68); setPage(1); }} />
            ) : read === 68 && (state.result || state.error?.status === 404) ? (
                <RoommateSwipePanel key={liked ? "liked" : "suggestions"} liked={liked} state={state}
                    onOpen={openItem} onEdit={() => { setFilters({}); setTab(62); setPage(1); }} />
            ) : restoring || (state.loading && !state.result) ? (
                <Loading />
            ) : state.error ? (
                <>
                    <ErrorState error={state.error} retry={state.refresh} />
                    {state.error.code === "LOGIN_REQUIRED" && loginAction}
                </>
            ) : feature === "dashboard" && isRecord(data) ? (
                <DashboardOverview
                    key={state.result?.meta.timestamp}
                    data={data}
                    admin={app.role === "admin"}
                    onRefresh={state.refresh}
                    refreshing={state.loading}
                />
            ) : visibleList ? (
                visibleList.length ? (
                    <View
                        style={
                            feature === "chats"
                                ? [
                                      ui.card,
                                      {
                                          padding: 0,
                                          gap: 0,
                                          overflow: "hidden",
                                      },
                                  ]
                                : { gap: 12 }
                        }
                    >
                        {visibleList.map((item, index) => {
                            const record = isRecord(item) ? item : {};
                            const id =
                                typeof record.id === "string"
                                    ? record.id
                                    : undefined;
                            if (read === 71)
                                return <RoommateInvitation key={id ?? index}
                                    invitation={record} viewerId={app.user?.id} actions={footerFor(record)} />;
                            if (feature === "notifications")
                                return <NotificationCard key={id ?? index} notification={record} />;
                            if (feature === "discover")
                                return (
                                    <PostCard
                                        key={id ?? index}
                                        data={item}
                                        saved={savedPostIds?.has(id)}
                                        favoriteLoading={favorites.loading}
                                        onReloadFavorites={favorites.refresh}
                                        onPress={() => openItem(item)}
                                    />
                                );
                            if (feature === "favorites")
                                return (
                                    <View key={index} style={{ gap: 8 }}>
                                        {isRecord(record.post) ? (
                                            <PostCard
                                                data={record.post}
                                                saved
                                                onReloadFavorites={state.refresh}
                                                onPress={() =>
                                                    typeof record.postId ===
                                                        "string" &&
                                                    open(
                                                        58,
                                                        {
                                                            postId: record.postId,
                                                        },
                                                        "Chi tiết tin",
                                                        "post",
                                                    )
                                                }
                                            />
                                        ) : (
                                            <View style={ui.card}>
                                                <Text style={ui.text}>
                                                    Tin phòng đã ngừng hiển thị
                                                </Text>
                                                <Text style={ui.muted}>
                                                    Thông tin cũ được ẩn để bảo
                                                    vệ chủ tin.
                                                </Text>
                                            </View>
                                        )}
                                        {!isRecord(record.post) && typeof record.postId === "string" && (
                                            <QuickActionButton
                                                id={61}
                                                title="Bỏ lưu"
                                                params={{
                                                    postId: record.postId,
                                                }}
                                            />
                                        )}
                                    </View>
                                );
                            return (
                                <View key={id ?? index} style={{ gap: 8 }}>
                                    <ResourceCard
                                        data={
                                            enrich(record)
                                        }
                                        kind={cardKind()}
                                        footer={footerFor(record)}
                                        onPress={
                                            (config.detail && read !== 91 && read !== 117 &&
                                                !(
                                                    feature === "roommates" &&
                                                    read !== 68
                                                )) ||
                                            (feature === "reports" &&
                                                app.role === "admin")
                                                ? () => openItem(item)
                                                : undefined
                                        }
                                    />
                                </View>
                            );
                        })}
                    </View>
                ) : (
                    <EmptyState
                        icon={config.icon}
                        title={feature === "notifications" ? "Chưa có thông báo" : "Chưa có dữ liệu"}
                        description={feature === "notifications"
                            ? "Các cập nhật mới sẽ xuất hiện tại đây."
                            : "Thông tin mới sẽ xuất hiện tại đây khi được cập nhật."}
                    />
                )
            ) : data !== undefined ? (
                <View style={ui.card}>
                    <RecordDetails data={data} />
                </View>
            ) : null}
            {read !== 68 && pagination && pagination.totalPages > 1 && (
                <View style={ui.between}>
                    <Button
                        secondary
                        title="Trang trước"
                        disabled={pagination.page <= 1}
                        onPress={() => setPage(pagination.page - 1)}
                    />
                    <Text style={ui.muted}>
                        {pagination.totalPages
                            ? `${pagination.page} / ${pagination.totalPages}`
                            : "0 kết quả"}
                    </Text>
                    <Button
                        secondary
                        title="Trang sau"
                        disabled={
                            !pagination.totalPages ||
                            pagination.page >= pagination.totalPages
                        }
                        onPress={() => setPage(pagination.page + 1)}
                    />
                </View>
            )}
            <WorkflowActions feature={feature} />
            <Modal
                transparent
                visible={filterOpen}
                animationType="slide"
                onRequestClose={() => setFilterOpen(false)}
            >
                <View
                    style={{
                        flex: 1,
                        justifyContent: "flex-end",
                        backgroundColor: "#15382E66",
                    }}
                >
                    <ScrollView
                        contentContainerStyle={{ padding: 24, gap: 17 }}
                        keyboardShouldPersistTaps="handled"
                        style={{
                            maxHeight: "85%",
                            backgroundColor: colors.page,
                            borderTopLeftRadius: 25,
                            borderTopRightRadius: 25,
                        }}
                    >
                        <Heading title="Tìm nơi phù hợp" />
                        <AreaPicker
                            label="Tỉnh / thành phố"
                            value={draftFilters}
                            provinceOnly
                            disabled={savingSearch || applyingSearch}
                            onPendingChange={setAreaSelectionPending}
                            onChange={area => setDraftFilters(current => ({ ...current, ...area }))}
                        />
                        {[
                            { key: "maxRent", title: "Giá thuê tối đa (đ)" },
                            { key: "minArea", title: "Diện tích từ (m²)" },
                            { key: "amenities", title: "Tiện ích bắt buộc" },
                            { key: "radiusKm", title: "Bán kính tìm kiếm (km)" },
                        ].map((f) => (
                            <View key={f.key} style={{ gap: 7 }}>
                                <Text style={ui.text}>{f.title}</Text>
                                <TextInput
                                    accessibilityLabel={f.title}
                                    style={ui.input}
                                    value={String(draftFilters[f.key] ?? "")}
                                    onChangeText={value => updateDraft(
                                        f.key === "amenities" ? undefined : inputKind("decimal", f.key),
                                        value, next => setDraftFilters(current => ({ ...current, [f.key]: next })),
                                    )}
                                    keyboardType={
                                        f.key === "amenities"
                                            ? "default"
                                            : "decimal-pad"
                                    }
                                />
                            </View>
                        ))}
                        {Boolean(draftFilters.radiusKm) && (
                            <View style={{ gap: 7 }}>
                                <Button secondary title="Bỏ bán kính" onPress={() => setDraftFilters(current => ({ ...current, radiusKm: undefined }))} />
                            </View>
                        )}
                        <Button
                            title="Áp dụng bộ lọc"
                            disabled={savingSearch}
                            loading={applyingSearch}
                            onPress={() => applyQuickSearch(draftFilters)}
                        />
                        <Button secondary title="Lưu tìm kiếm" disabled={applyingSearch} loading={savingSearch} onPress={() => saveSearch(draftFilters)} />
                        <Button secondary title="Xóa bộ lọc" onPress={() => {
                            setSearch(""); setDraftFilters({}); setAreaSelectionPending(false); setFilters({}); setRoomSort(""); setPage(1); setFilterOpen(false);
                        }} />
                        <Button
                            secondary
                            title="Đóng"
                            onPress={() => setFilterOpen(false)}
                        />
                    </ScrollView>
                </View>
            </Modal>
        </ScrollView>
    );
}

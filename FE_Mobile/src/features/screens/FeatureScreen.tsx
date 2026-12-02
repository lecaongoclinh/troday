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
import type { FeatureKey, RootStackParamList } from "../../navigation/types";
import type { RecordValue } from "../../api/types";
import { isRecord, resourceEtag } from "../../api/types";
import { useApp } from "../../contexts/AppContext";
import { useApi } from "../../hooks/useApi";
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
import { DashboardOverview } from "../../components/DashboardOverview";
import { InlineActions } from "../../components/ManagementCard";
import { listActions } from "../resource-actions";
import { displayValue } from "../forms/labels";
import { WorkflowActions } from "../../components/WorkflowActions";
import { QuickActionButton } from "../../components/QuickActionButton";
import { actionTitle, profileFormValues } from "../interaction";
import { useListPreviews } from "../../hooks/useListPreviews";
import {
    conversationName,
    messagePreview,
    record as asRecord,
} from "../presentation";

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
        [search, setSearch] = useState(""),
        [filters, setFilters] = useState<RecordValue>(() => ({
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
    let read = tab ?? config.read;
    if (feature === "discover" && filters.q) read = 180;
    if (feature === "dashboard" && app.role === "admin") read = 176;
    if (feature === "reports" && app.role === "admin") read = 158;
    const e = endpoint(read);
    const query: RecordValue = {
        ...filters,
        ...(e.pagination === "page"
            ? { page, pageSize: read === 180 ? 10 : 20 }
            : {}),
    };
    const state = useApi(feature === "files" ? null : read, {
        query,
        all: feature === "verifications",
    });
    const create =
        feature === "viewings" && app.role === "landlord" ? 97 : config.create;
    const createAllowed =
        create && allowed(endpoint(create), app.user?.roles ?? [], app.role);
    const open = (
        endpointId: number,
        params: Record<string, string> = {},
        title?: string,
        kind?: string,
    ) =>
        navigation.navigate("Resource", {
            endpointId,
            params,
            title: title ?? config.title,
            kind,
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
                "Hồ sơ ở ghép",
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
        if (read === 91) return;
        if (config.detail && config.param)
            open(
                config.detail,
                { [config.param]: value.id },
                config.kind === "post" ? "Chi tiết phòng" : config.title,
                config.kind,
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
    const enrich = useListPreviews(
        feature === "verifications"
            ? statusList?.slice((page - 1) * 20, page * 20)
            : list,
        cardKind(),
        state.result?.meta.timestamp,
    );
    const pagination =
        feature === "verifications" && statusList
            ? {
                  page,
                  pageSize: 20,
                  total: statusList.length,
                  totalPages: Math.ceil(statusList.length / 20),
              }
            : state.result?.meta.pagination;
    const visibleList =
        feature === "chats" && search.trim()
            ? statusList?.filter((value) => {
                  if (!isRecord(value)) return false;
                  const item = enrich(value);
                  return `${conversationName(item, app.user?.id)} ${messagePreview(asRecord(item.lastMessage))}`
                      .toLocaleLowerCase("vi-VN")
                      .includes(search.trim().toLocaleLowerCase("vi-VN"));
              })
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
                  ["DRAFT", "Bản nháp"],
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
    ) {
        navigation.navigate("Operation", {
            endpointId: id,
            params,
            initial,
            etag,
            createOnly,
        });
    }
    function footerFor(item: RecordValue) {
        const actions = listActions(feature, read, item, app.user?.id, app.role)
            .filter((action) =>
                allowed(endpoint(action.id), app.user?.roles ?? [], app.role),
            )
            .map((action) => ({
                id: action.id,
                title: action.title,
                onPress: () =>
                    operation(
                        action.id,
                        action.params,
                        action.initial,
                        resourceEtag(item),
                    ),
            }));
        if (
            read === 68 &&
            isRecord(item.profile) &&
            typeof item.profile.id === "string" &&
            typeof item.feedbackRevision === "string"
        )
            actions.push({
                id: 181,
                title: "Đánh giá gợi ý",
                onPress: () =>
                    operation(
                        181,
                        { profileId: String(asRecord(item.profile).id) },
                        { feedbackRevision: item.feedbackRevision },
                    ),
            });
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
    if (feature === "profile")
        return (
            <ScrollView contentContainerStyle={ui.body}>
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
                            : "Đăng nhập để bắt đầu hành trình cùng Trọday."}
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
                                    title="Liên kết cư trú"
                                    onPress={() => operation(28)}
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
                    Trọday · Phiên bản 0.1.0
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
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={ui.body}
            refreshControl={
                <RefreshControl
                    refreshing={state.loading && !!state.result}
                    onRefresh={state.refresh}
                    tintColor={colors.teal}
                />
            }
        >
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
                            onSubmitEditing={() => {
                                setFilters((f) => ({ ...f, q: search.trim() }));
                                setPage(1);
                            }}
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
                            onPress={() => {
                                setFilters((f) => ({ ...f, q: search.trim() }));
                                setPage(1);
                            }}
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
                    <View style={ui.between}>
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
                                setDraftFilters(filters);
                                setFilterOpen(true);
                            }}
                            style={ui.row}
                        >
                            <Icon name="sliders" size={14} />
                            <Text style={[ui.muted, { color: colors.teal }]}>
                                Bộ lọc
                            </Text>
                        </Pressable>
                    </View>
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
                </>
            ) : feature === "dashboard" ? null : (
                <Heading
                    title={config.title}
                    description={config.subtitle}
                    compact={route.name === "Feature"}
                    accessory={refreshAction}
                    action={
                        createAllowed ? (
                            <Button
                                compact
                                title={
                                    feature === "viewings"
                                        ? app.role === "landlord"
                                            ? "Hẹn xem phòng"
                                            : "Đề nghị xem"
                                        : feature === "roommates"
                                          ? "Hồ sơ của tôi"
                                          : actionTitle(endpoint(create))
                                }
                                icon="plus"
                                onPress={() => {
                                    if (feature === "roommates") {
                                        setTab(62);
                                        setPage(1);
                                        setFilters({});
                                        return;
                                    }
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
            {config.alternate && (
                <ScrollView
                    horizontal
                    style={{ flexGrow: 0 }}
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
                                                    71: "Lời mời",
                                                    62: "Hồ sơ",
                                                    65: "Tiêu chí",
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
                                selected:
                                    read === item.id &&
                                    (feature !== "viewings" ||
                                        String(filters.status ?? "") ===
                                            item.status),
                            }}
                            key={`${item.id}:${item.status}`}
                            onPress={() => {
                                setTab(item.id);
                                setPage(1);
                                setFilters(
                                    feature === "verifications"
                                        ? filters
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
                                    read === item.id &&
                                    (feature !== "viewings" ||
                                        String(filters.status ?? "") ===
                                            item.status)
                                        ? colors.white
                                        : "transparent",
                            }}
                        >
                            <Text
                                style={{
                                    fontFamily: fonts.medium,
                                    fontSize: 12,
                                    color:
                                        read === item.id &&
                                        (feature !== "viewings" ||
                                            String(filters.status ?? "") ===
                                                item.status)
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
                    style={{ flexGrow: 0 }}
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
                        onChangeText={setSearch}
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
            {state.loading && !state.result ? (
                <Loading />
            ) : state.error ? (
                <>
                    <ErrorState error={state.error} retry={state.refresh} />
                    {state.error.code === "LOGIN_REQUIRED" && loginAction}
                    {read === 62 && state.error.status === 404 && (
                        <Button
                            title="Tạo hồ sơ ở ghép"
                            onPress={() =>
                                operation(63, {}, {}, undefined, true)
                            }
                        />
                    )}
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
                            if (feature === "discover")
                                return (
                                    <PostCard
                                        key={id ?? index}
                                        data={item}
                                        onPress={() => openItem(item)}
                                    />
                                );
                            if (feature === "favorites")
                                return (
                                    <View key={index} style={{ gap: 8 }}>
                                        {isRecord(record.post) ? (
                                            <PostCard
                                                data={record.post}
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
                                        {typeof record.postId === "string" && (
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
                                            read === 68 &&
                                            isRecord(record.profile)
                                                ? record.profile
                                                : enrich(record)
                                        }
                                        kind={cardKind()}
                                        explanations={
                                            read === 68 &&
                                            Array.isArray(record.explanations)
                                                ? record.explanations.filter(
                                                      (
                                                          reason,
                                                      ): reason is string =>
                                                          typeof reason ===
                                                          "string",
                                                  )
                                                : undefined
                                        }
                                        footer={footerFor(record)}
                                        onPress={
                                            (config.detail &&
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
                        title="Chưa có dữ liệu"
                        description="Thông tin mới sẽ xuất hiện tại đây khi được cập nhật."
                    />
                )
            ) : data !== undefined ? (
                <View style={ui.card}>
                    <RecordDetails data={data} />
                    {read === 62 && (
                        <Button
                            title="Sửa hồ sơ ở ghép"
                            secondary
                            onPress={() =>
                                operation(
                                    63,
                                    {},
                                    isRecord(data) ? data : {},
                                    state.result?.etag,
                                )
                            }
                        />
                    )}
                </View>
            ) : null}
            {pagination && pagination.totalPages > 1 && (
                <View style={ui.between}>
                    <Button
                        secondary
                        title="Trang trước"
                        disabled={page <= 1}
                        onPress={() => setPage((p) => p - 1)}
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
                            page >= pagination.totalPages
                        }
                        onPress={() => setPage((p) => p + 1)}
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
                        style={{
                            maxHeight: "85%",
                            backgroundColor: colors.page,
                            borderTopLeftRadius: 25,
                            borderTopRightRadius: 25,
                        }}
                    >
                        <Heading title="Tìm nơi phù hợp" />
                        {[
                            {
                                key: "provinceCode",
                                title: "Mã tỉnh / thành phố",
                            },
                            { key: "maxRent", title: "Giá thuê tối đa (đ)" },
                            { key: "minArea", title: "Diện tích từ (m²)" },
                        ].map((f) => (
                            <View key={f.key} style={{ gap: 7 }}>
                                <Text style={ui.text}>{f.title}</Text>
                                <TextInput
                                    accessibilityLabel={f.title}
                                    style={ui.input}
                                    value={String(draftFilters[f.key] ?? "")}
                                    onChangeText={(v) =>
                                        setDraftFilters((x) => ({
                                            ...x,
                                            [f.key]: v,
                                        }))
                                    }
                                    keyboardType={
                                        f.key === "provinceCode"
                                            ? "default"
                                            : "decimal-pad"
                                    }
                                />
                            </View>
                        ))}
                        <Button
                            title="Áp dụng bộ lọc"
                            onPress={() => {
                                if (
                                    (draftFilters.maxRent &&
                                        !/^\d+(\.\d{1,2})?$/.test(
                                            String(draftFilters.maxRent),
                                        )) ||
                                    (draftFilters.minArea &&
                                        !/^\d+(\.\d{1,2})?$/.test(
                                            String(draftFilters.minArea),
                                        ))
                                ) {
                                    app.notify(
                                        "Giá và diện tích phải là số không âm, dùng dấu chấm cho phần lẻ.",
                                    );
                                    return;
                                }
                                setFilters(draftFilters);
                                setPage(1);
                                setFilterOpen(false);
                            }}
                        />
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

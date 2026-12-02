import React, { useState, useRef, useEffect, useLayoutEffect } from "react";
import {
    ScrollView,
    View,
    Text,
    TextInput,
    Pressable,
    AppState,
    RefreshControl,
} from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { randomUUID } from "expo-crypto";
import type { RootStackParamList } from "../../navigation/types";
import { useApi } from "../../hooks/useApi";
import { useApp } from "../../contexts/AppContext";
import { endpoint, allowed } from "../../api/catalog";
import { isRecord, resourceEtag } from "../../api/types";
import type { RecordValue } from "../../api/types";
import { ApiError } from "../../api/client";
import { MutationAttempt } from "../forms/attempt";
import {
    PostDetails,
    RecordDetails,
    ResourceCard,
} from "../../components/DataView";
import { QuickActionButton } from "../../components/QuickActionButton";
import {
    Button,
    EmptyState,
    ErrorState,
    Icon,
    Loading,
} from "../../components/common";
import { colors, fonts, ui } from "../../theme";
import { dateTime, dateVN } from "../../utils/format";
import { RentalDetails } from "../../components/RentalDetails";
import { useListPreviews } from "../../hooks/useListPreviews";
import { relatedActionIds, resourceActionTitle } from "../resource-actions";
import { InlineActions } from "../../components/ManagementCard";
import { InvoiceDetails } from "../../components/InvoiceDetails";

type Props = NativeStackScreenProps<RootStackParamList, "Resource">;
interface Related {
    id: number;
    title: string;
    kind?: string;
    detail?: number;
    param?: string;
    query?: RecordValue;
}

function changeProposal(data: RecordValue): RecordValue {
    try {
        const snapshot =
            typeof data.proposalSnapshot === "string"
                ? JSON.parse(data.proposalSnapshot)
                : data.proposalSnapshot;
        return isRecord(snapshot) ? snapshot : {};
    } catch {
        return {};
    }
}
export function ResourceScreen({ route, navigation }: Props) {
    const { endpointId, params, title, kind } = route.params;
    const { role, user } = useApp(),
        state = useApi(endpointId, { params });
    const data = isRecord(state.result?.data) ? state.result.data : {};
    const preview = useListPreviews(
        [data],
        kind === "contract" || kind === "viewing" || kind === "invoice"
            ? kind
            : undefined,
        state.result?.meta.timestamp,
    );
    useLayoutEffect(() => {
        navigation.setOptions({
            headerRight: () => (
                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Tải lại"
                    disabled={state.loading}
                    onPress={state.refresh}
                    style={{
                        minWidth: 44,
                        minHeight: 44,
                        alignItems: "center",
                        justifyContent: "center",
                        opacity: state.loading ? 0.5 : 1,
                    }}
                >
                    <Icon name="refresh-cw" size={18} />
                </Pressable>
            ),
        });
    }, [navigation, state.refresh, state.loading]);
    const proposal = kind === "change" ? changeProposal(data) : {};
    const status = String(data.status ?? "");
    const [tab, setTab] = useState(0);
    const favorites = useApi(kind === "post" && user ? 59 : null, {
        all: true,
    });
    const [saved, setSaved] = useState<boolean>();
    useEffect(() => {
        if (Array.isArray(favorites.result?.data))
            setSaved(
                favorites.result.data.some(
                    (row) => isRecord(row) && row.postId === params.postId,
                ),
            );
    }, [favorites.result?.data, params.postId]);
    const related: Related[] =
        kind === "house"
            ? [
                  {
                      id: 42,
                      title: "Phòng",
                      kind: "room",
                      detail: 46,
                      param: "roomId",
                  },
                  { id: 140, title: "Dịch vụ", kind: "house-service" },
                  {
                      id: 33,
                      title: "Hồ sơ xác minh",
                      kind: "house-proof",
                      detail: 35,
                      param: "verificationId",
                  },
                  { id: 41, title: "Quyền cho thuê" },
              ]
            : kind === "room"
              ? [
                    {
                        id: 47,
                        title: "Tin đăng",
                        kind: "post",
                        detail: 58,
                        param: "postId",
                    },
                    { id: 49, title: "Dịch vụ", kind: "service" },
                    ...(role === "landlord"
                        ? [
                              { id: 48, title: "Người ở", kind: "resident" },
                              {
                                  id: 144,
                                  title: "Giá dịch vụ riêng",
                                  kind: "room-service",
                              },
                          ]
                        : []),
                    { id: 153, title: "Đánh giá", kind: "review" },
                ]
              : kind === "contract"
                ? [
                      { id: 105, title: "Phiên bản", kind: "revision" },
                      { id: 115, title: "Người ở", kind: "member" },
                      {
                          id: 127,
                          title: "Lịch sử đại diện",
                          kind: "representative-history",
                      },
                      {
                          id: 129,
                          title: "Thay đổi thuê",
                          kind: "change",
                          detail: 131,
                          param: "requestId",
                      },
                      {
                          id: 117,
                          title: "Yêu cầu vào ở",
                          kind: "join",
                          query: {},
                      },
                  ]
                : kind === "post"
                  ? [
                        ...(typeof data.roomId === "string"
                            ? [
                                  {
                                      id: 49,
                                      title: "Dịch vụ",
                                      kind: "service",
                                      query: undefined,
                                  },
                                  {
                                      id: 153,
                                      title: "Đánh giá",
                                      kind: "review",
                                  },
                              ]
                            : []),
                    ]
                  : kind === "conversation"
                    ? [{ id: 83, title: "Lịch xem liên quan" }]
                    : [];
    const scoped = {
        ...params,
        ...(typeof data.houseId === "string" ? { houseId: data.houseId } : {}),
        ...(kind === "post" && typeof data.roomId === "string"
            ? { roomId: data.roomId }
            : {}),
    };
    const actions: {
        id: number;
        title?: string;
        initial?: RecordValue;
        when?: boolean;
    }[] =
        kind === "house"
            ? [
                  { id: 32, title: "Sửa thông tin nhà", initial: data },
                  { id: 43, title: "Thêm phòng" },
                  { id: 34, title: "Nộp minh chứng quyền cho thuê" },
                  { id: 141, title: "Thêm dịch vụ" },
              ]
            : kind === "room"
              ? [
                    { id: 44, title: "Sửa phòng", initial: data },
                    { id: 45, title: "Đổi sức chứa", initial: data },
                    {
                        id: 51,
                        title: "Đăng tin cho phòng",
                        initial: { roomId: params.roomId },
                    },
                ]
              : kind === "post"
                ? [
                      { id: 60, title: "Lưu tin phòng", when: saved === false },
                      { id: 61, title: "Bỏ lưu tin", when: saved === true },
                      {
                          id: 76,
                          title: "Nhắn tin chủ trọ",
                          initial: { postId: params.postId },
                      },
                      {
                          id: 156,
                          title: "Báo cáo tin",
                          initial: { reportedPostId: params.postId },
                      },
                  ]
                : kind === "viewing"
                  ? [
                        {
                            id: 98,
                            title: "Ghi nhận buổi xem",
                            when: status === "SCHEDULED",
                        },
                        {
                            id: 99,
                            title: "Hủy lịch xem",
                            when: status === "SCHEDULED",
                        },
                        {
                            id: 100,
                            title: "Quyết định thuê",
                            when: status === "COMPLETED",
                        },
                        {
                            id: 103,
                            title: "Soạn hợp đồng",
                            initial: { viewingId: params.viewingId },
                            when:
                                status === "COMPLETED" &&
                                data.rentalDecision === "AGREED",
                        },
                    ]
                  : kind === "contract"
                    ? [
                          {
                              id: 109,
                              title: "Xác nhận phiên bản hợp đồng",
                              initial: {
                                  revisionId: isRecord(data.currentRevision)
                                      ? data.currentRevision.id
                                      : data.currentRevisionId,
                              },
                              when: status === "PENDING_CONFIRMATION",
                          },
                          {
                              id: 106,
                              title: "Yêu cầu chỉnh sửa",
                              when: status === "PENDING_CONFIRMATION",
                          },
                          {
                              id: 110,
                              title: "Ghi nhận vào ở",
                              when: ["CONFIRMED", "ACTIVE"].includes(status),
                          },
                          {
                              id: 111,
                              title: "Hủy hợp đồng",
                              when: [
                                  "DRAFT",
                                  "PENDING_CONFIRMATION",
                                  "CONFIRMED",
                              ].includes(status),
                          },
                          {
                              id: 130,
                              title: "Yêu cầu thay đổi thuê",
                              when: status === "ACTIVE",
                              initial: {
                                  type: "RENEWAL",
                                  baseRevisionId: data.currentRevisionId,
                                  effectiveDate: dateVN(),
                              },
                          },
                          {
                              id: 128,
                              title: "Bàn giao đại diện",
                              when: status === "ACTIVE",
                          },
                      ]
                    : kind === "invoice"
                      ? [
                            {
                                id: 148,
                                title: "Sửa bản nháp",
                                initial: data,
                                when: status === "DRAFT",
                            },
                            {
                                id: 149,
                                title: "Phát hành hóa đơn",
                                when: status === "DRAFT",
                            },
                            {
                                id: 150,
                                title: "Ghi nhận đã thu đủ tiền",
                                when: ["UNPAID", "OVERDUE"].includes(status),
                            },
                            {
                                id: 151,
                                title: "Hủy hóa đơn",
                                when: ["UNPAID", "OVERDUE"].includes(status),
                            },
                            {
                                id: 152,
                                title: "Tạo hóa đơn thay thế",
                                initial: data,
                                when: status === "CANCELLED",
                            },
                        ]
                      : kind === "house-verification"
                        ? [
                              {
                                  id: 39,
                                  title: "Duyệt / từ chối hồ sơ",
                                  when: status === "PENDING",
                              },
                              {
                                  id: 40,
                                  title: "Thu hồi quyền cho thuê",
                                  when: status === "APPROVED",
                              },
                          ]
                        : kind === "identity-verification"
                          ? [
                                {
                                    id: 14,
                                    title: "Duyệt / từ chối hồ sơ",
                                    when: status === "PENDING",
                                },
                            ]
                          : kind === "landlord-verification"
                            ? [
                                  {
                                      id: 17,
                                      title: "Duyệt / từ chối hồ sơ",
                                      when: status === "PENDING",
                                  },
                              ]
                            : kind === "house-proof"
                              ? [
                                    {
                                        id: 36,
                                        title: "Rút hồ sơ",
                                        when: status === "PENDING",
                                    },
                                ]
                              : kind === "report"
                                ? [{ id: 160, title: "Xử lý báo cáo" }]
                                : kind === "user"
                                  ? [
                                        {
                                            id: 163,
                                            title: "Khóa tài khoản",
                                            when: status === "ACTIVE",
                                        },
                                        {
                                            id: 164,
                                            title: "Mở khóa tài khoản",
                                            when: status === "LOCKED",
                                        },
                                    ]
                                  : kind === "change"
                                    ? [
                                          {
                                              id: 132,
                                              title: "Gửi phương án hoặc từ chối",
                                              when: status === "PENDING",
                                              initial: {
                                                  decision: "APPROVE",
                                                  proposalHash:
                                                      data.proposalHash,
                                                  amendment: {
                                                      type: data.type,
                                                      effectiveDate:
                                                          data.requestedEffectiveDate,
                                                      ...(data.type ===
                                                      "RENEWAL"
                                                          ? {
                                                                newEndDate:
                                                                    proposal.newEndDate,
                                                            }
                                                          : {}),
                                                      ...(data.type ===
                                                      "TRANSFER"
                                                          ? {
                                                                targetRoomId:
                                                                    data.targetRoomId,
                                                                proposal: {
                                                                    endDate:
                                                                        proposal.end_date,
                                                                    content:
                                                                        proposal.content,
                                                                    rentAmount:
                                                                        proposal.rent_amount,
                                                                    depositAmount:
                                                                        proposal.deposit_amount,
                                                                },
                                                            }
                                                          : {}),
                                                  },
                                              },
                                          },
                                          {
                                              id: 133,
                                              title: "Xác nhận đề xuất",
                                              when:
                                                  status ===
                                                  "APPROVED_WAITING_CONFIRMATION",
                                              initial: {
                                                  proposalHash:
                                                      data.proposalHash,
                                                  ...(data.proposedRevisionId ==
                                                  null
                                                      ? {}
                                                      : {
                                                            proposedRevisionId:
                                                                data.proposedRevisionId,
                                                        }),
                                              },
                                          },
                                          {
                                              id: 134,
                                              title: "Hủy yêu cầu",
                                              when: [
                                                  "PENDING",
                                                  "APPROVED_WAITING_CONFIRMATION",
                                                  "READY_TO_APPLY",
                                              ].includes(status),
                                          },
                                          {
                                              id: 135,
                                              title: "Áp dụng thay đổi",
                                              when:
                                                  status === "READY_TO_APPLY" &&
                                                  String(
                                                      data.requestedEffectiveDate ??
                                                          "",
                                                  ) <= dateVN(),
                                          },
                                      ]
                                    : kind === "file"
                                      ? [
                                            {
                                                id: 173,
                                                title: "Mở liên kết tải tệp",
                                            },
                                            {
                                                id: 174,
                                                title: "Xóa tệp chưa được tham chiếu",
                                            },
                                        ]
                                      : kind === "my-identity"
                                        ? [
                                              {
                                                  id: 6,
                                                  title: "Nộp giấy tờ danh tính",
                                              },
                                          ]
                                        : kind === "my-landlord"
                                          ? [
                                                {
                                                    id: 9,
                                                    title: "Nộp hồ sơ chủ trọ",
                                                },
                                            ]
                                          : kind === "roommate"
                                            ? [
                                                  {
                                                      id: 72,
                                                      title: "Gửi lời mời ở ghép",
                                                      when:
                                                          data.active ===
                                                              true &&
                                                          data.tenantId !==
                                                              user?.id,
                                                      initial: {
                                                          receiverId:
                                                              data.tenantId,
                                                          scenario:
                                                              data.housingStatus ===
                                                              "IN_SYSTEM"
                                                                  ? "JOIN_SYSTEM_ROOM"
                                                                  : data.housingStatus ===
                                                                      "EXTERNAL"
                                                                    ? "JOIN_EXTERNAL_HOME"
                                                                    : "SEARCH_TOGETHER",
                                                      },
                                                  },
                                              ]
                                            : [];
    function operation(
        id: number,
        initial: RecordValue = {},
        extra: Record<string, string> = {},
    ) {
        navigation.navigate("Operation", {
            endpointId: id,
            params: { ...scoped, ...extra },
            initial,
            etag: state.result?.etag ?? resourceEtag(data),
        });
    }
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
            {related.length > 0 && (
                <ScrollView
                    horizontal
                    style={{ flexGrow: 0 }}
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{
                        gap: 4,
                        padding: 4,
                        borderRadius: 12,
                        backgroundColor: "#E9EFEB",
                    }}
                >
                    {[{ title: "Thông tin", id: 0 }, ...related].map(
                        (item, i) => (
                            <Pressable
                                key={i}
                                accessibilityRole="tab"
                                accessibilityLabel={item.title}
                                accessibilityState={{ selected: tab === i }}
                                onPress={() => setTab(i)}
                                style={{
                                    paddingHorizontal: 13,
                                    paddingVertical: 11,
                                    minHeight: 44,
                                    borderRadius: 9,
                                    backgroundColor:
                                        tab === i
                                            ? colors.white
                                            : "transparent",
                                }}
                            >
                                <Text
                                    style={{
                                        fontFamily: fonts.medium,
                                        fontSize: 12,
                                        color:
                                            tab === i
                                                ? colors.teal
                                                : colors.muted,
                                    }}
                                >
                                    {item.title}
                                </Text>
                            </Pressable>
                        ),
                    )}
                </ScrollView>
            )}
            {state.loading && !state.result ? (
                <Loading />
            ) : state.error ? (
                <ErrorState error={state.error} retry={state.refresh} />
            ) : (
                <>
                    {tab === 0 ? (
                        <>
                            {kind === "conversation" ? (
                                <Chat conversationId={params.conversationId} />
                            ) : kind === "post" ? (
                                <PostDetails data={data} />
                            ) : kind === "contract" || kind === "viewing" ? (
                                <RentalDetails
                                    data={preview(data)}
                                    kind={kind}
                                />
                            ) : kind === "invoice" ? (
                                <InvoiceDetails data={preview(data)} />
                            ) : (
                                <View style={ui.card}>
                                    <RecordDetails
                                        data={
                                            kind === "change"
                                                ? {
                                                      status:
                                                          data.status ===
                                                          "COMPLETED"
                                                              ? "Đã áp dụng"
                                                              : data.status,
                                                      type: data.type,
                                                      requestedEffectiveDate:
                                                          data.requestedEffectiveDate,
                                                      ...(data.type ===
                                                      "RENEWAL"
                                                          ? {
                                                                newEndDate:
                                                                    proposal.newEndDate,
                                                            }
                                                          : {}),
                                                      ...(data.type ===
                                                      "TRANSFER"
                                                          ? {
                                                                targetRoomId:
                                                                    data.targetRoomId,
                                                                endDate:
                                                                    proposal.end_date,
                                                                rentAmount:
                                                                    proposal.rent_amount,
                                                                depositAmount:
                                                                    proposal.deposit_amount,
                                                                content:
                                                                    proposal.content,
                                                            }
                                                          : {}),
                                                      reason: proposal.reason,
                                                      ...(data.rejectionReason
                                                          ? {
                                                                rejectionReason:
                                                                    data.rejectionReason,
                                                            }
                                                          : {}),
                                                      ...(status ===
                                                          "APPROVED_WAITING_CONFIRMATION" &&
                                                      data.expiresAt
                                                          ? {
                                                                expiresAt:
                                                                    data.expiresAt,
                                                            }
                                                          : {}),
                                                      ...(data.resultContractId
                                                          ? {
                                                                resultContractId:
                                                                    data.resultContractId,
                                                            }
                                                          : {}),
                                                  }
                                                : kind === "user" &&
                                                    data.status === "ACTIVE"
                                                  ? {
                                                        ...data,
                                                        status: "Đang hoạt động",
                                                    }
                                                  : state.result?.data
                                        }
                                    />
                                </View>
                            )}
                            {actions
                                .filter(
                                    (a) =>
                                        a.when !== false &&
                                        allowed(
                                            endpoint(a.id),
                                            user?.roles ?? [],
                                            role,
                                        ),
                                )
                                .map((action) =>
                                    [60, 61, 76].includes(action.id) ? (
                                        <QuickActionButton
                                            key={action.id}
                                            id={action.id}
                                            title={
                                                action.title ??
                                                endpoint(action.id).title
                                            }
                                            params={scoped}
                                            body={action.initial}
                                            onSuccess={(result) => {
                                                if (
                                                    action.id === 60 ||
                                                    action.id === 61
                                                )
                                                    setSaved(action.id === 60);
                                                if (
                                                    action.id === 76 &&
                                                    isRecord(result) &&
                                                    typeof result.id ===
                                                        "string"
                                                )
                                                    navigation.replace(
                                                        "Resource",
                                                        {
                                                            endpointId: 78,
                                                            params: {
                                                                conversationId:
                                                                    result.id,
                                                            },
                                                            title: "Tin nhắn",
                                                            kind: "conversation",
                                                        },
                                                    );
                                            }}
                                        />
                                    ) : (
                                        <Button
                                            key={action.id}
                                            secondary
                                            title={
                                                action.title ??
                                                endpoint(action.id).title
                                            }
                                            onPress={() =>
                                                operation(
                                                    action.id,
                                                    action.initial,
                                                )
                                            }
                                        />
                                    ),
                                )}
                            {kind === "post" && favorites.error && (
                                <ErrorState
                                    error={favorites.error}
                                    retry={favorites.refresh}
                                />
                            )}
                            {kind === "post" && !user && (
                                <Button
                                    title="Đăng nhập để lưu tin hoặc nhắn tin"
                                    onPress={() =>
                                        navigation.navigate("Auth", {
                                            mode: "login",
                                        })
                                    }
                                />
                            )}
                            {kind === "viewing" &&
                                role === "landlord" &&
                                status === "COMPLETED" && (
                                    <Button
                                        secondary
                                        title="Xem ảnh hưởng khi gửi hợp đồng"
                                        onPress={() =>
                                            navigation.push("Resource", {
                                                endpointId: 104,
                                                params,
                                                title: "Ảnh hưởng khi gửi hợp đồng",
                                            })
                                        }
                                    />
                                )}
                            {kind === "contract" && role === "landlord" && (
                                <Button
                                    secondary
                                    title="Người đủ điều kiện làm đại diện"
                                    onPress={() =>
                                        navigation.push("Resource", {
                                            endpointId: 126,
                                            params,
                                            title: "Ứng viên đại diện",
                                        })
                                    }
                                />
                            )}
                        </>
                    ) : (
                        <RelatedList
                            related={related[tab - 1]}
                            params={scoped}
                            navigation={navigation}
                            etag={state.result?.etag}
                            context={data}
                        />
                    )}
                    {tab === 0 &&
                        Array.isArray(state.result?.data) &&
                        state.result.data.map((item, index) => {
                            if (!isRecord(item) || typeof item.id !== "string")
                                return null;
                            if (kind === "sessions")
                                return (
                                    <Button
                                        key={index}
                                        secondary
                                        title={`Thu hồi phiên ${item.isCurrent ? "hiện tại" : index + 1}`}
                                        onPress={() =>
                                            operation(
                                                21,
                                                {},
                                                { sessionId: String(item.id) },
                                            )
                                        }
                                    />
                                );
                            if (
                                kind === "my-identity" &&
                                item.status === "PENDING"
                            )
                                return (
                                    <Button
                                        key={index}
                                        secondary
                                        title="Rút hồ sơ đang chờ"
                                        onPress={() =>
                                            operation(
                                                8,
                                                {},
                                                {
                                                    verificationId: String(
                                                        item.id,
                                                    ),
                                                },
                                            )
                                        }
                                    />
                                );
                            if (
                                kind === "my-landlord" &&
                                item.status === "PENDING"
                            )
                                return (
                                    <Button
                                        key={index}
                                        secondary
                                        title="Rút hồ sơ đang chờ"
                                        onPress={() =>
                                            operation(
                                                11,
                                                {},
                                                {
                                                    verificationId: String(
                                                        item.id,
                                                    ),
                                                },
                                            )
                                        }
                                    />
                                );
                            return null;
                        })}
                </>
            )}
        </ScrollView>
    );
}
function RelatedList({
    related,
    params,
    navigation,
    etag,
    context,
}: {
    related: Related;
    params: Record<string, string>;
    navigation: Props["navigation"];
    etag?: string;
    context: RecordValue;
}) {
    const app = useApp(),
        state = useApi(related.id, {
            params,
            all: related.id === 117,
            query: {
                ...(related.query ?? {}),
                ...(endpoint(related.id).pagination === "page"
                    ? { page: 1, pageSize: 100 }
                    : {}),
            },
        });
    const serviceMetadata = useApi(
        related.kind === "room-service" && params.houseId ? 140 : null,
        { params: { houseId: params.houseId } },
    );
    if (state.loading) return <Loading />;
    if (state.error)
        return <ErrorState error={state.error} retry={state.refresh} />;
    const raw = state.result?.data;
    const data =
        related.id === 117 && Array.isArray(raw)
            ? raw.filter(
                  (x) => isRecord(x) && x.contractId === params.contractId,
              )
            : raw;
    if (!Array.isArray(data))
        return (
            <View style={ui.card}>
                <RecordDetails data={data} />
            </View>
        );
    return (
        <View style={{ gap: 15 }}>
            {data.length ? (
                data.map((item, index) => {
                    if (!isRecord(item)) return null;
                    const id =
                        typeof item.id === "string" ? item.id : undefined;
                    const extra =
                        related.kind === "revision"
                            ? { revisionId: id }
                            : related.kind === "member" ||
                                related.kind === "resident"
                              ? { memberId: id }
                              : related.kind === "house-service"
                                ? { houseServiceId: id }
                                : related.kind === "room-service"
                                  ? {
                                        houseServiceId:
                                            typeof item.houseServiceId ===
                                            "string"
                                                ? item.houseServiceId
                                                : undefined,
                                    }
                                  : { requestId: id };
                    const scope = {
                        ...params,
                        ...Object.fromEntries(
                            Object.entries(extra).filter(
                                (pair): pair is [string, string] =>
                                    typeof pair[1] === "string",
                            ),
                        ),
                    };
                    const rowActions = relatedActionIds(
                        related.kind,
                        {
                            ...item,
                            landlordId: item.landlordId ?? context.landlordId,
                        },
                        app.user?.id,
                        app.role,
                    ).filter((id) =>
                        allowed(endpoint(id), app.user?.roles ?? [], app.role),
                    );
                    return (
                        <View key={id ?? index} style={{ gap: 8 }}>
                            <ResourceCard
                                data={
                                    related.kind === "room-service" &&
                                    Array.isArray(serviceMetadata.result?.data)
                                        ? {
                                              ...(serviceMetadata.result.data.find(
                                                  (value) =>
                                                      isRecord(value) &&
                                                      value.id ===
                                                          item.houseServiceId,
                                              ) as RecordValue),
                                              ...item,
                                          }
                                        : item
                                }
                                kind={related.kind}
                                footer={
                                    rowActions.length ? (
                                        <InlineActions
                                            actions={rowActions.map(
                                                (action) => ({
                                                    id: action,
                                                    title: resourceActionTitle(
                                                        action,
                                                    ),
                                                    onPress: () =>
                                                        navigation.navigate(
                                                            "Operation",
                                                            {
                                                                endpointId:
                                                                    action,
                                                                params: scope,
                                                                initial:
                                                                    action ===
                                                                        142 ||
                                                                    action ===
                                                                        143 ||
                                                                    action ===
                                                                        107
                                                                        ? item
                                                                        : {},
                                                                etag: resourceEtag(
                                                                    item,
                                                                ),
                                                            },
                                                        ),
                                                }),
                                            )}
                                        />
                                    ) : undefined
                                }
                                onPress={
                                    id && related.detail && related.param
                                        ? () =>
                                              navigation.push("Resource", {
                                                  endpointId: related.detail!,
                                                  params: {
                                                      ...params,
                                                      [related.param!]: id,
                                                  },
                                                  title: related.title,
                                                  kind: related.kind,
                                              })
                                        : undefined
                                }
                            />
                        </View>
                    );
                })
            ) : (
                <EmptyState
                    title="Chưa có dữ liệu"
                    description="Thông tin liên quan sẽ hiển thị tại đây."
                />
            )}
        </View>
    );
}
function Chat({ conversationId }: { conversationId: string }) {
    const app = useApp(),
        messages = useApi(79, {
            params: { conversationId },
            query: { limit: 100 },
        });
    const [text, setText] = useState(""),
        [error, setError] = useState(""),
        [busy, setBusy] = useState(false);
    const attempt = useRef(new MutationAttempt(randomUUID));
    const messageKey = useRef(randomUUID());
    useEffect(() => {
        const timer = setInterval(() => {
            if (
                AppState.currentState === "active" ||
                AppState.currentState === null
            )
                messages.refresh();
        }, 15000);
        return () => clearInterval(timer);
    }, [messages.refresh]);
    async function send() {
        if (busy || !text.trim()) return;
        if (text.trim().length > 2000) {
            setError("Tin nhắn tối đa 2.000 ký tự.");
            return;
        }
        setBusy(true);
        setError("");
        try {
            const body = {
                clientMessageKey: messageKey.current,
                type: "TEXT",
                content: text.trim(),
            };
            const key = attempt.current.begin(body);
            await app.client.request(endpoint(80), {
                params: { conversationId },
                body,
                idempotencyKey: key,
            });
            attempt.current = new MutationAttempt(randomUUID);
            messageKey.current = randomUUID();
            setText("");
            messages.refresh();
            app.invalidate();
        } catch (caught) {
            const e =
                caught instanceof ApiError
                    ? caught
                    : new ApiError("Không thể gửi tin.");
            attempt.current.finish(e.ambiguous);
            setError(
                e.message +
                    (e.ambiguous ? " Giữ nguyên nội dung và thử lại." : ""),
            );
        } finally {
            setBusy(false);
        }
    }
    return (
        <View style={{ gap: 12 }}>
            {messages.loading && !messages.result ? (
                <Loading />
            ) : messages.error ? (
                <ErrorState error={messages.error} retry={messages.refresh} />
            ) : Array.isArray(messages.result?.data) &&
              messages.result.data.length ? (
                messages.result.data.map((item, index) => {
                    if (!isRecord(item)) return null;
                    const mine = item.senderId === app.user?.id;
                    return (
                        <View
                            key={typeof item.id === "string" ? item.id : index}
                            style={{
                                maxWidth: "87%",
                                alignSelf: mine ? "flex-end" : "flex-start",
                                backgroundColor: mine
                                    ? colors.teal
                                    : colors.white,
                                padding: 14,
                                borderRadius: 15,
                                ...(mine
                                    ? { borderBottomRightRadius: 4 }
                                    : { borderBottomLeftRadius: 4 }),
                                gap: 7,
                            }}
                        >
                            <Text
                                style={[
                                    ui.text,
                                    { color: mine ? colors.white : colors.ink },
                                ]}
                            >
                                {typeof item.content === "string"
                                    ? item.content
                                    : item.type === "POST_SHARE"
                                      ? "Tin phòng được chia sẻ"
                                      : item.type === "IMAGE"
                                        ? "Ảnh đính kèm"
                                        : "Thông báo hệ thống"}
                            </Text>
                            {typeof item.sentAt === "string" && (
                                <Text
                                    style={[
                                        ui.muted,
                                        {
                                            fontSize: 10,
                                            color: mine
                                                ? "#BDD1C2"
                                                : colors.muted,
                                        },
                                    ]}
                                >
                                    {dateTime(item.sentAt)}
                                </Text>
                            )}
                        </View>
                    );
                })
            ) : (
                <EmptyState
                    icon="message-circle"
                    title="Bắt đầu cuộc trò chuyện"
                    description="Trao đổi về phòng và hẹn thời gian xem phù hợp."
                />
            )}
            <View style={[ui.card, { padding: 10, gap: 10 }]}>
                <TextInput
                    accessibilityLabel="Nội dung tin nhắn"
                    editable={!busy && !attempt.current.uncertain}
                    style={[
                        ui.input,
                        {
                            minHeight: 58,
                            maxHeight: 150,
                            textAlignVertical: "top",
                            borderWidth: 0,
                        },
                    ]}
                    multiline
                    value={text}
                    onChangeText={setText}
                    placeholder="Viết lời nhắn của bạn…"
                    maxLength={2000}
                />
                {error && (
                    <Text accessibilityRole="alert" style={ui.error}>
                        {error}
                    </Text>
                )}
                <Button
                    title={
                        attempt.current.uncertain
                            ? "Thử gửi lại"
                            : "Gửi tin nhắn"
                    }
                    icon="send"
                    loading={busy}
                    disabled={!text.trim()}
                    onPress={() => void send()}
                />
            </View>
        </View>
    );
}

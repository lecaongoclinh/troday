import { updateDraft } from "../../../../shared/api/input.ts";
import React, { useEffect, useMemo, useState } from "react";
import {
    Modal,
    View,
    ScrollView,
    Text,
    TextInput,
    Pressable,
} from "react-native";
import type { FieldSpec, RecordValue } from "../../api/types";
import { isRecord } from "../../api/types";
import { useApp } from "../../contexts/AppContext";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../../navigation/types";
import { useApi } from "../../hooks/useApi";
import { endpoint } from "../../api/catalog";
import {
    Button,
    EmptyState,
    ErrorState,
    Icon,
    Loading,
} from "../../components/common";
import { colors, ui } from "../../theme";
import { label } from "./labels";
import { referenceOption, type ReferenceOption } from "../interaction";

const sources: Record<string, number> = {
    houseId: 29,
    roomId: 57,
    targetRoomId: 57,
    postId: 57,
    viewingId: 95,
    conversationId: 77,
    contractId: 101,
    targetContractId: 101,
    templateId: 165,
    receiverId: 68,
    applicantId: 68,
};
const purposes: Record<string, string> = {
    avatarFileId: "AVATAR",
    imageFileIds: "POST_IMAGE",
    identityFileId: "IDENTITY",
    evidenceFileIds: "REPORT_EVIDENCE",
    fileIds: "CHAT_IMAGE",
    paperDocumentFileId: "CONTRACT",
    fileId: "LANDLORD_PROOF",
};

export function ReferenceInput({
    schema,
    field,
    value,
    onChange,
    disabled,
    context = {},
    choices,
    fieldLabel = label(field.name),
}: {
    schema: string;
    field: FieldSpec;
    value: unknown;
    onChange: (value: unknown) => void;
    disabled: boolean;
    context?: RecordValue;
    choices?: ReferenceOption[];
    fieldLabel?: string;
}) {
    const app = useApp();
    const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
    const [open, setOpen] = useState(false),
        [page, setPage] = useState(1);
    const [search, setSearch] = useState(""),
        [query, setQuery] = useState("");
    const [names, setNames] = useState<Record<string, string>>({}),
        [manual, setManual] = useState(false);
    useEffect(() => {
        const timer = setTimeout(() => {
            setQuery(search.trim());
            setPage(1);
        }, 250);
        return () => clearTimeout(timer);
    }, [search]);
    const ownRoom =
        app.role === "landlord" &&
        ["roomId", "targetRoomId"].includes(field.name);
    let source: number | undefined = ownRoom ? 29 : sources[field.name];
    const params: Record<string, string> = {};
    if (ownRoom && typeof context.houseId === "string") {
        source = 42;
        params.houseId = context.houseId;
    }
    if (
        field.name === "houseServiceId" &&
        typeof context.houseId === "string"
    ) {
        source = 140;
        params.houseId = context.houseId;
    }
    if (
        [
            "memberId",
            "memberIds",
            "payerRoomTenantId",
            "departingMemberId",
            "successorMemberId",
        ].includes(field.name) &&
        typeof context.contractId === "string"
    ) {
        source = 115;
        params.contractId = context.contractId;
    }
    if (
        ["revisionId", "baseRevisionId"].includes(field.name) &&
        typeof context.contractId === "string"
    ) {
        source = 105;
        params.contractId = context.contractId;
    }
    if (field.name === "roomServiceId" && typeof context.roomId === "string") {
        source = 144;
        params.roomId = context.roomId;
    }
    const array = field.type === "id[]";
    const selected = Array.isArray(value)
        ? value.map(String)
        : value == null || value === ""
          ? []
          : [String(value)];
    const spec = source ? endpoint(source) : undefined;
    const filePurpose = purposes[field.name];
    const localSearch =
        Boolean(choices) ||
        !!filePurpose ||
        (source === 29 && ownRoom) ||
        source === 105 ||
        source === 115;
    const state = useApi(
        !choices && source && (open || selected.some((id) => !names[id])) ? source : null,
        {
            params,
            ...(localSearch
                ? { all: true }
                : {
                      query: {
                          ...(spec?.pagination === "page"
                              ? { page, pageSize: 50 }
                              : {}),
                          ...(query ? { q: query } : {}),
                      },
                  }),
        },
    );
    const options = useMemo(() => {
        if (choices) return choices;
        const data = state.result?.data;
        const rows: RecordValue[] = filePurpose
            ? app.uploadedFiles.filter((f) => f.purpose === filePurpose)
            : Array.isArray(data)
              ? source === 29 && ownRoom
                  ? data.filter(isRecord).flatMap((h) =>
                        Array.isArray(h.rooms)
                            ? h.rooms.filter(isRecord).map((r) => ({
                                  ...r,
                                  address: h.address,
                                  name: `${r.code ?? r.roomNumber ?? "Phòng"} · ${h.name ?? h.address ?? "Nhà trọ"}`,
                              }))
                            : [],
                    )
                  : data.filter(isRecord)
              : [];
        const referenceChoices = rows
            .filter(row => !["DirectViewing", "ViewingTime"].includes(schema) || field.name !== "conversationId" || row.type === "ROOM_INQUIRY")
            .filter(row => schema !== "NewContract" || field.name !== "viewingId" || row.status === "COMPLETED" && row.rentalDecision === "AGREED")
            .filter(row => schema !== "NewContract" || field.name !== "templateId" || row.active !== false)
            .filter(row => schema !== "MoveIn" || field.name !== "memberIds" || row.status === "PLANNED")
            .map((row) => referenceOption(row, field.name, source === 57))
            .filter((v): v is NonNullable<typeof v> => !!v);
        return [...new Map(referenceChoices.map((v) => [v.id, v])).values()];
    }, [
        state.result?.data,
        filePurpose,
        app.uploadedFiles,
        source,
        ownRoom,
        schema,
        field.name,
        choices,
    ]);
    useEffect(() => {
        if (choices || !options.length) return;
        setNames((current) => {
            const next = { ...current };
            let changed = false;
            for (const option of options)
                if (next[option.id] !== option.title) {
                    next[option.id] = option.title;
                    changed = true;
                }
            return changed ? next : current;
        });
    }, [choices, options]);
    const normalized = (s: string) =>
        s
            .normalize("NFD")
            .replace(/\p{M}/gu, "")
            .replace(/[đĐ]/g, "d")
            .toLowerCase();
    const visible = localSearch
        ? options.filter((v) =>
              normalized(`${v.title} ${v.subtitle ?? ""}`).includes(
                  normalized(search),
              ),
          )
        : options;
    function select(id: string) {
        onChange(
            array
                ? selected.includes(id)
                    ? selected.filter((v) => v !== id)
                    : [...selected, id]
                : id,
        );
        if (!array) setOpen(false);
    }
    const picker = !!source || !!filePurpose;
    return (
        <View style={{ gap: 10 }}>
            {picker ? (
                <>
                    <Button
                        secondary
                        disabled={disabled}
                        icon={selected.length ? "edit-2" : "plus"}
                        title={`${selected.length ? "Đổi" : "Chọn"} ${fieldLabel.toLowerCase()}`}
                        onPress={() => {
                            setSearch("");
                            setOpen(true);
                        }}
                    />
                    {filePurpose && <Button secondary disabled={disabled} icon="upload-cloud" title="Tải tệp mới"
                        onPress={() => navigation.navigate("Upload", { purpose: filePurpose })} />}
                    {selected.map((id, i) => (
                        <View
                            key={id}
                            style={[
                                ui.row,
                                { justifyContent: "space-between" },
                            ]}
                        >
                            <Text style={[ui.text, { flex: 1 }]}>
                                {options.find(option => option.id === id)?.title ?? names[id] ??
                                    `Đã chọn ${fieldLabel.toLowerCase()}${array ? ` ${i + 1}` : ""}`}
                            </Text>
                            {!field.required || array ? (
                                <Pressable
                                    disabled={disabled}
                                    accessibilityRole="button"
                                    accessibilityLabel={`Bỏ chọn ${names[id] ?? label(field.name)}`}
                                    onPress={() =>
                                        onChange(
                                            array
                                                ? selected.filter(
                                                      (v) => v !== id,
                                                  )
                                                : undefined,
                                        )
                                    }
                                >
                                    <Icon name="x" size={18} />
                                </Pressable>
                            ) : null}
                        </View>
                    ))}
                </>
            ) : (
                <>
                    <Text style={ui.muted}>
                        Chọn từ màn hình chi tiết liên quan để điền sẵn thông
                        tin.
                    </Text>
                    <Button
                        secondary
                        title={manual ? "Ẩn nhập mã" : "Nhập mã thủ công"}
                        onPress={() => setManual((v) => !v)}
                    />
                </>
            )}
            {manual && !picker && (
                <TextInput
                    accessibilityLabel={label(field.name)}
                    editable={!disabled}
                    style={ui.input}
                    value={selected.join(", ")}
                    keyboardType={array ? "default" : "number-pad"}
                    onChangeText={text => updateDraft(array ? "id[]" : "id", text, onChange)}
                    placeholder={
                        array
                            ? "Các mã, ngăn cách bằng dấu phẩy"
                            : "Mã đã được cung cấp"
                    }
                />
            )}
            <Modal
                visible={open}
                transparent
                animationType="slide"
                onRequestClose={() => setOpen(false)}
            >
                <View
                    style={{
                        flex: 1,
                        backgroundColor: "#15382E66",
                        justifyContent: "flex-end",
                    }}
                >
                    <View
                        style={{
                            backgroundColor: colors.page,
                            maxHeight: "85%",
                            borderTopLeftRadius: 25,
                            borderTopRightRadius: 25,
                            padding: 20,
                            gap: 14,
                        }}
                    >
                        <Text style={ui.section}>
                            Chọn {fieldLabel.toLowerCase()}
                        </Text>
                        <TextInput
                            accessibilityLabel={`Tìm ${fieldLabel.toLowerCase()}`}
                            style={ui.input}
                            placeholder="Tìm theo tên hoặc nội dung…"
                            value={search}
                            onChangeText={setSearch}
                        />
                        <ScrollView
                            keyboardShouldPersistTaps="handled"
                            contentContainerStyle={{
                                gap: 10,
                                paddingBottom: 12,
                            }}
                        >
                            {state.loading ? (
                                <Loading />
                            ) : state.error ? (
                                <ErrorState
                                    error={state.error}
                                    retry={state.refresh}
                                />
                            ) : visible.length ? (
                                visible.map((option) => (
                                    <Pressable
                                        key={option.id}
                                        accessibilityRole={
                                            array ? "checkbox" : "button"
                                        }
                                        accessibilityLabel={`Chọn ${option.title}`}
                                        accessibilityState={{
                                            checked: selected.includes(
                                                option.id,
                                            ),
                                        }}
                                        style={[
                                            ui.card,
                                            {
                                                borderColor: selected.includes(
                                                    option.id,
                                                )
                                                    ? colors.teal
                                                    : colors.line,
                                            },
                                        ]}
                                        onPress={() => select(option.id)}
                                    >
                                        <Text style={ui.text}>
                                            {option.title}
                                        </Text>
                                        {option.subtitle && (
                                            <Text style={ui.muted}>
                                                {option.subtitle}
                                            </Text>
                                        )}
                                        {selected.includes(option.id) && (
                                            <Text style={ui.muted}>
                                                ✓ Đã chọn
                                            </Text>
                                        )}
                                    </Pressable>
                                ))
                            ) : (
                                <EmptyState
                                    title="Chưa có lựa chọn phù hợp"
                                    description={
                                        filePurpose
                                            ? "Tải tệp đúng mục đích rồi quay lại chọn."
                                            : "Thử đổi từ khóa hoặc thêm dữ liệu trước."
                                    }
                                />
                            )}
                        </ScrollView>
                        {state.result?.meta.pagination && (
                            <View style={ui.between}>
                                <Button
                                    secondary
                                    title="Trước"
                                    disabled={page <= 1}
                                    onPress={() => setPage((v) => v - 1)}
                                />
                                <Text style={ui.muted}>Trang {page}</Text>
                                <Button
                                    secondary
                                    title="Tiếp"
                                    disabled={
                                        page >=
                                        state.result.meta.pagination.totalPages
                                    }
                                    onPress={() => setPage((v) => v + 1)}
                                />
                            </View>
                        )}
                        <Button
                            title={array ? "Xong" : "Đóng"}
                            onPress={() => setOpen(false)}
                        />
                    </View>
                </View>
            </Modal>
        </View>
    );
}

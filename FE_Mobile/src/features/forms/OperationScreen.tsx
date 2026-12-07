import React, { useRef, useState } from "react";
import { ScrollView, View, Text, Modal, Linking } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { randomUUID } from "expo-crypto";
import type { RootStackParamList } from "../../navigation/types";
import { endpoint, allowed, pathKeys, schemas } from "../../api/catalog";
import { ApiError, safeHttpUrl } from "../../api/client";
import type { RecordValue, FieldSpec } from "../../api/types";
import { isRecord } from "../../api/types";
import { useApp } from "../../contexts/AppContext";
import { Fields } from "./Fields";
import { validDate, validate } from "./validation";
import { MutationAttempt } from "./attempt";
import { colors, ui } from "../../theme";
import { Button, EmptyState, Heading } from "../../components/common";
import { label } from "./labels";
import { blockedOperations } from "../../services/workflows";
import { downloadResidents } from "../files/transfers";
import { useApi } from "../../hooks/useApi";
import { dateVN, money } from "../../utils/format";
import { InvoiceServiceFields } from "./InvoiceServiceFields";
import {
    invoiceServiceTotal,
    parseInvoicePreview,
    roomRentLine,
    serviceInvoiceLine,
} from "../../../../shared/api/invoice-preview.ts";
import type {
    InvoiceLine,
    MeterInput,
} from "../../../../shared/api/invoice-preview.ts";
import { actionTitle, needsConfirmation, submitTitle } from "../interaction";

const contractBlocks: Record<string, string> = {
    "API-170":
        "Vui lòng dùng chức năng tải tệp để gửi nội dung tệp và kiểm tra dung lượng.",
};
const invoiceExtraField: FieldSpec = {
    name: "extraItems",
    type: "InvoiceExtra[]",
    required: false,
    rule: "Các khoản thu nhập riêng.",
};

export function OperationScreen({
    route,
    navigation,
}: NativeStackScreenProps<RootStackParamList, "Operation">) {
    const e = endpoint(route.params.endpointId),
        { client, user, role, login, invalidate, notify, refreshUser } =
            useApp();
    const newInvoice = e.id === "API-147";
    const viewingContext = route.params.viewingContext;
    const postId = viewingContext?.postId;
    const inquiryKey = useRef(randomUUID());
    const attempt = useRef(new MutationAttempt(randomUUID));
    const [values, setValues] = useState<RecordValue>(() => {
        const initial: RecordValue = {};
        for (const f of e.inputFields) {
            if (route.params.initial && f.name in route.params.initial)
                initial[f.name] = route.params.initial[f.name];
            else if (f.type.endsWith("[]") && f.required) initial[f.name] = [];
        }
        for (const name of ["clientMessageKey", "clientRequestKey"])
            if (e.inputFields.some((f) => f.name === name))
                initial[name] = randomUUID();
        if (viewingContext)
            initial.startsAt = `${dateVN(new Date(Date.now() + 86400000))}T17:00:00+07:00`;
        if (newInvoice) {
            initial.billingPeriod ??= `${dateVN().slice(0, 7)}-01`;
            initial.dueDate ??= dateVN(new Date(Date.now() + 5 * 86400000));
            initial.extraItems = [];
        }
        return initial;
    });
    const [params, setParams] = useState<RecordValue>(
        route.params.params ?? {},
    );
    const [errors, setErrors] = useState<Record<string, string>>({}),
        [error, setError] = useState<ApiError>(),
        [busy, setBusy] = useState(false),
        [confirm, setConfirm] = useState<RecordValue>();
    const [readings, setReadings] = useState<Record<string, MeterInput>>({});
    const contractId = String(values.contractId ?? "");
    const billingPeriod = String(values.billingPeriod ?? "");
    const previewQuery = useApi(
        newInvoice &&
            /^[1-9]\d*$/.test(contractId) &&
            billingPeriod.endsWith("-01") &&
            validDate(billingPeriod)
            ? 177
            : null,
        {
            params: { contractId },
            query: { billingPeriod },
        },
    );
    const quote = parseInvoicePreview(previewQuery.result?.data);
    const preview =
        quote?.contractId === contractId &&
        quote.billingPeriod === billingPeriod
            ? quote
            : undefined;
    const payer =
        preview?.payers.find(
            (p) => p.id === String(values.payerRoomTenantId ?? ""),
        ) ??
        preview?.payers.find((p) => p.id === preview.defaultPayerId) ??
        preview?.payers[0];
    const services =
        preview?.services.map((service) =>
            serviceInvoiceLine(
                service,
                preview.occupantCountAtBilling,
                readings[service.roomServiceId],
            ),
        ) ?? [];
    const completedLines = services.filter(
        (item): item is InvoiceLine => item !== undefined,
    );
    const invoiceReady =
        !!preview && !!payer && completedLines.length === services.length;
    const automaticLines = preview
        ? [roomRentLine(preview), ...completedLines]
        : [];
    const extras = Array.isArray(values.extraItems)
        ? values.extraItems.filter(isRecord)
        : [];
    const validExtras = extras
        .map((item) => ({
            quantity: String(item.quantity ?? "").replace(",", "."),
            unitPrice: String(item.unitPrice ?? "").replace(",", "."),
        }))
        .filter(
            (item) =>
                /^\d+(\.\d{1,3})?$/.test(item.quantity) &&
                /^\d+(\.\d{1,2})?$/.test(item.unitPrice),
        );
    const setForm = (next: RecordValue) => {
        if (
            newInvoice &&
            (next.contractId !== values.contractId ||
                next.billingPeriod !== values.billingPeriod)
        ) {
            setReadings({});
            if (next.contractId !== values.contractId) {
                next = {
                    ...next,
                    payerRoomTenantId: undefined,
                    extraItems: [],
                };
            }
        }
        setValues(next);
    };
    const canUse = allowed(e, user?.roles ?? [], role);
    const blocked =
        e.blockedReason ?? contractBlocks[e.id] ?? blockedOperations[e.id];
    const schema = e.input ?? "";
    const missingPaths = pathKeys(e).filter(
        (key) => !route.params.params?.[key],
    );
    const pathFields: FieldSpec[] = missingPaths.map((name) => ({
        name,
        type: "id",
        required: true,
        rule: "Tài nguyên đã chọn từ dữ liệu máy chủ.",
    }));
    const restrictedVersion =
        e.headers.some((h) => h.startsWith("If-Match:")) &&
        !route.params.etag &&
        !route.params.createOnly;
    function prepare() {
        if (
            attempt.current.uncertain &&
            !["API-080", "API-092"].includes(e.id)
        ) {
            setError(
                new ApiError(
                    "Chưa rõ kết quả lần gửi trước. Hãy quay lại và tải lại dữ liệu trước khi thao tác tiếp.",
                ),
            );
            return;
        }
        let form = values;
        if (newInvoice) {
            const extra = validate("", [invoiceExtraField], values, schemas);
            if (Object.keys(extra.errors).length || !invoiceReady) {
                setErrors({
                    ...extra.errors,
                    ...(!invoiceReady
                        ? {
                              _form: "Chọn hợp đồng, kỳ thu và nhập đủ các chỉ số hợp lệ.",
                          }
                        : {}),
                });
                return;
            }
            form = {
                ...values,
                payerRoomTenantId: payer.id,
                previewVersion: preview.previewVersion,
                items: [
                    ...automaticLines,
                    ...extras.map((item) => ({
                        ...item,
                        type: "OTHER",
                        unit: "lần",
                    })),
                ],
            };
        }
        const checked = validate(
            schema,
            postId
                ? e.inputFields.filter(
                      (field) => field.name !== "conversationId",
                  )
                : e.inputFields,
            form,
            schemas,
            e.method === "PATCH",
        );
        const paths = validate("", pathFields, params, schemas);
        const next = { ...checked.errors, ...paths.errors };
        setErrors(next);
        setError(undefined);
        if (Object.keys(next).length) return;
        if (needsConfirmation(e)) setConfirm(checked.body);
        else void submit(checked.body);
    }
    async function submit(body: RecordValue) {
        if (attempt.current.busy) return;
        setBusy(true);
        setConfirm(undefined);
        setError(undefined);
        try {
            const pathParams = {
                ...(route.params.params ?? {}),
                ...Object.fromEntries(
                    Object.entries(params).map(([k, v]) => [k, String(v)]),
                ),
            };
            if (e.id === "API-116") {
                await downloadResidents(client);
                notify("Đã chuẩn bị tệp danh sách người ở.");
                navigation.goBack();
                return;
            }
            if (e.method === "GET") {
                navigation.replace("Resource", {
                    endpointId: route.params.endpointId,
                    params: pathParams,
                    title: e.title,
                });
                return;
            }
            const key = attempt.current.begin({ body, params: pathParams });
            if (e.id === "API-002") {
                await login(body, key);
                attempt.current.finish();
                notify("Đăng nhập thành công.");
                navigation.reset({ index: 0, routes: [{ name: "Main" }] });
                return;
            }
            if (postId) {
                const inquiry = await client.request(endpoint(76), {
                    body: { postId },
                    idempotencyKey: inquiryKey.current,
                });
                if (
                    !isRecord(inquiry.data) ||
                    typeof inquiry.data.id !== "string" ||
                    inquiry.data.roomId !== body.roomId
                )
                    throw new ApiError(
                        "Không tìm được hội thoại phù hợp với phòng này.",
                    );
                body = { ...body, conversationId: inquiry.data.id };
            }
            const result = await client.request(e, {
                params: pathParams,
                body: e.inputFields.length ? body : undefined,
                idempotencyKey: key,
                etag: route.params.etag,
                createOnly: route.params.createOnly,
            });
            if (e.id === "API-173") {
                const url = isRecord(result.data)
                    ? safeHttpUrl(result.data.downloadUrl, client.baseUrl)
                    : undefined;
                if (!url)
                    throw new ApiError(
                        "Máy chủ chưa trả đường dẫn tải tệp hợp lệ.",
                        {
                            code: "CONTRACT_MISMATCH",
                        },
                    );
                await Linking.openURL(url);
            }
            attempt.current.finish();
            invalidate();
            if (e.id === "API-004")
                await refreshUser().catch(() =>
                    notify(
                        "Đã lưu hồ sơ. Hãy tải lại để cập nhật thông tin tài khoản.",
                    ),
                );
            notify("Thao tác đã được máy chủ xác nhận.");
            if (
                e.id === "API-025" &&
                isRecord(result.data) &&
                typeof result.data.resetGrant === "string"
            )
                navigation.replace("Operation", {
                    endpointId: 26,
                    initial: { resetGrant: result.data.resetGrant },
                });
            else if (
                e.id === "API-022" &&
                isRecord(result.data) &&
                typeof result.data.selector === "string"
            )
                navigation.replace("Operation", {
                    endpointId: 23,
                    initial: {
                        selector: result.data.selector,
                        phoneNumber: body.phoneNumber,
                    },
                });
            else if (
                e.id === "API-076" &&
                isRecord(result.data) &&
                typeof result.data.id === "string"
            )
                navigation.replace("Resource", {
                    endpointId: 78,
                    params: { conversationId: result.data.id },
                    title: "Cuộc trò chuyện",
                    kind: "conversation",
                });
            else if (e.id === "API-001") {
                notify("Đã tạo tài khoản. Bạn có thể đăng nhập.");
                navigation.replace("Auth", { mode: "login" });
            } else navigation.goBack();
        } catch (caught) {
            const err =
                caught instanceof ApiError
                    ? caught
                    : new ApiError(
                          caught instanceof Error
                              ? caught.message
                              : "Không thể hoàn tất thao tác.",
                      );
            attempt.current.finish(err.ambiguous);
            // A rejected login is complete. A later attempt must not replay its cached 401.
            if (e.id === "API-002" && err.status === 401)
                attempt.current = new MutationAttempt(randomUUID);
            setError(err);
            setErrors(
                Object.fromEntries(
                    err.details.map((d) => [d.field, d.message]),
                ),
            );
        } finally {
            setBusy(false);
        }
    }
    if (!canUse)
        return (
            <EmptyState
                icon="lock"
                title="Cần đăng nhập đúng vai trò"
                description="Chỉ tài khoản được cấp quyền mới có thể thực hiện thao tác này."
                action={
                    <Button
                        title="Đăng nhập"
                        onPress={() =>
                            navigation.navigate("Auth", { mode: "login" })
                        }
                    />
                }
            />
        );
    if (blocked || restrictedVersion)
        return (
            <ScrollView contentContainerStyle={ui.body}>
                <Heading title={route.params.title ?? e.title} />
                <EmptyState
                    icon="clock"
                    title="Chưa đủ điều kiện thực hiện"
                    description={
                        blocked ??
                        "Cần đọc phiên bản dữ liệu mới nhất từ máy chủ trước khi cập nhật. Nếu máy chủ chưa trả ETag, tính năng này cần được backend hoàn thiện."
                    }
                />
            </ScrollView>
        );
    return (
        <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={ui.body}
        >
            <Heading
                title={route.params.title ?? actionTitle(e)}
                description={
                    needsConfirmation(e)
                        ? "Kiểm tra nội dung trước khi gửi xác nhận."
                        : undefined
                }
            />
            {viewingContext && (
                <View style={ui.card}>
                    <Text style={ui.muted}>Phòng xem</Text>
                    <Text style={ui.section}>{viewingContext.roomLabel}</Text>
                </View>
            )}
            {missingPaths.length > 0 && (
                <View style={ui.card}>
                    <Text style={ui.muted}>
                        Chọn thông tin để thực hiện thao tác.
                    </Text>
                    <Fields
                        schema=""
                        fields={pathFields}
                        values={params}
                        context={{ ...params, ...values }}
                        onChange={setParams}
                        errors={errors}
                        disabled={busy || attempt.current.uncertain}
                    />
                </View>
            )}
            <View style={ui.card}>
                {e.inputFields.length ? (
                    <Fields
                        schema={schema}
                        fields={e.inputFields.filter(
                            (f) =>
                                !(
                                    viewingContext &&
                                    [
                                        "roomId",
                                        "conversationId",
                                        "tenantId",
                                    ].includes(f.name)
                                ) &&
                                ![
                                    "clientMessageKey",
                                    "clientRequestKey",
                                ].includes(f.name) &&
                                !(
                                    e.id === "API-181" &&
                                    f.name === "feedbackRevision" &&
                                    route.params.initial?.feedbackRevision
                                ) &&
                                !(
                                    newInvoice &&
                                    [
                                        "payerRoomTenantId",
                                        "previewVersion",
                                        "items",
                                    ].includes(f.name)
                                ) &&
                                !(
                                    ["API-132", "API-133"].includes(e.id) &&
                                    [
                                        "proposalHash",
                                        "proposedRevisionId",
                                    ].includes(f.name) &&
                                    route.params.initial?.[f.name] != null
                                ),
                        )}
                        values={values}
                        context={{ ...params, ...values }}
                        onChange={setForm}
                        errors={errors}
                        disabled={busy || attempt.current.uncertain}
                    />
                ) : (
                    <Text style={ui.text}>
                        {needsConfirmation(e)
                            ? "Thao tác này sẽ cập nhật trạng thái. Vui lòng xem lại trước khi xác nhận."
                            : "Nhấn nút bên dưới để thực hiện."}
                    </Text>
                )}
            </View>
            {newInvoice && (
                <>
                    {previewQuery.loading && (
                        <Text style={ui.muted}>Đang tải các khoản thu…</Text>
                    )}
                    {previewQuery.error && (
                        <Text accessibilityRole="alert" style={ui.error}>
                            {previewQuery.error.message}
                        </Text>
                    )}
                    {(preview || previewQuery.error) && (
                        <Button
                            secondary
                            title="Tải lại các khoản thu"
                            disabled={busy}
                            onPress={previewQuery.refresh}
                        />
                    )}
                    {preview && (
                        <View style={[ui.card, { gap: 15 }]}>
                            <InvoiceServiceFields
                                preview={preview}
                                payerId={payer?.id}
                                readings={readings}
                                disabled={busy || attempt.current.uncertain}
                                lines={services}
                                onPayer={(id) =>
                                    setForm({
                                        ...values,
                                        payerRoomTenantId: id,
                                    })
                                }
                                onReading={(id, field, value) =>
                                    setReadings((rows) => ({
                                        ...rows,
                                        [id]: { ...rows[id], [field]: value },
                                    }))
                                }
                            />
                            <Fields
                                schema=""
                                fields={[invoiceExtraField]}
                                values={values}
                                onChange={setForm}
                                errors={errors}
                                disabled={busy || attempt.current.uncertain}
                            />
                            <View style={ui.between}>
                                <Text style={ui.text}>
                                    {invoiceReady ? "Tổng cộng" : "Tạm tính"}
                                </Text>
                                <Text style={ui.text}>
                                    {money(
                                        invoiceServiceTotal([
                                            ...automaticLines,
                                            ...validExtras,
                                        ]),
                                    )}
                                </Text>
                            </View>
                        </View>
                    )}
                </>
            )}
            {e.id === "API-030" && (
                <Text style={ui.muted}>
                    Nhà được tạo ở trạng thái nháp. Bạn có thể thêm phòng và nộp
                    minh chứng quyền cho thuê sau khi lưu.
                </Text>
            )}
            {schema === "Post" && (
                <Button
                    secondary
                    title="Tải ảnh tin đăng"
                    icon="upload-cloud"
                    onPress={() => navigation.navigate("Upload")}
                />
            )}
            {["HouseProof", "IdentityProof", "Report"].includes(schema) && (
                <Button
                    secondary
                    title="Tải tệp minh chứng"
                    icon="upload-cloud"
                    onPress={() => navigation.navigate("Upload")}
                />
            )}
            {errors._form && (
                <Text accessibilityRole="alert" style={ui.error}>
                    {errors._form}
                </Text>
            )}
            {error && (
                <View
                    accessibilityRole="alert"
                    style={[ui.card, { backgroundColor: colors.redSoft }]}
                >
                    <Text style={ui.error}>{error.message}</Text>
                    {error.requestId && (
                        <Text style={ui.muted}>
                            Mã hỗ trợ: {error.requestId}
                        </Text>
                    )}
                    {error.ambiguous && (
                        <Text style={ui.error}>
                            Chưa xác định kết quả lần gửi trước. Hãy tải lại dữ
                            liệu để kiểm tra trước khi tiếp tục.
                        </Text>
                    )}
                </View>
            )}
            <Button
                title={
                    attempt.current.uncertain
                        ? "Thử lại cùng nội dung"
                        : submitTitle(e)
                }
                loading={busy}
                disabled={
                    (attempt.current.uncertain &&
                        !["API-080", "API-092"].includes(e.id)) ||
                    (newInvoice && !invoiceReady)
                }
                onPress={prepare}
            />
            <Modal
                visible={!!confirm}
                transparent
                animationType="fade"
                onRequestClose={() => setConfirm(undefined)}
            >
                <View
                    style={{
                        flex: 1,
                        backgroundColor: "#183A3266",
                        justifyContent: "center",
                        padding: 24,
                    }}
                >
                    <View style={ui.card}>
                        <Text style={ui.section}>Xác nhận thao tác</Text>
                        <Text style={ui.text}>
                            {route.params.title ?? actionTitle(e)}
                        </Text>
                        <Text style={ui.muted}>
                            Bạn có chắc muốn thực hiện thao tác này? Hãy kiểm
                            tra thông tin đã nhập trước khi tiếp tục.
                        </Text>
                        <Button
                            title="Xác nhận gửi"
                            onPress={() => confirm && void submit(confirm)}
                        />
                        <Button
                            title="Quay lại kiểm tra"
                            secondary
                            onPress={() => setConfirm(undefined)}
                        />
                    </View>
                </View>
            </Modal>
        </ScrollView>
    );
}

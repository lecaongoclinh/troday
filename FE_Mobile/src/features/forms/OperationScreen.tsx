import { FormScrollView } from "../../components/KeyboardForm";
import React, { useRef, useState } from "react";
import { View, Text, Modal, Linking } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { randomUUID } from "expo-crypto";
import type { RootStackParamList } from "../../navigation/types";
import { endpoint, allowed, pathKeys, schemas } from "../../api/catalog";
import { ApiError, safeHttpUrl } from "../../api/client";
import type { RecordValue, FieldSpec } from "../../api/types";
import { isRecord } from "../../api/types";
import { useApp } from "../../contexts/AppContext";
import { Fields } from "./Fields";
import { PaperServiceFields } from "./PaperServiceFields";
import { validDate, validate } from "./validation";
import { MutationAttempt } from "./attempt";
import { colors, ui } from "../../theme";
import { Button, EmptyState, ErrorState, Heading, Loading } from "../../components/common";
import { label } from "./labels";
import { blockedOperations } from "../../services/workflows";
import { downloadResidents } from "../files/transfers";
import { useApi } from "../../hooks/useApi";
import { dateVN, money } from "../../utils/format";
import { InvoiceServiceFields } from "./InvoiceServiceFields";
import { ViewingScheduleFields } from "./ViewingScheduleFields";
import { ServiceTerms } from "../../components/RentalDetails";
import { NewContractFields } from "./NewContractFields";
import { RoommateMoveInFields, useInviteSearch } from "./RoommateMoveInFields";
import { emailInvitationTitle } from "../../../../shared/api/occupant-invitations.ts";
import { AreaPicker } from "./AreaPicker";
import { ListingRoomPicker } from "./ListingRoomPicker";
import { listingHouses, listingSelection, suggestedListingTitle } from "../../../../shared/api/listing-rooms.ts";
import { areaSelectionError } from "../../../../shared/api/areas.ts";
import { canInviteRoommate, inviteRoommateTitle } from "../resource-actions";
import { roomName } from "../presentation";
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
const confirmPasswordField: FieldSpec = {
    name: "confirmPassword",
    type: "string",
    required: true,
    rule: "Nhập lại cùng mật khẩu.",
};

export function OperationScreen({
    route,
    navigation,
}: NativeStackScreenProps<RootStackParamList, "Operation">) {
    const e = endpoint(route.params.endpointId),
        { client, user, role, login, invalidate, notify, refreshUser } =
            useApp();
    const newInvoice = e.id === "API-147";
    const newContract = e.id === "API-103";
    const editingContract = e.id === "API-107";
    const paperContract = e.id === "API-113";
    const invitingRoommate = e.id === "API-118";
    const houseForm = e.id === "API-030" || e.id === "API-032";
    const newListing = e.id === "API-051";
    const retrySamePayload = ["API-080", "API-092", "API-118"].includes(e.id);
    const directViewing = e.id === "API-097";
    const schedulingViewing = directViewing || e.id === "API-092";
    const passwordField = e.id === "API-001" ? "password" : e.id === "API-026" ? "newPassword" : undefined;
    const formFields = passwordField ? [...e.inputFields, confirmPasswordField] : e.inputFields;
    const viewingContext = route.params.viewingContext;
    const postId = viewingContext?.postId;
    const inquiryKey = useRef(randomUUID());
    const attempt = useRef(new MutationAttempt(randomUUID));
    const [values, setValues] = useState<RecordValue>(() => {
        const initial: RecordValue = {};
        for (const f of e.inputFields) {
            if (route.params.initial && f.name in route.params.initial && !(houseForm && route.params.initial[f.name] === null))
                initial[f.name] = route.params.initial[f.name];
            else if (f.type.endsWith("[]") && f.required) initial[f.name] = [];
        }
        for (const name of ["clientMessageKey", "clientRequestKey"])
            if (e.inputFields.some((f) => f.name === name))
                initial[name] = randomUUID();
        if (schedulingViewing) {
            initial.startsAt ??= `${dateVN(new Date(Date.now() + 86400000))}T17:00:00+07:00`;
            initial.durationMinutes ??= 60;
        }
        if (newContract) {
            const now = Date.now();
            initial.contractNumber ??= `HD-${now}`;
            initial.startDate ??= dateVN(new Date(now));
            initial.endDate ??= dateVN(new Date(now + 365 * 86400000));
        }
        if (paperContract) initial.members = [{ representative: true }];
        if (e.id === "API-110" || e.id === "API-125") {
            const field = e.id === "API-110" ? "moveInDate" : "moveOutDate";
            initial[field] ??= dateVN();
        }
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
    const [listingHouseId, setListingHouseId] = useState("");
    const listingCatalog = useApi(newListing ? 29 : null, { all: true });
    const houses = listingHouses(listingCatalog.result?.data);
    const listing = listingSelection(houses, listingHouseId, values.roomId);
    const listingReady = Boolean(listing.room && !listingCatalog.error && !listingCatalog.loading);
    const listingTitle = suggestedListingTitle(listing.house, listing.room);
    const formValues = newListing && values.title === undefined ? { ...values, title: listingTitle } : values;
    const acceptingViewing = e.id === "API-093" && values.decision === "ACCEPT"
        && route.params.lockedFields?.includes("decision");
    const [errors, setErrors] = useState<Record<string, string>>({}),
        [error, setError] = useState<ApiError>(),
        [busy, setBusy] = useState(false),
        [confirm, setConfirm] = useState<RecordValue>();
    const [readings, setReadings] = useState<Record<string, MeterInput>>({});
    const [areaPending, setAreaPending] = useState(false);
    const [appliedTemplateId, setAppliedTemplateId] = useState<string>();
    const selectedConversation = useApi(directViewing && !viewingContext && typeof values.conversationId === "string" ? 78 : null,
        { params: { conversationId: String(values.conversationId ?? "") } });
    const conversation = isRecord(selectedConversation.result?.data) && selectedConversation.result.data.id === values.conversationId
        ? selectedConversation.result.data : undefined;
    const participants = Array.isArray(conversation?.participants) ? conversation.participants.filter(isRecord) : [];
    const viewingTenant = participants.find(item => item.userId !== user?.id);
    const directViewingReady = Boolean(conversation?.type === "ROOM_INQUIRY" && conversation.roomId && participants.length === 2 && viewingTenant?.userId);
    const inviteContractList = useApi(invitingRoommate ? 101 : null, { query: { status: "ACTIVE" }, all: true });
    const inviteContracts = Array.isArray(inviteContractList.result?.data)
        ? inviteContractList.result.data.filter(isRecord).filter(item => canInviteRoommate(item, user?.id, role)) : [];
    const inviteContract = typeof values.contractId === "string"
        ? inviteContracts.find(item => item.id === values.contractId) : inviteContracts[0];
    const inviteRoomName = inviteContract && roomName(inviteContract);
    const inviteRoomId = !inviteRoomName && typeof inviteContract?.roomId === "string" ? inviteContract.roomId : undefined;
    const today = dateVN();
    const moveInMin = typeof inviteContract?.startDate === "string" && inviteContract.startDate > today
        ? inviteContract.startDate : today;
    const moveInDate = String(values.plannedMoveInDate ?? moveInMin);
    const contact = String(values.applicantContact ?? "").trim();
    const search = useInviteSearch(invitingRoommate ? String(inviteContract?.id ?? "") : "", contact);
    const emailInvite = search.result?.canInviteByEmail;
    const selectedRecipient = search.result?.items.find(person => person.id === values.applicantId);
    const viewingList = useApi(newContract ? 95 : null, { query: { status: "COMPLETED" }, all: true });
    const eligibleViewings = Array.isArray(viewingList.result?.data) ? viewingList.result.data.filter(isRecord)
        .filter(item => item.createdById === user?.id && item.status === "COMPLETED" && item.rentalDecision === "AGREED") : [];
    const viewing = values.viewingId === undefined ? eligibleViewings[0] : eligibleViewings.find(item => item.id === values.viewingId);
    const viewingId = typeof viewing?.id === "string" ? viewing.id : undefined;
    const draftContract = useApi(editingContract && params.contractId ? 102 : null,
        { params: { contractId: String(params.contractId ?? "") } });
    const draftData = draftContract.result?.data;
    const draftRoomId = isRecord(draftData) && draftData.id === params.contractId && typeof draftData.roomId === "string"
        ? draftData.roomId : undefined;
    const roomId = editingContract ? draftRoomId : typeof viewing?.roomId === "string" ? viewing.roomId : inviteRoomId;
    const roomDetail = useApi(roomId ? 46 : null, { params: { roomId: roomId ?? "" } });
    const contractRoom = isRecord(roomDetail.result?.data) && roomDetail.result.data.id === roomId ? roomDetail.result.data : undefined;
    const contractRent = !roomDetail.error && typeof contractRoom?.rentAmount === "string" ? contractRoom.rentAmount : undefined;
    const impact = useApi(viewingId ? 104 : null, { params: { viewingId: viewingId ?? "" } });
    const templateList = useApi(newContract ? 165 : null, { all: true });
    const waitingForTemplates = newContract && !templateList.result && !templateList.error;
    const templates = Array.isArray(templateList.result?.data) ? templateList.result.data.filter(isRecord)
        .filter(item => item.active === true && typeof item.id === "string" && typeof item.content === "string") : [];
    const template = values.templateId === undefined ? templates[0] : templates.find(item => item.id === values.templateId);
    const defaultTemplateId = typeof templates[0]?.id === "string" ? templates[0].id : "";
    const activeTemplateId = typeof template?.id === "string" ? template.id : "";
    const appliedTemplate = templates.find(item => item.id === (appliedTemplateId ?? defaultTemplateId));
    const contractTerms = String(values.content ?? template?.content ?? "");
    const needsTemplate = Boolean(activeTemplateId && activeTemplateId !== (appliedTemplateId ?? defaultTemplateId));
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
        // Editing other fields must not turn the current suggestion into a custom title.
        if (newListing && values.title === undefined && next.title === listingTitle) next = { ...next, title: undefined };
        if (paperContract && next.roomId !== values.roomId) next = { ...next, serviceTerms: undefined };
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
    function setFormField(field: string, value: string) {
        setValues(current => ({ ...current, [field]: value }));
        setErrors(current => ({ ...current, [field]: "" }));
    }
    function setMoveInField(field: string, value: string) {
        setValues(current => ({ ...current, [field]: value,
            ...(field === "contractId" || field === "applicantContact" ? { applicantId: undefined } : {}),
            ...(field === "contractId" ? { plannedMoveInDate: undefined } : {}) }));
        setErrors(current => ({ ...current, [field]: "",
            ...(field === "applicantId" ? { applicantContact: "" } : {}) }));
    }
    function chooseContractTemplate(id: string) {
        const next = templates.find(item => item.id === id);
        const takeTemplate = next && (!contractTerms.trim() || contractTerms === appliedTemplate?.content);
        setValues(current => ({ ...current, templateId: next ? id : "", content: takeTemplate ? next.content : contractTerms }));
        if (!next || takeTemplate) setAppliedTemplateId(next ? id : "");
        setErrors(current => ({ ...current, templateId: "", content: "" }));
    }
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
        if (newListing && !listingReady) return;
        if (
            attempt.current.uncertain &&
            !retrySamePayload
        ) {
            setError(
                new ApiError(
                    "Chưa rõ kết quả lần gửi trước. Hãy quay lại và tải lại dữ liệu trước khi thao tác tiếp.",
                ),
            );
            return;
        }
        let form = formValues;
        if (paperContract && Array.isArray(values.serviceTerms)) {
            form = { ...values, serviceTerms: values.serviceTerms.filter(row => isRecord(row) && row.included === true) };
        }
        if (newContract) {
            form = { ...values, viewingId, rentAmount: contractRent, templateId: activeTemplateId || undefined, content: contractTerms };
        }
        if (editingContract) form = { ...values, rentAmount: contractRent };
        if (invitingRoommate) {
            if (!emailInvite && !selectedRecipient) return;
            form = { ...values, applicantContact: emailInvite ? contact : undefined, applicantId: selectedRecipient?.id,
                contractId: inviteContract?.id, plannedMoveInDate: moveInDate, representativeConsent: true };
        }
        if (directViewing && !viewingContext) {
            if (!directViewingReady) {
                setErrors({ conversationId: "Chọn một hội thoại về phòng giữa bạn và người thuê." });
                return;
            }
            form = { ...values, roomId: conversation?.roomId, tenantId: viewingTenant?.userId };
        }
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
        if (houseForm && (areaPending || !values.provinceCode)) next.provinceCode = areaSelectionError;
        if (newContract) {
            if (form.startDate && form.startDate === form.endDate) next.endDate = "Ngày kết thúc phải sau ngày bắt đầu.";
            if (needsTemplate || (values.templateId && !template))
                next.templateId = "Hãy dùng nội dung mẫu đã chọn hoặc chọn Tự soạn để giữ điều khoản hiện tại.";
        }
        if (invitingRoommate) {
            if (validDate(moveInDate) && (moveInDate < moveInMin || moveInDate > String(inviteContract?.endDate)))
                next.plannedMoveInDate = "Chọn ngày dự kiến vào ở trong thời hạn hợp đồng và từ hôm nay trở đi.";
        }
        if (passwordField && (values.confirmPassword !== values[passwordField] || !values.confirmPassword))
            next.confirmPassword = "Mật khẩu xác nhận chưa khớp.";
        if (["API-014", "API-017", "API-039"].includes(e.id) && values.decision === "APPROVE" && values.evidenceChecked !== true)
            next.evidenceChecked = "Xác nhận đã đối chiếu minh chứng trước khi duyệt.";
        setErrors(next);
        setError(undefined);
        if (Object.keys(next).length) return;
        if (needsConfirmation(e)) setConfirm(checked.body);
        else void submit(checked.body);
    }
    async function submit(body: RecordValue) {
        if (attempt.current.busy) return;
        if ((newContract && body.viewingId !== viewingId) ||
            ((newContract || editingContract) && body.rentAmount !== contractRent)) {
            setConfirm(undefined);
            setError(new ApiError("Thông tin lịch xem hoặc giá phòng vừa thay đổi. Vui lòng kiểm tra lại hợp đồng."));
            return;
        }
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
                await downloadResidents(client, String(body.houseId));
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
            const result = invitingRoommate && body.applicantContact
                ? await client.request(endpoint(188), {
                    params: { contractId: String(body.contractId) }, idempotencyKey: key,
                    body: { email: body.applicantContact, plannedMoveInDate: body.plannedMoveInDate,
                        message: body.message, representativeConsent: true },
                }) : await client.request(e, {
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
            notify(invitingRoommate && body.applicantContact ? "Đã xếp hàng gửi thư. Mở lại mục mời ở ghép để xem trạng thái."
                : invitingRoommate ? "Đã gửi lời mời vào ở." : "Thao tác đã được máy chủ xác nhận.");
            if (e.id === "API-024" && isRecord(result.data) && typeof result.data.selector === "string") {
                navigation.replace("Operation", { endpointId: 25, initial: { selector: result.data.selector },
                    lockedFields: ["selector"], title: "Nhập mã khôi phục" });
            } else if (
                e.id === "API-025" &&
                isRecord(result.data) &&
                typeof result.data.resetGrant === "string"
            )
                navigation.replace("Operation", {
                    endpointId: 26,
                    initial: { resetGrant: result.data.resetGrant },
                    lockedFields: ["resetGrant"], title: "Đặt mật khẩu mới",
                });
            else if (e.id === "API-026") {
                notify("Đã đặt mật khẩu mới. Vui lòng đăng nhập.");
                navigation.replace("Auth", { mode: "login" });
            }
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
            if (invitingRoommate && err.status === 409) search.refresh();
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
            <FormScrollView style={{ width: "100%", minWidth: 0 }} contentContainerStyle={ui.body}>
                <Heading title={route.params.title ?? e.title} />
                <EmptyState
                    icon="clock"
                    title="Chưa đủ điều kiện thực hiện"
                    description={
                        blocked ??
                        "Cần đọc phiên bản dữ liệu mới nhất từ máy chủ trước khi cập nhật. Nếu máy chủ chưa trả ETag, tính năng này cần được backend hoàn thiện."
                    }
                />
            </FormScrollView>
        );
    return (
        <FormScrollView
            style={{ width: "100%", minWidth: 0 }}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={ui.body}
        >
            {!schedulingViewing && <Heading
                title={route.params.title ?? (invitingRoommate ? inviteRoommateTitle : actionTitle(e))}
                description={
                    needsConfirmation(e)
                        ? "Kiểm tra nội dung trước khi gửi xác nhận."
                        : undefined
                }
            />}
            {viewingContext && (
                <View style={ui.card}>
                    <Text style={ui.muted}>{postId ? "Phòng xem" : "Phòng đã trao đổi"}</Text>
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
            {newContract && (
                <>
                    {viewingList.error ? <ErrorState error={viewingList.error} retry={viewingList.refresh} />
                        : !viewingList.result ? <Loading />
                        : !eligibleViewings.length ? <EmptyState icon="calendar" title="Chưa có lịch đủ điều kiện"
                            description="Người thuê cần đồng ý thuê sau buổi xem phòng để lập hợp đồng." />
                        : <View style={ui.card}>
                            {templateList.error && <ErrorState error={templateList.error} retry={templateList.refresh} />}
                            {roomDetail.error && <ErrorState error={roomDetail.error} retry={roomDetail.refresh} />}
                            <NewContractFields viewings={eligibleViewings} templates={templates} viewingId={viewingId}
                                template={template} terms={contractTerms} rent={contractRent}
                                appliedTemplateId={appliedTemplateId ?? defaultTemplateId}
                                roomCode={typeof contractRoom?.code === "string" ? contractRoom.code : undefined}
                                values={values} errors={errors} disabled={busy || attempt.current.uncertain || waitingForTemplates}
                                needsTemplate={needsTemplate} onTemplate={chooseContractTemplate} onChange={setFormField}
                                onApplyTemplate={() => {
                                    if (typeof template?.content !== "string") return;
                                    setFormField("content", template.content);
                                    setErrors(current => ({ ...current, templateId: "" }));
                                    setAppliedTemplateId(activeTemplateId);
                                }} />
                        </View>}
                    {Boolean(roomId && !contractRoom && !roomDetail.error) && <Loading />}
                    {!impact.loading && isRecord(impact.result?.data) && <ServiceTerms terms={impact.result.data.serviceTerms} />}
                    {!impact.loading && isRecord(impact.result?.data) && (
                        <Text style={ui.muted}>
                            {String(impact.result.data.futureViewingsCount ?? 0)} lịch sắp tới · {String(impact.result.data.pendingProposalsCount ?? 0)} đề nghị đang chờ
                        </Text>
                    )}
                </>
            )}
            {invitingRoommate && (
                inviteContractList.error ? <ErrorState error={inviteContractList.error} retry={inviteContractList.refresh} />
                    : !inviteContractList.result ? <Loading />
                    : !inviteContract ? <EmptyState icon="users" title="Chưa thể mời người vào phòng"
                        description="Cần là người đại diện của hợp đồng đang hiệu lực để gửi lời mời." />
                    : <>
                        <RoommateMoveInFields contract={inviteContract} contracts={inviteContracts}
                            fixedContract={Boolean(route.params.lockedFields?.includes("contractId")) || inviteContracts.length === 1}
                            roomCode={inviteRoomName ?? (typeof contractRoom?.code === "string" ? `Phòng ${contractRoom.code}` : undefined)}
                            search={search} values={values} minDate={moveInMin} moveInDate={moveInDate}
                            errors={errors} disabled={busy || attempt.current.uncertain} onChange={setMoveInField} />
                    </>
            )}
            {!acceptingViewing && !newContract && !invitingRoommate && <View style={ui.card}>
                {editingContract && (draftContract.error ? <ErrorState error={draftContract.error} retry={draftContract.refresh} />
                    : roomDetail.error ? <ErrorState error={roomDetail.error} retry={roomDetail.refresh} />
                    : contractRent === undefined ? <Loading />
                    : <Text style={ui.text}>Tiền phòng / tháng · {money(contractRent)}</Text>)}
                {newListing && (listingCatalog.error ? <ErrorState error={listingCatalog.error} retry={listingCatalog.refresh} />
                    : !listingCatalog.result ? <Loading />
                    : <ListingRoomPicker houses={houses} house={listing.house} room={listing.room}
                        disabled={busy || attempt.current.uncertain}
                        onSelect={(houseId, roomId) => { setListingHouseId(houseId); setFormField("roomId", roomId); }} />)}
                {e.inputFields.length ? (
                    <Fields
                        schema={schema}
                        fields={formFields.filter(
                            (f) =>
                                !route.params.lockedFields?.includes(f.name) &&
                                !(editingContract && f.name === "rentAmount") &&
                                !(newListing && f.name === "roomId") &&
                                !(paperContract && f.name === "serviceTerms") &&
                                !(houseForm && ["provinceCode", "localityCode", "areaLabel"].includes(f.name)) &&
                                !(schedulingViewing && ["startsAt", "durationMinutes", "notes"].includes(f.name)) &&
                                !(directViewing && ["roomId", "tenantId"].includes(f.name)) &&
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
                        values={formValues}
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
                {paperContract && typeof values.roomId === "string" && !!values.roomId && (
                    <PaperServiceFields key={values.roomId} roomId={values.roomId}
                        values={values.serviceTerms} errors={errors}
                        disabled={busy || attempt.current.uncertain}
                        onChange={serviceTerms => setValues(current => ({ ...current, serviceTerms }))} />
                )}
                {houseForm && <AreaPicker label="Khu vực nhà trọ" value={values} mode="hierarchical" required disabled={busy || attempt.current.uncertain}
                    error={errors.provinceCode} onPendingChange={setAreaPending} onChange={area => {
                        setValues(current => ({ ...current, ...area, localityCode: area.localityCode || null }));
                        setErrors(current => ({ ...current, provinceCode: "" }));
                    }} />}
                {schedulingViewing && <ViewingScheduleFields values={values} errors={errors}
                    disabled={busy || attempt.current.uncertain} onChange={(field, value) => {
                        setValues(current => ({ ...current, [field]: value }));
                        setErrors(current => ({ ...current, [field]: "" }));
                    }} />}
            </View>}
            {directViewingReady && typeof viewingTenant?.fullName === "string" && (
                <Text style={ui.muted}>Người thuê {viewingTenant.fullName}</Text>
            )}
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
                        : e.id === "API-116" ? "Tải tệp CSV"
                        : acceptingViewing ? "Xác nhận lịch hẹn"
                        : invitingRoommate ? emailInvite ? emailInvitationTitle : "Đồng ý và gửi lời mời"
                        : newContract ? "Gửi hợp đồng xác nhận"
                        : schedulingViewing ? directViewing ? "Tạo lịch hẹn" : "Gửi đề nghị" : submitTitle(e)
                }
                loading={busy}
                disabled={
                    (attempt.current.uncertain &&
                        !retrySamePayload) ||
                    (newInvoice && !invoiceReady) ||
                    (newListing && !listingReady) ||
                    (paperContract && !!values.roomId && !Array.isArray(values.serviceTerms)) ||
                    (newContract && (!viewingId || contractRent === undefined || Boolean(viewingList.error) || waitingForTemplates)) ||
                    (editingContract && (!draftRoomId || contractRent === undefined || Boolean(draftContract.error))) ||
                    (invitingRoommate && (!inviteContract || Boolean(inviteContractList.error) || (!selectedRecipient && !emailInvite)))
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
        </FormScrollView>
    );
}

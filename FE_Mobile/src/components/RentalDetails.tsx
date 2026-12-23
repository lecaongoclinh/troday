import React, { useState } from "react";
import { Pressable, Text, View } from "react-native";
import type { RecordValue } from "../api/types";
import { isRecord } from "../api/types";
import { colors, fonts, ui } from "../theme";
import { money, dateTime } from "../utils/format";
import { displayFieldValue } from "../features/forms/labels";
import {
  contractLocation,
  dateLabel,
  personName,
  record,
  roomName,
  text,
  timeLabel,
} from "../features/presentation";
import { isDisplayField } from "../features/interaction";
import { RecordDetails } from "./DataView";
import { PersonAvatar, StatusTag } from "./ResourceCards";
import { Icon } from "./common";

function MemberSummary({ member }: { member: RecordValue }) {
  const [expanded, setExpanded] = useState(false);
  const name = personName(member) ?? "Thành viên hợp đồng";
  const remaining = Object.fromEntries(
    Object.entries(member).filter(
      ([key]) => !["fullName", "name", "status"].includes(key),
    ),
  );
  return (
    <View style={{ gap: 8 }}>
      <View style={ui.row}>
        <PersonAvatar name={personName(member)} />
        <View style={{ flex: 1, gap: 3 }}>
          <Text style={[ui.text, { fontFamily: fonts.semibold }]}>{name}</Text>
          <Text style={ui.muted}>
            {member.representative || member.isRepresentative
              ? "Đại diện · "
              : ""}
            {displayFieldValue("status", member.status)}
          </Text>
          {member.moveInDate ? (
            <Text style={[ui.muted, { fontSize: 11 }]}>
              Vào ở từ {dateLabel(member.moveInDate)}
            </Text>
          ) : member.plannedMoveInDate ? (
            <Text style={[ui.muted, { fontSize: 11 }]}>
              Dự kiến vào ở {dateLabel(member.plannedMoveInDate)}
            </Text>
          ) : null}
        </View>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${expanded ? "Thu gọn" : "Xem"} thông tin ${name}`}
        accessibilityState={{ expanded }}
        onPress={() => setExpanded((value) => !value)}
        style={[ui.between, { minHeight: 40 }]}
      >
        <Text style={[ui.muted, { fontSize: 11 }]}>
          {expanded ? "Thu gọn thông tin" : "Thông tin thành viên"}
        </Text>
        <Icon
          name={expanded ? "chevron-up" : "chevron-down"}
          size={15}
          color={colors.muted}
        />
      </Pressable>
      {expanded && <RecordDetails data={remaining} />}
    </View>
  );
}

function InfoRow({ title, value }: { title: string; value: unknown }) {
  if (value == null || value === "") return null;
  return (
    <View
      style={{
        flexDirection: "row",
        gap: 16,
        paddingVertical: 7,
        alignItems: "flex-start",
      }}
    >
      <Text style={[ui.muted, { flex: 1 }]}>{title}</Text>
      <Text
        selectable
        style={[
          ui.text,
          {
            flex: 1.3,
            textAlign: "right",
            fontFamily: fonts.medium,
            fontSize: 13,
          },
        ]}
      >
        {String(value)}
      </Text>
    </View>
  );
}
export function ServiceTerms({ terms }: { terms: unknown }) {
  if (!Array.isArray(terms)) {
    return <Text style={ui.muted}>Cần đối chiếu bảng giá dịch vụ với hợp đồng đã ký.</Text>;
  }
  if (!terms.length) return <Text style={ui.muted}>Hợp đồng không thu phí dịch vụ.</Text>;
  return (
    <View>
      <Text style={[ui.text, { fontFamily: fonts.semibold }]}>Giá dịch vụ theo hợp đồng</Text>
      {terms.filter(isRecord).map(service => (
        <InfoRow
          key={String(service.roomServiceId)}
          title={String(service.name)}
          value={`${money(service.unitPrice)} / ${service.unit} · ${displayFieldValue("calculationMethod", service.calculationMethod)}`}
        />
      ))}
    </View>
  );
}

export function RentalDetails({
  data,
  kind,
  actions,
}: {
  data: RecordValue;
  kind: "contract" | "viewing";
  actions?: React.ReactNode;
}) {
  const number = text(data.contractNumber, data.number);
  const location = kind === "contract" ? contractLocation(data) : undefined;
  const room = location?.title || roomName(data);
  const specialKeys = new Set([
    "room",
    "house",
    "members",
    "contractNumber",
    ...(location ? ["roomCode", "houseName", "houseAddress", "address"] : []),
    "number",
    "status",
    "source",
    "activatedAt",
    "startDate",
    "endDate",
    "rentAmount",
    "depositAmount",
    "serviceTerms",
    "priceFrom",
    "priceRevisionId",
    "startsAt",
    "endsAt",
    "rentalDecision",
    "attendanceConfirmedAt",
    "cancelledAt",
    "cancellationReason",
    "notes",
  ]);
  const extra = Object.fromEntries(
    Object.entries(data).filter(
      ([key, value]) => !specialKeys.has(key) && isDisplayField(key, value),
    ),
  );
  const members = Array.isArray(data.members)
    ? data.members.filter(isRecord)
    : [];
  return (
    <View style={{ gap: 16 }}>
      <View style={[ui.card, { gap: 14 }]}>
        <View style={[ui.between, { flexWrap: "wrap" }]}>
          <Text style={ui.muted}>
            {kind === "contract" ? "Hợp đồng thuê phòng" : "Lịch xem phòng"}
          </Text>
          <StatusTag status={data.status} />
        </View>
        <View style={{ gap: 4 }}>
          <Text
            accessibilityRole="header"
            style={[ui.section, { fontSize: 21, lineHeight: 29 }]}
          >
            {room ??
              number ??
              (kind === "contract"
                ? "Thông tin thuê phòng"
                : timeLabel(data.startsAt))}
          </Text>
          {location?.address && <Text style={ui.muted}>{location.address}</Text>}
          {((room && number) || (!location && text(record(data.house).address))) && (
            <Text style={ui.muted}>
              {room && number ? number : String(record(data.house).address)}
            </Text>
          )}
        </View>
        {kind === "contract" ? (
          <>
            {data.rentAmount != null && (
              <View
                style={{
                  flexDirection: "row",
                  flexWrap: "wrap",
                  alignItems: "baseline",
                  gap: 6,
                }}
              >
                <Text
                  style={{
                    fontFamily: fonts.bold,
                    fontSize: 27,
                    lineHeight: 36,
                    color: colors.teal,
                    letterSpacing: -0.7,
                  }}
                >
                  {money(data.rentAmount)}
                </Text>
                <Text style={ui.muted}>/ tháng</Text>
              </View>
            )}
            <View style={ui.divider} />
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 16 }}>
              <View style={{ flex: 1, minWidth: 110, gap: 4 }}>
                <Text style={ui.muted}>Ngày bắt đầu</Text>
                <Text style={[ui.text, { fontFamily: fonts.medium }]}>
                  {dateLabel(data.startDate)}
                </Text>
              </View>
              <View style={{ flex: 1, minWidth: 110, gap: 4 }}>
                <Text style={ui.muted}>Ngày kết thúc</Text>
                <Text style={[ui.text, { fontFamily: fonts.medium }]}>
                  {dateLabel(data.endDate)}
                </Text>
              </View>
            </View>
            <InfoRow
              title="Tiền đặt cọc"
              value={
                data.depositAmount != null
                  ? money(data.depositAmount)
                  : undefined
              }
            />
            {data.priceFrom ? <InfoRow title="Giá áp dụng từ" value={dateLabel(data.priceFrom)} /> : null}
            {data.status === "PENDING_CONFIRMATION" && !Array.isArray(data.serviceTerms)
              ? <Text style={ui.muted}>Bản này còn thiếu giá dịch vụ. Đại diện người thuê cần yêu cầu chỉnh sửa để chủ trọ gửi lại bảng giá.</Text>
              : <ServiceTerms terms={data.serviceTerms} />}
            <InfoRow
              title="Nguồn tạo"
              value={
                data.source
                  ? displayFieldValue("source", data.source)
                  : undefined
              }
            />
            <InfoRow
              title="Ngày kích hoạt"
              value={data.activatedAt ? dateTime(data.activatedAt) : undefined}
            />
          </>
        ) : (
          <>
            <Text
              style={[
                ui.text,
                { color: colors.teal, fontFamily: fonts.semibold },
              ]}
            >
              {dateLabel(data.startsAt)}
            </Text>
            <View style={ui.divider} />
            <InfoRow
              title="Bắt đầu"
              value={data.startsAt ? dateTime(data.startsAt) : undefined}
            />
            <InfoRow
              title="Kết thúc"
              value={data.endsAt ? dateTime(data.endsAt) : undefined}
            />
            <InfoRow
              title="Quyết định thuê"
              value={
                data.rentalDecision
                  ? displayFieldValue("rentalDecision", data.rentalDecision)
                  : undefined
              }
            />
            {actions}
            <InfoRow
              title="Thời gian xác nhận đã xem phòng"
              value={
                data.attendanceConfirmedAt
                  ? dateTime(data.attendanceConfirmedAt)
                  : undefined
              }
            />
            <InfoRow
              title="Thời gian hủy"
              value={data.cancelledAt ? dateTime(data.cancelledAt) : undefined}
            />
            {data.cancellationReason ? (
              <View style={{ gap: 4 }}>
                <Text style={ui.muted}>Lý do hủy</Text>
                <Text style={ui.text}>{String(data.cancellationReason)}</Text>
              </View>
            ) : null}
          </>
        )}
      </View>
      {members.length > 0 && (
        <View style={ui.card}>
          <View style={ui.between}>
            <Text style={ui.section}>Người ở</Text>
            <Text style={ui.muted}>{members.length} người</Text>
          </View>
          {members.map((member, index) => (
            <View key={String(member.id ?? index)} style={{ gap: 10 }}>
              {index > 0 && <View style={ui.divider} />}
              <MemberSummary member={member} />
            </View>
          ))}
        </View>
      )}
      {data.notes ? (
        <View style={ui.card}>
          <Text style={ui.section}>Ghi chú</Text>
          <Text style={ui.text}>{String(data.notes)}</Text>
        </View>
      ) : null}
      {Object.keys(extra).length > 0 && (
        <View style={ui.card}>
          <Text style={ui.section}>Thông tin bổ sung</Text>
          <RecordDetails data={extra} />
        </View>
      )}
    </View>
  );
}

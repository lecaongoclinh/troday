export function formatRoomArea(value: unknown) {
    const area = String(value ?? "").trim();
    if (!area) return "";
    return area.replace(/(\.\d*?)0+$/, "$1").replace(/\.$/, "").replace(".", ",") + " m²";
}

// Older imported posts contain a source footer inside the editable description.
// Remove only the attribution and the generated summary already shown in the card.
export function postDescription(content: unknown, hasRoomSummary: boolean, amenities: string[]) {
    if (typeof content !== "string") return "";
    const text = content
        .replace(/Thông tin lấy từ tin công khai\s*[;.]\s*cần kiểm tra lại với nguồn\.?/gi, "")
        .replace(/(?:^|\s)(?:nguồn(?: tin)?|source)\s*[:：]\s*(?:https?:\/\/|www\.)\S+/gi, "")
        .trim();
    if (!hasRoomSummary) return text;

    const remaining = text.replace(
        /^Phòng cho thuê tại [^\r\n]+?\. Diện tích [\d.,]+ m²;\s*giá tham khảo [\d.,]+ đồng\/tháng\.\s*/i,
        "",
    );
    if (remaining === text) return text;
    const listed = remaining.match(/^Tiện ích ghi trong tin:\s*([^.\n]+)\.\s*/i);
    if (listed && listed[1].split(",").every(item => amenities.includes(item.trim()))) {
        return remaining.slice(listed[0].length).trim();
    }
    return remaining.trim();
}

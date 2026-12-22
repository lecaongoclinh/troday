import { Platform } from "react-native";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import type { ApiClient } from "../../api/client";
import { endpoint } from "../../api/catalog";

export async function downloadResidents(client: ApiClient, houseId: string) {
    const result = await client.request(endpoint(116), { response: "csv", query: { houseId } });
    if (typeof result.data !== "string") throw new Error("Tệp danh sách người ở không hợp lệ.");
    const content = "\uFEFF" + result.data.replace(/^\uFEFF/, "");
    const filename = `troday-nguoi-o-nha-${houseId}.csv`;
    if (Platform.OS === "web") {
        const blob = new Blob([content], { type: "text/csv;charset=utf-8" }),
            url = URL.createObjectURL(blob);
        const anchor = document.createElement("a");
        anchor.href = url;
        anchor.download = filename;
        anchor.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    } else {
        const target = new File(Paths.cache, filename);
        target.create({ overwrite: true });
        target.write(content);
        if (await Sharing.isAvailableAsync())
            await Sharing.shareAsync(target.uri, {
                mimeType: "text/csv",
                UTI: "public.comma-separated-values-text",
            });
        else throw new Error("Thiết bị chưa hỗ trợ chia sẻ tệp.");
    }
}

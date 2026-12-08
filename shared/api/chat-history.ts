type HistoryPage<Message> = {
    items: Message[];
    cursor: string | null;
};

export async function fillMessageGap<Message extends { id?: unknown }>(
    latest: HistoryPage<Message>,
    anchor: string | undefined,
    fetchOlder: (cursor: string) => Promise<HistoryPage<Message>>,
): Promise<Message[]> {
    const items = [...latest.items];
    if (!anchor) return items;

    let page = latest;
    while (page.cursor && !page.items.some(message => String(message.id) === anchor)) {
        const next = await fetchOlder(page.cursor);
        if (next.cursor === page.cursor) throw new Error("Không thể tiếp tục đồng bộ tin nhắn.");
        items.push(...next.items);
        page = next;
    }
    return items;
}

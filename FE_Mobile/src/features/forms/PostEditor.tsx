"use dom";

import { useEffect, useRef } from "react";
import type { DOMProps } from "expo/dom";
import { mountPostEditor } from "../../../../shared/editor/post-editor.ts";

export default function PostEditor({ value, disabled, onChange, contract = false }: {
    contract?: boolean;
    value: string;
    disabled: boolean;
    onChange: (content: string) => Promise<void>;
    dom?: DOMProps;
}) {
    const host = useRef<HTMLDivElement>(null);
    const editor = useRef<ReturnType<typeof mountPostEditor> | null>(null);
    const change = useRef(onChange);
    change.current = onChange;
    useEffect(() => {
        editor.current = mountPostEditor(host.current!, value, content => { void change.current(content); },
            contract ? { label: "Điều khoản", placeholder: "Nhập các điều khoản hợp đồng…" } : undefined);
        return () => editor.current?.destroy();
    }, []);
    useEffect(() => editor.current?.enable(!disabled), [disabled]);
    return <div ref={host} className="post-editor" style={{ fontFamily: "system-ui, sans-serif" }} />;
}

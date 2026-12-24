import { postRuns, postText, type PostRun } from "../api/post-content.ts";

interface Editor {
    root: HTMLElement;
    setContents(runs: PostRun[]): void;
    getContents(): { ops: PostRun[] };
    getText(): string;
    getSemanticHTML(): string;
    enable(value: boolean): void;
    focus(): void;
    on(event: "text-change", fn: () => void): void;
    off(event: "text-change", fn: () => void): void;
}
type QuillConstructor = new (element: HTMLElement, options: object) => Editor;

const cdn = "https://cdn.jsdelivr.net/npm/quill@2.0.3/dist/";
let loading: Promise<QuillConstructor> | undefined;

function loadQuill() {
    if (loading) return loading;
    const css = document.createElement("link");
    css.rel = "stylesheet";
    css.href = cdn + "quill.snow.css";
    css.integrity = "sha384-ecIckRi4QlKYya/FQUbBUjS4qp65jF/J87Guw5uzTbO1C1Jfa/6kYmd6dXUF6D7i";
    const script = document.createElement("script");
    script.src = cdn + "quill.js";
    script.integrity = "sha384-utBUCeG4SYaCm4m7GQZYr8Hy8Fpy3V4KGjBZaf4WTKOcwhCYpt/0PfeEe3HNlwx8";
    loading = Promise.all([css, script].map(element => new Promise<void>((resolve, reject) => {
        const timeout = setTimeout(reject, 12000);
        element.crossOrigin = "anonymous";
        element.referrerPolicy = "no-referrer";
        element.onload = () => { clearTimeout(timeout); resolve(); };
        element.onerror = () => { clearTimeout(timeout); reject(); };
        document.head.append(element);
    }))).then(() => {
        const { Quill } = window as Window & { Quill?: QuillConstructor };
        if (!Quill) throw new Error("Quill unavailable");
        return Quill;
    }).catch(error => {
        loading = undefined;
        css.remove();
        script.remove();
        throw error;
    });
    return loading;
}

const labels = ["In đậm", "In nghiêng", "Gạch chân", "Gạch ngang", "Danh sách đánh số", "Danh sách gạch đầu dòng", "Xóa định dạng"];

export function mountPostEditor(host: HTMLElement, initial: string, onChange: (value: string) => void,
    options: { label?: string; placeholder?: string; load?: () => Promise<QuillConstructor> } = {}) {
    const { label = "Mô tả thêm", placeholder = "Ví dụ: Gần trạm xe buýt, giờ giấc tự do. Vui lòng hẹn trước khi đến xem. Giá thuê, tiền cọc và dịch vụ đã có mục riêng.", load = loadQuill } = options;
    let active = true;
    let disabled = false;
    let editor: Editor | undefined;
    let value = initial;
    const fallback = document.createElement("textarea");
    fallback.setAttribute("aria-label", label);
    fallback.placeholder = placeholder;
    fallback.value = postText(initial);
    fallback.oninput = () => { value = fallback.value; onChange(value); };
    const note = document.createElement("small");
    note.setAttribute("role", "status");
    note.textContent = "Đang tải thanh định dạng…";
    const style = document.createElement("style");
    style.textContent = `
      .post-editor { width:100%; min-width:0; color:#1c3835; font-size:14px; line-height:1.6; }
      .post-editor textarea { box-sizing:border-box; width:100%; min-height:150px; padding:12px; border:1px solid #dfe7dd; border-radius:10px; font:inherit; resize:vertical }
      .post-editor small { display:block; font-size:12px; color:#596f65 }
      .post-editor .ql-toolbar.ql-snow { background:#f5f8f6; border:1px solid #d5e2da; border-radius:10px 10px 0 0; padding:6px; display:flex; flex-wrap:wrap; gap:5px }
      .post-editor .ql-toolbar.ql-snow .ql-formats { margin:0; display:flex; gap:2px }
      .post-editor .ql-toolbar.ql-snow button { width:30px; height:30px; padding:5px; border-radius:5px; min-height:0 }
      .post-editor .ql-toolbar button.ql-active { background:#dcece3 }
      .post-editor .ql-toolbar.ql-snow button.ql-active .ql-stroke, .post-editor .ql-toolbar.ql-snow button:hover .ql-stroke { stroke:#145c50 }
      .post-editor .ql-container.ql-snow { border:1px solid #d5e2da; border-radius:0 0 10px 10px; font-family:inherit; font-size:14px; font-weight:400; height:auto }
      .post-editor .ql-editor { padding:12px; min-height:144px; max-height:280px; overflow-y:auto; line-height:1.65; overflow-wrap:anywhere }
      .post-editor .ql-editor p { color:inherit; font-size:inherit; line-height:inherit; margin:0 }
      .post-editor .ql-editor.ql-blank::before { font-style:normal; color:#77887e; left:12px }
      .post-editor .ql-container:focus-within { border-color:#58927f; box-shadow:0 0 0 2px #145c5012 }
    `;
    host.replaceChildren(style, fallback, note);
    function changed() {
        if (!editor) return;
        const text = editor.getText().slice(0, -1);
        const formatted = editor.getContents().ops.some(op => op.attributes && Object.keys(op.attributes).length);
        value = !text.trim() ? "" : formatted ? editor.getSemanticHTML().replaceAll("&nbsp;", " ") : text;
        onChange(value);
    }
    function enable(enabled: boolean) {
        disabled = !enabled;
        fallback.disabled = disabled;
        editor?.enable(enabled);
        host.querySelectorAll("button").forEach(button => { button.disabled = disabled; });
    }
    load().then(Quill => {
        if (!active) return;
        const focused = document.activeElement === fallback;
        const container = document.createElement("div");
        host.replaceChildren(style, container);
        editor = new Quill(container, {
            theme: "snow", placeholder, formats: ["bold", "italic", "underline", "strike", "list"],
            modules: { toolbar: [["bold", "italic", "underline", "strike"], [{ list: "ordered" }, { list: "bullet" }], ["clean"]] },
        });
        editor.root.setAttribute("role", "textbox");
        editor.root.setAttribute("aria-label", label);
        editor.root.setAttribute("aria-multiline", "true");
        editor.root.setAttribute("aria-required", "true");
        host.querySelectorAll(".ql-toolbar button").forEach((button, index) => {
            const label = labels[index];
            button.setAttribute("aria-label", label);
            button.setAttribute("title", label);
        });
        editor.setContents(postRuns(value));
        editor.on("text-change", changed);
        enable(!disabled);
        if (focused) editor.focus();
    }).catch(() => {
        if (!active) return;
        note.textContent = "Không tải được thanh định dạng. Bạn vẫn có thể nhập văn bản thường.";
        host.replaceChildren(style, fallback, note);
    });
    return {
        enable,
        destroy() {
            active = false;
            editor?.off("text-change", changed);
            host.replaceChildren();
        },
    };
}

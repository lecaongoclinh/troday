// Only these Quill formats are supported. Reconstruct text runs instead of
// inserting HTML received from the API into the page or the editor.
const formats = { strong: "bold", em: "italic", u: "underline", s: "strike" } as const;
type Marks = Partial<Record<typeof formats[keyof typeof formats], boolean>>;
type List = "ordered" | "bullet";
export type PostRun = { insert: string; attributes?: Marks & { list?: List } };

const entities: Record<string, string> = {
    amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'", nbsp: " ",
};

export function postRuns(content: string): PostRun[] {
    const plain = [{ insert: content }];
    if (!/^(?:<p>|<ol>|<ul>)/.test(content) || !/<\/(?:p|ol|ul)>$/.test(content)) return plain;
    const runs: PostRun[] = [];
    const marks: Marks = {};
    let list: List | undefined;
    for (const token of content.split(/(<[^<>]*>)/)) {
        if (!token) continue;
        if (token[0] !== "<") {
            runs.push({ insert: token.replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (_, key) => entities[key]), attributes: { ...marks } });
        } else if (token === "<ol>" || token === "<ul>") {
            list = token === "<ol>" ? "ordered" : "bullet";
        } else if (token === "</ol>" || token === "</ul>") {
            list = undefined;
        } else if (token === "</p>" || token === "</li>") {
            runs.push({ insert: "\n", attributes: list ? { list } : undefined });
        } else if (/^<\/?(?:strong|em|u|s)>$/.test(token)) {
            const key = formats[token.replace(/[<>/]/g, "") as keyof typeof formats];
            if (token[1] === "/") delete marks[key];
            else marks[key] = true;
        } else if (!["<p>", "<li>", "<br>"].includes(token)) {
            return plain;
        }
    }
    return runs;
}

export function postLines(content: string) {
    const lines: { prefix: string; runs: PostRun[] }[] = [];
    let current: PostRun[] = [];
    let number = 0;
    for (const run of postRuns(content)) {
        if (run.insert !== "\n") {
            current.push(run);
            continue;
        }
        const list = run.attributes?.list;
        number = list === "ordered" ? number + 1 : 0;
        lines.push({ prefix: number ? `${number}. ` : list ? "• " : "", runs: current });
        current = [];
    }
    if (current.length) lines.push({ prefix: "", runs: current });
    return lines;
}

export function postText(content: string) {
    return postLines(content).map(line => line.prefix + line.runs.map(run => run.insert).join("")).join("\n");
}

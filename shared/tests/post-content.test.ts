import assert from "node:assert/strict";
import { test } from "node:test";
import { postLines, postRuns, postText } from "../api/post-content.ts";

test("plain descriptions keep newlines, comparisons and literal entities", () => {
    for (const value of ["Giá < 4 triệu\nCó bếp & ban công", "A &amp; B", "Còn phòng", ""]) {
        assert.equal(postText(value), value);
    }
});

test("formatted content reopens with nested styles and readable special characters", () => {
    const content = "<p><strong>Giá <em>3 triệu</em></strong></p><p><br></p><p><u>Điện</u> &amp; <s>nước</s></p>";
    assert.equal(postText(content), "Giá 3 triệu\n\nĐiện & nước");
    const lines = postLines(content);
    assert.deepEqual(lines[0].runs[1].attributes, { bold: true, italic: true });
    assert.deepEqual(lines[2].runs[0].attributes, { underline: true });
    assert.deepEqual(lines[2].runs[2].attributes, { strike: true });
});

test("lists preserve their type and restart after a paragraph", () => {
    const content = "<ul><li>Xe</li></ul><ol><li>A</li><li>B</li></ol><p>Khác</p><ol><li>C</li></ol>";
    assert.equal(postText(content), "• Xe\n1. A\n2. B\nKhác\n1. C");
    assert.equal(postRuns(content)[1].attributes?.list, "bullet");
});

test("unrecognized HTML and escaped tags only produce text", () => {
    const input = '<p><img src="photo"><script>alert(1)</script></p>';
    assert.deepEqual(postRuns(input), [{ insert: input }]);
    assert.equal(postText("<p>&lt;script&gt; &amp; &quot;A&quot;</p>"), '<script> & "A"');
});

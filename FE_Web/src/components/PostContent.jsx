import { useEffect, useRef, useState } from 'react';
import { mountPostEditor } from '../../../shared/editor/post-editor.ts';
import { postLines } from '../../../shared/api/post-content.ts';

export function PostEditor({ initial = '', disabled, clearError }) {
  const host = useRef(null);
  const [content, setContent] = useState(initial);
  const editor = useRef(null);
  useEffect(() => {
    editor.current = mountPostEditor(host.current, initial, content => {
      setContent(content);
      clearError('');
    });
    return () => editor.current.destroy();
  }, []);
  useEffect(() => editor.current.enable(!disabled), [disabled]);
  return <div className="field full">
    <span>Nội dung</span>
    <input name="description" type="hidden" value={content} />
    <div className="post-editor" ref={host} />
  </div>;
}

export function PostContent({ content = '' }) {
  return <div className="detail-description post-description">
    {postLines(content).map((line, i) => <div key={i}>
      {line.prefix}
      {line.runs.map(({ insert, attributes = {} }, j) => {
        let text = insert;
        if (attributes.bold) text = <strong>{text}</strong>;
        if (attributes.italic) text = <em>{text}</em>;
        if (attributes.underline) text = <u>{text}</u>;
        if (attributes.strike) text = <s>{text}</s>;
        return <span key={j}>{text}</span>;
      })}
      {!line.runs.length && <br />}
    </div>)}
  </div>;
}

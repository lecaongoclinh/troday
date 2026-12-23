import { useEffect, useRef, useState } from 'react';
import { mountPostEditor } from '../../../shared/editor/post-editor.ts';
import { postLines } from '../../../shared/api/post-content.ts';

async function loadContractEditor() {
  const [module] = await Promise.all([import('quill'), import('quill/dist/quill.snow.css')]);
  return module.default;
}

export function PostEditor({ initial = '', disabled, clearError, name = 'description', label = 'Nội dung', onChange, contract = false }) {
  const host = useRef(null);
  const [content, setContent] = useState(initial);
  const editor = useRef(null);
  useEffect(() => {
    editor.current = mountPostEditor(host.current, initial, content => {
      setContent(content);
      clearError('');
      onChange?.(content);
    }, contract ? { label, placeholder: 'Nhập các điều khoản hợp đồng…', load: loadContractEditor } : { label });
    return () => editor.current.destroy();
  }, []);
  useEffect(() => editor.current.enable(!disabled), [disabled]);
  return <div className="field full">
    <span>{label}</span>
    <input name={name} type="hidden" value={content} />
    <div className={contract ? 'post-editor contract-editor' : 'post-editor'} ref={host} />
  </div>;
}

export function PostContent({ content = '', className = 'detail-description post-description' }) {
  return <div className={className}>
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

export function ContractTerms({ content }) {
  return <PostContent className="contract-terms" content={content || ''} />;
}

import { useEffect, useRef, useState } from 'react';
import { request, send } from '../data/api';
import { useApp } from '../context/AppContext';
import { Button, Empty, PageHeader } from './ui';

export default function GroupChats({ source, onBack }) {
  const { me, notify, reload } = useApp();
  const [groups, setGroups] = useState([]), [candidates, setCandidates] = useState([]);
  const [selected, setSelected] = useState(null), [detail, setDetail] = useState(null);
  const [title, setTitle] = useState('Nhóm trao đổi phòng'), [invitee, setInvitee] = useState('');
  const [text, setText] = useState(''), [error, setError] = useState(''), [busy, setBusy] = useState(false);
  const [creating, setCreating] = useState(Boolean(source));
  const generation = useRef(0), log = useRef(), pending = useRef(false), messageKey = useRef(), createKey = useRef(crypto.randomUUID());
  const group = groups.find(g => String(g.id) === selected);
  const refresh = async () => {
    const rows = await request('/chat-groups'); setGroups(rows); return rows;
  };
  useEffect(() => {
    let disposed=false, fetching=false;
    const controller=new AbortController();
    const load=async()=>{
      if(disposed || fetching || document.hidden) return;
      fetching=true;
      try {
        const rows=await request('/chat-groups',{signal:controller.signal});
        if(!disposed) setGroups(rows);
      } catch(e) { if(!disposed) setError(e.message); }
      finally { fetching=false; }
    };
    load();
    request('/chat-groups/candidates',{signal:controller.signal}).then(rows=>{if(!disposed)setCandidates(rows);}).catch(e=>{if(!disposed)setError(e.message);});
    const timer=setInterval(load,3000);
    window.addEventListener('troday:group-message',load);
    document.addEventListener('visibilitychange',load);
    return()=>{disposed=true;controller.abort();clearInterval(timer);window.removeEventListener('troday:group-message',load);document.removeEventListener('visibilitychange',load);};
  },[]);
  useEffect(()=>{
    const epoch=++generation.current;
    setDetail(null);setText('');messageKey.current=null;
    if(!selected || group?.status!=='ACTIVE') return;
    const controller=new AbortController();let fetching=false;
    const load=async()=>{
      if(controller.signal.aborted||fetching||document.hidden)return;
      fetching=true;
      try {
        const value=await request(`/chat-groups/${selected}`,{signal:controller.signal});
        if(epoch!==generation.current||controller.signal.aborted)return;
        setDetail(value);
      }catch(e){if(!controller.signal.aborted)setError(e.message);}finally{fetching=false;}
    };
    load();const timer=setInterval(load,3000);
    window.addEventListener('troday:group-message',load);document.addEventListener('visibilitychange',load);
    return()=>{controller.abort();clearInterval(timer);window.removeEventListener('troday:group-message',load);document.removeEventListener('visibilitychange',load);};
  },[selected,group?.status]);
  const last=detail?.messages?.at(-1)?.id;
  useEffect(()=>{
    if(!selected||!last||document.hidden)return;
    log.current?.scrollTo({top:log.current.scrollHeight});
    send(`/chat-groups/${selected}/read-state`,{lastReadMessageId:last},'PUT').then(()=>reload({background:true})).catch(()=>{});
  },[selected,last,reload]);
  async function action(fn) {
    if(pending.current)return;
    pending.current=true;setBusy(true);setError('');
    try { await fn();await refresh();await reload({background:true}); }
    catch(e){setError(e.message);}finally{pending.current=false;setBusy(false);}
  }
  async function create(e){
    e.preventDefault();
    await action(async()=>{
      const g=await send('/chat-groups',{sourceConversationId:source.id,inviteeId:invitee,title,clientKey:createKey.current});
      setSelected(String(g.id));setCreating(false);createKey.current=crypto.randomUUID();notify('Đã tạo nhóm và gửi lời mời. Lịch sử chat riêng được giữ riêng.');
    });
  }
  async function sendMessage(e){
    e.preventDefault();if(!text.trim()||!selected)return;
    if(messageKey.current?.text!==text)messageKey.current={text,key:crypto.randomUUID()};
    await action(async()=>{
      await send(`/chat-groups/${selected}/messages`,{content:text,clientKey:messageKey.current.key});
      setText('');messageKey.current=null;
      setDetail(await request(`/chat-groups/${selected}`));
    });
  }
  return <>
    <PageHeader title="Nhóm trao đổi phòng" description="Trao đổi chung, không chia sẻ lịch sử chat riêng."><Button onClick={onBack}>Chat riêng</Button></PageHeader>
    {error && <p role="alert" className="form-error">{error}</p>}
    {creating && source ? <form className="group-create" onSubmit={create}>
      <label>Tên nhóm<input required maxLength={150} value={title} onChange={e=>{setTitle(e.target.value);createKey.current=crypto.randomUUID();}} /></label>
      <label>Bạn ở ghép đã kết nối<select required value={invitee} onChange={e=>{setInvitee(e.target.value);createKey.current=crypto.randomUUID();}}><option value="">Chọn người mời</option>{candidates.map(c=><option key={c.id} value={c.id}>{c.fullName}</option>)}</select></label>
      {!candidates.length && <p>Bạn cần kết nối với một bạn ở ghép trước khi tạo nhóm.</p>}
      <p>Nhóm gồm bạn và chủ trọ. Người được mời chỉ tham gia sau khi đồng ý.</p>
      <Button type="submit" variant="primary" disabled={busy||!invitee}>Tạo nhóm và mời</Button><Button onClick={()=>setCreating(false)}>Hủy</Button>
    </form> : <div className="group-chat-shell">
      <aside className="chat-contacts">
        <div className="contact-list">{groups.map(g=><button type="button" disabled={busy} className={`contact ${selected===String(g.id)?'active':''}`} key={g.id} onClick={()=>setSelected(String(g.id))}>
          <span className="contact-copy"><strong>{g.title}</strong><small>{g.status==='PENDING'?'Lời mời tham gia':`${g.unreadCount} tin chưa đọc`}</small></span>
        </button>)}{!groups.length&&<Empty title="Chưa có nhóm">Mở chat với chủ trọ để tạo nhóm.</Empty>}</div>
      </aside>
      {group?.status==='PENDING'?<section className="padded"><h3>{group.title}</h3><p>Bạn được mời trao đổi cùng chủ trọ. Chat riêng trước đó không được chia sẻ.</p>
        <Button variant="primary" disabled={busy} onClick={()=>action(()=>send(`/chat-groups/${selected}/response`,{decision:'ACCEPT'}))}>Tham gia</Button>
        <Button disabled={busy} onClick={()=>action(async()=>{await send(`/chat-groups/${selected}/response`,{decision:'REJECT'});setSelected(null);})}>Từ chối</Button>
      </section>:group?.status==='ACTIVE'?<section className="chat-pane">
        <div className="chat-pane-head"><div className="chat-person-name"><strong>{group.title}</strong><small>{detail?.members.filter(m=>m.status==='ACTIVE').map(m=>m.fullName).join(', ')}</small></div>
          <Button disabled={busy} onClick={()=>{if(window.confirm('Rời nhóm? Bạn sẽ không còn truy cập tin nhắn của nhóm.'))action(async()=>{await send(`/chat-groups/${selected}/leave`,{});setSelected(null);setDetail(null);});}}>Rời nhóm</Button></div>
        <div className="chat-pane-body" ref={log} role="log" aria-label="Tin nhắn nhóm">{detail?.messages.map(m=><div className={`message-row ${String(m.senderId)===me?'mine':''}`} key={m.id}><div className="message-bubble"><strong>{m.senderName}</strong><div className="message-text">{m.content}</div></div></div>)}{detail&&!detail.messages.length&&<p>Gửi lời chào để bắt đầu trao đổi.</p>}</div>
        <form className="chat-composer" onSubmit={sendMessage}><div className="chat-compose-row"><textarea aria-label="Nhập tin nhắn nhóm" value={text} maxLength={2000} rows={1} onChange={e=>setText(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();sendMessage(e);}}}/><Button type="submit" disabled={busy||!text.trim()} variant="primary" icon="send" aria-label="Gửi tin nhắn nhóm" /></div></form>
      </section>:<Empty title="Chọn nhóm hoặc lời mời" />}
    </div>}
  </>;
}

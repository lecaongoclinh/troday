import { useEffect, useRef, useState } from 'react';
import { asset } from '../data/selectors';
import { Icon } from './ui';
import '../styles/post-gallery.css';

function Photo({ src, alt, className }) {
  const [failed, setFailed] = useState(false);
  return failed
    ? <span className="post-photo-error" role="img" aria-label={alt + ' không tải được'}>Không tải được ảnh</span>
    : <img className={className} src={asset(src)} alt={alt} onError={() => setFailed(true)} />;
}

function PhotoViewer({ photos, title, start, onClose }) {
  const dialog = useRef(null);
  const touch = useRef(null);
  const [index, setIndex] = useState(start);
  const total = photos.length;
  const move = step => setIndex(i => (i + step + total) % total);
  useEffect(() => {
    const viewer = dialog.current;
    viewer.showModal();
    return () => viewer.close();
  }, []);

  return <dialog ref={dialog} className="post-viewer" aria-label={'Ảnh tin đăng ' + title}
    onClose={onClose} onClick={e => { if (e.target === dialog.current) dialog.current.close(); }}
    onKeyDown={e => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        move(e.key === 'ArrowLeft' ? -1 : 1);
      }
    }}>
    <div className="post-viewer-header">
      <strong>{title}</strong>
      <span aria-live="polite">{index + 1} / {total}</span>
      <button type="button" aria-label="Đóng ảnh" onClick={() => dialog.current.close()}><Icon name="x" /></button>
    </div>
    <div className="post-viewer-stage"
      onTouchStart={e => { touch.current = e.touches.length === 1 ? e.touches[0] : null; }}
      onTouchEnd={e => {
        if (!touch.current || e.touches.length) return;
        const dx = e.changedTouches[0].clientX - touch.current.clientX;
        const dy = e.changedTouches[0].clientY - touch.current.clientY;
        if (Math.abs(dx) > Math.max(50, Math.abs(dy))) move(dx < 0 ? 1 : -1);
        touch.current = null;
      }}>
      <Photo key={photos[index]} src={photos[index]} alt={title + ' · Ảnh ' + (index + 1)} />
      {total > 1 && <>
        <button type="button" aria-label="Ảnh trước" onClick={() => move(-1)}><Icon name="arrow-left" /></button>
        <button type="button" aria-label="Ảnh tiếp theo" onClick={() => move(1)}><Icon name="arrow-right" /></button>
      </>}
    </div>
  </dialog>;
}

export default function PostGallery({ post }) {
  const [selected, setSelected] = useState(null);
  const photos = Array.isArray(post.images) ? post.images.filter(url => typeof url === 'string' && url.trim()) : [];
  if (!photos.length && post.photo) photos.push(post.photo);
  if (!photos.length) return null;
  const title = post.title || 'Ảnh tin đăng';
  const total = photos.length;
  const columns = total === 1 ? 1 : total <= 4 ? 2 : total <= 6 ? 3 : 4;
  return <div className="post-gallery" data-count={total} data-columns={columns}
    role="group" aria-label={'Ảnh tin đăng (' + total + ')'}>
    {photos.map((url, index) => <button key={index + ':' + url} type="button"
      aria-label={'Xem ảnh ' + (index + 1) + ' trong ' + total} aria-haspopup="dialog"
      onClick={() => setSelected(index)}>
      <Photo className="detail-image" src={url} alt={title + ' · Ảnh ' + (index + 1)} />
      {index === total - 1 && <span className="post-photo-count">{total} ảnh</span>}
    </button>)}
    {selected !== null && selected < total && <PhotoViewer title={title} photos={photos} start={selected} onClose={() => setSelected(null)} />}
  </div>;
}

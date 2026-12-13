import { useEffect, useId, useRef, useState } from 'react';
import { request } from '../data/api';
import { Button } from './ui';
import { areaCatalogPath, areaDisplayLabel, areaFields, areaSelectionError, readAreas, readAreaFields, searchAreas } from '../../../shared/api/areas.ts';

export default function AreaPicker({ label, initial, required = false }) {
  const fieldId = useId(), input = useRef(null);
  const [value, setValue] = useState(() => readAreaFields(initial));
  const [query, setQuery] = useState(null);
  const [areas, setAreas] = useState(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const display = areaDisplayLabel(areas || [], value);
  const choices = query !== null && areas ? searchAreas(areas, query) : [];
  const invalid = Boolean(query?.trim()) || (required && !value.provinceCode);

  useEffect(() => {
    const controller = new AbortController();
    request(areaCatalogPath, { signal: controller.signal }).then(result => {
      if (!controller.signal.aborted) setAreas(readAreas(result));
    }).catch(() => {
      if (!controller.signal.aborted) setFailed(true);
    });
    return () => controller.abort();
  }, [attempt]);

  useEffect(() => {
    input.current.setCustomValidity(invalid ? areaSelectionError : '');
  }, [invalid]);

  function choose(area) {
    setValue(areaFields(area));
    setQuery(null);
  }

  return <div className="field full">
    <label htmlFor={fieldId}>{label}</label>
    <input id={fieldId} ref={input} data-area-search value={query ?? display} autoComplete="off" maxLength={120} aria-required={required}
      placeholder={value.provinceCode && !display ? 'Khu vực đã lưu' : 'Tìm tỉnh, thành phố, phường hoặc xã'}
      onFocus={() => { if (query === null && !display) setQuery(''); }}
      onChange={event => {
        const text = event.target.value;
        if (!text.trim()) setValue(areaFields());
        setQuery(text);
      }} />
    <input type="hidden" name="provinceCode" value={value.provinceCode} />
    <input type="hidden" name="localityCode" value={value.localityCode} />
    <input type="hidden" name="areaLabel" value={value.areaLabel} />
    {query?.trim() && <small>{areaSelectionError}</small>}
    {query !== null && (failed ? <Button onClick={() => { setFailed(false); setAttempt(number => number + 1); }}>Tải lại danh mục khu vực</Button>
      : !areas ? <small role="status">Đang tải khu vực…</small>
        : choices.length ? <div className="field" role="group" aria-label="Khu vực gợi ý">{choices.map(area =>
          <Button key={area.code} onClick={() => choose(area)}>{area.label}</Button>)}</div>
          : <small role="status">Không tìm thấy khu vực.</small>)}
    {!required && (value.areaLabel || value.provinceCode) && <Button variant="text-button" onClick={() => choose()}>Bỏ chọn khu vực</Button>}
  </div>;
}

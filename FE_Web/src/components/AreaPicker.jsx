import { useEffect, useId, useRef, useState } from 'react';
import { request } from '../data/api';
import { Button } from './ui';
import { areaCatalogPath, areaDisplayLabel, areaFields, areaSelectionError, readAreas, readAreaFields, searchAreas } from '../../../shared/api/areas.ts';

export default function AreaPicker({ label, initial, required = false, mode = 'search' }) {
  const fieldId = useId(), input = useRef(null), localityInput = useRef(null);
  const [value, setValue] = useState(() => readAreaFields(initial));
  const [query, setQuery] = useState(null);
  const [provinceQuery, setProvinceQuery] = useState(null);
  const [localityQuery, setLocalityQuery] = useState(null);
  const [areas, setAreas] = useState(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const display = areaDisplayLabel(areas || [], value);
  const choices = query?.trim() && areas ? searchAreas(areas, query) : [];
  const invalid = Boolean(query?.trim() || provinceQuery?.trim() || localityQuery?.trim()) || (required && !value.provinceCode);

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
    input.current?.setCustomValidity(invalid ? areaSelectionError : '');
    localityInput.current?.setCustomValidity(invalid ? areaSelectionError : '');
  }, [invalid]);

  function choose(area) {
    setValue(areaFields(area));
    setQuery(null);
  }

  if (mode === 'hierarchical') {
    const provinces = (areas || []).filter(area => area.code === area.provinceCode);
    const localities = (areas || []).filter(area => area.provinceCode === value.provinceCode && area.code !== area.provinceCode);
    const selectedProvince = provinces.find(area => area.code === value.provinceCode);
    const selectedLocality = localities.find(area => area.code === value.localityCode);
    const provinceChoices = provinceQuery?.trim() && areas ? searchAreas(provinces, provinceQuery) : [];
    const localityChoices = localityQuery?.trim() && areas ? searchAreas(localities, localityQuery) : [];

    return <div className="field full area-picker">
      <label htmlFor={`${fieldId}-province`}>Tỉnh / thành phố</label>
      <input id={`${fieldId}-province`} ref={input} value={provinceQuery ?? selectedProvince?.label ?? (value.provinceCode ? 'Tỉnh / thành phố đã lưu' : '')}
        required={required} aria-label={`${label}: tỉnh / thành phố`} autoComplete="off" maxLength={120}
        placeholder="Nhập tên tỉnh / thành phố để tìm"
        onFocus={() => { if (provinceQuery === null) setProvinceQuery(''); }}
        onBlur={() => { if (!provinceQuery?.trim()) setProvinceQuery(null); }}
        onChange={event => setProvinceQuery(event.target.value)} />
      {provinceQuery?.trim() && <small>{areaSelectionError}</small>}
      {provinceQuery?.trim() && (failed ? <Button onClick={() => { setFailed(false); setAttempt(number => number + 1); }}>Tải lại danh mục khu vực</Button>
        : !areas ? <small role="status">Đang tải khu vực…</small>
          : provinceChoices.length ? <div className="area-options" role="group" aria-label="Tỉnh / thành phố gợi ý">{provinceChoices.map(area =>
            <Button key={area.code} onClick={() => { setValue(areaFields(area)); setProvinceQuery(null); setLocalityQuery(null); }}>{area.label}</Button>)}</div>
            : <small role="status">Không tìm thấy tỉnh / thành phố.</small>)}
      <label htmlFor={`${fieldId}-locality`}>Phường / xã (không bắt buộc)</label>
      <input id={`${fieldId}-locality`} ref={localityInput} value={localityQuery ?? selectedLocality?.label ?? (value.localityCode ? value.areaLabel : '')}
        disabled={!selectedProvince} aria-label={`${label}: phường / xã`} autoComplete="off" maxLength={120}
        placeholder={selectedProvince ? 'Nhập tên phường / xã để tìm' : 'Chọn tỉnh / thành phố trước'}
        onFocus={() => { if (localityQuery === null) setLocalityQuery(''); }}
        onBlur={() => { if (!localityQuery?.trim()) setLocalityQuery(null); }}
        onChange={event => setLocalityQuery(event.target.value)} />
      {localityQuery?.trim() && <small>{areaSelectionError}</small>}
      {localityQuery?.trim() && (failed ? <Button onClick={() => { setFailed(false); setAttempt(number => number + 1); }}>Tải lại danh mục khu vực</Button>
        : !areas ? <small role="status">Đang tải khu vực…</small>
          : localityChoices.length ? <div className="area-options" role="group" aria-label="Phường / xã gợi ý">{localityChoices.map(area =>
            <Button key={area.code} onClick={() => { setValue(areaFields(area)); setProvinceQuery(null); setLocalityQuery(null); }}>{area.label}</Button>)}</div>
            : <small role="status">Không tìm thấy phường / xã trong tỉnh đã chọn.</small>)}
      {selectedLocality && <Button variant="text-button" onClick={() => { setValue(areaFields(selectedProvince)); setLocalityQuery(null); }}>Bỏ chọn phường / xã</Button>}
      <input type="hidden" name="provinceCode" value={value.provinceCode} />
      <input type="hidden" name="localityCode" value={value.localityCode} />
      <input type="hidden" name="areaLabel" value={value.areaLabel} />
      {failed && !provinceQuery?.trim() && !localityQuery?.trim() && <><small role="status">Không tải được danh mục khu vực.</small><Button onClick={() => { setFailed(false); setAttempt(number => number + 1); }}>Tải lại danh mục khu vực</Button></>}
      {areas && !provinces.length && <small role="status">Danh mục tỉnh / thành phố hiện chưa có dữ liệu.</small>}
    </div>;
  }

  return <div className="field full">
    <label htmlFor={fieldId}>{label}</label>
    <input id={fieldId} ref={input} data-area-search value={query ?? display} autoComplete="off" maxLength={120} aria-required={required}
      placeholder={value.provinceCode && !display ? 'Khu vực đã lưu' : 'Tìm tỉnh, thành phố, phường hoặc xã'}
      onFocus={() => { if (query === null) setQuery(''); }}
      onBlur={() => { if (!query?.trim()) setQuery(null); }}
      onChange={event => {
        const text = event.target.value;
        if (!text.trim()) setValue(areaFields());
        setQuery(text);
      }} />
    <input type="hidden" name="provinceCode" value={value.provinceCode} />
    <input type="hidden" name="localityCode" value={value.localityCode} />
    <input type="hidden" name="areaLabel" value={value.areaLabel} />
    {query?.trim() && <small>{areaSelectionError}</small>}
    {query?.trim() && (failed ? <Button onClick={() => { setFailed(false); setAttempt(number => number + 1); }}>Tải lại danh mục khu vực</Button>
      : !areas ? <small role="status">Đang tải khu vực…</small>
        : choices.length ? <div className="field" role="group" aria-label="Khu vực gợi ý">{choices.map(area =>
          <Button key={area.code} onClick={() => choose(area)}>{area.label}</Button>)}</div>
          : <small role="status">Không tìm thấy khu vực.</small>)}
    {!required && (value.areaLabel || value.provinceCode) && <Button variant="text-button" onClick={() => choose()}>Bỏ chọn khu vực</Button>}
  </div>;
}

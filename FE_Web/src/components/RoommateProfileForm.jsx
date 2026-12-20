import { useEffect, useRef, useState } from 'react';
import { useApp } from '../context/AppContext';
import { request, send } from '../data/api';
import { Button, Field } from './ui';
import { blankHabit, criterionOptions, genderChoices, housingChoices, importanceChoices, roommateAreas, roommateDraft, roommateProfileBody, searchRoommateAreas } from '../../../shared/api/roommate-profile.ts';

function Options({ choices, value, onChange, name }) {
  return <select name={name} value={value} onChange={event => onChange(event.target.value)}>
    {choices.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
  </select>;
}

function HabitInput({ criterion, value, onChange, preferred }) {
  const name = `${criterion.id}-${preferred ? 'preferredValue' : 'selfValue'}`;
  if (criterion.choices) return <Options name={name} choices={[[ '', preferred ? 'Không yêu cầu' : 'Chưa chia sẻ' ], ...criterion.choices]} value={value} onChange={onChange} />;
  return <input name={name} value={value} onChange={event => onChange(event.target.value)} type={criterion.valueType === 'TIME' ? 'time' : criterion.valueType === 'NUMBER' ? 'number' : 'text'}
    placeholder={criterion.valueType === 'RANGE' ? 'Ví dụ 1, 3' : undefined} />;
}

export default function RoommateProfileForm() {
  const { data, me, execute, notify, closeDialog } = useApp();
  const [draft, setDraft] = useState(() => roommateDraft(data.roommateProfile, data.lifestyles));
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [areas, setAreas] = useState(null);
  const [areaError, setAreaError] = useState(false);
  const [areaRetry, setAreaRetry] = useState(0);
  const [provinceQuery, setProvinceQuery] = useState(null);
  const [localityQuery, setLocalityQuery] = useState(null);
  const inFlight = useRef(false);
  useEffect(() => {
    const controller = new AbortController();
    request('/roommate-areas', { signal: controller.signal }).then(result => {
      if (!controller.signal.aborted) setAreas(roommateAreas(result));
    }).catch(() => {
      if (!controller.signal.aborted) setAreaError(true);
    });
    return () => controller.abort();
  }, [areaRetry]);
  const provinces = (areas || []).filter(area => area.code === area.provinceCode);
  const selectedArea = areas?.find(area => area.code === draft.preferredAreaCode);
  const selectedProvince = provinces.find(area => area.code === selectedArea?.provinceCode);
  const selectedLocality = selectedArea && selectedArea.code !== selectedArea.provinceCode ? selectedArea : null;
  const localities = (areas || []).filter(area => area.provinceCode === selectedProvince?.code && area.code !== area.provinceCode);
  const provinceChoices = provinceQuery?.trim() && areas ? searchRoommateAreas(provinces, provinceQuery) : [];
  const localityChoices = localityQuery?.trim() && areas ? searchRoommateAreas(localities, localityQuery) : [];
  const criteria = criterionOptions(data.criteria);
  const hasRoom = data.contracts.some(contract =>
    contract.members.some(member => member.tenantId === me && member.status === 'ACTIVE'));
  const housingStatus = hasRoom ? 'IN_SYSTEM' : draft.housingStatus === 'IN_SYSTEM' ? 'NO_ACCOMMODATION' : draft.housingStatus;
  const loadError = data.errors.find(item => ['/lifestyle-criteria', '/me/roommate-profile/lifestyles'].includes(item.path));
  const change = key => value => setDraft(previous => ({ ...previous, [key]: value }));
  const field = (key, label, options = {}) => <Field label={label}>
    <input name={key} value={draft[key]} onChange={event => change(key)(event.target.value)} {...options} />
  </Field>;
  const editHabit = (criterion, key, value) => setDraft(previous => ({
    ...previous, habits: { ...previous.habits, [criterion]: { ...(previous.habits[criterion] || blankHabit), [key]: value } },
  }));
  async function save(event) {
    event.preventDefault();
    if (inFlight.current) return;
    if (provinceQuery?.trim() || localityQuery?.trim()) {
      setError('Vui lòng chọn khu vực từ danh sách.');
      return;
    }
    inFlight.current = true;
    setSaving(true);
    setError('');
    try {
      const body = roommateProfileBody({ ...draft, housingStatus }, criteria);
      await execute(() => send('/me/roommate-profile', body, 'PUT'));
      notify('Đã lưu hồ sơ ở ghép.');
      closeDialog();
    } catch (error) {
      setError(error.message);
    } finally {
      inFlight.current = false;
      setSaving(false);
    }
  }
  return <form className="roommate-editor" onSubmit={save}>
    <fieldset className="form-fieldset" disabled={saving}>
      <div className="form-grid">
        <Field label="Tình trạng chỗ ở">{hasRoom ? <input readOnly value="Đang ở trong hệ thống" />
          : <Options choices={housingChoices} value={housingStatus} onChange={change('housingStatus')} />}</Field>
        <div className="field full area-picker">
          <label htmlFor="roommate-province-search">Tỉnh / thành phố muốn ở</label>
          <input id="roommate-province-search" value={provinceQuery ?? selectedProvince?.label ?? (draft.preferredAreaCode ? 'Tỉnh / thành phố đã lưu' : '')}
            autoComplete="off" maxLength={120} placeholder="Nhập tên tỉnh / thành phố để tìm"
            onFocus={() => { if (provinceQuery === null) setProvinceQuery(''); }}
            onBlur={() => { if (!provinceQuery?.trim()) setProvinceQuery(null); }}
            onChange={event => { setProvinceQuery(event.target.value); setError(''); }} />
          {provinceQuery?.trim() && <small>Vui lòng chọn tỉnh / thành phố trong kết quả.</small>}
          {provinceQuery?.trim() && (areaError ? <Button onClick={() => {
            setAreaError(false);
            setAreaRetry(areaRetry => areaRetry + 1);
          }}>Tải lại danh sách khu vực</Button> : !areas ? <small role="status">Đang tải khu vực…</small>
            : provinceChoices.length ? <div className="area-options" role="group" aria-label="Tỉnh / thành phố gợi ý">{provinceChoices.map(area =>
              <Button key={area.code} onClick={() => {
                setDraft(previous => ({ ...previous, preferredLocation: area.label, preferredAreaCode: area.code }));
                setProvinceQuery(null);
                setLocalityQuery(null);
                setError('');
              }}>{area.label}</Button>)}</div>
              : <small role="status">Không tìm thấy tỉnh / thành phố.</small>)}
          <label htmlFor="roommate-locality-search">Phường / xã (không bắt buộc)</label>
          <input id="roommate-locality-search" value={localityQuery ?? selectedLocality?.label ?? ''} disabled={!selectedProvince}
            autoComplete="off" maxLength={120} placeholder={selectedProvince ? 'Nhập tên phường / xã để tìm' : 'Chọn tỉnh / thành phố trước'}
            onFocus={() => { if (localityQuery === null) setLocalityQuery(''); }}
            onBlur={() => { if (!localityQuery?.trim()) setLocalityQuery(null); }}
            onChange={event => { setLocalityQuery(event.target.value); setError(''); }} />
          {localityQuery?.trim() && <small>Vui lòng chọn phường / xã trong kết quả.</small>}
          {localityQuery?.trim() && (areaError ? <Button onClick={() => {
            setAreaError(false);
            setAreaRetry(areaRetry => areaRetry + 1);
          }}>Tải lại danh sách khu vực</Button> : !areas ? <small role="status">Đang tải khu vực…</small>
            : localityChoices.length ? <div className="area-options" role="group" aria-label="Phường / xã gợi ý">{localityChoices.map(area =>
              <Button key={area.code} onClick={() => {
                setDraft(previous => ({ ...previous, preferredLocation: area.label, preferredAreaCode: area.code }));
                setProvinceQuery(null);
                setLocalityQuery(null);
                setError('');
              }}>{area.label}</Button>)}</div>
              : <small role="status">Không tìm thấy phường / xã trong tỉnh đã chọn.</small>)}
          {selectedLocality && <Button variant="text-button" onClick={() => {
            setDraft(previous => ({ ...previous, preferredLocation: selectedProvince?.label || '', preferredAreaCode: selectedProvince?.code || '' }));
            setLocalityQuery(null);
            setError('');
          }}>Bỏ chọn phường / xã</Button>}
        </div>
        {field('availableFrom', 'Có thể ở ghép từ', { type: 'date', required: true })}
        <Field label="Giới tính bạn ở ghép mong muốn"><Options choices={genderChoices} value={draft.preferredGender} onChange={change('preferredGender')} /></Field>
        {field('budgetMin', 'Ngân sách tối thiểu (đ/người/tháng)', { type: 'number', min: 0, step: '0.01' })}
        {field('budgetMax', 'Ngân sách tối đa (đ/người/tháng)', { type: 'number', min: 0, step: '0.01' })}
        {!hasRoom && draft.housingStatus === 'EXTERNAL' && <Field label="Mô tả chỗ ở" full>
          <textarea value={draft.externalContext} onChange={event => change('externalContext')(event.target.value)} maxLength={1000} />
        </Field>}
      </div>
      <h3>Nếp sinh hoạt</h3>
      <div className="roommate-habit-grid">{criteria.map(criterion => {
        const row = draft.habits[criterion.id] || blankHabit;
        return <fieldset key={criterion.id} className="roommate-habit">
          <legend>{criterion.name}</legend>
          <div className="form-grid">
            <Field label="Bản thân"><HabitInput criterion={criterion} value={row.self} onChange={value => editHabit(criterion.id, 'self', value)} /></Field>
            <Field label="Mong muốn ở bạn ghép"><HabitInput criterion={criterion} preferred value={row.preferred} onChange={value => editHabit(criterion.id, 'preferred', value)} /></Field>
            <Field label="Mức quan trọng"><Options name={`${criterion.id}-importance`} choices={importanceChoices} value={row.importance} onChange={value => editHabit(criterion.id, 'importance', value)} /></Field>
            <label className="checkbox-row"><input type="checkbox" checked={row.mandatory} onChange={event => editHabit(criterion.id, 'mandatory', event.target.checked)} />Bắt buộc</label>
          </div>
        </fieldset>;
      })}</div>
      <label className="checkbox-row"><input type="checkbox" checked={draft.active} onChange={event => change('active')(event.target.checked)} />Hiển thị hồ sơ trong gợi ý</label>
      {(error || loadError) && <p className="form-error" role="alert">{error || 'Chưa tải được tiêu chí sinh hoạt. Hãy tải lại trang.'}</p>}
      <div className="form-actions"><Button onClick={closeDialog}>Hủy</Button><Button type="submit" variant="primary" disabled={Boolean(loadError)}>{saving ? 'Đang lưu…' : 'Lưu hồ sơ'}</Button></div>
    </fieldset>
  </form>;
}

import { acceptsDraft, inputKind, validContact, validEmail, validId, validNewPassword, validPhone } from '../../../shared/api/input.ts';

function kindOf(input) {
  if (input.dataset.inputKind) return input.dataset.inputKind;
  if (input.type === 'tel') return 'phone';
  if (input.type === 'number') {
    if (input.step === '0.001') return 'quantity';
    if (input.name === 'area' || input.name === 'minArea') return 'area';
    if (input.step === '0.01') return 'money';
    return input.step === 'any' ? 'number' : 'integer';
  }
  if (input.inputMode === 'numeric') return 'integer';
  if (input.inputMode === 'decimal') return inputKind('decimal', input.name);
}

function report(input, message) {
  input.setCustomValidity(message);
  input.reportValidity();
  input.setCustomValidity('');
}

function guard(event) {
  const input = event.target;
  if (!(input instanceof HTMLInputElement) || input.readOnly || input.disabled) return;
  const kind = kindOf(input);
  if (!kind || event.isComposing || !event.cancelable) return;
  const text = event.clipboardData?.getData('text') ?? event.dataTransfer?.getData('text') ?? event.data;
  if (!text) return;
  // Native number inputs may silently discard a pasted comma and change the amount.
  if (kind !== 'meter' && input.type === 'number' && text.includes(',') && ['paste', 'drop'].includes(event.type)) {
    event.preventDefault();
    report(input, 'Dùng dấu chấm cho phần thập phân và bỏ dấu phân cách hàng nghìn.');
    return;
  }
  // Number inputs do not expose selectionStart. Let the browser handle edits and check the full value on submit.
  const start = input.selectionStart;
  const next = start === null ? text : input.value.slice(0, start) + text + input.value.slice(input.selectionEnd);
  if (!acceptsDraft(kind, next)) {
    event.preventDefault();
    report(input, kind === 'meter' ? 'Chỉ số phải là số nguyên không âm, tối đa 9 chữ số.'
      : kind === 'phone' ? 'Chỉ nhập chữ số và dấu + ở đầu số điện thoại.'
      : kind === 'id[]' || kind === 'range' ? 'Nhập các số cách nhau bằng dấu phẩy.'
      : 'Giá trị không hợp lệ. Hãy kiểm tra chữ số và dấu thập phân.');
  }
}

function validateForm(event) {
  for (const input of event.target.elements) {
    if (!input.willValidate || !(input instanceof HTMLInputElement || input instanceof HTMLTextAreaElement)) continue;
    const value = input.value;
    let error;
    if (input.required && !value.trim() && input.type !== 'password') error = 'Vui lòng nhập thông tin này.';
    if (input instanceof HTMLInputElement && value) {
      const kind = kindOf(input);
      if (input.autocomplete === 'new-password' && !validNewPassword(value))
        error = 'Mật khẩu cần ít nhất 10 ký tự và không được chỉ gồm khoảng trắng.';
      else if (input.type === 'email' && !validEmail(value.trim())) error = 'Nhập địa chỉ email hợp lệ.';
      else if (input.name === 'applicantContact' && value.trim() && !validContact(value.trim()))
        error = 'Nhập email hoặc số điện thoại đăng nhập hợp lệ.';
      else if (kind === 'phone' && !validPhone(value)) error = 'Nhập từ 9 đến 15 chữ số, có thể bắt đầu bằng dấu +.';
      else if (kind === 'id' && !validId(value)) error = 'Mã phải là số nguyên dương hợp lệ.';
      else if (kind && !acceptsDraft(kind, value)) error = 'Kiểm tra định dạng và số chữ số cho phép.';
    }
    if (error) {
      event.preventDefault();
      event.stopPropagation();
      report(input, error);
      return;
    }
  }
}

export function installFormInputs(root) {
  for (const event of ['beforeinput', 'paste', 'drop']) root.addEventListener(event, guard, true);
  root.addEventListener('submit', validateForm, true);
}

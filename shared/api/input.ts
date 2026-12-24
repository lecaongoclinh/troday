// Drafts may be empty or end in a separator while editing. Validate again on submit.
export type InputKind = "integer" | "id" | "id[]" | "money" | "area" | "meter"
    | "quantity" | "decimal" | "coordinate" | "phone" | "otp" | "number" | "range";

const drafts: Record<InputKind, RegExp> = {
    integer: /^\d{0,10}$/,
    id: /^\d{0,19}$/,
    "id[]": /^[\d, ]*$/,
    money: /^\d{0,13}(?:[.,]\d{0,2})?$/,
    area: /^\d{0,8}(?:[.,]\d{0,2})?$/,
    meter: /^\d{0,9}$/,
    quantity: /^\d{0,9}(?:[.,]\d{0,3})?$/,
    decimal: /^\d*(?:[.,]\d*)?$/,
    coordinate: /^-?\d{0,3}(?:[.,]\d{0,7})?$/,
    phone: /^\+?\d{0,15}$/,
    otp: /^\d{0,6}$/,
    number: /^-?\d*(?:[.,]\d*)?$/,
    range: /^-?\d*(?:\.\d*)?(?:\s*,\s*-?\d*(?:\.\d*)?)?$/,
};

export function inputKind(type: string, name: string, schema = ""): InputKind | undefined {
    if (name === "phoneNumber") return "phone";
    if (schema === "OtpConfirm" && name === "code") return "otp";
    const base = type.split("|")[0];
    if (base === "integer" || base === "id" || base === "id[]" || base === "money") return base;
    if (base !== "decimal") return;
    if (["latitude", "longitude"].includes(name)) return "coordinate";
    if (name === "quantity") return "quantity";
    if (name === "currentReading" || name === "previousReading") return "meter";
    if (["area", "minArea", "maxArea"].includes(name)) return "area";
    if (["minRent", "maxRent"].includes(name)) return "money";
    return "decimal";
}

export function acceptsDraft(kind: InputKind | undefined, value: string) {
    return !kind || drafts[kind].test(value);
}

export function updateDraft(kind: InputKind | undefined, value: string, apply: (text: string) => void) {
    if (acceptsDraft(kind, value)) {
        apply(kind && !["id[]", "range"].includes(kind) ? value.replace(",", ".") : value);
    }
}

export function validId(value: string) {
    return /^[1-9]\d{0,18}$/.test(value) && BigInt(value) <= 9223372036854775807n;
}

export function validPhone(value: string) {
    return /^\+?\d{9,15}$/.test(value);
}

export function validEmail(value: string) {
    return value.length <= 150 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export function validContact(value: string) {
    return validEmail(value) || validPhone(value);
}

export function validNewPassword(value: string) {
    return value.length >= 10 && value.trim().length > 0;
}

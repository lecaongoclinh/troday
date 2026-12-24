import { isRecord } from "./types.ts";

type CalculationMethod = "METERED" | "PER_PERSON" | "PER_ROOM";

export interface InvoiceService {
    roomServiceId: string;
    name: string;
    unit: string;
    calculationMethod: CalculationMethod;
    unitPrice: string;
    previousReading: string | null;
    previousBillingPeriod: string | null;
}

export interface InvoicePreview {
    contractId: string;
    billingPeriod: string;
    previewVersion: string;
    rentAmount: string;
    occupantCountAtBilling: number;
    defaultPayerId: string;
    payers: { id: string; name: string }[];
    services: InvoiceService[];
}

export interface MeterInput {
    previousReading?: string;
    currentReading?: string;
}

export interface InvoiceLine {
    type: "RENT" | "SERVICE";
    name: string;
    unit: string;
    quantity: string;
    unitPrice: string;
    roomServiceId?: string;
    calculationMethod?: CalculationMethod;
    previousReading?: string;
    currentReading?: string;
}

export function parseInvoiceService(service: Record<string, unknown>): InvoiceService {
    return {
        roomServiceId: String(service.roomServiceId),
        name: String(service.name),
        unit: String(service.unit),
        calculationMethod: service.calculationMethod as CalculationMethod,
        unitPrice: String(service.unitPrice),
        previousReading: service.previousReading == null ? null : displayReading(service.previousReading),
        previousBillingPeriod: service.previousBillingPeriod == null ? null : String(service.previousBillingPeriod),
    };
}

export function parseInvoicePreview(data: unknown): InvoicePreview | undefined {
    if (!isRecord(data) || typeof data.previewVersion !== "string"
        || !Array.isArray(data.payers) || !Array.isArray(data.services)) return undefined;
    return {
        contractId: String(data.contractId),
        billingPeriod: String(data.billingPeriod),
        previewVersion: data.previewVersion,
        rentAmount: String(data.rentAmount),
        occupantCountAtBilling: Number(data.occupantCountAtBilling),
        defaultPayerId: String(data.defaultPayerId),
        payers: data.payers.filter(isRecord).map(payer => ({ id: String(payer.id), name: String(payer.name) })),
        services: data.services.filter(isRecord).map(parseInvoiceService),
    };
}

export function roomRentLine(preview: InvoicePreview): InvoiceLine {
    return { type: "RENT", name: "Tiền phòng", unit: "tháng", quantity: "1", unitPrice: preview.rentAmount };
}

export function serviceInvoiceLine(service: InvoiceService, occupants: number, readings?: MeterInput): InvoiceLine | undefined {
    const item: InvoiceLine = {
        type: "SERVICE",
        name: service.name,
        unit: service.unit,
        quantity: String(service.calculationMethod === "PER_PERSON" ? occupants : 1),
        unitPrice: service.unitPrice,
        roomServiceId: service.roomServiceId,
        calculationMethod: service.calculationMethod,
    };
    if (service.calculationMethod !== "METERED") return item;

    const previous = service.previousReading == null
        ? readings?.previousReading : displayReading(service.previousReading);
    const current = readings?.currentReading;
    if (!validReading(previous) || !validReading(current) || Number(current) < Number(previous)) return undefined;
    return { ...item, previousReading: previous, currentReading: current, quantity: String(Number(current) - Number(previous)) };
}

// Remove database scale padding without rounding historical fractional values.
export function displayReading(value: unknown): string {
    return String(value ?? "").replace(/^(\d+)\.0+$/, "$1");
}

export function validReading(value: unknown): value is string {
    return typeof value === "string" && /^\d{1,9}$/.test(value);
}

function scaled(value: string, precision: number): bigint {
    const [whole, fraction = ""] = value.split(".");
    return BigInt(whole + fraction.padEnd(precision, "0"));
}

function decimal(value: bigint, precision: number): string {
    const digits = value.toString().padStart(precision + 1, "0");
    const fraction = digits.slice(-precision).replace(/0+$/, "");
    return digits.slice(0, -precision) + (fraction ? "." + fraction : "");
}

export function invoiceServiceTotal(lines: Pick<InvoiceLine, "quantity" | "unitPrice">[]): string {
    const cents = lines.reduce((sum, line) => {
        const amount = scaled(line.quantity, 3) * scaled(line.unitPrice, 2);
        return sum + (amount + 500n) / 1000n;
    }, 0n);
    return decimal(cents, 2);
}

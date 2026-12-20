import type { RecordValue } from "../api/types";
export type FeatureKey =
    | "discover"
    | "favorites"
    | "chats"
    | "viewings"
    | "contracts"
    | "invoices"
    | "roommates"
    | "profile"
    | "dashboard"
    | "properties"
    | "services"
    | "listings"
    | "residents"
    | "verifications"
    | "moderation"
    | "templates"
    | "reports"
    | "users"
    | "audit"
    | "notifications"
    | "connections"
    | "changes"
    | "files";
export type RootStackParamList = {
    Main: undefined;
    Feature: { feature: FeatureKey; tab?: number; status?: string };
    InvoiceBatch: undefined;
    Resource: {
        endpointId: number;
        params: Record<string, string>;
        title: string;
        kind?: string;
        relatedId?: number;
        postPreview?: RecordValue;
        postReview?: boolean;
    };
    Operation: {
        endpointId: number;
        params?: Record<string, string>;
        initial?: RecordValue;
        lockedFields?: string[];
        viewingContext?: { roomLabel: string; postId?: string };
        etag?: string;
        createOnly?: boolean;
        title?: string;
    };
    Auth: { mode?: "login" | "register" | "reset" } | undefined;
    Connection: undefined;
    Upload: { purpose?: string } | undefined;
};

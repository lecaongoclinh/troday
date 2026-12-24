import { endpoints } from "../api/catalog";

export const blockedOperations: Record<string, string> = Object.fromEntries(
    endpoints
        .filter((e) => e.blockedReason)
        .map((e) => [e.id, e.blockedReason!]),
);

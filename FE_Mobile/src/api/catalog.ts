export * from "../../../shared/api/catalog.ts";
import { endpoint as sharedEndpoint } from "../../../shared/api/catalog.ts";

// Current backend collection filters, kept local to the Mobile adapter.
export function endpoint(id: number | string) {
    const spec = sharedEndpoint(id);
    return [
        "API-012",
        "API-015",
        "API-037",
        "API-050",
        "API-053",
        "API-158",
        "API-161",
    ].includes(spec.id)
        ? {
              ...spec,
              query: [
                  ...new Set([
                      ...(spec.query || "").split(",").filter(Boolean),
                      "status",
                  ]),
              ].join(","),
          }
        : spec;
}

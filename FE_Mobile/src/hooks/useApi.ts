import { useEffect, useState, useCallback, useRef, useMemo } from "react";
import { useIsFocused } from "@react-navigation/native";
import { ApiError } from "../api/client";
import { endpoint, allowed } from "../api/catalog";
import type { ApiResult } from "../api/types";
import type { RequestOptions } from "../api/client";
import { useApp } from "../contexts/AppContext";
export function useApi(
  id: number | string | null,
  options: RequestOptions = {},
) {
  const { client, revision, role, user, chatRevision } = useApp();
  // Refresh conversation summaries, notifications and counters without reloading unrelated screens.
  const chatVersion = id === 77 || id === 86 || id === 87 ? chatRevision : 0;
  const [result, setResult] = useState<ApiResult>(),
    [error, setError] = useState<ApiError>(),
    [loading, setLoading] = useState(false),
    [reload, setReload] = useState(0);
  const key = JSON.stringify(options);
  const focused = useIsFocused();
  // Stack screens stay mounted. Defer invalidations while covered and reuse a
  // completed read on return if neither its inputs nor the revision changed.
  const read = useMemo(() => ({ id, key, client, revision, reload, role, user, chatVersion }),
    [id, key, client, revision, reload, role, user, chatVersion]);
  const completed = useRef<typeof read | null>(null);
  const previousScope = useRef("");
  useEffect(() => {
    if (!focused || completed.current === read) return;
    const { id, key, client, role, user } = read;
    let active = true;
    const controller = new AbortController();
    const scope = JSON.stringify([id, key, client.baseUrl, user?.id, role]);
    if (scope !== previousScope.current) setResult(undefined);
    previousScope.current = scope;
    setError(undefined);
    if (id === null) {
      setLoading(false);
      return;
    }
    const spec = endpoint(id);
    if (!allowed(spec, user?.roles ?? [], role)) {
      setLoading(false);
      setError(
        new ApiError("Vui lòng đăng nhập để tiếp tục.", {
          code: "LOGIN_REQUIRED",
          status: 401,
        }),
      );
      return;
    }
    setLoading(true);
    client
      .request(spec, { ...JSON.parse(key), signal: controller.signal })
      .then((value) => {
        if (active) {
          completed.current = read;
          setResult(value);
        }
      })
      .catch((error) => {
        if (active && error.code !== "CANCELLED")
          setError(
            error instanceof ApiError
              ? error
              : new ApiError("Không tải được dữ liệu."),
          );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [focused, read]);
  return {
    result,
    error,
    loading,
    refresh: useCallback(() => setReload((n) => n + 1), []),
  };
}

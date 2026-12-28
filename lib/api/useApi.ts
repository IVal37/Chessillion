"use client";

import { useCallback, useEffect, useState } from "react";
import { api, ApiFailure, messageOf } from "./client";

type State<T> = { path: string; data: T | null; error: { message: string; code: string } | null };

/** Fetches once per path. Results for a path that is no longer current are discarded. */
export function useApi<T>(path: string) {
  const [state, setState] = useState<State<T>>({ path, data: null, error: null });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let current = true;
    api<T>(path).then(
      (data) => current && setState({ path, data, error: null }),
      (e: unknown) =>
        current &&
        setState({
          path,
          data: null,
          error: { message: messageOf(e), code: e instanceof ApiFailure ? e.code : "UNKNOWN" },
        }),
    );
    return () => {
      current = false;
    };
  }, [path, attempt]);
  const reload = useCallback(() => setAttempt((n) => n + 1), []);
  const fresh = state.path === path;
  return {
    data: fresh ? state.data : null,
    error: fresh ? state.error : null,
    loading: !fresh || (!state.data && !state.error),
    reload,
  };
}

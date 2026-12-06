// Loads the data of a screen and keeps its state: { data, error, loading, reload }.
// An error message already passes through ctx.handleError (an expired session goes back to login).
import { useCallback, useEffect, useRef, useState } from 'react';

export function useLoad(ctx, loader, deps = []) {
  const [state, setState] = useState({ data: null, error: null, loading: true });
  const alive = useRef(true);
  const run = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const data = await loader();
      if (alive.current) setState({ data, error: null, loading: false });
    } catch (error) {
      const message = await ctx.handleError(error);
      if (alive.current) setState({ data: null, error: { message, code: error?.code }, loading: false });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  useEffect(() => {
    alive.current = true;
    run();
    return () => {
      alive.current = false;
    };
  }, [run]);
  return { ...state, reload: run };
}

/** True while the screen is on display (to ignore late answers, like isCurrent() in the web version). */
export function useMounted() {
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  return mounted;
}

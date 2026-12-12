import { useCallback, useEffect, useState } from "react";
import { Debouncer } from "@tanstack/pacer";

// Pacer owns the trailing timeout; hide and unmount cancel it.
export function useFlash(ms = 5000) {
  const [on, setOn] = useState(false);
  const [reset] = useState(() => new Debouncer(() => setOn(false), { wait: ms }));
  useEffect(() => { reset.setOptions({ wait: ms }); }, [ms, reset]);
  useEffect(() => () => reset.cancel(), [reset]);
  const hide = useCallback(() => { reset.cancel(); setOn(false); }, [reset]);
  const show = useCallback(() => { setOn(true); reset.maybeExecute(); }, [reset]);
  return { on, show, hide };
}

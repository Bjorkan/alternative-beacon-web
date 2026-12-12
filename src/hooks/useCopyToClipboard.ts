import { useCallback, useEffect, useState } from "react";

import { Debouncer } from "@tanstack/pacer";

export type CopyState = "idle" | "copied" | "failed";

// Copies text and flashes the outcome for 1.5s. navigator.clipboard is undefined outside a secure
// context (plain http), so the call goes through a promise executor to turn that throw into a rejection.
export function useCopyToClipboard(): { state: CopyState; copy: (text: string) => void } {
  const [state, setState] = useState<CopyState>("idle");
  const [reset] = useState(() => new Debouncer(() => setState("idle"), { wait: 1500 }));
  useEffect(() => () => reset.cancel(), [reset]);

  const copy = useCallback((text: string) => {
    const flash = (next: CopyState) => {
      setState(next);
      reset.maybeExecute();
    };
    new Promise<void>((resolve) => resolve(navigator.clipboard.writeText(text))).then(
      () => flash("copied"),
      () => flash("failed"),
    );
  }, [reset]);

  return { state, copy };
}

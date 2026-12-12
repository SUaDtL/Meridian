import { useLayoutEffect, useRef } from "react";

type FocusTarget = () => HTMLElement | null | undefined;

/** Focus once the requested control is mounted and enabled, before the next input. */
export function useFocusAfterUpdate(busy = false) {
  const pending = useRef<FocusTarget | null>(null);
  useLayoutEffect(() => {
    if (busy || !pending.current) return;
    const target = pending.current();
    pending.current = null;
    target?.focus();
  });
  return (resolve: FocusTarget) => { pending.current = resolve; };
}

"use client";

import * as React from "react";

let pendingCount = 0;
const pendingListeners = new Set<() => void>();

function notifyPending() {
  for (const listener of pendingListeners) listener();
}

function subscribePending(listener: () => void) {
  pendingListeners.add(listener);
  return () => pendingListeners.delete(listener);
}

function getPendingSnapshot() {
  return pendingCount > 0;
}

function getServerPendingSnapshot() {
  return false;
}

/** True while any guarded mutation is running. Used to block dialog closes. */
export function useGlobalMutationPending() {
  return React.useSyncExternalStore(
    subscribePending,
    getPendingSnapshot,
    getServerPendingSnapshot,
  );
}

/**
 * Guards a mutation against double submits.
 * `isPending` drives disabled states; the ref blocks re-entry before React
 * schedules the transition.
 */
export function useSubmitGuard() {
  const [isPending, startTransition] = React.useTransition();
  const inFlight = React.useRef(false);

  const run = React.useCallback(
    (task: () => Promise<void>) => {
      if (inFlight.current) return;
      inFlight.current = true;
      pendingCount += 1;
      notifyPending();

      startTransition(async () => {
        try {
          await task();
        } finally {
          inFlight.current = false;
          pendingCount = Math.max(pendingCount - 1, 0);
          notifyPending();
        }
      });
    },
    [startTransition],
  );

  return { isPending, run };
}

/**
 * Keeps one request id per logical form submission. Retrying the same pending
 * submit reuses the key; a successful submit calls `reset()` for the next one.
 */
export function useRequestId() {
  const ref = React.useRef<string | null>(null);

  const get = React.useCallback(() => {
    if (!ref.current) ref.current = crypto.randomUUID();
    return ref.current;
  }, []);

  const reset = React.useCallback(() => {
    ref.current = null;
  }, []);

  return { get, reset };
}

export function generateRequestId(): string {
  return crypto.randomUUID();
}

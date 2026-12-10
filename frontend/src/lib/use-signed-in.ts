"use client";

import { useEffect, useState } from "react";

/**
 * Whether the visitor has a session; null until the answer is in. Asked from the
 * browser, so the public pages stay one cached render for everyone. Signing in
 * and out load the page anew, so once per load is enough.
 */
export function useSignedIn(): boolean | null {
  const [signedIn, setSignedIn] = useState<boolean | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/auth/session", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((body: { signedIn?: unknown } | null) => !cancelled && setSignedIn(body ? body.signedIn === true : null))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  return signedIn;
}

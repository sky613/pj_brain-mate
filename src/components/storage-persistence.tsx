"use client";

import { useEffect } from "react";

let requested = false;
const requestKey = "brain-mate:storage-persistence-requested";

export function StoragePersistence() {
  useEffect(() => {
    if (requested || !navigator.storage?.persist) return;
    requested = true;
    try {
      if (localStorage.getItem(requestKey)) return;
      localStorage.setItem(requestKey, "1");
    } catch {
      // The request can still run when localStorage is unavailable.
    }
    void navigator.storage.persist().catch(() => undefined);
  }, []);
  return null;
}

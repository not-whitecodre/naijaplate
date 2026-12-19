"use client";

import { useEffect, useState } from "react";
import type { Enquiry } from "@/lib/contract";
import { readJson } from "@/components/session";

/*
  A small dot for vendors when a supplier has answered since they last opened
  Suppliers. Browser-only: the last visit is kept in localStorage.
*/
const KEY = "lastSeenEnquiries";
const EVENT = "np-enquiries-seen";

export function markEnquiriesSeen() {
  try {
    localStorage.setItem(KEY, new Date().toISOString());
  } catch {}
  window.dispatchEvent(new Event(EVENT));
}

export function useSupplierAnswerDot(enabled: boolean) {
  const [dot, setDot] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    let list: Enquiry[] = [];
    const check = () => {
      let seen = 0;
      try {
        seen = Date.parse(localStorage.getItem(KEY) ?? "") || 0;
      } catch {}
      setDot(list.some((e) => e.status !== "sent" && Date.parse(e.updatedAt) > seen));
    };
    const ctl = new AbortController();
    fetch("/api/vendor/enquiries", { cache: "no-store", signal: ctl.signal })
      .then((r) => readJson<Enquiry[]>(r))
      .then((l) => {
        list = l;
        check();
      })
      .catch(() => undefined);
    window.addEventListener(EVENT, check);
    return () => {
      ctl.abort();
      window.removeEventListener(EVENT, check);
    };
  }, [enabled]);
  return dot;
}

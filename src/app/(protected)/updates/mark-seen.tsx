"use client";

import { useEffect, useRef } from "react";
import { markUpdatesSeen } from "./actions";

export function MarkSeen() {
  const called = useRef(false);

  useEffect(() => {
    if (called.current) return;
    called.current = true;
    markUpdatesSeen();
  }, []);

  return null;
}

"use client";

import { useSyncExternalStore } from "react";
import { formatCaliTime } from "@/lib/cali-time";

function subscribe(cb: () => void) {
  const id = window.setInterval(cb, 15_000);
  return () => window.clearInterval(id);
}

/** Hora local de Cali en vivo. En servidor muestra un marcador para evitar desajustes de hidratación. */
export function CaliClock({ className }: { className?: string }) {
  const time = useSyncExternalStore(
    subscribe,
    () => formatCaliTime(Date.now()),
    () => "--:--",
  );

  return (
    <span className={className}>
      <span className="text-ink-subtle">COT</span> <time suppressHydrationWarning>{time}</time>{" "}
      <span className="text-ink-subtle">GMT-5</span>
    </span>
  );
}

"use client";

import { useRef, useState } from "react";
import { SceneFrame, type SceneFrameHandle } from "@/components/scenes/scene-frame";
import type { SceneKind } from "@/components/scenes/types";

export function SceneLab() {
  const ref = useRef<SceneFrameHandle>(null);
  const [kind, setKind] = useState<SceneKind>("web");
  return (
    <main className="container-x py-24">
      <div className="mb-4 flex gap-2 font-mono text-xs">
        {(["web", "whatsapp", "sistemas"] as const).map((k) => (
          <button key={k} data-kind={k} onClick={() => setKind(k)} className={k === kind ? "text-signal" : "text-ink-muted"}>
            {k}
          </button>
        ))}
      </div>
      <input id="lab-p" type="range" min={0} max={1000} defaultValue={0} className="mb-4 w-full" onInput={(e) => ref.current?.setProgress(Number(e.currentTarget.value) / 1000)} />
      <SceneFrame key={kind} ref={ref} kind={kind} className="h-[60vh] w-full" />
    </main>
  );
}

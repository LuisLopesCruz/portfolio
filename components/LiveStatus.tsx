"use client";

import { useEffect, useState } from "react";
import { STATUS_PATH, type StatusReport } from "@/lib/status";

export interface LiveStatusText {
  online: string;
  maintenance: string;
  /** "verificado às {time}" */
  checked: string;
}

// Uma busca só por página, compartilhada pelos cartões, depois que a página carrega.
let request: Promise<StatusReport | null> | null = null;
function loadStatus(): Promise<StatusReport | null> {
  if (!request) {
    request = new Promise<void>((resolve) => {
      const go = () => resolve();
      if (document.readyState === "complete") setTimeout(go, 0);
      else window.addEventListener("load", go, { once: true });
    })
      .then(() => fetch(STATUS_PATH))
      .then((r) => (r.ok ? (r.json() as Promise<StatusReport>) : null))
      .catch(() => null);
  }
  return request;
}

/**
 * Status ao vivo de um sistema: "Online" ou "Em manutenção", com a hora da checagem.
 * Nunca um vermelho de alarme. Se a checagem não vier, não mostra nada.
 */
export default function LiveStatus({ id, text }: { id: string; text: LiveStatusText }) {
  const [state, setState] = useState<{ up: boolean; time: string } | null>(null);

  useEffect(() => {
    let alive = true;
    void loadStatus().then((report) => {
      const item = report?.items.find((i) => i.id === id);
      if (!alive || !report || !item) return;
      const time = new Intl.DateTimeFormat(document.documentElement.lang || undefined, { hour: "2-digit", minute: "2-digit" }).format(
        new Date(report.checkedAt),
      );
      setState({ up: item.up, time });
    });
    return () => {
      alive = false;
    };
  }, [id]);

  if (!state) return null;
  return (
    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-muted">
      <span
        aria-hidden="true"
        className={state.up ? "size-1.5 rounded-full bg-[#3ecf8e] shadow-[0_0_8px_#3ecf8e]" : "size-1.5 rounded-full bg-[#c9802a]"}
      />
      <span>
        {state.up ? text.online : text.maintenance} · {text.checked.replace("{time}", state.time)}
      </span>
    </span>
  );
}

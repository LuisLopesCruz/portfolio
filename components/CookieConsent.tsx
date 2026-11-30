"use client";

import { useEffect, useState } from "react";
import {
  AMPLITUDE_API_KEY,
  OPEN_PREFERENCES_EVENT,
  OPT_OUT_EVENT,
  applyOptOutFromUrl,
  clearOptOut,
  isOptedOut,
  clearAmplitudeStorage,
  contactChannel,
  readConsent,
  saveConsent,
  startAmplitude,
  stopAmplitude,
  type Consent,
} from "@/lib/analytics";

export interface ConsentText {
  title: string;
  text: string;
  accept: string;
  decline: string;
  close: string;
  /** Aviso rápido depois de abrir o site com ?nao-contar. */
  optOutDone: string;
}

export interface OptOutText {
  /** Rodapé, só no navegador marcado: "Não contando este navegador". */
  on: string;
  /** Link para desligar a marca: "voltar a contar". */
  undo: string;
}

/**
 * Aviso de cookies. Sem resposta, nada do Amplitude carrega. "Aceitar" liga a
 * medição de cliques e cidade; "Recusar" mantém só a contagem anônima da Vercel.
 * O link "Cookies" do rodapé reabre o aviso para mudar a escolha.
 */
export default function CookieConsent({ text }: { text: ConsentText }) {
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState<Consent | null>(null);
  const [toast, setToast] = useState(false);

  useEffect(() => {
    if (!AMPLITUDE_API_KEY) return;
    // "Não me conte": navegador marcado não mede nem vê o aviso de cookies.
    if (applyOptOutFromUrl()) {
      setToast(true);
      window.setTimeout(() => setToast(false), 5000);
    }
    const setup = () => {
      if (isOptedOut()) {
        setOpen(false);
        clearAmplitudeStorage();
        return;
      }
      const saved = readConsent();
      setCurrent(saved);
      if (saved === "granted") void startAmplitude();
      else if (saved === null) setOpen(true);
      else clearAmplitudeStorage();
    };
    setup();

    const reopen = () => {
      if (!isOptedOut()) setOpen(true);
    };
    window.addEventListener(OPEN_PREFERENCES_EVENT, reopen);
    window.addEventListener(OPT_OUT_EVENT, setup);

    // Cliques nos contatos viram um evento com nome claro, além do clique automático.
    const onClick = (event: MouseEvent) => {
      if (readConsent() !== "granted") return;
      const link = (event.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      const channel = link ? contactChannel(link.href) : null;
      if (!channel) return;
      void startAmplitude().then((amplitude) =>
        amplitude?.track("Contato clicado", { canal: channel, pagina: location.pathname }),
      );
    };
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener(OPEN_PREFERENCES_EVENT, reopen);
      window.removeEventListener(OPT_OUT_EVENT, setup);
      document.removeEventListener("click", onClick, true);
    };
  }, []);

  if (!AMPLITUDE_API_KEY) return null;
  if (!open) {
    return toast ? (
      <div
        role="status"
        className="fixed inset-x-0 bottom-0 z-[70] flex justify-center px-4 pb-[max(1rem,env(safe-area-inset-bottom))]"
      >
        <p className="rounded-full border border-line-strong bg-surface-2/95 px-4 py-2 text-sm text-fg shadow-2xl backdrop-blur">
          {text.optOutDone}
        </p>
      </div>
    ) : null;
  }

  const choose = (value: Consent) => {
    saveConsent(value);
    setCurrent(value);
    setOpen(false);
    if (value === "granted") void startAmplitude();
    else void stopAmplitude();
  };

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-labelledby="cookie-title"
      className="fixed inset-x-0 bottom-0 z-[70] px-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6"
    >
      <div className="mx-auto flex max-w-3xl flex-col gap-4 rounded-2xl border border-line-strong bg-surface-2/95 p-5 shadow-2xl backdrop-blur sm:flex-row sm:items-center sm:gap-6">
        <div className="min-w-0 flex-1">
          <p id="cookie-title" className="font-mono text-[11px] tracking-[0.14em] text-cyan uppercase">
            {text.title}
          </p>
          <p className="mt-2 text-sm leading-relaxed text-muted">{text.text}</p>
        </div>
        <div className="flex shrink-0 gap-2">
          <button
            type="button"
            onClick={() => choose("denied")}
            className="rounded-full border border-line-strong px-4 py-2 text-sm text-fg transition-colors hover:border-accent"
          >
            {text.decline}
          </button>
          <button
            type="button"
            onClick={() => choose("granted")}
            className="rounded-full bg-accent px-4 py-2 text-sm font-semibold text-on-accent transition-transform hover:-translate-y-0.5"
          >
            {text.accept}
          </button>
          {current !== null ? (
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={text.close}
              className="rounded-full px-2 text-lg text-muted hover:text-fg"
            >
              ×
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

/**
 * Link do rodapé que reabre o aviso. No navegador marcado com "não me conte",
 * mostra que ele não está sendo contado e oferece voltar a contar.
 */
export function CookiePreferencesButton({ label, optOut }: { label: string; optOut: OptOutText }) {
  const [optedOut, setOptedOut] = useState(false);
  useEffect(() => {
    const sync = () => setOptedOut(isOptedOut());
    sync();
    window.addEventListener(OPT_OUT_EVENT, sync);
    return () => window.removeEventListener(OPT_OUT_EVENT, sync);
  }, []);

  if (!AMPLITUDE_API_KEY) return null;
  if (optedOut) {
    return (
      <span className="flex flex-wrap items-center gap-x-2">
        <span className="text-cyan">{optOut.on}</span>
        <span aria-hidden="true">·</span>
        <button type="button" onClick={clearOptOut} className="uppercase transition-colors hover:text-cyan">
          {optOut.undo}
        </button>
      </span>
    );
  }
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event(OPEN_PREFERENCES_EVENT))}
      className="font-mono text-[11px] tracking-[0.1em] text-faint uppercase transition-colors hover:text-cyan"
    >
      {label}
    </button>
  );
}

/**
 * Medição de uso com Amplitude, ligada só depois que o visitante aceita os cookies.
 *
 * A Vercel Web Analytics continua contando visitas sem cookies para todo mundo.
 * O Amplitude acrescenta cliques, caminho dentro do site, retorno e cidade/estado,
 * mas guarda um identificador no navegador: por isso só carrega com o "Aceitar".
 */

/**
 * "Não me conte": abrir o site com ?nao-contar marca este navegador, que deixa de
 * contar na Vercel e no Amplitude. Serve para o Luis não inflar as próprias visitas.
 */
export const OPT_OUT_PARAM = "nao-contar";
const OPT_OUT_KEY = "analytics-opt-out";
export const OPT_OUT_EVENT = "analytics-opt-out-change";

/** Liga a marca se o endereço trouxer ?nao-contar. Devolve true quando acabou de ligar. */
export function applyOptOutFromUrl(): boolean {
  try {
    const url = new URL(location.href);
    if (!url.searchParams.has(OPT_OUT_PARAM)) return false;
    localStorage.setItem(OPT_OUT_KEY, new Date().toISOString());
    url.searchParams.delete(OPT_OUT_PARAM);
    history.replaceState(history.state, "", url.pathname + url.search + url.hash);
    return true;
  } catch {
    return false;
  }
}

export function isOptedOut(): boolean {
  try {
    return new URLSearchParams(location.search).has(OPT_OUT_PARAM) || localStorage.getItem(OPT_OUT_KEY) !== null;
  } catch {
    return false;
  }
}

export function clearOptOut() {
  try {
    localStorage.removeItem(OPT_OUT_KEY);
  } catch {
    /* sem armazenamento: nada a desfazer */
  }
  window.dispatchEvent(new Event(OPT_OUT_EVENT));
}

/** Lighthouse, PageSpeed e navegadores automáticos (testes) não contam como visita. */
export function isAutomated(): boolean {
  try {
    return navigator.webdriver === true || /HeadlessChrome|Chrome-Lighthouse|Lighthouse|PageSpeed|Puppeteer|Playwright/i.test(navigator.userAgent);
  } catch {
    return false;
  }
}

/** Só mede quem não marcou "não me conte" e não é um teste automático. */
export function shouldMeasure(): boolean {
  return !isOptedOut() && !isAutomated();
}

/** Chave pública do projeto no Amplitude (fica no código do site por natureza; não é segredo). */
export const AMPLITUDE_API_KEY = "0ff86441d30d6ffbb7abb5aa482b348d";

const CONSENT_KEY = "analytics-consent";
export const OPEN_PREFERENCES_EVENT = "open-cookie-preferences";

export type Consent = "granted" | "denied";

export function readConsent(): Consent | null {
  try {
    const raw = localStorage.getItem(CONSENT_KEY);
    if (!raw) return null;
    const { value } = JSON.parse(raw) as { value?: string };
    return value === "granted" || value === "denied" ? value : null;
  } catch {
    return null;
  }
}

export function saveConsent(value: Consent) {
  try {
    localStorage.setItem(CONSENT_KEY, JSON.stringify({ value, at: new Date().toISOString() }));
  } catch {
    /* navegador sem armazenamento: o aviso volta na próxima visita */
  }
}

let started: Promise<typeof import("@amplitude/analytics-browser") | null> | null = null;

/**
 * Só o site oficial mede. Testes locais e previews da Vercel (outros endereços
 * *.vercel.app) mostram o aviso normalmente, mas não enviam nada ao Amplitude.
 */
const PRODUCTION_HOST = "portfolio-luis-claudio-lopes-da-cruz-projects.vercel.app";
function isProductionSite() {
  const host = location.hostname;
  if (host === "localhost" || host === "127.0.0.1" || host === "[::1]") return false;
  return host === PRODUCTION_HOST || !host.endsWith(".vercel.app");
}

/** Carrega e inicia o Amplitude (uma vez). Sem chave configurada ou fora do site oficial, não faz nada. */
export function startAmplitude() {
  if (!AMPLITUDE_API_KEY || !isProductionSite() || !shouldMeasure()) return Promise.resolve(null);
  if (!started) {
    started = import("@amplitude/analytics-browser").then((amplitude) => {
      amplitude.init(AMPLITUDE_API_KEY, {
        autocapture: {
          attribution: true,
          pageViews: true,
          sessions: true,
          formInteractions: false,
          fileDownloads: true,
          elementInteractions: true,
        },
      });
      return amplitude;
    });
  }
  return started;
}

/**
 * Desliga a coleta e apaga o identificador do Amplitude neste navegador.
 * Se o Amplitude já estava rodando, recarrega a página: assim ele não volta a
 * gravar o identificador, e a nova página abre sem ele.
 */
export async function stopAmplitude() {
  const amplitude = await (started ?? Promise.resolve(null));
  if (amplitude) amplitude.setOptOut(true);
  clearAmplitudeStorage();
  if (amplitude) location.reload();
}

/** Apaga o que o Amplitude tiver deixado neste navegador. */
export function clearAmplitudeStorage() {
  try {
    for (const key of Object.keys(localStorage)) if (key.startsWith("AMP_")) localStorage.removeItem(key);
    for (const c of document.cookie.split(";")) {
      const name = c.split("=")[0].trim();
      if (name.startsWith("AMP_")) document.cookie = `${name}=; Max-Age=0; path=/`;
    }
  } catch {
    /* nada a limpar */
  }
}

/** Canal de contato de um link, para o evento "Contato clicado". */
export function contactChannel(href: string): string | null {
  if (href.startsWith("mailto:")) return "e-mail";
  if (href.includes("linkedin.com")) return "LinkedIn";
  if (href.includes("github.com")) return "GitHub";
  return null;
}

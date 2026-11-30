"use client";

import { Analytics } from "@vercel/analytics/next";
import { shouldMeasure } from "@/lib/analytics";

/**
 * Contagem de visitas da Vercel (sem cookies e sem guardar IP; só em produção).
 * Não envia nada de navegadores marcados com "não me conte" nem de testes automáticos.
 */
export default function SiteAnalytics() {
  return <Analytics beforeSend={(event) => (shouldMeasure() ? event : null)} />;
}

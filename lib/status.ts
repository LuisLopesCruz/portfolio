import { OTHER_WORKS, PROJECTS } from "@/content/shared";

/**
 * Sistemas com status ao vivo: os que estão "No ar" e têm endereço externo.
 * A checagem roda no servidor da Vercel (o navegador do visitante seria barrado
 * pelos outros domínios) e é refeita a cada 10 minutos.
 */
export const STATUS_TARGETS: { id: string; url: string }[] = [
  ...PROJECTS.filter((p) => p.status === "live" && typeof p.link === "string").map((p) => ({ id: p.id, url: p.link as string })),
  ...OTHER_WORKS.filter((w) => w.status === "live" && typeof w.link === "string").map((w) => ({ id: w.id, url: w.link as string })),
];

export interface StatusItem {
  id: string;
  /** Respondeu sem erro do servidor dentro do tempo limite. */
  up: boolean;
}

export interface StatusReport {
  checkedAt: string;
  items: StatusItem[];
}

export const STATUS_PATH = "/api/status";

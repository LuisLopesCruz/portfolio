import { STATUS_TARGETS, type StatusReport } from "@/lib/status";

// Resposta estática, refeita no máximo a cada 10 minutos (sem custo a cada visita).
export const dynamic = "force-static";
export const revalidate = 600;

async function check(url: string): Promise<boolean> {
  try {
    const res = await fetch(url, {
      method: "GET",
      redirect: "follow",
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
      headers: { "user-agent": "Mozilla/5.0 (compatible; portfolio-status/1.0)" },
    });
    await res.body?.cancel();
    // Até 4xx conta como no ar: o site respondeu (um bloqueio a robôs não é queda).
    return res.status < 500;
  } catch {
    return false;
  }
}

export async function GET() {
  const items = await Promise.all(STATUS_TARGETS.map(async (t) => ({ id: t.id, up: await check(t.url) })));
  const report: StatusReport = { checkedAt: new Date().toISOString(), items };
  return Response.json(report);
}

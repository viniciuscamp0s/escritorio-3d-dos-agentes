// O estado ao vivo dos agentes, lido de status.json (ou da URL em config/identidade.ts) a cada 10 s.
// Vitrine honesta: sem arquivo, ou arquivo velho, todo agente fica "livre" e o HUD avisa. Nada é simulado.
import { IDENTIDADE } from "../config/identidade";

export type Estado = "livre" | "trabalhando" | "esperando" | "erro";
export type StatusDoAgente = { estado: Estado; tarefa?: string };
export type Status = {
  aoVivo: boolean;
  aviso?: string;
  atualizadoEm?: string;
  agentes: Record<string, StatusDoAgente>;
};

const ESTADOS: Estado[] = ["livre", "trabalhando", "esperando", "erro"];
const VELHO_MS = 5 * 60_000;

export function interpretarStatus(dados: unknown, agora = Date.now()): Status {
  const d = dados as { atualizadoEm?: unknown; agentes?: unknown };
  if (!d || typeof d !== "object" || typeof d.agentes !== "object" || d.agentes === null) {
    return { aoVivo: false, aviso: "sem status ao vivo", agentes: {} };
  }
  const agentes: Record<string, StatusDoAgente> = {};
  for (const [id, v] of Object.entries(d.agentes as Record<string, unknown>)) {
    const x = v as { estado?: unknown; tarefa?: unknown };
    const estado = ESTADOS.includes(x?.estado as Estado) ? (x.estado as Estado) : "livre";
    agentes[id] = { estado, tarefa: typeof x?.tarefa === "string" ? x.tarefa.slice(0, 140) : undefined };
  }
  const quando = typeof d.atualizadoEm === "string" ? Date.parse(d.atualizadoEm) : Number.NaN;
  if (Number.isNaN(quando) || agora - quando > VELHO_MS) {
    return { aoVivo: false, aviso: "status parado há mais de 5 min", atualizadoEm: d.atualizadoEm as string, agentes: {} };
  }
  return { aoVivo: true, atualizadoEm: d.atualizadoEm as string, agentes };
}

export function estadoDe(status: Status, id: string): StatusDoAgente {
  return status.agentes[id] ?? { estado: "livre" };
}

export function vigiarStatus(aoMudar: (s: Status) => void): () => void {
  let parado = false;
  let ultimo = "";
  async function ler() {
    let s: Status;
    try {
      const r = await fetch(IDENTIDADE.urlDoStatus, { cache: "no-store" });
      s = r.ok ? interpretarStatus(await r.json()) : interpretarStatus(null);
    } catch {
      s = interpretarStatus(null);
    }
    const chave = JSON.stringify(s);
    if (!parado && chave !== ultimo) {
      ultimo = chave;
      aoMudar(s);
    }
  }
  void ler();
  const t = setInterval(ler, IDENTIDADE.intervaloDoStatusMs);
  return () => {
    parado = true;
    clearInterval(t);
  };
}

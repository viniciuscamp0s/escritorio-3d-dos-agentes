// Desenha a planta num canvas 2D (minimapa e planta 2D usam o mesmo desenho). Sem WebGL, sem three.
import { IDENTIDADE } from "../../config/identidade";
import type { Agente } from "../agentes";
import type { Planta, Ponto } from "../planta";
import { estadoDe, type Status } from "../status";

const C = IDENTIDADE.cores;

export type Transformacao = { escala: number; ox: number; oy: number; girado: boolean };

/** Ajusta a planta ao canvas. `girado` deita a planta (recepção à esquerda) quando o canvas é mais largo que alto. */
export function ajustar(planta: Planta, w: number, h: number, margem = 8): Transformacao {
  const L = planta.limites;
  const pw = L.x1 - L.x0;
  const ph = L.z1 - L.z0;
  const girado = w > h * 1.15;
  const [lw, lh] = girado ? [ph, pw] : [pw, ph];
  const escala = Math.min((w - margem * 2) / lw, (h - margem * 2) / lh);
  return { escala, ox: (w - lw * escala) / 2, oy: (h - lh * escala) / 2, girado };
}

export function paraTela(planta: Planta, t: Transformacao, p: Ponto): [number, number] {
  const L = planta.limites;
  if (t.girado) return [t.ox + (L.z1 - p.z) * t.escala, t.oy + (p.x - L.x0) * t.escala];
  return [t.ox + (p.x - L.x0) * t.escala, t.oy + (p.z - L.z0) * t.escala];
}

export function daTela(planta: Planta, t: Transformacao, sx: number, sy: number): Ponto {
  const L = planta.limites;
  if (t.girado) return { x: L.x0 + (sy - t.oy) / t.escala, z: L.z1 - (sx - t.ox) / t.escala };
  return { x: L.x0 + (sx - t.ox) / t.escala, z: L.z0 + (sy - t.oy) / t.escala };
}

export function desenharPlanta(
  ctx: CanvasRenderingContext2D,
  planta: Planta,
  t: Transformacao,
  agentes: Agente[],
  status: Status,
  visitante: { p: Ponto; rumo: number } | null,
  comNomes: boolean,
) {
  const ret = (x0: number, x1: number, z0: number, z1: number) => {
    const [ax, ay] = paraTela(planta, t, { x: x0, z: z0 });
    const [bx, by] = paraTela(planta, t, { x: x1, z: z1 });
    return [Math.min(ax, bx), Math.min(ay, by), Math.abs(bx - ax), Math.abs(by - ay)] as const;
  };
  ctx.fillStyle = C.chao;
  for (const c of [planta.recepcao, planta.corredor, planta.reuniao]) ctx.fillRect(...ret(c.x0, c.x1, c.z0, c.z1));
  for (const sala of planta.salas) {
    const a = agentes.find((x) => x.id === sala.agente);
    const e = estadoDe(status, sala.agente);
    ctx.fillStyle = C.parede;
    ctx.fillRect(...ret(sala.x0, sala.x1, sala.z0, sala.z1));
    const [hx, hy] = paraTela(planta, t, sala.head);
    ctx.beginPath();
    ctx.arc(hx, hy, Math.max(3, t.escala * 0.55), 0, Math.PI * 2);
    ctx.fillStyle = C.estados[e.estado];
    ctx.fill();
    if (comNomes && a) {
      const [cx, cy] = paraTela(planta, t, { x: (sala.x0 + sala.x1) / 2, z: (sala.z0 + sala.z1) / 2 });
      ctx.fillStyle = C.textoEscuro;
      ctx.font = `600 ${Math.max(11, Math.min(16, t.escala * 0.9))}px ${IDENTIDADE.fonte}`;
      ctx.textAlign = "center";
      ctx.fillText(a.nome, cx, cy - t.escala * 0.4, t.escala * 7);
      ctx.globalAlpha = 0.65;
      ctx.font = `400 ${Math.max(10, Math.min(13, t.escala * 0.7))}px ${IDENTIDADE.fonte}`;
      ctx.fillText(e.tarefa ?? e.estado, cx, cy + t.escala * 0.8, t.escala * 7);
      ctx.globalAlpha = 1;
    }
  }
  if (comNomes) {
    ctx.fillStyle = C.textoEscuro;
    ctx.textAlign = "center";
    ctx.font = `600 13px ${IDENTIDADE.fonte}`;
    const r = planta.recepcao;
    const m = planta.reuniao;
    ctx.fillText("Recepção", ...paraTela(planta, t, { x: 0, z: (r.z0 + r.z1) / 2 }));
    ctx.fillText("Sala de reunião", ...paraTela(planta, t, { x: 0, z: (m.z0 + m.z1) / 2 }));
  }
  for (const s of planta.paredes) {
    ctx.strokeStyle = s.vidro ? C.vidro : s.movel ? C.madeira : C.grafite;
    ctx.lineWidth = s.movel ? 1 : Math.max(1.5, t.escala * 0.12);
    ctx.beginPath();
    ctx.moveTo(...paraTela(planta, t, s.a));
    ctx.lineTo(...paraTela(planta, t, s.b));
    ctx.stroke();
  }
  if (visitante) {
    const [x, y] = paraTela(planta, t, visitante.p);
    const fx = visitante.p.x - Math.sin(visitante.rumo) * 1.6;
    const fz = visitante.p.z - Math.cos(visitante.rumo) * 1.6;
    const [ax, ay] = paraTela(planta, t, { x: fx, z: fz });
    ctx.strokeStyle = C.acento;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(ax, ay);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = C.acento;
    ctx.fill();
  }
}

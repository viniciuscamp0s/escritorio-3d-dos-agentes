// Textos pintados em canvas para placas e telas (CanvasTexture). Toda cor vem de config/identidade.ts.
import * as THREE from "three";
import { IDENTIDADE } from "../../config/identidade";

const C = IDENTIDADE.cores;

export type Pintura = { textura: THREE.CanvasTexture; ctx: CanvasRenderingContext2D; w: number; h: number };

export function novaPintura(w: number, h: number): Pintura {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d") as CanvasRenderingContext2D;
  const textura = new THREE.CanvasTexture(canvas);
  textura.colorSpace = THREE.SRGBColorSpace;
  textura.anisotropy = 4;
  return { textura, ctx, w, h };
}

function fonte(px: number, peso = 600) {
  return `${peso} ${px}px ${IDENTIDADE.fonte}`;
}

function quebrar(ctx: CanvasRenderingContext2D, texto: string, largura: number, maxLinhas: number): string[] {
  const linhas: string[] = [];
  let atual = "";
  for (const p of texto.split(/\s+/)) {
    const tentativa = atual ? `${atual} ${p}` : p;
    if (ctx.measureText(tentativa).width > largura && atual) {
      linhas.push(atual);
      atual = p;
      if (linhas.length === maxLinhas) break;
    } else atual = tentativa;
  }
  if (linhas.length < maxLinhas && atual) linhas.push(atual);
  return linhas;
}

/** A placa acesa sobre a porta: nome do agente e o ponto do estado. */
export function pintarPlaca(p: Pintura, nome: string, corAcento: string, corEstado: string) {
  const { ctx, w, h } = p;
  ctx.fillStyle = C.tela;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = corAcento;
  ctx.fillRect(0, h - 10, w, 10);
  ctx.fillStyle = C.textoClaro;
  ctx.font = fonte(h * 0.42);
  ctx.textBaseline = "middle";
  ctx.textAlign = "center";
  ctx.fillText(nome, w / 2 + 18, h * 0.47, w - 90);
  const tw = Math.min(ctx.measureText(nome).width, w - 90);
  ctx.beginPath();
  ctx.arc(w / 2 - tw / 2 - 18, h * 0.47, h * 0.11, 0, Math.PI * 2);
  ctx.fillStyle = corEstado;
  ctx.fill();
  p.textura.needsUpdate = true;
}

/** A tela do fundo da sala: nome, papel, estado e tarefa. */
export function pintarTelaDaSala(
  p: Pintura,
  nome: string,
  papel: string,
  estado: string,
  tarefa: string | undefined,
  corAcento: string,
  corEstado: string,
) {
  const { ctx, w, h } = p;
  ctx.fillStyle = C.tela;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = corAcento;
  ctx.fillRect(40, 40, 8, h - 80);
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = C.textoClaro;
  ctx.font = fonte(64, 700);
  ctx.fillText(nome, 80, 120, w - 120);
  ctx.globalAlpha = 0.7;
  ctx.font = fonte(34, 500);
  ctx.fillText(papel, 80, 172, w - 120);
  ctx.globalAlpha = 1;
  ctx.beginPath();
  ctx.arc(94, 250, 14, 0, Math.PI * 2);
  ctx.fillStyle = corEstado;
  ctx.fill();
  ctx.fillStyle = C.textoClaro;
  ctx.font = fonte(38, 600);
  ctx.fillText(estado, 122, 263);
  ctx.globalAlpha = 0.85;
  ctx.font = fonte(32, 400);
  const linhas = quebrar(ctx, tarefa ?? "", w - 130, 3);
  linhas.forEach((l, i) => ctx.fillText(l, 80, 330 + i * 44));
  ctx.globalAlpha = 1;
  p.textura.needsUpdate = true;
}

export type LinhaDoTelao = { nome: string; estado: string; cor: string; tarefa?: string };

/** O telão da sala de reunião: o resumo de todos. */
export function pintarTelao(p: Pintura, titulo: string, aviso: string | undefined, linhas: LinhaDoTelao[]) {
  const { ctx, w, h } = p;
  ctx.fillStyle = C.tela;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = C.acento;
  ctx.fillRect(0, 0, w, 10);
  ctx.textAlign = "left";
  ctx.fillStyle = C.textoClaro;
  ctx.font = fonte(54, 700);
  ctx.fillText(titulo, 60, 100, w - 120);
  ctx.font = fonte(28, 500);
  ctx.globalAlpha = 0.7;
  ctx.fillText(aviso ?? "status ao vivo", 60, 145, w - 120);
  ctx.globalAlpha = 1;
  const colunas = linhas.length > 6 ? 2 : 1;
  const porColuna = Math.ceil(linhas.length / colunas);
  const larguraCol = (w - 120) / colunas;
  const alturaLinha = Math.min(90, (h - 210) / porColuna);
  linhas.forEach((l, i) => {
    const col = Math.floor(i / porColuna);
    const lin = i % porColuna;
    const x = 60 + col * larguraCol;
    const y = 210 + lin * alturaLinha;
    ctx.beginPath();
    ctx.arc(x + 14, y + 22, 12, 0, Math.PI * 2);
    ctx.fillStyle = l.cor;
    ctx.fill();
    ctx.fillStyle = C.textoClaro;
    ctx.font = fonte(34, 650);
    ctx.fillText(`${l.nome} · ${l.estado}`, x + 40, y + 34, larguraCol - 60);
    if (l.tarefa) {
      ctx.globalAlpha = 0.7;
      ctx.font = fonte(24, 400);
      ctx.fillText(l.tarefa, x + 40, y + 66, larguraCol - 60);
      ctx.globalAlpha = 1;
    }
  });
  p.textura.needsUpdate = true;
}

// O app: HUD em DOM puro, escolha entre 3D e planta 2D, painel do agente e status ao vivo.
// three só entra por import() dinâmico de ./cena/index (teste de isolamento confere).
import { IDENTIDADE } from "../config/identidade";
import { AGENTES, type Agente } from "./agentes";
import { ajustar, daTela, desenharPlanta } from "./hud/desenho";
import { criarJoystick } from "./hud/joystick";
import { gerarPlanta, zonaEm, type Ponto } from "./planta";
import { estadoDe, vigiarStatus, type Status } from "./status";
import "./estilo.css";

type CenaApi = import("./cena/index").Cena;

const C = IDENTIDADE.cores;
const raiz = document.documentElement.style;
// As cores do HUD vêm de config/identidade.ts (variáveis CSS).
raiz.setProperty("--acento", C.acento);
raiz.setProperty("--fundo", C.fundo);
raiz.setProperty("--painel", C.painel);
raiz.setProperty("--texto", C.textoEscuro);
raiz.setProperty("--grafite", C.grafite);
raiz.setProperty("--fonte", IDENTIDADE.fonte);
document.title = IDENTIDADE.nomeDaEmpresa;

const planta = gerarPlanta(AGENTES.map((a) => a.id));
const agentePorId = new Map(AGENTES.map((a) => [a.id, a]));
const nomeDaZona = (z: string) =>
  z === "recepcao" ? "Recepção" : z === "corredor" ? "Corredor" : z === "reuniao" ? "Sala de reunião" : `Sala: ${agentePorId.get(z)?.nome ?? z}`;

const reduzido = matchMedia("(prefers-reduced-motion: reduce)").matches;
const toque = matchMedia("(pointer: coarse)").matches;

// ---------- DOM ----------
const app = document.getElementById("app") as HTMLElement;
app.innerHTML = `
  <div class="palco" id="palco"></div>
  <header class="topo">
    <div class="marca">${esc(IDENTIDADE.nomeDaEmpresa)}</div>
    <div class="zona" id="zona">Recepção</div>
    <div class="acoes">
      <select id="ir" aria-label="Ir até a sala de"></select>
      <button id="panorama" type="button" title="Vista panorâmica">Vista de cima</button>
      <button id="modo" type="button">Planta 2D</button>
    </div>
  </header>
  <div class="aviso" id="aviso" hidden></div>
  <canvas class="minimapa" id="minimapa" width="180" height="240" aria-label="Minimapa: clique para ir"></canvas>
  <aside class="painel" id="painel" hidden></aside>
  <div class="dica" id="dica">${toque ? "Joystick para andar · arraste para olhar · toque numa sala" : "WASD ou setas para andar · arraste para olhar · clique numa sala"}</div>
  <div class="toast" id="toast" hidden></div>
`;
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const palco = $("palco");
const elZona = $("zona");
const elAviso = $("aviso");
const elIr = $<HTMLSelectElement>("ir");
const elPanorama = $<HTMLButtonElement>("panorama");
const elModo = $<HTMLButtonElement>("modo");
const elPainel = $("painel");
const elMini = $<HTMLCanvasElement>("minimapa");
const elToast = $("toast");

function esc(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);
}

elIr.innerHTML =
  `<option value="">Ir até a sala de…</option>` +
  AGENTES.map((a) => `<option value="${a.id}">${esc(a.nome)}</option>`).join("") +
  `<option value="reuniao">Sala de reunião</option><option value="recepcao">Recepção</option>`;

// ---------- estado ----------
let status: Status = { aoVivo: false, aviso: "sem status ao vivo", agentes: {} };
let cena: CenaApi | null = null;
let modo: "3d" | "2d" = "3d";
let visitante: { p: Ponto; rumo: number } = { p: { x: planta.entrada.x, z: planta.entrada.z }, rumo: 0 };
let agenteAberto: string | null = null;
let pararJoystick: (() => void) | null = null;
let destinoPendente: string | null = null; // pedido antes do 3D terminar de carregar

function irPara(d: string) {
  if (modo === "3d") abrirPainel(null); // fecha o cartão anterior; o novo abre ao chegar
  if (modo === "3d" && cena) cena.irAte(d);
  else if (modo === "3d") destinoPendente = d;
  else if (agentePorId.has(d)) abrirPainel(d);
}

function lerPreferencia(): "3d" | "2d" | null {
  try {
    const v = localStorage.getItem("escritorio3d.modo");
    return v === "2d" || v === "3d" ? v : null;
  } catch {
    return null;
  }
}
function gravarPreferencia(v: "3d" | "2d") {
  try {
    localStorage.setItem("escritorio3d.modo", v);
  } catch {
    /* sem armazenamento: segue */
  }
}

function aparelhoFraco(): boolean {
  const nav = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
  if (nav.connection?.saveData) return true;
  if (typeof nav.deviceMemory === "number" && nav.deviceMemory <= 2) return true;
  if ((navigator.hardwareConcurrency ?? 4) <= 2) return true;
  return false;
}
function temWebGL(): boolean {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

// ---------- painel do agente ----------
function abrirPainel(id: string | null) {
  agenteAberto = id;
  const a = id ? agentePorId.get(id) : undefined;
  if (!a) {
    elPainel.hidden = true;
    return;
  }
  elPainel.hidden = false;
  pintarPainel(a);
}
function pintarPainel(a: Agente) {
  const e = estadoDe(status, a.id);
  const cor = C.estados[e.estado];
  elPainel.innerHTML = `
    <button class="fechar" id="fechar" type="button" aria-label="Fechar">×</button>
    <div class="cartao-topo" style="--cor:${a.acento ?? C.acento}">
      <h2>${esc(a.nome)}</h2>
      <p class="papel">${esc(a.papel)}</p>
    </div>
    <div class="estado"><span class="ponto" style="background:${cor}"></span>${esc(e.estado)}${
      e.tarefa ? ` · <span class="tarefa">${esc(e.tarefa)}</span>` : ""
    }${status.aoVivo ? "" : ` <em class="sem-status">(${esc(status.aviso ?? "sem status ao vivo")})</em>`}</div>
    <p>${esc(a.descricao)}</p>
    ${a.oQueFaz.length ? `<h3>O que faz</h3><ul>${a.oQueFaz.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}
    ${a.comoInstalar ? `<h3>Como instalar</h3><p>${esc(a.comoInstalar)}</p>` : ""}
    ${a.repositorio ? `<a class="repo" href="${esc(a.repositorio)}" target="_blank" rel="noopener noreferrer">Abrir o repositório</a>` : ""}
  `;
  $("fechar").onclick = () => abrirPainel(null);
}

// ---------- minimapa ----------
function desenharMinimapa() {
  const ctx = elMini.getContext("2d");
  if (!ctx) return;
  const w = elMini.width;
  const h = elMini.height;
  ctx.clearRect(0, 0, w, h);
  desenharPlanta(ctx, planta, ajustar(planta, w, h), AGENTES, status, visitante, false);
}
function destinoDoPonto(p: Ponto): string | null {
  const z = zonaEm(planta, p);
  return z === "corredor" ? null : z;
}
elMini.addEventListener("click", (e) => {
  const r = elMini.getBoundingClientRect();
  const t = ajustar(planta, elMini.width, elMini.height);
  const p = daTela(planta, t, ((e.clientX - r.left) / r.width) * elMini.width, ((e.clientY - r.top) / r.height) * elMini.height);
  const d = destinoDoPonto(p);
  if (!d) return;
  irPara(d);
});

// ---------- planta 2D (sem WebGL) ----------
let canvas2d: HTMLCanvasElement | null = null;
let ro2d: ResizeObserver | null = null;
function desenhar2D() {
  if (!canvas2d) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = palco.clientWidth;
  const h = palco.clientHeight;
  canvas2d.width = w * dpr;
  canvas2d.height = h * dpr;
  const ctx = canvas2d.getContext("2d") as CanvasRenderingContext2D;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = C.fundo;
  ctx.fillRect(0, 0, w, h);
  desenharPlanta(ctx, planta, ajustar(planta, w, h - 70, 24), AGENTES, status, null, true);
}
function ligar2D() {
  canvas2d = document.createElement("canvas");
  canvas2d.className = "planta2d";
  canvas2d.style.top = "70px";
  palco.appendChild(canvas2d);
  canvas2d.addEventListener("click", (e) => {
    if (!canvas2d) return;
    const r = canvas2d.getBoundingClientRect();
    const t = ajustar(planta, palco.clientWidth, palco.clientHeight - 70, 24);
    const d = destinoDoPonto(daTela(planta, t, e.clientX - r.left, e.clientY - r.top));
    if (d && agentePorId.has(d)) abrirPainel(d);
  });
  ro2d = new ResizeObserver(desenhar2D);
  ro2d.observe(palco);
  desenhar2D();
}
function desligar2D() {
  ro2d?.disconnect();
  canvas2d?.remove();
  canvas2d = null;
}

// ---------- 3D ----------
async function ligar3D() {
  palco.classList.add("carregando");
  try {
    const { criarCena } = await import("./cena/index");
    if (modo !== "3d") return;
    cena = criarCena({
      container: palco,
      planta,
      agentes: AGENTES,
      reduzido,
      aoMudarZona: (z) => {
        elZona.textContent = nomeDaZona(z);
      },
      aoEscolherAgente: (id) => abrirPainel(id),
      aoMover: (p, rumo) => {
        visitante = { p, rumo };
      },
      aoFpsBaixo: () => mostrarToast("O 3D está lento neste aparelho.", "Usar a planta 2D", () => trocarModo("2d")),
    });
    cena.definirStatus(status);
    if (destinoPendente) {
      cena.irAte(destinoPendente);
      destinoPendente = null;
    }
    if (toque) pararJoystick = criarJoystick(app, (x, y) => cena?.definirJoystick(x, y));
  } catch (erro) {
    console.error(erro);
    trocarModo("2d");
    mostrarToast("Não deu para abrir o 3D aqui. Mostrando a planta 2D.");
  } finally {
    palco.classList.remove("carregando");
  }
}
function desligar3D() {
  cena?.destruir();
  cena = null;
  pararJoystick?.();
  pararJoystick = null;
}

function trocarModo(m: "3d" | "2d") {
  if (m === modo && (m === "2d" ? canvas2d : cena)) return;
  modo = m;
  gravarPreferencia(m);
  document.body.dataset.modo = m;
  elModo.textContent = m === "3d" ? "Planta 2D" : "Ver em 3D";
  elPanorama.hidden = m === "2d";
  if (m === "2d") $("dica").textContent = "Clique numa sala para ver o agente";
  if (m === "2d") {
    desligar3D();
    ligar2D();
    elZona.textContent = "Planta";
  } else {
    desligar2D();
    void ligar3D();
  }
}

// ---------- toast ----------
function mostrarToast(texto: string, acao?: string, aoClicar?: () => void) {
  elToast.hidden = false;
  elToast.innerHTML = `<span>${esc(texto)}</span>${acao ? `<button type="button" id="toast-acao">${esc(acao)}</button>` : ""}<button type="button" id="toast-fechar" aria-label="Fechar">×</button>`;
  if (acao && aoClicar)
    $("toast-acao").onclick = () => {
      elToast.hidden = true;
      aoClicar();
    };
  $("toast-fechar").onclick = () => {
    elToast.hidden = true;
  };
}

// ---------- ligações ----------
elIr.addEventListener("change", () => {
  const d = elIr.value;
  elIr.value = "";
  if (!d) return;
  irPara(d);
  elIr.blur();
});
elModo.addEventListener("click", () => trocarModo(modo === "3d" ? "2d" : "3d"));
elPanorama.addEventListener("click", () => {
  if (!cena) return;
  const ligado = cena.alternarPanorama();
  elPanorama.textContent = ligado ? "Primeira pessoa" : "Vista de cima";
});
setTimeout(() => $("dica").classList.add("some"), 7000);

vigiarStatus((s) => {
  status = s;
  elAviso.hidden = s.aoVivo;
  elAviso.textContent = s.aviso ?? "";
  cena?.definirStatus(s);
  if (agenteAberto) abrirPainel(agenteAberto);
  desenhar2D();
});

// Minimapa a ~10 quadros por segundo (barato).
setInterval(() => {
  if (!document.hidden) desenharMinimapa();
}, 100);

// Começo: 2D se não há WebGL, se o aparelho é fraco ou se a pessoa escolheu 2D; `?modo=2d|3d` força.
const pedido = new URLSearchParams(location.search).get("modo");
const inicial: "3d" | "2d" =
  pedido === "2d" || pedido === "3d" ? pedido : !temWebGL() || aparelhoFraco() ? "2d" : (lerPreferencia() ?? "3d");
modo = inicial === "3d" ? "2d" : "3d"; // força a troca
trocarModo(inicial);
if (new URLSearchParams(location.search).get("vista") === "panorama" && inicial === "3d") {
  const esperar = setInterval(() => {
    if (cena) {
      clearInterval(esperar);
      elPanorama.click();
    }
  }, 100);
}

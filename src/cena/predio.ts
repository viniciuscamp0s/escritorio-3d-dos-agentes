// O prédio: chão, paredes, vidro, teto, fitas de luz e móveis, montados a partir da planta.
// Geometria estática fundida por material (poucas chamadas de desenho), sem sombra em tempo real.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { IDENTIDADE } from "../../config/identidade";
import { PE_DIREITO, type Caixa, type Planta } from "../planta";

const C = IDENTIDADE.cores;
const ESPESSURA = 0.12;

type Lote = Map<string, THREE.BufferGeometry[]>;

function caixa(lote: Lote, chave: string, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) {
  const g = new THREE.BoxGeometry(Math.max(0.01, x1 - x0), Math.max(0.01, y1 - y0), Math.max(0.01, z1 - z0));
  g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  const lista = lote.get(chave) ?? [];
  lista.push(g);
  lote.set(chave, lista);
}

function parede(lote: Lote, chave: string, ax: number, az: number, bx: number, bz: number, y0: number, y1: number, esp = ESPESSURA) {
  const comp = Math.hypot(bx - ax, bz - az);
  const g = new THREE.BoxGeometry(comp + esp, y1 - y0, esp);
  g.rotateY(-Math.atan2(bz - az, bx - ax));
  g.translate((ax + bx) / 2, (y0 + y1) / 2, (az + bz) / 2);
  const lista = lote.get(chave) ?? [];
  lista.push(g);
  lote.set(chave, lista);
}

function mesaComPes(lote: Lote, c: Caixa, altura = 0.76) {
  caixa(lote, "madeira", c.x0, c.x1, altura - 0.05, altura, c.z0, c.z1);
  const p = 0.04;
  for (const [x, z] of [
    [c.x0 + p, c.z0 + p],
    [c.x1 - p, c.z0 + p],
    [c.x0 + p, c.z1 - p],
    [c.x1 - p, c.z1 - p],
  ]) {
    caixa(lote, "grafite", x - 0.025, x + 0.025, 0, altura - 0.05, z - 0.025, z + 0.025);
  }
}

export type Predio = {
  grupo: THREE.Group;
  teto: THREE.Object3D;
  paredesAltas: THREE.Object3D[];
  chao: THREE.Mesh;
  descartar(): void;
};

export function construirPredio(planta: Planta): Predio {
  const lote: Lote = new Map();
  const { limites: L } = planta;

  // Paredes (opacas e de vidro) e o rodapé grafite. Móveis ficam de fora (desenhados abaixo).
  for (const s of planta.paredes) {
    if (s.movel) continue;
    if (s.vidro) {
      parede(lote, "vidro", s.a.x, s.a.z, s.b.x, s.b.z, 0.08, PE_DIREITO - 0.05, 0.03);
      parede(lote, "grafite", s.a.x, s.a.z, s.b.x, s.b.z, 0, 0.08, 0.08);
      parede(lote, "grafite", s.a.x, s.a.z, s.b.x, s.b.z, PE_DIREITO - 0.08, PE_DIREITO, 0.08);
    } else {
      parede(lote, "parede", s.a.x, s.a.z, s.b.x, s.b.z, 0, PE_DIREITO);
      parede(lote, "grafite", s.a.x, s.a.z, s.b.x, s.b.z, 0, 0.1, ESPESSURA + 0.02);
    }
  }

  // Fita de luz do acento no pé das paredes do corredor e na moldura das portas.
  const zFim = planta.corredor.z0;
  for (const s of [-1, 1]) {
    caixa(lote, "fita", s * 2.9 - 0.02, s * 2.9 + 0.02, 0.02, 0.05, zFim, 0);
    caixa(lote, "fita", s * 2.9 - 0.02, s * 2.9 + 0.02, PE_DIREITO - 0.05, PE_DIREITO - 0.02, zFim, 0);
  }
  for (const sala of planta.salas) {
    const s = sala.lado === "oeste" ? -1 : 1;
    const x = s * 3;
    caixa(lote, "grafite", x - 0.07, x + 0.07, 0, PE_DIREITO, sala.porta.z - 1.15, sala.porta.z - 1.05);
    caixa(lote, "grafite", x - 0.07, x + 0.07, 0, PE_DIREITO, sala.porta.z + 1.05, sala.porta.z + 1.15);
    // Mesa do agente e a moldura da tela no fundo.
    mesaComPes(lote, sala.mesa);
    caixa(lote, "grafite", sala.tela.x - 0.05, sala.tela.x + 0.05, 1.35, 3.05, sala.tela.z - 1.55, sala.tela.z + 1.55);
    // Um vaso simples no canto da frente.
    const vx = s * 3.6;
    caixa(lote, "grafite", vx - 0.22, vx + 0.22, 0, 0.5, sala.z0 + 0.3, sala.z0 + 0.74);
  }

  // Recepção: fita do acento na parede do fundo, balcão, sofá e fita no balcão.
  for (const s of [-1, 1]) caixa(lote, "fita", Math.min(s * 3, s * 11), Math.max(s * 3, s * 11), 1.9, 1.93, 0.07, 0.1);

  const b = planta.balcao;
  caixa(lote, "parede", b.x0, b.x1, 0, 1.05, b.z0, b.z1);
  caixa(lote, "madeira", b.x0 - 0.05, b.x1 + 0.05, 1.05, 1.1, b.z0 - 0.05, b.z1 + 0.05);
  caixa(lote, "fita", b.x0, b.x1, 0.1, 0.13, b.z1 + 0.001, b.z1 + 0.02);
  const so = planta.sofa;
  caixa(lote, "grafite", so.x0, so.x1, 0, 0.45, so.z0, so.z1);
  caixa(lote, "grafite", so.x0, so.x1, 0.45, 0.9, so.z1 - 0.25, so.z1);

  // Reunião: mesa grande e moldura do telão.
  mesaComPes(lote, planta.mesaReuniao);
  const t = planta.telao;
  caixa(lote, "grafite", t.x - t.largura / 2 - 0.08, t.x + t.largura / 2 + 0.08, t.y - t.altura / 2 - 0.08, t.y + t.altura / 2 + 0.08, t.z - 0.06, t.z - 0.01);
  caixa(lote, "fita", -9, 9, 0.02, 0.05, planta.reuniao.z0 + 0.07, planta.reuniao.z0 + 0.1);

  const materiais: Record<string, THREE.Material> = {
    parede: new THREE.MeshStandardMaterial({ color: C.parede, roughness: 0.9 }),
    grafite: new THREE.MeshStandardMaterial({ color: C.grafite, roughness: 0.6 }),
    madeira: new THREE.MeshStandardMaterial({ color: C.madeira, roughness: 0.7 }),
    vidro: new THREE.MeshStandardMaterial({ color: C.vidro, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.22, depthWrite: false }),
    fita: new THREE.MeshBasicMaterial({ color: C.acento }),
  };

  const grupo = new THREE.Group();
  const paredesAltas: THREE.Object3D[] = [];
  const geometrias: THREE.BufferGeometry[] = [];
  for (const [chave, lista] of lote) {
    const g = mergeGeometries(lista, false);
    for (const x of lista) x.dispose();
    if (!g) continue;
    geometrias.push(g);
    const m = new THREE.Mesh(g, materiais[chave]);
    m.matrixAutoUpdate = false;
    m.updateMatrix();
    if (chave === "vidro") m.renderOrder = 2;
    if (chave === "parede" || chave === "vidro") paredesAltas.push(m);
    grupo.add(m);
  }

  // Chão (um plano só, também alvo do clique) e teto.
  const largura = L.x1 - L.x0 + 2;
  const fundo = L.z1 - L.z0 + 2;
  const gChao = new THREE.PlaneGeometry(largura, fundo);
  gChao.rotateX(-Math.PI / 2);
  gChao.translate((L.x0 + L.x1) / 2, 0, (L.z0 + L.z1) / 2);
  const mChao = new THREE.MeshStandardMaterial({ color: C.chao, roughness: 0.8 });
  const chao = new THREE.Mesh(gChao, mChao);
  grupo.add(chao);
  const gTeto = gChao.clone();
  gTeto.rotateX(Math.PI);
  gTeto.translate(0, PE_DIREITO, (L.z0 + L.z1)); // após girar, o z inverte: corrige o centro
  const mTeto = new THREE.MeshStandardMaterial({ color: C.teto, roughness: 1 });
  const teto = new THREE.Mesh(gTeto, mTeto);
  grupo.add(teto);
  // Luminárias lineares no teto do corredor.
  const gLuz = new THREE.BoxGeometry(0.12, 0.03, Math.abs(zFim) - 1);
  gLuz.translate(0, PE_DIREITO - 0.02, zFim / 2);
  const mLuz = new THREE.MeshBasicMaterial({ color: "#ffffff" });
  const luz = new THREE.Mesh(gLuz, mLuz);
  teto.add(luz);

  return {
    grupo,
    teto,
    paredesAltas,
    chao,
    descartar() {
      for (const g of [...geometrias, gChao, gTeto, gLuz]) g.dispose();
      for (const m of [...Object.values(materiais), mChao, mTeto, mLuz]) m.dispose();
    },
  };
}

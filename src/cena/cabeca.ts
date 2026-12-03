// As cabeças-bot dos agentes: casco neutro, visor escuro, olhos de LED. Sem símbolo, sem marca.
// Variação por agente (formato do casco e o enfeite do topo) e vida: flutua, pisca, olha para quem chega perto e
// os olhos pulsam quando o agente está "trabalhando" (estado vindo do status ao vivo, nunca simulado).
import * as THREE from "three";
import { IDENTIDADE } from "../../config/identidade";
import type { Estado } from "../status";

const C = IDENTIDADE.cores;

export type Cabeca = {
  grupo: THREE.Group;
  definirEstado(e: Estado): void;
  animar(t: number, dt: number, olhar: THREE.Vector3 | null, reduzido: boolean): void;
  descartar(): void;
};

export function criarCabeca(indice: number, corAcento: string, rumoBase: number): Cabeca {
  const grupo = new THREE.Group();
  const corpo = new THREE.Group(); // gira para olhar
  grupo.add(corpo);
  const descartaveis: Array<{ dispose(): void }> = [];
  const mat = <T extends THREE.Material>(m: T) => (descartaveis.push(m), m);
  const geo = <T extends THREE.BufferGeometry>(g: T) => (descartaveis.push(g), g);

  const casco = mat(new THREE.MeshStandardMaterial({ color: C.casco, roughness: 0.35, metalness: 0.1 }));
  const visor = mat(new THREE.MeshStandardMaterial({ color: C.visor, roughness: 0.15, metalness: 0.4 }));
  const detalhe = mat(new THREE.MeshStandardMaterial({ color: C.grafite, roughness: 0.5 }));
  const olho = mat(new THREE.MeshBasicMaterial({ color: C.estados.livre }));
  const brilho = mat(new THREE.MeshBasicMaterial({ color: corAcento }));

  // Formato: 0 redonda, 1 oval alta, 2 larga.
  const formato = indice % 3;
  const escala = [
    [1, 1, 1],
    [0.92, 1.12, 0.95],
    [1.12, 0.9, 1],
  ][formato] as [number, number, number];
  const cabeca = new THREE.Mesh(geo(new THREE.SphereGeometry(0.34, 32, 24)), casco);
  cabeca.scale.set(...escala);
  corpo.add(cabeca);

  // Visor: uma calota escura na frente (-z é a frente da cabeça).
  const v = new THREE.Mesh(geo(new THREE.SphereGeometry(0.345, 32, 16, Math.PI * 0.18, Math.PI * 0.64, Math.PI * 0.3, Math.PI * 0.4)), visor);
  v.scale.set(...escala);
  v.rotation.y = Math.PI; // centro da calota em -z (a frente)
  corpo.add(v);

  // Olhos de LED: duas pílulas.
  const olhos = new THREE.Group();
  for (const s of [-1, 1]) {
    const o = new THREE.Mesh(geo(new THREE.CapsuleGeometry(0.03, 0.05, 4, 8)), olho);
    o.position.set(s * 0.1 * escala[0], 0.02, -0.34 * escala[2] - 0.005);
    olhos.add(o);
  }
  corpo.add(olhos);

  // Discos laterais (orelhas).
  for (const s of [-1, 1]) {
    const d = new THREE.Mesh(geo(new THREE.CylinderGeometry(0.09, 0.09, 0.05, 24)), detalhe);
    d.rotation.z = Math.PI / 2;
    d.position.set(s * 0.34 * escala[0], 0, 0);
    corpo.add(d);
    const aro = new THREE.Mesh(geo(new THREE.TorusGeometry(0.07, 0.008, 6, 24)), brilho);
    aro.rotation.y = Math.PI / 2;
    aro.position.set(s * (0.34 * escala[0] + 0.027), 0, 0);
    corpo.add(aro);
  }

  // Enfeite do topo: 0 antena com luz, 1 crista, 2 duas antenas curtas, 3 nada.
  const enfeite = Math.floor(indice / 3) % 4;
  const topo = 0.34 * escala[1];
  if (enfeite === 0) {
    const haste = new THREE.Mesh(geo(new THREE.CylinderGeometry(0.008, 0.008, 0.16, 8)), detalhe);
    haste.position.y = topo + 0.08;
    const bola = new THREE.Mesh(geo(new THREE.SphereGeometry(0.03, 12, 8)), brilho);
    bola.position.y = topo + 0.17;
    corpo.add(haste, bola);
  } else if (enfeite === 1) {
    const crista = new THREE.Mesh(geo(new THREE.BoxGeometry(0.03, 0.06, 0.32)), brilho);
    crista.position.y = topo + 0.005;
    corpo.add(crista);
  } else if (enfeite === 2) {
    for (const s of [-1, 1]) {
      const h = new THREE.Mesh(geo(new THREE.CylinderGeometry(0.01, 0.01, 0.12, 8)), detalhe);
      h.position.set(s * 0.12, topo + 0.03, 0);
      h.rotation.z = -s * 0.4;
      corpo.add(h);
    }
  }

  // Sombra de contato pintada (sem sombra em tempo real).
  const sombra = new THREE.Mesh(
    geo(new THREE.CircleGeometry(0.32, 24)),
    mat(new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.12, depthWrite: false })),
  );
  sombra.rotation.x = -Math.PI / 2;
  grupo.add(sombra);

  corpo.rotation.y = rumoBase;
  let estado: Estado = "livre";
  let proximaPiscada = 1 + Math.random() * 3;
  let piscando = 0;
  const fase = indice * 1.37;
  const alvo = new THREE.Vector3();

  return {
    grupo,
    definirEstado(e) {
      estado = e;
      olho.color.set(C.estados[e]);
    },
    animar(t, dt, olhar, reduzido) {
      const altura = 1.25 + (reduzido ? 0 : Math.sin(t * 1.4 + fase) * 0.05);
      corpo.position.y = altura;
      sombra.position.y = 0.775; // logo acima do tampo da mesa
      sombra.scale.setScalar(1 - (altura - 1.25) * 1.5);
      // Olha para quem chega perto; senão volta para a porta.
      let rumo = rumoBase;
      if (olhar) {
        grupo.getWorldPosition(alvo);
        rumo = Math.atan2(-(olhar.x - alvo.x), -(olhar.z - alvo.z));
      }
      let d = rumo - corpo.rotation.y;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      corpo.rotation.y += d * Math.min(1, dt * 3);
      corpo.rotation.z = reduzido ? 0 : Math.sin(t * 0.7 + fase) * 0.04;
      // Piscar.
      proximaPiscada -= dt;
      if (proximaPiscada <= 0) {
        piscando = 0.14;
        proximaPiscada = 2 + Math.random() * 4;
      }
      piscando = Math.max(0, piscando - dt);
      olhos.scale.y = piscando > 0 ? 0.15 : 1;
      // Pulso dos olhos conforme o estado ao vivo.
      let intensidade = 1;
      if (estado === "trabalhando") intensidade = 0.6 + 0.4 * (0.5 + 0.5 * Math.sin(t * 6));
      else if (estado === "esperando") intensidade = 0.55 + 0.45 * (0.5 + 0.5 * Math.sin(t * 2));
      else if (estado === "erro") intensidade = Math.sin(t * 8) > 0 ? 1 : 0.35;
      olho.color.set(C.estados[estado]).multiplyScalar(intensidade);
    },
    descartar() {
      for (const d of descartaveis) d.dispose();
    },
  };
}

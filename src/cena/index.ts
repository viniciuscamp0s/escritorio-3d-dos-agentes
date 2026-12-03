// A cena 3D. Único lugar (com os outros arquivos de src/cena/) que importa three; o app a carrega por import().
import * as THREE from "three";
import { IDENTIDADE } from "../../config/identidade";
import type { Agente } from "../agentes";
import {
  ALTURA_DOS_OLHOS,
  PE_DIREITO,
  caminhoAte,
  moverComColisao,
  rumoPara,
  zonaEm,
  type Planta,
  type Ponto,
} from "../planta";
import { estadoDe, type Status } from "../status";
import { criarCabeca, type Cabeca } from "./cabeca";
import { construirPredio } from "./predio";
import { novaPintura, pintarPlaca, pintarTelaDaSala, pintarTelao, type Pintura } from "./textura";

const C = IDENTIDADE.cores;
const NOME_DO_ESTADO = { livre: "livre", trabalhando: "trabalhando", esperando: "esperando", erro: "erro" } as const;

export type OpcoesDaCena = {
  container: HTMLElement;
  planta: Planta;
  agentes: Agente[];
  reduzido: boolean;
  aoMudarZona(zona: string): void;
  aoEscolherAgente(id: string): void;
  aoMover(p: Ponto, rumo: number): void;
  aoFpsBaixo(): void;
};

export type Cena = {
  irAte(destino: string): void;
  definirStatus(s: Status): void;
  definirJoystick(x: number, y: number): void;
  alternarPanorama(): boolean;
  destruir(): void;
};

export function criarCena(op: OpcoesDaCena): Cena {
  const { planta, agentes, container } = op;
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  const dprMax = Math.min(window.devicePixelRatio || 1, 1.5);
  let dpr = dprMax;
  renderer.setPixelRatio(dpr);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = false;
  container.appendChild(renderer.domElement);
  renderer.domElement.style.touchAction = "none";

  const cena = new THREE.Scene();
  cena.background = new THREE.Color(C.fundo);
  cena.fog = new THREE.Fog(C.fundo, 30, 80);
  const camera = new THREE.PerspectiveCamera(70, 1, 0.05, 200);
  cena.add(new THREE.HemisphereLight("#ffffff", C.chao, 1.5));
  cena.add(new THREE.AmbientLight("#ffffff", 0.55));
  const sol = new THREE.DirectionalLight("#ffffff", 1.2);
  sol.position.set(6, 12, 8);
  cena.add(sol);

  const predio = construirPredio(planta);
  cena.add(predio.grupo);

  const corDe = (a: Agente) => a.acento ?? C.acento;
  const descartaveis: Array<{ dispose(): void }> = [];

  // Por agente: cabeça, placa acesa sobre a porta e tela no fundo da sala.
  type PorAgente = { agente: Agente; cabeca: Cabeca; placa: Pintura; tela: Pintura };
  const porAgente = new Map<string, PorAgente>();
  const alvosDoClique: THREE.Object3D[] = [predio.chao];
  for (const sala of planta.salas) {
    const agente = agentes.find((a) => a.id === sala.agente) as Agente;
    const s = sala.lado === "oeste" ? -1 : 1;
    const cabeca = criarCabeca(sala.indice, corDe(agente), rumoPara(sala.head, sala.porta));
    cabeca.grupo.position.set(sala.head.x, 0, sala.head.z);
    cabeca.grupo.userData.agente = agente.id;
    cena.add(cabeca.grupo);
    alvosDoClique.push(cabeca.grupo);

    const placa = novaPintura(512, 128);
    const gPlaca = new THREE.PlaneGeometry(1.8, 0.45);
    const mPlaca = new THREE.MeshBasicMaterial({ map: placa.textura });
    const mPlaca2 = new THREE.Mesh(gPlaca, mPlaca);
    mPlaca2.position.set(s * 2.92, PE_DIREITO - 0.45, sala.porta.z);
    mPlaca2.rotation.y = -s * (Math.PI / 2);
    mPlaca2.userData.agente = agente.id;
    cena.add(mPlaca2);
    alvosDoClique.push(mPlaca2);

    const tela = novaPintura(1024, 512);
    const gTela = new THREE.PlaneGeometry(3, 1.5);
    const mTela = new THREE.MeshBasicMaterial({ map: tela.textura });
    const mTela2 = new THREE.Mesh(gTela, mTela);
    mTela2.position.set(sala.tela.x - s * 0.06, 2.2, sala.tela.z);
    mTela2.rotation.y = -s * (Math.PI / 2);
    mTela2.userData.agente = agente.id;
    cena.add(mTela2);
    alvosDoClique.push(mTela2);

    descartaveis.push(gPlaca, mPlaca, placa.textura, gTela, mTela, tela.textura);
    porAgente.set(agente.id, { agente, cabeca, placa, tela });
  }

  // Telão da reunião.
  const telao = novaPintura(1600, 760);
  const gTelao = new THREE.PlaneGeometry(planta.telao.largura, planta.telao.altura);
  const mTelao = new THREE.MeshBasicMaterial({ map: telao.textura });
  const telaoMesh = new THREE.Mesh(gTelao, mTelao);
  telaoMesh.position.set(planta.telao.x, planta.telao.y, planta.telao.z);
  cena.add(telaoMesh);
  descartaveis.push(gTelao, mTelao, telao.textura);

  // Nome da empresa na parede da recepção (acima do corredor).
  const nome = novaPintura(1024, 160);
  nome.ctx.clearRect(0, 0, 1024, 160);
  nome.ctx.fillStyle = C.grafite;
  nome.ctx.font = `700 76px ${IDENTIDADE.fonte}`;
  nome.ctx.textAlign = "center";
  nome.ctx.textBaseline = "middle";
  nome.ctx.fillText(IDENTIDADE.nomeDaEmpresa, 512, 80, 1000);
  nome.textura.needsUpdate = true;
  const gNome = new THREE.PlaneGeometry(6.4, 1);
  const mNome = new THREE.MeshBasicMaterial({ map: nome.textura, transparent: true });
  const nomeMesh = new THREE.Mesh(gNome, mNome);
  // Na parede que dá para a recepção, olhando para o sul (+z), de frente para quem entra.
  nomeMesh.position.set(-7, 2.5, 0.08);
  cena.add(nomeMesh);
  descartaveis.push(gNome, mNome, nome.textura);

  function definirStatus(s: Status) {
    for (const { agente, cabeca, placa, tela } of porAgente.values()) {
      const e = estadoDe(s, agente.id);
      cabeca.definirEstado(e.estado);
      pintarPlaca(placa, agente.nome, corDe(agente), C.estados[e.estado]);
      pintarTelaDaSala(tela, agente.nome, agente.papel, NOME_DO_ESTADO[e.estado], e.tarefa, corDe(agente), C.estados[e.estado]);
    }
    pintarTelao(
      telao,
      IDENTIDADE.nomeDaEmpresa,
      s.aoVivo ? `ao vivo · ${new Date(s.atualizadoEm as string).toLocaleTimeString()}` : s.aviso,
      agentes.map((a) => {
        const e = estadoDe(s, a.id);
        return { nome: a.nome, estado: NOME_DO_ESTADO[e.estado], cor: C.estados[e.estado], tarefa: e.tarefa };
      }),
    );
  }
  definirStatus({ aoVivo: false, aviso: "sem status ao vivo", agentes: {} });

  // Visitante.
  let pos: Ponto = { x: planta.entrada.x, z: planta.entrada.z };
  let rumo = planta.entrada.rumo;
  let inclinacao = -0.04;
  const teclas = new Set<string>();
  let joy = { x: 0, y: 0 };
  let rota: Ponto[] = [];
  let destinoDaRota = "";
  let travado = 0;
  let panorama = false;
  let anguloPanorama = 0;
  let zonaAtual = "";

  function irAte(destino: string) {
    if (panorama) alternarPanorama();
    rota = caminhoAte(planta, pos, destino);
    destinoDaRota = destino;
    travado = 0;
    if (op.reduzido && rota.length) {
      // Sem movimento: corte direto para o destino.
      pos = { ...rota[rota.length - 1] };
      rota = [];
      chegou();
    }
  }

  function chegou() {
    const sala = planta.salas.find((s) => s.agente === destinoDaRota);
    if (sala) {
      rumo = rumoPara(pos, sala.head);
      op.aoEscolherAgente(sala.agente);
    } else if (destinoDaRota === "reuniao") rumo = rumoPara(pos, planta.telao);
    destinoDaRota = "";
  }

  // Teclado.
  const aoTecla = (e: KeyboardEvent) => {
    const alvo = e.target as HTMLElement | null;
    if (alvo && (alvo.tagName === "INPUT" || alvo.tagName === "SELECT" || alvo.tagName === "TEXTAREA")) return;
    const k = e.key.toLowerCase();
    if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) {
      if (e.type === "keydown") {
        teclas.add(k);
        rota = [];
      } else teclas.delete(k);
      e.preventDefault();
    }
  };
  window.addEventListener("keydown", aoTecla);
  window.addEventListener("keyup", aoTecla);
  const aoPerderFoco = () => teclas.clear();
  window.addEventListener("blur", aoPerderFoco);

  // Arrastar para olhar; clique sem arrasto escolhe.
  const el = renderer.domElement;
  let arrasto: { id: number; x: number; y: number; moveu: number } | null = null;
  const aoDescer = (e: PointerEvent) => {
    arrasto = { id: e.pointerId, x: e.clientX, y: e.clientY, moveu: 0 };
    el.setPointerCapture(e.pointerId);
  };
  const aoMover = (e: PointerEvent) => {
    if (!arrasto || arrasto.id !== e.pointerId) return;
    const dx = e.clientX - arrasto.x;
    const dy = e.clientY - arrasto.y;
    arrasto.x = e.clientX;
    arrasto.y = e.clientY;
    arrasto.moveu += Math.abs(dx) + Math.abs(dy);
    if (panorama) {
      anguloPanorama -= dx * 0.005;
      return;
    }
    rumo += dx * 0.005;
    inclinacao = Math.max(-1.1, Math.min(1.1, inclinacao + dy * 0.004));
  };
  const raio = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const aoSubir = (e: PointerEvent) => {
    if (!arrasto || arrasto.id !== e.pointerId) return;
    const foiClique = arrasto.moveu < 8;
    arrasto = null;
    if (!foiClique) return;
    const r = el.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    raio.setFromCamera(ndc, camera);
    const hit = raio.intersectObjects(alvosDoClique, true)[0];
    if (!hit) return;
    let o: THREE.Object3D | null = hit.object;
    while (o && !o.userData.agente) o = o.parent;
    const id = o?.userData.agente as string | undefined;
    const zona = id ?? zonaEm(planta, { x: hit.point.x, z: hit.point.z });
    if (zona === "corredor") return;
    irAte(zona);
  };
  el.addEventListener("pointerdown", aoDescer);
  el.addEventListener("pointermove", aoMover);
  el.addEventListener("pointerup", aoSubir);
  el.addEventListener("pointercancel", aoSubir);

  function alternarPanorama(): boolean {
    panorama = !panorama;
    predio.teto.visible = !panorama;
    for (const p of predio.paredesAltas) {
      p.scale.y = panorama ? 0.34 : 1;
      p.updateMatrix();
    }
    cena.fog = panorama ? null : new THREE.Fog(C.fundo, 30, 80);
    return panorama;
  }

  // Tamanho.
  function redimensionar() {
    const w = container.clientWidth || 1;
    const h = container.clientHeight || 1;
    renderer.setSize(w, h, false);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(redimensionar);
  ro.observe(container);
  redimensionar();

  // Laço, com pausa na aba escondida e queda de qualidade quando o fps cai.
  const relogio = new THREE.Clock();
  let t = 0;
  let quadros = 0;
  let janela = 0;
  let segundosRuins = 0;
  let avisouFps = false;
  let rodando = true;
  let raf = 0;
  const olhar = new THREE.Vector3();
  const centro = new THREE.Vector3((planta.limites.x0 + planta.limites.x1) / 2, 0, (planta.limites.z0 + planta.limites.z1) / 2);

  function passo() {
    raf = requestAnimationFrame(passo);
    if (!rodando) return;
    const dt = Math.min(0.05, relogio.getDelta());
    t += dt;

    // Movimento manual.
    let frente = 0;
    let lado = 0;
    if (teclas.has("w") || teclas.has("arrowup")) frente += 1;
    if (teclas.has("s") || teclas.has("arrowdown")) frente -= 1;
    if (teclas.has("a")) lado -= 1;
    if (teclas.has("d")) lado += 1;
    if (teclas.has("arrowleft")) rumo += dt * 1.8;
    if (teclas.has("arrowright")) rumo -= dt * 1.8;
    frente += -joy.y;
    lado += joy.x;
    if (!panorama && (frente || lado)) {
      rota = [];
      const v = 3.2 * dt;
      const sx = -Math.sin(rumo);
      const sz = -Math.cos(rumo);
      const dx = (sx * frente + Math.cos(rumo) * lado) * v;
      const dz = (sz * frente - Math.sin(rumo) * lado) * v;
      pos = moverComColisao(pos, dx, dz, planta.paredes);
    } else if (rota.length) {
      const alvo = rota[0];
      const dx = alvo.x - pos.x;
      const dz = alvo.z - pos.z;
      const d = Math.hypot(dx, dz);
      if (d < 0.15) {
        rota.shift();
        travado = 0;
        if (!rota.length) chegou();
      } else {
        const v = Math.min(d, 3.6 * dt);
        const antes = pos;
        pos = moverComColisao(pos, (dx / d) * v, (dz / d) * v, planta.paredes);
        if (Math.hypot(pos.x - antes.x, pos.z - antes.z) < v * 0.3) travado += dt;
        if (travado > 1.2) pos = { ...alvo }; // nunca fica preso num canto
        let alvoRumo = rumoPara(pos, alvo);
        let dr = alvoRumo - rumo;
        dr = Math.atan2(Math.sin(dr), Math.cos(dr));
        alvoRumo = rumo + dr;
        rumo += (alvoRumo - rumo) * Math.min(1, dt * 5);
        inclinacao += (-0.04 - inclinacao) * Math.min(1, dt * 3);
      }
    }

    // Câmera.
    if (panorama) {
      if (!op.reduzido) anguloPanorama += dt * 0.05;
      const r = Math.max(26, (planta.limites.z1 - planta.limites.z0) * 0.75);
      camera.position.set(centro.x + Math.sin(anguloPanorama) * r * 0.6, r * 0.9, centro.z + Math.cos(anguloPanorama) * r * 0.6);
      camera.lookAt(centro);
    } else {
      const balanco = op.reduzido || !(frente || lado || rota.length) ? 0 : Math.sin(t * 9) * 0.02;
      camera.position.set(pos.x, ALTURA_DOS_OLHOS + balanco, pos.z);
      camera.rotation.set(0, 0, 0);
      camera.rotateY(rumo);
      camera.rotateX(-inclinacao);
    }

    const zona = zonaEm(planta, pos);
    if (zona !== zonaAtual) {
      zonaAtual = zona;
      op.aoMudarZona(zona);
    }
    op.aoMover(pos, rumo);

    olhar.set(pos.x, ALTURA_DOS_OLHOS, pos.z);
    for (const [id, { cabeca }] of porAgente) {
      const perto = !panorama && zona === id && Math.hypot(cabeca.grupo.position.x - pos.x, cabeca.grupo.position.z - pos.z) < 6;
      cabeca.animar(t, dt, perto ? olhar : null, op.reduzido);
    }
    renderer.render(cena, camera);

    // Desempenho: mede o fps a cada segundo.
    quadros++;
    janela += dt;
    if (janela >= 1) {
      const fps = quadros / janela;
      quadros = 0;
      janela = 0;
      if (fps < 50 && dpr > dprMax * 0.6) {
        dpr = Math.max(dprMax * 0.6, dpr * 0.8);
        renderer.setPixelRatio(dpr);
        redimensionar();
      }
      segundosRuins = fps < 30 ? segundosRuins + 1 : 0;
      if (segundosRuins >= 4 && !avisouFps) {
        avisouFps = true;
        op.aoFpsBaixo();
      }
    }
  }
  const aoVisibilidade = () => {
    rodando = !document.hidden;
    relogio.getDelta();
  };
  document.addEventListener("visibilitychange", aoVisibilidade);
  passo();

  return {
    irAte,
    definirStatus,
    definirJoystick(x, y) {
      joy = { x, y };
    },
    alternarPanorama,
    destruir() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("keydown", aoTecla);
      window.removeEventListener("keyup", aoTecla);
      window.removeEventListener("blur", aoPerderFoco);
      document.removeEventListener("visibilitychange", aoVisibilidade);
      for (const { cabeca } of porAgente.values()) cabeca.descartar();
      for (const d of descartaveis) d.dispose();
      predio.descartar();
      renderer.dispose();
      renderer.forceContextLoss();
      el.remove();
    },
  };
}

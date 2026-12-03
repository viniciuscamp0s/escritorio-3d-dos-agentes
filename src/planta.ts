// A planta do escritório: salas, paredes, colisão, zonas e o caminho até cada porta.
// Puro, sem three: a cena, o minimapa, a planta 2D e os testes leem a mesma coisa.
// Eixos: x para o leste, z para o sul (a câmera nasce na recepção olhando para o norte, -z), em metros.
// A planta é GERADA pela lista de agentes (1 a 12): uma sala por agente, alternando oeste e leste do corredor.

export type Ponto = { x: number; z: number };
/** `vidro`: frente de vidro (translúcida). `movel`: móvel (a cena desenha à parte, não é parede). */
export type Segmento = { a: Ponto; b: Ponto; vidro?: boolean; movel?: boolean };
export type Lado = "oeste" | "leste";
export type Caixa = { x0: number; x1: number; z0: number; z1: number };

export type Sala = Caixa & {
  agente: string;
  indice: number;
  lado: Lado;
  /** O centro da porta (no corredor), o ponto de parada dentro da sala e onde a cabeça flutua. */
  porta: Ponto;
  dentro: Ponto;
  head: Ponto;
  /** A mesa do agente, no fundo da sala. */
  mesa: Caixa;
  /** A tela na parede do fundo (x da parede e z do centro). */
  tela: Ponto;
};

export type Planta = {
  salas: Sala[];
  paredes: Segmento[];
  recepcao: Caixa;
  reuniao: Caixa;
  corredor: Caixa;
  entrada: Ponto & { rumo: number };
  balcao: Caixa;
  sofa: Caixa;
  mesaReuniao: Caixa;
  telao: { x: number; z: number; y: number; largura: number; altura: number };
  assento: Ponto;
  portaReuniao: Ponto;
  limites: Caixa;
};

export type IdDaZona = string; // id do agente | "recepcao" | "corredor" | "reuniao"

export const ALTURA_DOS_OLHOS = 1.62;
export const RAIO_DO_VISITANTE = 0.32;
export const PE_DIREITO = 3.4;
export const MAX_AGENTES = 12;

const CORREDOR = 3; // metade da largura do corredor
const FUNDO = 11; // parede externa das salas
const FILA = 7; // profundidade (em z) de cada fila de salas
const LARGURA_DA_PORTA = 2.2;

function seg(ax: number, az: number, bx: number, bz: number, vidro = false): Segmento {
  const s: Segmento = { a: { x: ax, z: az }, b: { x: bx, z: bz } };
  if (vidro) s.vidro = true;
  return s;
}

function caixaDeMovel(c: Caixa): Segmento[] {
  const { x0, x1, z0, z1 } = c;
  return [seg(x0, z0, x1, z0), seg(x1, z0, x1, z1), seg(x1, z1, x0, z1), seg(x0, z1, x0, z0)].map((s) => ({
    ...s,
    movel: true,
  }));
}

function montarSala(agente: string, indice: number): Sala {
  const fila = Math.floor(indice / 2);
  const lado: Lado = indice % 2 === 0 ? "oeste" : "leste";
  const s = lado === "oeste" ? -1 : 1;
  const z1 = -FILA * fila;
  const z0 = z1 - FILA;
  const zc = (z0 + z1) / 2;
  const xm = s * 8.7;
  return {
    agente,
    indice,
    lado,
    x0: lado === "oeste" ? -FUNDO : CORREDOR,
    x1: lado === "oeste" ? -CORREDOR : FUNDO,
    z0,
    z1,
    porta: { x: s * (CORREDOR - 1), z: zc },
    dentro: { x: s * 6.2, z: zc },
    head: { x: xm, z: zc },
    mesa: { x0: xm - 0.5, x1: xm + 0.5, z0: zc - 1.2, z1: zc + 1.2 },
    tela: { x: s * (FUNDO - 0.08), z: zc },
  };
}

/** Gera a planta para a lista de ids de agentes (1 a 12). */
export function gerarPlanta(ids: readonly string[]): Planta {
  if (ids.length < 1 || ids.length > MAX_AGENTES) {
    throw new Error(`a planta aceita de 1 a ${MAX_AGENTES} agentes (recebeu ${ids.length})`);
  }
  const salas = ids.map((id, i) => montarSala(id, i));
  const filas = Math.ceil(ids.length / 2);
  const zFim = -FILA * filas; // fundo da última fila
  const recepcao: Caixa = { x0: -FUNDO, x1: FUNDO, z0: 0, z1: 10 };
  const reuniao: Caixa = { x0: -9, x1: 9, z0: zFim - 10, z1: zFim };
  const corredor: Caixa = { x0: -CORREDOR, x1: CORREDOR, z0: zFim, z1: 0 };
  const balcao: Caixa = { x0: 5.4, x1: 8.6, z0: 4.6, z1: 5.5 };
  const sofa: Caixa = { x0: -8.9, x1: -5.6, z0: 4.2, z1: 5.2 };
  const zm = (reuniao.z0 + reuniao.z1) / 2;
  const mesaReuniao: Caixa = { x0: -1.25, x1: 1.25, z0: zm - 1.6, z1: zm + 0.6 };

  const paredes: Segmento[] = [
    // Recepção: fachada de vidro ao sul e as laterais.
    seg(-FUNDO, recepcao.z1, FUNDO, recepcao.z1, true),
    seg(-FUNDO, 0, -FUNDO, recepcao.z1),
    seg(FUNDO, 0, FUNDO, recepcao.z1),
  ];
  for (const s of [-1, 1] as const) {
    const lado: Lado = s < 0 ? "oeste" : "leste";
    for (let f = 0; f < filas; f++) {
      const z1 = -FILA * f;
      const z0 = z1 - FILA;
      const sala = salas.find((x) => x.lado === lado && x.z1 === z1);
      if (sala) {
        // Frente de vidro com a porta aberta no meio.
        const zc = sala.porta.z;
        const meia = LARGURA_DA_PORTA / 2;
        paredes.push(seg(s * CORREDOR, z0, s * CORREDOR, zc - meia, true), seg(s * CORREDOR, zc + meia, s * CORREDOR, z1, true));
      } else {
        // Sem agente deste lado: parede cega.
        paredes.push(seg(s * CORREDOR, z0, s * CORREDOR, z1));
      }
      // Divisória (a da fila 0 é a parede que dá para a recepção).
      paredes.push(seg(s * CORREDOR, z1, s * FUNDO, z1));
    }
    paredes.push(seg(s * FUNDO, zFim, s * FUNDO, 0));
  }
  // Fundo da última fila com a porta larga da reunião e as paredes da reunião.
  paredes.push(seg(-FUNDO, zFim, -1.6, zFim), seg(1.6, zFim, FUNDO, zFim));
  paredes.push(
    seg(reuniao.x0, reuniao.z0, reuniao.x1, reuniao.z0),
    seg(reuniao.x0, reuniao.z0, reuniao.x0, reuniao.z1),
    seg(reuniao.x1, reuniao.z0, reuniao.x1, reuniao.z1),
  );
  // Móveis.
  paredes.push(...caixaDeMovel(balcao), ...caixaDeMovel(sofa), ...caixaDeMovel(mesaReuniao));
  for (const sala of salas) paredes.push(...caixaDeMovel(sala.mesa));

  return {
    salas,
    paredes,
    recepcao,
    reuniao,
    corredor,
    entrada: { x: 0, z: 8.6, rumo: 0 },
    balcao,
    sofa,
    mesaReuniao,
    telao: { x: 0, z: reuniao.z0 + 0.12, y: 1.86, largura: 6.2, altura: 2.95 },
    assento: { x: 0, z: reuniao.z1 - 1.4 },
    portaReuniao: { x: 0, z: zFim + 1.4 },
    limites: { x0: -FUNDO, x1: FUNDO, z0: reuniao.z0, z1: recepcao.z1 },
  };
}

function pontoMaisPerto(p: Ponto, s: Segmento): Ponto {
  const dx = s.b.x - s.a.x;
  const dz = s.b.z - s.a.z;
  const comp = dx * dx + dz * dz;
  const t = comp === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - s.a.x) * dx + (p.z - s.a.z) * dz) / comp));
  return { x: s.a.x + t * dx, z: s.a.z + t * dz };
}

/** Anda de `de` por (dx, dz) deslizando nas paredes. O passo grande é dividido para nunca atravessar parede fina. */
export function moverComColisao(
  de: Ponto,
  dx: number,
  dz: number,
  paredes: readonly Segmento[],
  raio = RAIO_DO_VISITANTE,
): Ponto {
  const distancia = Math.hypot(dx, dz);
  const passos = Math.max(1, Math.ceil(distancia / (raio * 0.5)));
  let x = de.x;
  let z = de.z;
  for (let i = 0; i < passos; i++) {
    x += dx / passos;
    z += dz / passos;
    for (let volta = 0; volta < 3; volta++) {
      let empurrou = false;
      for (const parede of paredes) {
        const perto = pontoMaisPerto({ x, z }, parede);
        const ex = x - perto.x;
        const ez = z - perto.z;
        const d = Math.hypot(ex, ez);
        if (d >= raio) continue;
        empurrou = true;
        if (d < 1e-6) {
          x -= dx / passos;
          z -= dz / passos;
          continue;
        }
        x = perto.x + (ex / d) * raio;
        z = perto.z + (ez / d) * raio;
      }
      if (!empurrou) break;
    }
  }
  return { x, z };
}

function dentroDe(p: Ponto, c: Caixa): boolean {
  return p.x >= c.x0 && p.x <= c.x1 && p.z >= c.z0 && p.z <= c.z1;
}

export function zonaEm(planta: Planta, p: Ponto): IdDaZona {
  if (p.z > 0) return "recepcao";
  if (p.z < planta.reuniao.z1) return "reuniao";
  if (Math.abs(p.x) <= CORREDOR) return "corredor";
  const sala = planta.salas.find((s) => dentroDe(p, s));
  return sala ? sala.agente : "corredor";
}

/** O caminho a pé até uma sala, a reunião ou a recepção, sempre pelo meio do corredor. */
export function caminhoAte(planta: Planta, de: Ponto, destino: string): Ponto[] {
  const zona = zonaEm(planta, de);
  const pontos: Ponto[] = [];
  const atual = planta.salas.find((s) => s.agente === zona);
  const zFim = planta.reuniao.z1;
  if (destino === "recepcao" && zona === "recepcao") return [{ x: planta.entrada.x, z: planta.entrada.z }];
  if (atual) {
    if (destino === atual.agente) return [atual.dentro];
    const s = atual.lado === "oeste" ? -1 : 1;
    pontos.push({ x: s * 4.4, z: atual.porta.z }, atual.porta, { x: 0, z: atual.porta.z });
  } else if (zona === "recepcao") {
    pontos.push({ x: 0, z: Math.min(de.z, 2) }, { x: 0, z: 0.6 });
  } else if (zona === "reuniao") {
    if (destino === "reuniao") return [planta.assento];
    pontos.push({ x: 0, z: zFim - 0.6 }, { x: 0, z: zFim + 1 });
  } else {
    pontos.push({ x: 0, z: de.z });
  }
  if (destino === "reuniao") {
    pontos.push(planta.portaReuniao, { x: 0, z: zFim - 0.2 }, planta.assento);
    return pontos;
  }
  if (destino === "recepcao") {
    pontos.push({ x: 0, z: 0.6 }, { x: 0, z: planta.entrada.z });
    return pontos;
  }
  const alvo = planta.salas.find((s) => s.agente === destino);
  if (!alvo) return pontos;
  pontos.push({ x: 0, z: alvo.porta.z }, alvo.porta, alvo.dentro);
  return pontos;
}

/** Rumo (rotação em y da câmera) de quem está em `de` olhando para `para`. Rumo 0 olha para o norte (-z). */
export function rumoPara(de: Ponto, para: Ponto): number {
  return Math.atan2(-(para.x - de.x), -(para.z - de.z));
}

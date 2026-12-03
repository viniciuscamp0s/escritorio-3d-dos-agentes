import { describe, expect, it } from "vitest";
import { caminhoAte, gerarPlanta, moverComColisao, zonaEm, type Planta, type Ponto } from "../src/planta";

const ids = (n: number) => Array.from({ length: n }, (_, i) => `a${i + 1}`);

/** Anda pelo caminho como a cena anda: passos curtos com colisão, sem teleporte. */
function andar(planta: Planta, de: Ponto, rota: Ponto[]): Ponto {
  let p = de;
  for (const alvo of rota) {
    for (let i = 0; i < 4000; i++) {
      const dx = alvo.x - p.x;
      const dz = alvo.z - p.z;
      const d = Math.hypot(dx, dz);
      if (d < 0.15) break;
      const v = Math.min(d, 0.06);
      p = moverComColisao(p, (dx / d) * v, (dz / d) * v, planta.paredes);
    }
  }
  return p;
}

function sobrepoe(a: { x0: number; x1: number; z0: number; z1: number }, b: typeof a) {
  return a.x0 < b.x1 && b.x0 < a.x1 && a.z0 < b.z1 && b.z0 < a.z1;
}

describe("planta gerada pela lista de agentes", () => {
  for (let n = 1; n <= 12; n++) {
    describe(`${n} agente(s)`, () => {
      const planta = gerarPlanta(ids(n));

      it("uma sala por agente, sem sobreposição", () => {
        expect(planta.salas).toHaveLength(n);
        for (let i = 0; i < n; i++)
          for (let j = i + 1; j < n; j++) expect(sobrepoe(planta.salas[i], planta.salas[j])).toBe(false);
        for (const s of planta.salas) {
          expect(sobrepoe(s, planta.recepcao)).toBe(false);
          expect(sobrepoe(s, planta.reuniao)).toBe(false);
          expect(sobrepoe(s, planta.corredor)).toBe(false);
        }
      });

      it("toda sala é alcançável a pé a partir da recepção (e a reunião também)", () => {
        const entrada = { x: planta.entrada.x, z: planta.entrada.z };
        for (const s of planta.salas) {
          const fim = andar(planta, entrada, caminhoAte(planta, entrada, s.agente));
          expect(zonaEm(planta, fim)).toBe(s.agente);
          expect(Math.hypot(fim.x - s.dentro.x, fim.z - s.dentro.z)).toBeLessThan(0.5);
        }
        const fim = andar(planta, entrada, caminhoAte(planta, entrada, "reuniao"));
        expect(zonaEm(planta, fim)).toBe("reuniao");
      });

      it("de uma sala para outra pelo corredor", () => {
        const a = planta.salas[0];
        const b = planta.salas[n - 1];
        const fim = andar(planta, a.dentro, caminhoAte(planta, a.dentro, b.agente));
        expect(zonaEm(planta, fim)).toBe(b.agente);
      });

      it("a colisão não atravessa parede", () => {
        for (const s of planta.salas) {
          // Para o fundo (parede externa), para o norte e para o sul (divisórias).
          for (const [dx, dz] of [
            [s.lado === "oeste" ? -30 : 30, 0],
            [0, -30],
            [0, 30],
          ]) {
            const fim = moverComColisao(s.dentro, dx, dz, planta.paredes);
            expect(zonaEm(planta, fim)).toBe(s.agente);
          }
        }
        // Da recepção para fora pela fachada de vidro.
        const fora = moverComColisao({ x: 0, z: 8 }, 0, 30, planta.paredes);
        expect(fora.z).toBeLessThan(planta.recepcao.z1);
      });
    });
  }

  it("recusa 0 e 13 agentes", () => {
    expect(() => gerarPlanta([])).toThrow();
    expect(() => gerarPlanta(ids(13))).toThrow();
  });
});

import { describe, expect, it } from "vitest";
import { interpretarStatus } from "../src/status";

describe("status ao vivo", () => {
  it("sem arquivo: ninguém trabalhando e aviso", () => {
    const s = interpretarStatus(null);
    expect(s.aoVivo).toBe(false);
    expect(s.agentes).toEqual({});
  });
  it("arquivo velho não vale", () => {
    const s = interpretarStatus({ atualizadoEm: "2020-01-01T00:00:00Z", agentes: { a: { estado: "trabalhando" } } });
    expect(s.aoVivo).toBe(false);
    expect(s.agentes).toEqual({});
  });
  it("arquivo novo vale e estado estranho vira livre", () => {
    const agora = Date.now();
    const s = interpretarStatus(
      { atualizadoEm: new Date(agora).toISOString(), agentes: { a: { estado: "trabalhando", tarefa: "x" }, b: { estado: "dançando" } } },
      agora,
    );
    expect(s.aoVivo).toBe(true);
    expect(s.agentes.a).toEqual({ estado: "trabalhando", tarefa: "x" });
    expect(s.agentes.b.estado).toBe("livre");
  });
});

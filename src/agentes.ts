// Lê e valida config/agentes.json. Sem three.
import bruto from "../config/agentes.json";
import { MAX_AGENTES } from "./planta";

export type Agente = {
  id: string;
  nome: string;
  papel: string;
  descricao: string;
  oQueFaz: string[];
  repositorio?: string;
  comoInstalar?: string;
  acento?: string;
  palavrasChave?: string[];
};

export function validarAgentes(dados: unknown): Agente[] {
  const lista = (dados as { agentes?: unknown })?.agentes;
  if (!Array.isArray(lista)) throw new Error("config/agentes.json precisa ter { \"agentes\": [ ... ] }");
  const ids = new Set<string>();
  const agentes = lista.slice(0, MAX_AGENTES).map((a, i) => {
    const x = a as Partial<Agente>;
    if (!x.id || !/^[a-z0-9-]+$/.test(x.id)) throw new Error(`agente ${i + 1}: id obrigatório (minúsculas, números, hífen)`);
    if (ids.has(x.id) || ["recepcao", "corredor", "reuniao"].includes(x.id)) throw new Error(`id repetido ou reservado: ${x.id}`);
    ids.add(x.id);
    return {
      id: x.id,
      nome: String(x.nome ?? x.id),
      papel: String(x.papel ?? ""),
      descricao: String(x.descricao ?? ""),
      oQueFaz: Array.isArray(x.oQueFaz) ? x.oQueFaz.map(String) : [],
      repositorio: typeof x.repositorio === "string" && /^https?:\/\//.test(x.repositorio) ? x.repositorio : undefined,
      comoInstalar: x.comoInstalar ? String(x.comoInstalar) : undefined,
      acento: typeof x.acento === "string" && /^#[0-9a-f]{6}$/i.test(x.acento) ? x.acento : undefined,
      palavrasChave: Array.isArray(x.palavrasChave) ? x.palavrasChave.map(String) : undefined,
    };
  });
  if (agentes.length === 0) throw new Error("config/agentes.json está vazio: coloque de 1 a 12 agentes");
  return agentes;
}

export const AGENTES: Agente[] = validarAgentes(bruto);

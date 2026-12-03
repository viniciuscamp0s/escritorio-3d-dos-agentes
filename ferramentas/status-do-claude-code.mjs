#!/usr/bin/env node
// Escreve public/status.json a partir das suas sessões do Claude Code. Só Node, sem dependências, sem rede.
//
// Como funciona:
//   1. Lê ~/.claude/projects/*/*.jsonl modificados nos últimos 30 minutos (cada arquivo é uma sessão).
//   2. Liga cada sessão a um agente pelas palavras-chave de config/agentes.json (campo "palavrasChave"),
//      procuradas na pasta da sessão e no primeiro pedido feito nela. Sem palavra que case, a sessão é ignorada
//      (ou vai para o agente de --padrao <id>).
//   3. Estado: mexeu há menos de 2 min = "trabalhando"; parada há mais = "esperando"; terminou com erro da API = "erro".
//      Agente sem sessão = "livre".
//   4. Por padrão a "tarefa" diz só quantas sessões e há quanto tempo (nada do texto das conversas sai daqui).
//      Com --com-texto, a tarefa mostra o começo do primeiro pedido da sessão (só use se o site for privado).
//
// Uso:
//   node ferramentas/status-do-claude-code.mjs            # uma vez
//   node ferramentas/status-do-claude-code.mjs --vigiar   # de 10 em 10 s, até Ctrl+C
//   opções: --padrao <id>  --com-texto  --saida <arquivo>  --janela <minutos>

import { existsSync, mkdirSync, openSync, readSync, closeSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const aqui = dirname(fileURLToPath(import.meta.url));
const raiz = resolve(aqui, "..");
const args = process.argv.slice(2);
const opcao = (nome, padrao) => {
  const i = args.indexOf(nome);
  return i >= 0 && args[i + 1] ? args[i + 1] : padrao;
};
const SAIDA = resolve(raiz, opcao("--saida", "public/status.json"));
const JANELA_MS = Number(opcao("--janela", "30")) * 60_000;
const PADRAO = opcao("--padrao", "");
const COM_TEXTO = args.includes("--com-texto");
const PASTA = join(homedir(), ".claude", "projects");
const PRIORIDADE = { livre: 0, esperando: 1, trabalhando: 2, erro: 3 };

function lerTrecho(arquivo, inicio, tamanho) {
  const fd = openSync(arquivo, "r");
  try {
    const buf = Buffer.alloc(tamanho);
    const n = readSync(fd, buf, 0, tamanho, inicio);
    return buf.subarray(0, n).toString("utf8");
  } finally {
    closeSync(fd);
  }
}

function linhas(texto) {
  const out = [];
  for (const l of texto.split("\n")) {
    try {
      out.push(JSON.parse(l));
    } catch {
      /* linha cortada no meio: ignora */
    }
  }
  return out;
}

function textoDe(msg) {
  const c = msg?.message?.content;
  if (typeof c === "string") return c;
  if (Array.isArray(c)) return c.filter((x) => x?.type === "text").map((x) => x.text).join(" ");
  return "";
}

function lerSessao(arquivo, tamanhoTotal) {
  const comeco = linhas(lerTrecho(arquivo, 0, Math.min(tamanhoTotal, 96 * 1024)));
  const fim = linhas(lerTrecho(arquivo, Math.max(0, tamanhoTotal - 64 * 1024), 64 * 1024));
  const primeiroPedido = comeco.find((m) => m.type === "user" && textoDe(m).trim() && !textoDe(m).startsWith("<"));
  const cwd = comeco.find((m) => m.cwd)?.cwd ?? "";
  const ultimo = [...fim].reverse().find((m) => m.type === "user" || m.type === "assistant" || m.type === "system");
  const deuErro = !!ultimo && (ultimo.isApiErrorMessage === true || ultimo.level === "error");
  return { cwd, pedido: primeiroPedido ? textoDe(primeiroPedido) : "", deuErro };
}

function carregarAgentes() {
  const bruto = JSON.parse(readFileSync(join(raiz, "config", "agentes.json"), "utf8"));
  return (bruto.agentes ?? []).map((a) => ({ id: a.id, chaves: (a.palavrasChave ?? []).map((k) => String(k).toLowerCase()) }));
}

function rodar() {
  const agentes = carregarAgentes();
  const agora = Date.now();
  const porAgente = new Map();
  if (existsSync(PASTA)) {
    for (const projeto of readdirSync(PASTA)) {
      const dir = join(PASTA, projeto);
      let nomes = [];
      try {
        nomes = readdirSync(dir).filter((n) => n.endsWith(".jsonl"));
      } catch {
        continue;
      }
      for (const nome of nomes) {
        const arq = join(dir, nome);
        let st;
        try {
          st = statSync(arq);
        } catch {
          continue;
        }
        const idade = agora - st.mtimeMs;
        if (idade > JANELA_MS || st.size === 0) continue;
        const s = lerSessao(arq, st.size);
        const alvo = `${s.cwd} ${projeto} ${s.pedido.slice(0, 2000)}`.toLowerCase();
        const agente = agentes.find((a) => a.chaves.some((k) => k && alvo.includes(k)))?.id ?? PADRAO;
        if (!agente) continue;
        const estado = s.deuErro ? "erro" : idade < 2 * 60_000 ? "trabalhando" : "esperando";
        const lista = porAgente.get(agente) ?? [];
        lista.push({ estado, idade, pedido: s.pedido });
        porAgente.set(agente, lista);
      }
    }
  }
  const saida = { atualizadoEm: new Date().toISOString(), agentes: {} };
  for (const a of agentes) {
    const lista = porAgente.get(a.id);
    if (!lista) {
      saida.agentes[a.id] = { estado: "livre" };
      continue;
    }
    lista.sort((x, y) => PRIORIDADE[y.estado] - PRIORIDADE[x.estado] || x.idade - y.idade);
    const topo = lista[0];
    const min = Math.round(topo.idade / 60_000);
    const resumo = `${lista.length} ${lista.length === 1 ? "sessão" : "sessões"} · mexeu há ${min < 1 ? "menos de 1" : min} min`;
    const texto = COM_TEXTO && topo.pedido ? topo.pedido.replace(/\s+/g, " ").slice(0, 90) : resumo;
    saida.agentes[a.id] = { estado: topo.estado, tarefa: texto };
  }
  mkdirSync(dirname(SAIDA), { recursive: true });
  writeFileSync(SAIDA, `${JSON.stringify(saida, null, 2)}\n`);
  const ativos = Object.values(saida.agentes).filter((x) => x.estado !== "livre").length;
  console.log(`status.json: ${ativos} de ${agentes.length} agentes com sessão nos últimos ${JANELA_MS / 60_000} min`);
}

rodar();
if (args.includes("--vigiar")) setInterval(rodar, 10_000);

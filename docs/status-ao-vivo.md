# Status ao vivo

O escritório lê um arquivo JSON a cada 10 segundos (`public/status.json`, ou a URL de `urlDoStatus` em
`config/identidade.ts`) e mostra o estado de cada agente: olhos da cabeça, ponto da placa na porta, tela da sala,
telão da reunião e painel lateral.

## O formato

```json
{
  "atualizadoEm": "2026-01-01T12:00:00.000Z",
  "agentes": {
    "maestro": { "estado": "trabalhando", "tarefa": "Dividindo o pedido em 3 etapas" },
    "design":  { "estado": "esperando",   "tarefa": "Esperando você aprovar a arte" }
  }
}
```

- `estado`: `livre`, `trabalhando` (olhos pulsando), `esperando` (pulso lento) ou `erro` (piscando).
- `tarefa`: texto curto (até 140 caracteres).
- Agente que não aparece no arquivo fica `livre`.

Há um exemplo em `public/status.exemplo.json`.

## Honesto por padrão

Sem arquivo, com arquivo inválido ou com `atualizadoEm` de mais de 5 minutos atrás, **todo agente fica livre** e
aparece o aviso "sem status ao vivo". O escritório nunca inventa atividade.

## Do Claude Code, sem esforço

```bash
npm run status                                      # uma vez
node ferramentas/status-do-claude-code.mjs --vigiar # de 10 em 10 segundos
```

A ferramenta (só Node, sem dependências, sem internet):

1. Lê as sessões em `~/.claude/projects/*/*.jsonl` mexidas nos últimos 30 minutos.
2. Liga cada sessão a um agente pelas `palavrasChave` dele, procuradas na pasta da sessão e no primeiro pedido.
3. Mexeu há menos de 2 minutos: `trabalhando`. Parada há mais: `esperando`. Terminou em erro da API: `erro`.
4. Por padrão, a `tarefa` diz só quantas sessões e há quanto tempo. Nada do texto das conversas sai do seu computador.

Opções: `--padrao <id>` (sessão sem palavra-chave vai para esse agente), `--com-texto` (a tarefa mostra o começo do
pedido; use só se o site for privado), `--janela <minutos>` e `--saida <arquivo>`.

## De qualquer outra estrutura

Qualquer coisa que escreva esse JSON serve: um script do Codex, um workflow do n8n, um cron, um endpoint seu. Se o
arquivo estiver em outro endereço, ponha a URL completa em `urlDoStatus` (o servidor precisa permitir CORS).

## Publicado na internet

O `status.json` fica fora do git de propósito. Num site público, pense no que a `tarefa` revela antes de publicar.

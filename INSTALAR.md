# Instalar com a sua IA

Abra o Claude Code (ou o Codex) **na pasta do projeto onde estão os seus agentes** e cole o prompt abaixo.

```text
Quero instalar o Escritório 3D de agentes (https://github.com/viniciuscamp0s/escritorio-3d-dos-agentes) e ligar aos meus agentes.

1. Clone o repositório numa pasta nova chamada escritorio-3d, ao lado deste projeto, e rode npm install lá dentro.
2. Leia os meus agentes e habilidades neste projeto: .claude/agents/*.md, .claude/skills/*/SKILL.md e AGENTS.md (o que
   existir). Também pode olhar ~/.claude/agents e ~/.claude/skills.
3. Escolha até 12 (os mais importantes) e reescreva escritorio-3d/config/agentes.json com um item por agente:
   - id: minúsculas e hífen, curto (ex.: "vendas")
   - nome: curto, como eu chamaria o agente
   - papel: 2 a 4 palavras
   - descricao: uma frase simples, sem termo técnico
   - oQueFaz: 3 frases curtas do que ele faz
   - repositorio: a URL do GitHub se houver; senão, omita
   - comoInstalar: uma frase
   - palavrasChave: 3 a 6 palavras que aparecem nas pastas ou nos pedidos das sessões desse agente
   Não invente capacidade que o arquivo do agente não descreve.
4. Em escritorio-3d/config/identidade.ts, troque nomeDaEmpresa pelo nome do meu projeto. Pergunte-me só uma coisa:
   a cor de destaque (cores.acento). Se eu não responder, mantenha a atual.
5. Rode npm test e npm run build; os dois têm de passar.
6. Rode node ferramentas/status-do-claude-code.mjs para gerar o status ao vivo e depois npm run dev.
7. Me diga o endereço para abrir, a lista dos agentes que entraram e o comando para manter o status atualizado
   (node ferramentas/status-do-claude-code.mjs --vigiar).
```

Pronto: o escritório abre com uma sala para cada agente seu.

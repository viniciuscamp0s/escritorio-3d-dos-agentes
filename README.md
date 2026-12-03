# Escritório 3D de agentes

Um escritório em 3D, no navegador, onde **cada agente de IA tem a sua sala**. Você entra pela recepção, anda pelo
corredor, abre a porta da sala de um agente e vê o que ele faz, como instalar e o que ele está fazendo agora.

![A sala de um agente](docs/img/sala.png)

- Uma sala por agente (de 1 a 12): a planta se monta sozinha a partir da sua lista.
- Cada agente é uma cabeça-robô com olhos de LED que pisca, flutua, olha para você quando chega perto e
  **pulsa os olhos quando está trabalhando de verdade** (lido do seu status ao vivo, nunca inventado).
- Sala de reunião com telão que mostra o resumo de todos.
- Anda com WASD ou setas e arrasta o mouse para olhar. No celular, joystick na tela.
- Minimapa clicável, "Ir até a sala de…" que caminha sozinho e a vista de cima.
- Aparelho fraco ou sem 3D? Abre a planta 2D com as mesmas informações.
- Sem marca de ninguém: cores neutras e uma cor de destaque que você escolhe.

![Vista de cima](docs/img/vista-de-cima.png)

## Rodar em 2 comandos

Precisa do [Node.js](https://nodejs.org) 20 ou mais novo.

```bash
npm install
npm run dev
```

Abra o endereço que aparecer (normalmente `http://localhost:5173`).

Para publicar como site estático (GitHub Pages, Netlify, qualquer hospedagem): `npm run build` e suba a pasta `dist/`.

## Ligar aos seus agentes

**O jeito fácil:** abra o [INSTALAR.md](INSTALAR.md), copie o prompt e cole no Claude Code ou no Codex dentro da pasta
do seu projeto. Ele lê os seus agentes e skills e preenche tudo sozinho.

**À mão:**

1. Edite `config/agentes.json`: um item por agente (`id`, `nome`, `papel`, `descricao`, `oQueFaz`, `repositorio`,
   `comoInstalar`, `acento` e `palavrasChave`, os dois últimos opcionais).
2. Edite `config/identidade.ts`: nome da empresa, fonte e todas as cores (cada uma comentada).
3. Ligue o status ao vivo: `npm run status` lê as suas sessões do Claude Code e escreve `public/status.json`.
   Para manter atualizando: `node ferramentas/status-do-claude-code.mjs --vigiar`.

Detalhes: [docs/personalizar.md](docs/personalizar.md) e [docs/status-ao-vivo.md](docs/status-ao-vivo.md).

## Os agentes que já vêm na lista

São os nossos agentes abertos, de graça no GitHub. Troque pelos seus quando quiser.

| Agente | O que faz | Repositório |
|---|---|---|
| Maestro | Divide o pedido em etapas, escolhe o modelo e abre as sessões | [webster-maestro-de-agentes](https://github.com/viniciuscamp0s/webster-maestro-de-agentes) |
| Vigia | Retoma sozinho a sessão que caiu (vem junto com o Maestro) | [webster-maestro-de-agentes](https://github.com/viniciuscamp0s/webster-maestro-de-agentes) |
| SDR | Vendas com IA no WhatsApp | [instrumentalista-sdr-bant-spin-selling](https://github.com/viniciuscamp0s/instrumentalista-sdr-bant-spin-selling) |
| Design | Artes e anúncios sem cara de IA | [instrumentalista-design-sem-cara-de-ia](https://github.com/viniciuscamp0s/instrumentalista-design-sem-cara-de-ia) |
| Vídeo | Edição de reels com IA | [instrumentalista-video-reels-viral](https://github.com/viniciuscamp0s/instrumentalista-video-reels-viral) |
| Dev | Habilidades de programação com IA | [spalla-dev-senior-powerteam](https://github.com/viniciuscamp0s/spalla-dev-senior-powerteam) |
| Economia | Economia da cota da assinatura | [spalla-senior-agente-economia-token](https://github.com/viniciuscamp0s/spalla-senior-agente-economia-token) |
| Central | Painel de todas as suas sessões | [central-de-execucao](https://github.com/viniciuscamp0s/central-de-execucao) |
| CRM | CRM aberto com WhatsApp e agente de vendas | [open-crm](https://github.com/viniciuscamp0s/open-crm) |
| Bot pessoal | Comando no seu WhatsApp que o agente executa | [webster-bot-pessoal](https://github.com/viniciuscamp0s/webster-bot-pessoal) |

## Desempenho

O motor 3D só carrega quando o 3D abre. A qualidade cai sozinha se o computador sofrer, a aba escondida pausa, e
quem prefere menos movimento (configuração do sistema) vê tudo sem balanço. `?modo=2d` força a planta 2D;
`?vista=panorama` já abre na vista de cima.

## Testes

```bash
npm test
```

Conferem a planta de 1 a 12 agentes (salas sem sobreposição, toda sala alcançável a pé, parede que não se atravessa),
o status ao vivo e que o motor 3D fica isolado.

## Licença

MIT. Veja [LICENSE](LICENSE) e [CREDITOS.md](CREDITOS.md).

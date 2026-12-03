# Personalizar

Tudo que muda a cara do escritório mora em dois arquivos.

## `config/identidade.ts`: nome, fonte e cores

- `nomeDaEmpresa`: aparece no topo, na parede da recepção e no telão.
- `fonte`: a fonte do HUD e dos textos da cena. Para uma fonte da web, carregue-a no `index.html` e escreva o nome aqui.
- `cores.acento`: a sua cor de destaque (fitas de luz, placas, botões). É a única cor "de marca".
- As outras cores (`chao`, `parede`, `vidro`, `casco`, `visor`...) estão comentadas uma a uma.
- `cores.estados`: a cor de cada estado ao vivo (livre, trabalhando, esperando, erro).
- `urlDoStatus` e `intervaloDoStatusMs`: de onde e de quanto em quanto tempo o status é lido.

Nenhum outro arquivo define cor: se mudou aqui, muda na cena, no HUD, no minimapa e na planta 2D.

## `config/agentes.json`: os agentes

De 1 a 12 agentes. A ordem da lista é a ordem das salas: o primeiro fica à esquerda logo depois da recepção, o
segundo à direita, e assim por diante até a sala de reunião no fundo.

```json
{
  "id": "vendas",
  "nome": "Vendas",
  "papel": "Atende no WhatsApp",
  "descricao": "Conversa com quem chega e marca a reunião.",
  "oQueFaz": ["Responde na hora", "Qualifica o cliente", "Marca a reunião"],
  "repositorio": "https://github.com/voce/seu-agente",
  "comoInstalar": "Clone e siga o README.",
  "acento": "#ff7a00",
  "palavrasChave": ["vendas", "lead"]
}
```

- `acento` (opcional): uma cor só daquele agente (aro das orelhas, placa e tela da sala).
- `palavrasChave` (opcional): usadas pela ferramenta de status para saber de qual agente é cada sessão.
- O formato da cabeça e o enfeite do topo (antena, crista...) variam sozinhos pela posição na lista.

## Mais

- `?modo=2d` ou `?modo=3d` no endereço força o modo. A escolha do botão fica guardada no aparelho.
- `?vista=panorama` abre na vista de cima.

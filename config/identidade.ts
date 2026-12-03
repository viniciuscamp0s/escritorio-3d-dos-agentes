// A identidade visual do escritório inteira mora aqui: nome, fonte e TODA cor.
// Troque à vontade. Nenhum outro arquivo define cor (a cena, o HUD e a planta 2D leem daqui).
// Cores em hexadecimal (#rrggbb).

export const IDENTIDADE = {
  /** Nome que aparece no topo da tela e no telão da sala de reunião. */
  nomeDaEmpresa: "Escritório de Agentes",
  /** Fonte do HUD e dos textos pintados na cena (placas, telões). Use uma fonte do sistema ou carregue a sua no index.html. */
  fonte: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
  /** De onde o app lê o estado ao vivo dos agentes (relativo ao site ou URL completa). Veja docs/status-ao-vivo.md. */
  urlDoStatus: "status.json",
  /** De quanto em quanto tempo o status é lido de novo, em milissegundos. */
  intervaloDoStatusMs: 10_000,

  cores: {
    /** O acento: a única cor "de marca". Fitas de luz, placas acesas, destaque do HUD. */
    acento: "#4f8cff",
    /** Fundo da página e céu atrás da fachada de vidro. */
    fundo: "#eef0f3",
    /** Chão de todo o prédio. */
    chao: "#cfd3d9",
    /** Paredes internas e externas. */
    parede: "#f6f7f9",
    /** Teto. */
    teto: "#fbfbfc",
    /** Rodapé, batentes, pés de móvel e detalhes escuros. */
    grafite: "#2b2f36",
    /** Tampo das mesas e balcão. */
    madeira: "#c9c4bb",
    /** Vidro das frentes das salas e da fachada (fica translúcido). */
    vidro: "#b9c6d3",
    /** Casco das cabeças dos agentes. */
    casco: "#e9ebee",
    /** Visor (o "rosto" escuro) das cabeças. */
    visor: "#14171c",
    /** Telas e telões apagados. */
    tela: "#101318",
    /** Texto claro sobre tela escura. */
    textoClaro: "#f2f4f7",
    /** Texto escuro sobre fundo claro (HUD). */
    textoEscuro: "#1d2127",
    /** Painéis do HUD (fundo dos cartões, minimapa). */
    painel: "#ffffff",

    /** Cor de cada estado ao vivo (olhos, ponto da placa, planta 2D). */
    estados: {
      livre: "#9aa3ae",
      trabalhando: "#3ccf7a",
      esperando: "#f0b429",
      erro: "#ef4d4d",
    },
  },
} as const;

export type Identidade = typeof IDENTIDADE;

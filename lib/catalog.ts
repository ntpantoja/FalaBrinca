import { expandedCatalog } from "./expanded-catalog";
export type ActivityKind =
  | "figures"
  | "association"
  | "sentence"
  | "puzzle"
  | "memory"
  | "scene"
  | "sequence"
  | "matching";
export type Adventure = {
  id: string;
  title: string;
  description: string;
  kind: ActivityKind;
  emoji: string;
  color: string;
  category:
    | "animals"
    | "objects"
    | "foods"
    | "colors"
    | "emotions"
    | "transports"
    | "actions"
    | "nature";
  difficulty: "beginner" | "intermediate" | "advanced";
  minutes: number;
};
const entries: [string, string, string, string, string][] = [
  [
    "figuras-inicio",
    "Alimentos do dia a dia",
    "Ouça, repita e selecione os alimentos.",
    "🍎",
    "mint",
  ],
  [
    "frutas",
    "Piquenique de frutas",
    "Um cesto cheio de palavras gostosas.",
    "🍓",
    "peach",
  ],
  ["animais", "Bichinhos do bosque", "Conheça os animais.", "🐶", "lavender"],
  [
    "transportes",
    "Vamos passear?",
    "Descubra como ir de um lugar a outro.",
    "🚗",
    "sky",
  ],
  [
    "natureza",
    "Jardim das palavras",
    "Explore o que cresce e brilha lá fora.",
    "🌻",
    "butter",
  ],
  ["casa", "Minha casinha", "Encontre objetos do nosso lar.", "🏡", "peach"],
  ["roupas", "Hora de se vestir", "Cada peça tem seu nome.", "🧢", "sky"],
  [
    "dinossauros",
    "Animais grandes",
    "Conheça animais de diferentes tamanhos.",
    "🐘",
    "mint",
  ],
  [
    "associacao-inicio",
    "Palavras que combinam",
    "Pequenos pares do nosso dia a dia.",
    "🧩",
    "lavender",
  ],
  [
    "refeicao",
    "Hora da refeição",
    "O que combina com cada refeição?",
    "🥣",
    "butter",
  ],
  [
    "higiene",
    "Cuidando de mim",
    "Descubra os objetos de cada cuidado.",
    "🪥",
    "sky",
  ],
  [
    "habitats",
    "Onde mora o bichinho?",
    "Cada animal tem um lugar para viver.",
    "🐠",
    "mint",
  ],
  [
    "clima",
    "Sol ou chuva?",
    "Prepare a criança para cada tempo.",
    "🌦️",
    "butter",
  ],
  [
    "profissoes",
    "Quem usa isso?",
    "Pessoas que ajudam a comunidade.",
    "🩺",
    "lavender",
  ],
  [
    "brincadeiras",
    "Vamos brincar juntos",
    "Encontre o parceiro da brincadeira.",
    "🪁",
    "peach",
  ],
  [
    "emocoes",
    "Como eu me sinto?",
    "Converse sobre sentimentos e cuidados.",
    "💛",
    "mint",
  ],
  [
    "frases-inicio",
    "Minha primeira frase",
    "Três palavrinhas contam uma história.",
    "💬",
    "sky",
  ],
  [
    "frases-comida",
    "Hora de comer",
    "Monte frases sobre a hora de comer.",
    "🍌",
    "butter",
  ],
  [
    "frases-animais",
    "O que o bicho faz?",
    "Pequenas ações, grandes histórias.",
    "🐱",
    "lavender",
  ],
  [
    "frases-parque",
    "Um dia no parque",
    "Conte como foi a brincadeira.",
    "🛝",
    "mint",
  ],
  [
    "frases-rotina",
    "Nossa rotina",
    "Organize palavras da nossa rotina.",
    "🛁",
    "sky",
  ],
  [
    "frases-pedidos",
    "Posso pedir?",
    "Pratique pedidos com seu adulto.",
    "🙋",
    "peach",
  ],
  [
    "frases-natureza",
    "Histórias do jardim",
    "Dê palavras às descobertas lá fora.",
    "🌳",
    "mint",
  ],
  [
    "frases-carinho",
    "Palavras de carinho",
    "Monte frases para compartilhar afeto.",
    "🤗",
    "lavender",
  ],
];
export const catalog: Adventure[] = entries.map(
  ([id, title, description, emoji, color], index) => ({
    id,
    title,
    description,
    emoji,
    color,
    kind: index < 8 ? "figures" : index < 16 ? "association" : "sentence",
    category: [
      "figuras-inicio",
      "frutas",
      "refeicao",
      "frases-comida",
    ].includes(id)
      ? "foods"
      : ["animais", "dinossauros", "habitats", "frases-animais"].includes(id)
        ? "animals"
        : id === "transportes"
          ? "transports"
          : ["natureza", "clima", "frases-natureza"].includes(id)
            ? "nature"
            : ["emocoes", "frases-carinho"].includes(id)
              ? "emotions"
              : ["frases-parque", "frases-rotina", "frases-pedidos"].includes(
                    id,
                  )
                ? "actions"
                : "objects",
    difficulty:
      index < 8 ? "beginner" : index < 16 ? "intermediate" : "advanced",
    minutes: 3,
  }),
);
catalog.push(
  {
    id: "cores",
    title: "Cores para descobrir",
    description: "Ouça, repita e reconheça as cores.",
    emoji: "🎨",
    color: "lavender",
    kind: "figures",
    category: "colors",
    difficulty: "beginner",
    minutes: 3,
  },
  {
    id: "acoes",
    title: "Vamos nos movimentar",
    description: "Ouça e reconheça ações do dia a dia.",
    emoji: "🏃",
    color: "mint",
    kind: "figures",
    category: "actions",
    difficulty: "beginner",
    minutes: 3,
  },
);
catalog.push({
  id: "sentimentos-iniciais",
  title: "Carinhas e sentimentos",
  description: "Ouça e reconheça expressões em desenhos.",
  emoji: "😊",
  color: "peach",
  kind: "figures",
  category: "emotions",
  difficulty: "beginner",
  minutes: 3,
});
catalog.push(...expandedCatalog);
catalog.push(
  {
    id: "frases-animais-acoes",
    title: "O dia dos bichos",
    description: "Monte frases sobre o que os animais fazem.",
    emoji: "🐾",
    color: "lavender",
    kind: "sentence",
    category: "animals",
    difficulty: "advanced",
    minutes: 3,
  },
  {
    id: "frases-sabores",
    title: "Sabores no prato",
    description: "Monte frases sobre comidas e bebidas.",
    emoji: "🍽️",
    color: "butter",
    kind: "sentence",
    category: "foods",
    difficulty: "advanced",
    minutes: 3,
  },
  {
    id: "frases-cores",
    title: "Frases coloridas",
    description: "Junte os desenhos para descrever as cores.",
    emoji: "🎨",
    color: "lavender",
    kind: "sentence",
    category: "colors",
    difficulty: "advanced",
    minutes: 3,
  },
  {
    id: "frases-objetos",
    title: "Objetos da mochila",
    description: "Conte o que fazemos com os objetos da escola.",
    emoji: "🎒",
    color: "sky",
    kind: "sentence",
    category: "objects",
    difficulty: "advanced",
    minutes: 3,
  },
  {
    id: "frases-emocoes",
    title: "Como me sinto hoje",
    description: "Monte frases para falar de sentimentos.",
    emoji: "😊",
    color: "peach",
    kind: "sentence",
    category: "emotions",
    difficulty: "advanced",
    minutes: 3,
  },
  {
    id: "frases-transportes",
    title: "Cada um no seu caminho",
    description: "Conte como se movem os transportes.",
    emoji: "🚗",
    color: "sky",
    kind: "sentence",
    category: "transports",
    difficulty: "advanced",
    minutes: 3,
  },
  {
    id: "frases-movimento",
    title: "O corpo em ação",
    description: "Monte frases sobre brincadeiras com movimento.",
    emoji: "🏃",
    color: "mint",
    kind: "sentence",
    category: "actions",
    difficulty: "advanced",
    minutes: 3,
  },
  {
    id: "frases-jardim",
    title: "Um jardim que cresce",
    description: "Conte o que acontece com as plantas.",
    emoji: "🌱",
    color: "mint",
    kind: "sentence",
    category: "nature",
    difficulty: "advanced",
    minutes: 3,
  },
);
export const kindLabels: Record<ActivityKind, string> = {
  puzzle: "Quebra-cabeças",
  memory: "Jogo da memória",
  figures: "Identificar figuras",
  association: "Fazer associações",
  sentence: "Montar frases",
  scene: "Cenas",
  sequence: "Sequências",
  matching: "Ligar as figuras",
};
export type Choice = {
  name: string;
  emoji: string;
  image_url?: string;
  audio_url?: string;
};
export type MatchPair = { from: Choice; to: Choice; phrase: string };
export type Round = {
  prompt: string;
  hint: string;
  choices: Choice[];
  answer: string;
  scene?: string;
  /** Ilustração completa da cena (modo Cenas), injetada ao servir. */
  scene_image_url?: string;
  /** Pergunta de preferência: qualquer opção é aceita, sem erro. */
  anyAnswer?: boolean;
  sequence?: Choice[];
  /**
   * Sequências: frase narrada de cada etapa, na mesma ordem de
   * `sequence` (primeiro → depois → por último).
   */
  stepPhrases?: string[];
  /**
   * Ligar as figuras: pares figura → destino com a frase de relação
   * falada ao acertar ("A abelha faz o mel!").
   */
  matchPairs?: MatchPair[];
  words?: string[];
  options?: string[];
};
export type ActivityContent = { id: string; rounds: Round[] };

catalog.push(
  {
    id: "cena-hora-de-comer",
    title: "Cena: hora de comer",
    description: "Olhe a cena e responda: quem, o quê e onde?",
    emoji: "🍎",
    color: "peach",
    kind: "scene",
    category: "foods",
    difficulty: "beginner",
    minutes: 3,
  },
  {
    id: "cena-cachorro-no-parque",
    title: "Cena: cachorro no parque",
    description: "Olhe a cena e responda: quem, o quê e onde?",
    emoji: "🐶",
    color: "mint",
    kind: "scene",
    category: "animals",
    difficulty: "beginner",
    minutes: 3,
  },
  {
    id: "cena-escovar-os-dentes",
    title: "Cena: escovar os dentes",
    description: "Olhe a cena e responda: quem, o quê e onde?",
    emoji: "🪥",
    color: "sky",
    kind: "scene",
    category: "objects",
    difficulty: "beginner",
    minutes: 3,
  },
  {
    id: "cena-passeio-de-carro",
    title: "Cena: passeio de carro",
    description: "Olhe a cena e responda: quem, o quê e onde?",
    emoji: "🚗",
    color: "butter",
    kind: "scene",
    category: "transports",
    difficulty: "beginner",
    minutes: 3,
  },
  {
    id: "cena-regando-a-flor",
    title: "Cena: regando a flor",
    description: "Olhe a cena e responda: quem, o quê e onde?",
    emoji: "🌻",
    color: "mint",
    kind: "scene",
    category: "nature",
    difficulty: "beginner",
    minutes: 3,
  },
  {
    id: "cena-hora-de-dormir",
    title: "Cena: hora de dormir",
    description: "Olhe a cena e responda: quem, o quê e onde?",
    emoji: "🌙",
    color: "lavender",
    kind: "scene",
    category: "emotions",
    difficulty: "beginner",
    minutes: 3,
  },
);

// Mais cenas (pedido do Neto, 13/12/2026): aniversário, praia, chuva,
// médico, feira e parquinho — mesmo formato quem/o quê/onde + preferência.
catalog.push(
  {
    id: "cena-aniversario",
    title: "Cena: aniversário",
    description: "Olhe a cena e responda: quem, o quê e onde?",
    emoji: "🎂",
    color: "peach",
    kind: "scene",
    category: "foods",
    difficulty: "beginner",
    minutes: 3,
  },
  {
    id: "cena-na-praia",
    title: "Cena: na praia",
    description: "Olhe a cena e responda: quem, o quê e onde?",
    emoji: "🏖️",
    color: "sky",
    kind: "scene",
    category: "nature",
    difficulty: "beginner",
    minutes: 3,
  },
  {
    id: "cena-dia-de-chuva",
    title: "Cena: dia de chuva",
    description: "Olhe a cena e responda: quem, o quê e onde?",
    emoji: "🌧️",
    color: "sky",
    kind: "scene",
    category: "nature",
    difficulty: "beginner",
    minutes: 3,
  },
  {
    id: "cena-no-medico",
    title: "Cena: no médico",
    description: "Olhe a cena e responda: quem, o quê e onde?",
    emoji: "🩺",
    color: "mint",
    kind: "scene",
    category: "objects",
    difficulty: "beginner",
    minutes: 3,
  },
  {
    id: "cena-na-feira",
    title: "Cena: na feira",
    description: "Olhe a cena e responda: quem, o quê e onde?",
    emoji: "🍌",
    color: "butter",
    kind: "scene",
    category: "foods",
    difficulty: "beginner",
    minutes: 3,
  },
  {
    id: "cena-no-parquinho",
    title: "Cena: no parquinho",
    description: "Olhe a cena e responda: quem, o quê e onde?",
    emoji: "🛝",
    color: "mint",
    kind: "scene",
    category: "actions",
    difficulty: "beginner",
    minutes: 3,
  },
);

// Sequências (pedido do Neto, 13/12/2026): historinhas em ordem —
// primeiro, depois, por último — para praticar a linguagem de sequência.
catalog.push(
  {
    id: "seq-feijao",
    title: "Sequência: o feijão que cresceu",
    description: "Coloque as figuras na ordem e ouça a história.",
    emoji: "🌱",
    color: "mint",
    kind: "sequence",
    category: "nature",
    difficulty: "beginner",
    minutes: 3,
  },
  {
    id: "seq-borboleta",
    title: "Sequência: a borboleta",
    description: "Coloque as figuras na ordem e ouça a história.",
    emoji: "🦋",
    color: "lavender",
    kind: "sequence",
    category: "animals",
    difficulty: "beginner",
    minutes: 3,
  },
  {
    id: "seq-escovar-dentes",
    title: "Sequência: escovar os dentes",
    description: "Coloque as figuras na ordem e ouça a história.",
    emoji: "🪥",
    color: "sky",
    kind: "sequence",
    category: "objects",
    difficulty: "beginner",
    minutes: 3,
  },
  {
    id: "seq-bolo",
    title: "Sequência: fazer um bolo",
    description: "Coloque as figuras na ordem e ouça a história.",
    emoji: "🎂",
    color: "peach",
    kind: "sequence",
    category: "foods",
    difficulty: "beginner",
    minutes: 3,
  },
  {
    id: "seq-chuva-planta",
    title: "Sequência: a chuva e a flor",
    description: "Coloque as figuras na ordem e ouça a história.",
    emoji: "🌧️",
    color: "sky",
    kind: "sequence",
    category: "nature",
    difficulty: "beginner",
    minutes: 3,
  },
  {
    id: "seq-banho-cachorro",
    title: "Sequência: banho do cachorro",
    description: "Coloque as figuras na ordem e ouça a história.",
    emoji: "🐶",
    color: "butter",
    kind: "sequence",
    category: "animals",
    difficulty: "beginner",
    minutes: 3,
  },
);

// Frases básicas do dia a dia (pedido do Neto, 13/12/2026): pedidos
// funcionais "Eu quero ___" / "Mamãe, eu quero ___" para a criança
// montar tocando nas cartinhas na ordem, ouvindo cada palavra e a
// frase inteira. Kind "sentence" em dificuldade beginner para entrar
// cedo na trilha de Palavras e frases (frase funcional não espera o
// nível avançado).
catalog.push(
  {
    id: "frases-eu-quero-comer",
    title: "Eu quero comer",
    description: "Monte pedidos da hora de comer: eu quero água, feijão, leite.",
    emoji: "🥣",
    color: "butter",
    kind: "sentence",
    category: "foods",
    difficulty: "beginner",
    minutes: 3,
  },
  {
    id: "frases-eu-quero-lanche",
    title: "Eu quero lanche",
    description: "Monte pedidos de lanche: eu quero banana, maçã, pão.",
    emoji: "🍌",
    color: "peach",
    kind: "sentence",
    category: "foods",
    difficulty: "beginner",
    minutes: 3,
  },
  {
    id: "frases-eu-quero-fazer",
    title: "Eu quero fazer",
    description: "Monte pedidos do dia a dia: eu quero comer, jantar, brincar.",
    emoji: "🙋",
    color: "sky",
    kind: "sentence",
    category: "actions",
    difficulty: "beginner",
    minutes: 3,
  },
  {
    id: "frases-eu-quero-cuidar",
    title: "Eu quero cuidar de mim",
    description: "Monte pedidos de cuidado: eu quero banho, dormir, banheiro.",
    emoji: "🛁",
    color: "mint",
    kind: "sentence",
    category: "actions",
    difficulty: "beginner",
    minutes: 3,
  },
  {
    id: "frases-mamae-eu-quero",
    title: "Mamãe, eu quero",
    description: "Chame a mamãe e monte o pedido: água, colo, ajuda.",
    emoji: "👩",
    color: "lavender",
    kind: "sentence",
    category: "actions",
    difficulty: "beginner",
    minutes: 3,
  },
);

// Ligar as figuras (pedido do Neto, 13/12/2026): associação semântica —
// a criança liga cada figura ao seu destino (abelha → mel, peixe → rio)
// e ouve a frase de relação.
catalog.push(
  ...(
    [
      [
        "ligar-animais-1",
        "Ligar: abelha, peixe e vaca",
        "🐝",
        "butter",
        "animals",
      ],
      [
        "ligar-animais-2",
        "Ligar: galinha, coelho e pássaro",
        "🐔",
        "peach",
        "animals",
      ],
      [
        "ligar-animais-3",
        "Ligar: macaco, borboleta e sapo",
        "🐵",
        "mint",
        "animals",
      ],
      ["ligar-objetos", "Ligar: escova, chave e bola", "🪥", "sky", "objects"],
      ["ligar-natureza", "Ligar: chuva, sol e lua", "🌧️", "lavender", "nature"],
      ["ligar-alimentos", "Ligar: pão, ovo e leite", "🍞", "peach", "foods"],
    ] as const
  ).map(([id, title, emoji, color, category]) => ({
    id,
    title,
    description: "Toque numa figura e depois no lugar dela.",
    emoji,
    color,
    kind: "matching" as const,
    category,
    difficulty: "beginner" as const,
    minutes: 3,
  })),
);

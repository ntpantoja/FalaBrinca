import "server-only";
import { expandedContent } from "./expanded-content";
import { freeContent } from "./free-content";
import type { ActivityContent, Choice, Round } from "./catalog";
function figures(
  id: string,
  items: [string, string, string][],
): ActivityContent {
  return {
    id,
    rounds: items.map(([name, emoji, hint], i) => ({
      prompt: `Encontre: ${name.toLowerCase()}`,
      hint,
      answer: name,
      choices: items
        .map(([name, emoji]) => ({ name, emoji }))
        .slice(i)
        .concat(items.map(([name, emoji]) => ({ name, emoji })).slice(0, i)),
    })),
  };
}
function pairs(
  id: string,
  items: [string, string, Choice, Choice, Choice][],
): ActivityContent {
  return {
    id,
    rounds: items.map(([scene, prompt, answer, a, b], i) => ({
      prompt,
      hint: "Peça ao adulto para conversar sobre a sua escolha.",
      scene,
      answer: answer.name,
      choices: i % 2 ? [a, answer, b] : [answer, a, b],
    })),
  };
}
function phrases(id: string, items: [string, string[]][]): ActivityContent {
  return {
    id,
    rounds: items.map(([scene, words]) => ({
      prompt: "Vamos montar uma frase?",
      hint: "Ouça e toque nas palavras na ordem.",
      scene,
      answer: words.join(" "),
      choices: [],
      words,
      options: [...words.slice(1), words[0]],
    })),
  };
}
const c = (name: string, emoji: string): Choice => ({ name, emoji });
type SceneQuestion = {
  prompt: string;
  answer: Choice;
  options: [Choice, Choice];
  anyAnswer?: boolean;
};
/**
 * Cena: uma única imagem (composição de emojis) e várias perguntas sobre
 * ela — quem, o quê, onde e uma de preferência ou emoção. A última
 * pergunta pode ser de preferência (anyAnswer): qualquer opção é aceita.
 */
function scene(
  id: string,
  picture: string,
  questions: SceneQuestion[],
): ActivityContent {
  return {
    id,
    rounds: questions.map((q, i) => ({
      prompt: q.prompt,
      hint: "Olhe a cena com a criança e converse sobre a resposta.",
      scene: picture,
      answer: q.answer.name,
      ...(q.anyAnswer ? { anyAnswer: true } : {}),
      choices:
        i % 2
          ? [q.options[0], q.answer, q.options[1]]
          : [q.answer, q.options[0], q.options[1]],
    })),
  };
}

const GENERATED_MEDIA =
  "https://tmkujxsvchfgmhvvhvul.supabase.co/storage/v1/object/public/activity-media/generated";
type SequenceStep = { name: string; emoji: string; phrase: string };
/**
 * Sequência: historinha em 4 etapas ilustradas. A criança toca nas
 * cartas na ordem (primeiro → depois → por último) e ouve a frase de
 * cada etapa; no fim, a história inteira é narrada em ordem.
 */
function sequence(
  id: string,
  prompt: string,
  steps: SequenceStep[],
): ActivityContent {
  return {
    id,
    rounds: [
      {
        prompt,
        hint: "Converse sobre o que acontece primeiro, depois e por último.",
        answer: steps.map((s) => s.name).join(" → "),
        choices: [],
        sequence: steps.map((s, i) => ({
          name: s.name,
          emoji: s.emoji,
          image_url: `${GENERATED_MEDIA}/sequencias/${id}-${i + 1}.webp`,
        })),
        stepPhrases: steps.map((s) => s.phrase),
      },
    ],
  };
}

type MatchItem = {
  from: [string, string];
  to: [string, string];
  phrase: string;
};
/**
 * Ligar as figuras: 3 figuras de um lado, 3 destinos embaralhados do
 * outro. A criança toca na figura, ouve o nome, toca no destino e, ao
 * acertar, ouve a frase de relação ("A abelha faz o mel!").
 */
function matching(
  id: string,
  prompt: string,
  pairs: MatchItem[],
): ActivityContent {
  return {
    id,
    rounds: [
      {
        prompt,
        hint: "Converse sobre cada par: quem faz, quem mora, quem usa.",
        answer: pairs.map((p) => `${p.from[0]} → ${p.to[0]}`).join(", "),
        choices: [],
        matchPairs: pairs.map((p) => ({
          from: c(p.from[0], p.from[1]),
          to: c(p.to[0], p.to[1]),
          phrase: p.phrase,
        })),
      },
    ],
  };
}

const extra: ActivityContent[] = [
  figures("sentimentos-iniciais", [
    ["FELIZ", "😊", "Uma carinha que pode mostrar alegria."],
    ["TRISTE", "😢", "Uma carinha que pode mostrar tristeza."],
    ["BRAVO", "😠", "Uma carinha que pode mostrar raiva."],
  ]),
  figures("cores", [
    ["VERMELHO", "🟥", "Uma cor que pode aparecer na maçã."],
    ["AZUL", "🟦", "Uma cor que pode aparecer no céu."],
    ["AMARELO", "🟨", "Uma cor que pode aparecer no sol."],
  ]),
  figures("acoes", [
    ["CORRER", "🏃", "Mover o corpo com passos rápidos."],
    ["DORMIR", "😴", "Descansar quando chega o sono."],
    ["COMER", "😋", "Saborear um alimento."],
  ]),
  figures("frutas", [
    ["BANANA", "🍌", "Amarelinha e fácil de descascar."],
    ["UVA", "🍇", "Pequenininha, nasce em cachos."],
    ["MORANGO", "🍓", "Vermelhinho, com sementinhas por fora."],
  ]),
  figures("animais", [
    ["CACHORRO", "🐶", "Quem faz au-au?"],
    ["PEIXE", "🐟", "Ele nada na água."],
    ["PATO", "🦆", "Quem faz quá-quá?"],
  ]),
  figures("transportes", [
    ["CARRO", "🚗", "Tem quatro rodas e faz vrum."],
    ["BICICLETA", "🚲", "A gente pedala para passear."],
    ["AVIÃO", "✈️", "Ele leva pessoas pelo céu."],
  ]),
  figures("natureza", [
    ["SOL", "☀️", "Ilumina e aquece o nosso dia."],
    ["FLOR", "🌻", "Pode crescer no jardim."],
    ["ÁRVORE", "🌳", "Tem tronco, folhas e dá sombra."],
  ]),
  figures("casa", [
    ["CAMA", "🛏️", "Um lugar gostoso para dormir."],
    ["CADEIRA", "🪑", "A gente usa para sentar."],
    ["PORTA", "🚪", "A gente abre para entrar."],
  ]),
  figures("roupas", [
    ["CAMISETA", "👕", "A gente veste no corpo."],
    ["SAPATO", "👟", "Protege os nossos pés."],
    ["BONÉ", "🧢", "Vai na cabeça para o passeio."],
  ]),
  figures("dinossauros", [
    ["ELEFANTE", "🐘", "Um animal grande com tromba."],
    ["LEÃO", "🦁", "Um animal que tem juba."],
    ["GIRAFA", "🦒", "Um animal de pescoço comprido."],
  ]),
  pairs("refeicao", [
    [
      "🍲",
      "A sopa está pronta. O que usamos para comer?",
      c("COLHER", "🥄"),
      c("ESCOVA", "🪥"),
      c("BOLA", "⚽"),
    ],
    [
      "🍞",
      "Vamos cortar o pão com a ajuda de um adulto. O que ele usa?",
      c("FACA", "🔪"),
      c("BONÉ", "🧢"),
      c("LÁPIS", "✏️"),
    ],
    [
      "💧",
      "Nosso amigo quer beber água. Onde colocamos a água?",
      c("COPO", "🥛"),
      c("SAPATO", "👟"),
      c("LIVRO", "📖"),
    ],
  ]),
  pairs("higiene", [
    [
      "👐",
      "Vamos lavar as mãos. O que ajuda a limpar?",
      c("SABÃO", "🧼"),
      c("BOLA", "⚽"),
      c("FLOR", "🌻"),
    ],
    [
      "🛁",
      "O banho terminou. O que usamos para secar o corpo?",
      c("TOALHA", "🧺"),
      c("COLHER", "🥄"),
      c("LÁPIS", "✏️"),
    ],
    [
      "💇",
      "Vamos arrumar o cabelo. O que usamos?",
      c("PENTE", "🪮"),
      c("COPO", "🥛"),
      c("BOLA", "⚽"),
    ],
  ]),
  pairs("habitats", [
    [
      "🐟",
      "Onde o peixe vive?",
      c("ÁGUA", "🌊"),
      c("CAMA", "🛏️"),
      c("ÁRVORE", "🌳"),
    ],
    [
      "🐦",
      "Onde o passarinho pode fazer seu ninho?",
      c("ÁRVORE", "🌳"),
      c("FOGÃO", "🍳"),
      c("COPO", "🥛"),
    ],
    [
      "🐝",
      "Onde as abelhas guardam o mel?",
      c("COLMEIA", "🍯"),
      c("SAPATO", "👟"),
      c("CAMA", "🛏️"),
    ],
  ]),
  pairs("clima", [
    [
      "☀️",
      "O dia está ensolarado. O que protege a cabeça?",
      c("BONÉ", "🧢"),
      c("COLHER", "🥄"),
      c("LIVRO", "📖"),
    ],
    [
      "❄️",
      "Está frio! Qual roupa ajuda a aquecer?",
      c("CASACO", "🧥"),
      c("SORVETE", "🍦"),
      c("BOLA", "⚽"),
    ],
    [
      "🌧️",
      "Vamos passear na chuva. O que protege os pés?",
      c("BOTAS", "🥾"),
      c("ÓCULOS", "👓"),
      c("CHAPÉU", "👒"),
    ],
  ]),
  pairs("profissoes", [
    [
      "👩‍⚕️",
      "A médica vai ouvir o coração. O que ela usa?",
      c("ESTETOSCÓPIO", "🩺"),
      c("PANELA", "🍲"),
      c("REGADOR", "🚿"),
    ],
    [
      "👨‍🍳",
      "O cozinheiro vai preparar o almoço. O que ele usa?",
      c("PANELA", "🍲"),
      c("BOLA", "⚽"),
      c("LIVRO", "📖"),
    ],
    [
      "👩‍🚒",
      "Os bombeiros precisam apagar o fogo. O que ajuda?",
      c("ÁGUA", "💦"),
      c("FLOR", "🌻"),
      c("TRAVESSEIRO", "🛏️"),
    ],
  ]),
  pairs("brincadeiras", [
    [
      "⚽",
      "Vamos jogar futebol. O que usamos?",
      c("BOLA", "⚽"),
      c("COLHER", "🥄"),
      c("ESCOVA", "🪥"),
    ],
    [
      "🖍️",
      "Nosso amigo quer fazer um desenho. Onde pode desenhar?",
      c("PAPEL", "📄"),
      c("ÁGUA", "🌊"),
      c("SAPATO", "👟"),
    ],
    [
      "🧩",
      "Como completamos um quebra-cabeça?",
      c("PEÇAS", "🧩"),
      c("BANANAS", "🍌"),
      c("COPOS", "🥛"),
    ],
  ]),
  pairs("emocoes", [
    [
      "😢",
      "Nosso amigo está triste e quer companhia. O que pode ajudar?",
      c("CONVERSAR", "💬"),
      c("EMPURRAR", "✋"),
      c("GRITAR", "📢"),
    ],
    [
      "🥱",
      "Nosso amigo está com sono. O que ele pode fazer?",
      c("DESCANSAR", "🛏️"),
      c("CORRER", "🏃"),
      c("PULAR", "🦘"),
    ],
    [
      "😠",
      "Nosso amigo está bravo. Vamos ajudá-lo a se acalmar?",
      c("RESPIRAR", "🌬️"),
      c("BATER", "👊"),
      c("QUEBRAR", "💥"),
    ],
  ]),
  phrases("frases-comida", [
    ["👦 🍌", ["MENINO", "COME", "BANANA"]],
    ["🐰 🥕", ["COELHO", "COME", "CENOURA"]],
    ["👧 💧", ["MENINA", "BEBE", "ÁGUA"]],
  ]),
  phrases("frases-animais", [
    ["🐱 💤", ["GATO", "GOSTA", "DE", "DORMIR"]],
    ["🐶 ⚽", ["CACHORRO", "PEGA", "BOLA"]],
    ["🐟 🌊", ["PEIXE", "NADA", "NA", "ÁGUA"]],
  ]),
  phrases("frases-parque", [
    ["👦 ⚽", ["MENINO", "CHUTA", "BOLA"]],
    ["👧 🌻", ["MENINA", "CHEIRA", "FLOR"]],
    ["👦 🪁", ["MENINO", "SOLTA", "PIPA"]],
  ]),
  phrases("frases-rotina", [
    ["👦 🛁", ["MENINO", "TOMA", "BANHO"]],
    ["👧 🪥", ["MENINA", "ESCOVA", "DENTES"]],
    ["👦 🛏️", ["MENINO", "VAI", "DORMIR"]],
  ]),
  phrases("frases-pedidos", [
    ["🙋 💧", ["EU", "QUERO", "ÁGUA"]],
    ["🙋 🧩", ["VAMOS", "BRINCAR", "JUNTOS"]],
    ["🙋 🤝", ["PRECISO", "DE", "AJUDA"]],
  ]),
  phrases("frases-natureza", [
    ["☀️ 🌤️", ["O", "SOL", "BRILHA"]],
    ["🌧️ 🌻", ["CHUVA", "MOLHA", "FLOR"]],
    ["🐦 🌳", ["PÁSSARO", "POUSA", "NA", "ÁRVORE"]],
  ]),
  phrases("frases-carinho", [
    ["👦 🤗", ["MENINO", "PEDE", "ABRAÇO"]],
    ["🤝 💛", ["EU", "GOSTO", "DE", "VOCÊ"]],
    ["🧸 🌙", ["BOA", "NOITE", "AMIGO"]],
  ]),
  phrases("frases-animais-acoes", [
    ["🐶 🗣️", ["O", "CACHORRO", "LATE"]],
    ["🐱 🥛", ["O", "GATO", "BEBE", "LEITE"]],
    ["🐰 🥕", ["O", "COELHO", "PEGA", "A", "CENOURA"]],
  ]),
  phrases("frases-sabores", [
    ["👧 🍇", ["A", "MENINA", "COME", "UVAS"]],
    ["👦 🧃", ["O", "MENINO", "BEBE", "SUCO"]],
    ["🙋 🍞", ["EU", "QUERO", "PÃO"]],
  ]),
  phrases("frases-cores", [
    ["🍎 🔴", ["A", "MAÇÃ", "É", "VERMELHA"]],
    ["🍌 🟡", ["A", "BANANA", "É", "AMARELA"]],
    ["⚽ 🔵", ["A", "BOLA", "É", "AZUL"]],
  ]),
  phrases("frases-objetos", [
    ["👧 📕", ["A", "MENINA", "ABRE", "O", "LIVRO"]],
    ["👦 ✏️", ["O", "MENINO", "PEGA", "O", "LÁPIS"]],
    ["🙋 🎒", ["EU", "FECHO", "A", "MOCHILA"]],
  ]),
  phrases("frases-emocoes", [
    ["👧 😊", ["A", "MENINA", "ESTÁ", "FELIZ"]],
    ["👦 😢", ["O", "MENINO", "ESTÁ", "TRISTE"]],
    ["🙋 😌", ["EU", "ESTOU", "CALMO"]],
  ]),
  phrases("frases-transportes", [
    ["✈️ ☁️", ["O", "AVIÃO", "VOA", "NO", "CÉU"]],
    ["🚤 🌊", ["O", "BARCO", "NAVEGA", "NO", "MAR"]],
    ["🚗 🛣️", ["O", "CARRO", "SEGUE", "NA", "ESTRADA"]],
  ]),
  phrases("frases-movimento", [
    ["👦 🏃", ["O", "MENINO", "CORRE"]],
    ["👧 🪢", ["A", "MENINA", "PULA", "CORDA"]],
    ["🙋 💃", ["EU", "DANÇO"]],
  ]),
  phrases("frases-jardim", [
    ["🌱 🌿", ["A", "PLANTA", "CRESCE"]],
    ["👧 🌻", ["A", "MENINA", "REGA", "A", "FLOR"]],
    ["🐝 🌼", ["A", "ABELHA", "POUSA", "NA", "FLOR"]],
  ]),

  scene("cena-hora-de-comer", "👦 🍎 🍽️", [
    {
      prompt: "Quem está comendo?",
      answer: c("O MENINO", "👦"),
      options: [c("A VOVÓ", "👵"), c("O GATO", "🐱")],
    },
    {
      prompt: "O que o menino está comendo?",
      answer: c("MAÇÃ", "🍎"),
      options: [c("BOLA", "⚽"), c("LIVRO", "📖")],
    },
    {
      prompt: "Onde o menino está?",
      answer: c("NA COZINHA", "🍳"),
      options: [c("NO PARQUE", "🌳"), c("NA PRAIA", "🏖️")],
    },
    {
      prompt: "Você gosta de maçã?",
      answer: c("SIM", "😊"),
      options: [c("NÃO", "🙁"), c("UM POUCO", "🙂")],
      anyAnswer: true,
    },
  ]),
  scene("cena-cachorro-no-parque", "🐶 ⚽ 🌳", [
    {
      prompt: "Quem está brincando?",
      answer: c("O CACHORRO", "🐶"),
      options: [c("O PEIXE", "🐟"), c("A VOVÓ", "👵")],
    },
    {
      prompt: "Com o que ele brinca?",
      answer: c("BOLA", "⚽"),
      options: [c("COLHER", "🥄"), c("SAPATO", "👟")],
    },
    {
      prompt: "Onde ele está?",
      answer: c("NO PARQUE", "🌳"),
      options: [c("NA CAMA", "🛏️"), c("NO BANHO", "🛁")],
    },
    {
      prompt: "Como o cachorro está?",
      answer: c("FELIZ", "😊"),
      options: [c("TRISTE", "😢"), c("BRAVO", "😠")],
    },
  ]),
  scene("cena-escovar-os-dentes", "👧 🪥 🦷", [
    {
      prompt: "Quem está escovando os dentes?",
      answer: c("A MENINA", "👧"),
      options: [c("O MENINO", "👦"), c("O GATO", "🐱")],
    },
    {
      prompt: "O que ela usa?",
      answer: c("ESCOVA", "🪥"),
      options: [c("BOLA", "⚽"), c("BONÉ", "🧢")],
    },
    {
      prompt: "Onde ela está?",
      answer: c("NO BANHEIRO", "🚿"),
      options: [c("NO PARQUE", "🌳"), c("NA COZINHA", "🍳")],
    },
    {
      prompt: "Você escova os dentes?",
      answer: c("SIM", "😊"),
      options: [c("NÃO", "🙁"), c("ÀS VEZES", "🙂")],
      anyAnswer: true,
    },
  ]),
  scene("cena-passeio-de-carro", "👨 🚗 🛣️", [
    {
      prompt: "Quem está dirigindo?",
      answer: c("O PAPAI", "👨"),
      options: [c("A VOVÓ", "👵"), c("O CACHORRO", "🐶")],
    },
    {
      prompt: "O que ele dirige?",
      answer: c("CARRO", "🚗"),
      options: [c("BICICLETA", "🚲"), c("BARCO", "⛵")],
    },
    {
      prompt: "Onde o carro está?",
      answer: c("NA RUA", "🛣️"),
      options: [c("NO MAR", "🌊"), c("NO CÉU", "☁️")],
    },
    {
      prompt: "Você gosta de passear de carro?",
      answer: c("SIM", "😊"),
      options: [c("NÃO", "🙁"), c("UM POUCO", "🙂")],
      anyAnswer: true,
    },
  ]),
  scene("cena-regando-a-flor", "👧 🌻 💧", [
    {
      prompt: "Quem está regando a flor?",
      answer: c("A MENINA", "👧"),
      options: [c("O MENINO", "👦"), c("O GATO", "🐱")],
    },
    {
      prompt: "O que ela está regando?",
      answer: c("FLOR", "🌻"),
      options: [c("BOLA", "⚽"), c("LIVRO", "📖")],
    },
    {
      prompt: "Onde ela está?",
      answer: c("NO JARDIM", "🌿"),
      options: [c("NA COZINHA", "🍳"), c("NO BANHO", "🛁")],
    },
    {
      prompt: "Como a menina está?",
      answer: c("FELIZ", "😊"),
      options: [c("TRISTE", "😢"), c("BRAVA", "😠")],
    },
  ]),
  scene("cena-hora-de-dormir", "👦 🛏️ 🧸", [
    {
      prompt: "Quem vai dormir?",
      answer: c("O MENINO", "👦"),
      options: [c("A MENINA", "👧"), c("O PATO", "🦆")],
    },
    {
      prompt: "Com o que ele dorme?",
      answer: c("URSINHO", "🧸"),
      options: [c("BOLA", "⚽"), c("COLHER", "🥄")],
    },
    {
      prompt: "Onde ele está?",
      answer: c("NA CAMA", "🛏️"),
      options: [c("NO PARQUE", "🌳"), c("NA PRAIA", "🏖️")],
    },
    {
      prompt: "Como ele está?",
      answer: c("COM SONO", "😴"),
      options: [c("FELIZ", "😊"), c("BRAVO", "😠")],
    },
  ]),

  scene("cena-aniversario", "👧 🎂 🎈", [
    {
      prompt: "Quem está soprando as velinhas?",
      answer: c("A MENINA", "👧"),
      options: [c("O MENINO", "👦"), c("O GATO", "🐱")],
    },
    {
      prompt: "O que tem em cima da mesa?",
      answer: c("BOLO", "🎂"),
      options: [c("BOLA", "⚽"), c("LIVRO", "📖")],
    },
    {
      prompt: "Onde eles estão?",
      answer: c("NA FESTA", "🎉"),
      options: [c("NA PRAIA", "🏖️"), c("NO BANHO", "🛁")],
    },
    {
      prompt: "Você gosta de bolo?",
      answer: c("SIM", "😊"),
      options: [c("NÃO", "🙁"), c("UM POUCO", "🙂")],
      anyAnswer: true,
    },
  ]),
  scene("cena-na-praia", "👦 🏖️ 🌊", [
    {
      prompt: "Quem está fazendo o castelo de areia?",
      answer: c("O MENINO", "👦"),
      options: [c("A MENINA", "👧"), c("O CACHORRO", "🐶")],
    },
    {
      prompt: "O que ele usa para fazer o castelo?",
      answer: c("BALDE", "🪣"),
      options: [c("COLHER", "🥄"), c("SAPATO", "👟")],
    },
    {
      prompt: "Onde o menino está?",
      answer: c("NA PRAIA", "🏖️"),
      options: [c("NO PARQUE", "🌳"), c("NA COZINHA", "🍳")],
    },
    {
      prompt: "Você gosta da praia?",
      answer: c("SIM", "😊"),
      options: [c("NÃO", "🙁"), c("UM POUCO", "🙂")],
      anyAnswer: true,
    },
  ]),
  scene("cena-dia-de-chuva", "👧 🌧️ ☂️", [
    {
      prompt: "Quem está segurando o guarda-chuva?",
      answer: c("A MENINA", "👧"),
      options: [c("O MENINO", "👦"), c("A VOVÓ", "👵")],
    },
    {
      prompt: "O que está caindo do céu?",
      answer: c("CHUVA", "🌧️"),
      options: [c("SOL", "☀️"), c("BOLA", "⚽")],
    },
    {
      prompt: "Onde a menina está?",
      answer: c("NA RUA", "🛣️"),
      options: [c("NA CAMA", "🛏️"), c("NO BANHO", "🛁")],
    },
    {
      prompt: "Como a menina está?",
      answer: c("FELIZ", "😊"),
      options: [c("TRISTE", "😢"), c("BRAVA", "😠")],
    },
  ]),
  scene("cena-no-medico", "👩‍⚕️ 👦 🩺", [
    {
      prompt: "Quem está ouvindo o coração do menino?",
      answer: c("A MÉDICA", "👩‍⚕️"),
      options: [c("O PAPAI", "👨"), c("O GATO", "🐱")],
    },
    {
      prompt: "O que a médica usa?",
      answer: c("ESTETOSCÓPIO", "🩺"),
      options: [c("BOLA", "⚽"), c("BONÉ", "🧢")],
    },
    {
      prompt: "Onde eles estão?",
      answer: c("NO CONSULTÓRIO", "🏥"),
      options: [c("NO PARQUE", "🌳"), c("NA COZINHA", "🍳")],
    },
    {
      prompt: "Você vai ao médico?",
      answer: c("SIM", "😊"),
      options: [c("NÃO", "🙁"), c("ÀS VEZES", "🙂")],
      anyAnswer: true,
    },
  ]),
  scene("cena-na-feira", "👵 🍌 🍎", [
    {
      prompt: "Quem está comprando bananas?",
      answer: c("A VOVÓ", "👵"),
      options: [c("A MENINA", "👧"), c("O CACHORRO", "🐶")],
    },
    {
      prompt: "O que a vovó está comprando?",
      answer: c("BANANA", "🍌"),
      options: [c("BOLA", "⚽"), c("LIVRO", "📖")],
    },
    {
      prompt: "Onde a vovó está?",
      answer: c("NA FEIRA", "🧺"),
      options: [c("NA PRAIA", "🏖️"), c("NO BANHO", "🛁")],
    },
    {
      prompt: "Você gosta de banana?",
      answer: c("SIM", "😊"),
      options: [c("NÃO", "🙁"), c("UM POUCO", "🙂")],
      anyAnswer: true,
    },
  ]),
  scene("cena-no-parquinho", "👦 🛝 🌳", [
    {
      prompt: "Quem está no balanço?",
      answer: c("O MENINO", "👦"),
      options: [c("A MENINA", "👧"), c("O PATO", "🦆")],
    },
    {
      prompt: "O que tem no parquinho?",
      answer: c("ESCORREGADOR", "🛝"),
      options: [c("CAMA", "🛏️"), c("CARRO", "🚗")],
    },
    {
      prompt: "Onde as crianças estão?",
      answer: c("NO PARQUE", "🌳"),
      options: [c("NA COZINHA", "🍳"), c("NO BANHO", "🛁")],
    },
    {
      prompt: "Como o menino está?",
      answer: c("FELIZ", "😊"),
      options: [c("TRISTE", "😢"), c("BRAVO", "😠")],
    },
  ]),

  sequence(
    "seq-feijao",
    "Vamos contar a história do feijão? Toque nas figuras na ordem.",
    [
      { name: "PLANTAR", emoji: "🌱", phrase: "Plantei o feijão na terra." },
      { name: "BROTAR", emoji: "🌿", phrase: "A sementinha brotou." },
      { name: "CRESCER", emoji: "🪴", phrase: "A planta cresceu bem alto." },
      { name: "FEIJÕES", emoji: "🫘", phrase: "Nasceram muitos feijões!" },
    ],
  ),
  sequence(
    "seq-borboleta",
    "Vamos contar a história da borboleta? Toque nas figuras na ordem.",
    [
      { name: "LAGARTA", emoji: "🐛", phrase: "A lagarta come a folhinha." },
      { name: "CASULO", emoji: "🟤", phrase: "A lagarta fez um casulo." },
      {
        name: "SAIR DO CASULO",
        emoji: "🦋",
        phrase: "A borboleta saiu do casulo.",
      },
      { name: "VOAR", emoji: "🌸", phrase: "A borboleta voa no jardim." },
    ],
  ),
  sequence(
    "seq-escovar-dentes",
    "Vamos escovar os dentes? Toque nas figuras na ordem.",
    [
      { name: "PEGAR A ESCOVA", emoji: "🪥", phrase: "Peguei a escova." },
      { name: "PÔR A PASTA", emoji: "🧴", phrase: "Pus pasta na escova." },
      { name: "ESCOVAR", emoji: "🦷", phrase: "Escovei os dentes." },
      { name: "ENXAGUAR", emoji: "🥛", phrase: "Enxaguei a boca." },
    ],
  ),
  sequence("seq-bolo", "Vamos fazer um bolo? Toque nas figuras na ordem.", [
    {
      name: "INGREDIENTES",
      emoji: "🥚",
      phrase: "Juntamos os ingredientes.",
    },
    { name: "MISTURAR", emoji: "🥣", phrase: "Misturamos a massa." },
    { name: "FORNO", emoji: "🔥", phrase: "O bolo foi para o forno." },
    { name: "BOLO PRONTO", emoji: "🎂", phrase: "O bolo ficou pronto!" },
  ]),
  sequence(
    "seq-chuva-planta",
    "Vamos contar a história da chuva? Toque nas figuras na ordem.",
    [
      { name: "NUVEM", emoji: "☁️", phrase: "A nuvem chegou." },
      { name: "CHUVA", emoji: "🌧️", phrase: "A chuva caiu." },
      {
        name: "BEBER ÁGUA",
        emoji: "🌱",
        phrase: "A plantinha bebeu a água.",
      },
      { name: "FLOR ABERTA", emoji: "🌸", phrase: "A flor abriu." },
    ],
  ),
  phrases("frases-eu-quero-comer", [
    ["🙋 💧", ["EU", "QUERO", "ÁGUA"]],
    ["🙋 🫘", ["EU", "QUERO", "FEIJÃO"]],
    ["🙋 🥛", ["EU", "QUERO", "LEITE"]],
  ]),
  phrases("frases-eu-quero-lanche", [
    ["🙋 🍌", ["EU", "QUERO", "BANANA"]],
    ["🙋 🍎", ["EU", "QUERO", "MAÇÃ"]],
    ["🙋 🍞", ["EU", "QUERO", "PÃO"]],
  ]),
  phrases("frases-eu-quero-fazer", [
    ["🙋 🍽️", ["EU", "QUERO", "COMER"]],
    ["🙋 🌙", ["EU", "QUERO", "JANTAR"]],
    ["🙋 🧩", ["EU", "QUERO", "BRINCAR"]],
  ]),
  phrases("frases-eu-quero-cuidar", [
    ["🙋 🛁", ["EU", "QUERO", "BANHO"]],
    ["🙋 😴", ["EU", "QUERO", "DORMIR"]],
    ["🙋 🚽", ["EU", "QUERO", "BANHEIRO"]],
  ]),
  phrases("frases-mamae-eu-quero", [
    ["👩 💧", ["MAMÃE", "EU", "QUERO", "ÁGUA"]],
    ["👩 🤗", ["MAMÃE", "EU", "QUERO", "COLO"]],
    ["👩 🤝", ["MAMÃE", "EU", "QUERO", "AJUDA"]],
  ]),
  sequence(
    "seq-banho-cachorro",
    "Vamos dar banho no cachorro? Toque nas figuras na ordem.",
    [
      { name: "MOLHAR", emoji: "💦", phrase: "Molhamos o cachorro." },
      { name: "SABÃO", emoji: "🧼", phrase: "Passamos sabão e fez espuma." },
      { name: "ENXAGUAR", emoji: "🚿", phrase: "Enxaguamos o cachorro." },
      { name: "SECAR", emoji: "🧺", phrase: "Secamos com a toalha." },
    ],
  ),
  matching(
    "ligar-animais-1",
    "Vamos ligar as figuras? Toque numa figura e depois no lugar dela.",
    [
      {
        from: ["ABELHA", "🐝"],
        to: ["MEL", "🍯"],
        phrase: "A abelha faz o mel!",
      },
      {
        from: ["PEIXE", "🐟"],
        to: ["RIO", "🏞️"],
        phrase: "O peixe mora no rio.",
      },
      {
        from: ["VACA", "🐄"],
        to: ["LEITE", "🥛"],
        phrase: "A vaca dá o leite.",
      },
    ],
  ),
  matching(
    "ligar-animais-2",
    "Vamos ligar as figuras? Toque numa figura e depois no lugar dela.",
    [
      {
        from: ["GALINHA", "🐔"],
        to: ["OVO", "🥚"],
        phrase: "A galinha põe o ovo.",
      },
      {
        from: ["COELHO", "🐰"],
        to: ["CENOURA", "🥕"],
        phrase: "O coelho come a cenoura.",
      },
      {
        from: ["PÁSSARO", "🐦"],
        to: ["NINHO", "🪺"],
        phrase: "O pássaro mora no ninho.",
      },
    ],
  ),
  matching(
    "ligar-animais-3",
    "Vamos ligar as figuras? Toque numa figura e depois no lugar dela.",
    [
      {
        from: ["MACACO", "🐵"],
        to: ["BANANA", "🍌"],
        phrase: "O macaco come a banana.",
      },
      {
        from: ["BORBOLETA", "🦋"],
        to: ["FLOR", "🌸"],
        phrase: "A borboleta pousa na flor.",
      },
      {
        from: ["SAPO", "🐸"],
        to: ["LAGOA", "🪷"],
        phrase: "O sapo pula na lagoa.",
      },
    ],
  ),
  matching(
    "ligar-objetos",
    "Vamos ligar as figuras? Toque numa figura e depois no lugar dela.",
    [
      {
        from: ["ESCOVA", "🪥"],
        to: ["DENTES", "🦷"],
        phrase: "A escova limpa os dentes.",
      },
      {
        from: ["CHAVE", "🔑"],
        to: ["PORTA", "🚪"],
        phrase: "A chave abre a porta.",
      },
      {
        from: ["BOLA", "⚽"],
        to: ["GOL", "🥅"],
        phrase: "A bola entra no gol!",
      },
    ],
  ),
  matching(
    "ligar-natureza",
    "Vamos ligar as figuras? Toque numa figura e depois no lugar dela.",
    [
      {
        from: ["CHUVA", "🌧️"],
        to: ["GUARDA-CHUVA", "☂️"],
        phrase: "Na chuva, usamos o guarda-chuva.",
      },
      {
        from: ["SOL", "☀️"],
        to: ["ÓCULOS", "🕶️"],
        phrase: "No sol, usamos os óculos.",
      },
      {
        from: ["LUA", "🌙"],
        to: ["CAMA", "🛏️"],
        phrase: "À noite, dormimos na cama.",
      },
    ],
  ),
  matching(
    "ligar-alimentos",
    "Vamos ligar as figuras? Toque numa figura e depois no lugar dela.",
    [
      {
        from: ["PÃO", "🍞"],
        to: ["MANTEIGA", "🧈"],
        phrase: "Passamos manteiga no pão.",
      },
      {
        from: ["OVO", "🥚"],
        to: ["FRIGIDEIRA", "🍳"],
        phrase: "O ovo frita na frigideira.",
      },
      {
        from: ["LEITE", "🥛"],
        to: ["COPO", "🥤"],
        phrase: "O leite vai no copo.",
      },
    ],
  ),
];
export const allContent: Record<string, ActivityContent> = {
  ...freeContent,
  ...expandedContent,
  ...Object.fromEntries(extra.map((a) => [a.id, a])),
};

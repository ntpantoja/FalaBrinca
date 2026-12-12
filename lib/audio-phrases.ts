/**
 * Frases fixas faladas pelo app. Fonte única: os componentes falam estas
 * constantes e scripts/generate-audio.ts gera o MP3 de cada uma, então
 * texto e áudio nunca dessincronizam.
 *
 * Sem elogio falado (decisão do Neto, 12/12/2026): o app não ouve a
 * criança, então nada de "Muito bem!"/"Parabéns!". Feedback é neutro:
 * confirma o conteúdo ou convida a tentar de novo.
 */
export const audioPhrases = {
  wordInstruction: "Repita comigo. Agora escolha o desenho igual ao de cima.",
  tryAnotherFigure: "Vamos tentar outra figura, sem pressa.",
  yourTurn: "Agora é sua vez de falar.",
  notRecording: "Não estamos gravando sua voz.",
  yourTurnNotRecording:
    "Agora é sua vez de falar. Não estamos gravando sua voz.",
  lookSceneAgain: "Vamos olhar a cena de novo, sem pressa.",
  findPairs:
    "Vamos encontrar os pares? Toque em duas cartas e procure os desenhos iguais.",
  buildPuzzle:
    "Vamos montar o quebra-cabeça. Arraste as quatro peças para o quadro.",
  slotFilled: "Esse espaço já está preenchido. Escolha outro espaço.",
  tryAnotherSlot: "Vamos tentar outro espaço, sem pressa.",
  storyIntro: "Vamos contar uma história com figuras.",
  storyOrder: "Toque nas figuras na ordem.",
  storyWrong: "Vamos por partes? Escolha a próxima figura da história.",
  whichFigureNext: "Qual figura vem agora?",
  tryAgainAdult: "Vamos tentar de novo? Observe as figuras com seu adulto.",
  storyRestart: "Vamos contar de novo.",
  repeatWithMe: "Repita comigo. Depois, toque na mão para escolher a figura.",
  findSameFigure: "Agora encontre a figura igual.",
} as const;

/** Botão de microfone nas cenas, com a resposta escolhida. */
export function yourTurnSaying(name: string): string {
  return `Agora é sua vez de falar: ${name.toLowerCase()}. Não estamos gravando sua voz.`;
}

/** "O MENINO" -> "O menino." (confirmação neutra de conteúdo). */
export function confirmationPhrase(name: string): string {
  return `${name.charAt(0).toUpperCase()}${name.slice(1).toLowerCase()}.`;
}

/** "MENINO COME MAÇÃ" -> "Menino come maçã." */
export function sentencePhrase(answer: string): string {
  return confirmationPhrase(answer);
}

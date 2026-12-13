"use client";
import {
  activityGroup,
  activityGroups,
  type ActivityGroup,
} from "../../../lib/activity-groups";
import Link from "next/link";
import { authenticatedFetch } from "../../../lib/session";
import { useEffect, useState, type FormEvent } from "react";
import {
  categories,
  difficulties,
  validateActivity,
  type ManagedActivity,
  type Difficulty,
} from "../../../lib/content-validation";
import {
  kindLabels,
  catalog,
  type ActivityKind,
  type Choice,
  type Round,
} from "../../../lib/catalog";
import { AudioRecorder } from "../../../components/audio-recorder";
import { PuzzleActivity } from "../../../components/puzzle-activity";
import { MemoryActivity } from "../../../components/memory-activity";
import { Activity } from "../../../components/activity";
import { SceneActivity } from "../../../components/scene-activity";
import { SequenceActivity } from "../../../components/sequence-activity";
import { MatchingActivity } from "../../../components/matching-activity";
const blankRound = (): Round => ({
  prompt: "Ouça e repita a palavra. Depois selecione a figura.",
  hint: "Repita com a criança, sem cobrar a pronúncia.",
  answer: "GATO",
  choices: [
    { name: "GATO", emoji: "🐱" },
    { name: "CACHORRO", emoji: "🐶" },
    { name: "COELHO", emoji: "🐰" },
  ],
});
const blank = (): ManagedActivity => ({
  id: `atividade-${Date.now().toString(36)}`,
  title: "",
  description: "Ouça a palavra, repita com um adulto e selecione a figura.",
  emoji: "🐱",
  color: "mint",
  kind: "figures",
  category: "animals",
  difficulty: "beginner",
  minutes: 1,
  published: false,
  revision: 1,
  content: { id: "", rounds: [blankRound()] },
});
export default function Admin() {
  const [activities, setActivities] = useState<ManagedActivity[]>([]);
  const [allowed, setAllowed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [editor, setEditor] = useState<ManagedActivity | null>(null);
  const [creating, setCreating] = useState(false);
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState<ActivityGroup>("learning");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [levelFilter, setLevelFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [preview, setPreview] = useState<ManagedActivity | null>(null);
  const [uploading, setUploading] = useState(false);
  async function api(path: string, options: RequestInit = {}) {
    const response = await authenticatedFetch(path, options);
    const data = await response.json();
    if (!response.ok)
      throw new Error(data.error || "Não foi possível concluir.");
    return data;
  }
  async function load() {
    setLoading(true);
    try {
      const data = await api("/api/admin/activities");
      setActivities(data.activities);
      setAllowed(true);
    } catch (e) {
      setAllowed(false);
      setMessage(
        e instanceof Error ? e.message : "Não foi possível carregar o painel.",
      );
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    void load();
  }, []);
  function patchRound(index: number, update: Partial<Round>) {
    setEditor((current) =>
      current
        ? {
            ...current,
            content: {
              ...current.content,
              rounds: current.content.rounds.map((r, i) =>
                i === index ? { ...r, ...update } : r,
              ),
            },
          }
        : null,
    );
  }
  function updateChoice(
    index: number,
    choiceIndex: number,
    update: Partial<Choice>,
  ) {
    if (!editor) return;
    const round = editor.content.rounds[index];
    if (editor.kind === "matching") {
      // Lista achatada: figura e destino de cada par, alternando.
      const pairs = (round.matchPairs ?? []).map((pair, i) => {
        const from =
          choiceIndex === i * 2 ? { ...pair.from, ...update } : pair.from;
        const to =
          choiceIndex === i * 2 + 1 ? { ...pair.to, ...update } : pair.to;
        return { ...pair, from, to };
      });
      patchRound(index, {
        matchPairs: pairs,
        answer: pairs
          .map((pair) => `${pair.from.name} → ${pair.to.name}`)
          .join(", "),
      });
      return;
    }
    const sequence = editor.kind === "sentence" || editor.kind === "sequence";
    const list = sequence ? round.sequence! : round.choices;
    const old = list[choiceIndex];
    const next = list.map((c, i) =>
      i === choiceIndex ? { ...c, ...update } : c,
    );
    patchRound(
      index,
      sequence
        ? { sequence: next }
        : {
            choices: next,
            answer:
              old.name === round.answer ? next[choiceIndex].name : round.answer,
          },
    );
  }
  function changeLevel(value: Difficulty) {
    if (!editor) return;
    if (
      editor.kind === "puzzle" ||
      editor.kind === "memory" ||
      editor.kind === "scene" ||
      editor.kind === "sequence" ||
      editor.kind === "sentence" ||
      editor.kind === "matching"
    ) {
      setEditor({ ...editor, difficulty: value });
      return;
    }
    if (
      !window.confirm(
        "Mudar o tipo de atividade recria as rodadas do editor. Continuar?",
      )
    )
      return;
    const kind =
      value === "beginner"
        ? "figures"
        : value === "intermediate"
          ? "association"
          : "sentence";
    const round =
      kind === "sentence"
        ? {
            prompt: "Vamos montar uma história?",
            hint: "Observe e converse com a criança.",
            answer: "O gato quer a bola.",
            choices: [],
            sequence: [
              { name: "GATO", emoji: "🐱" },
              { name: "QUER", emoji: "🤲" },
              { name: "BOLA", emoji: "⚽" },
            ],
          }
        : blankRound();
    setEditor({
      ...editor,
      difficulty: value,
      kind,
      content: { id: editor.id, rounds: [round] },
    });
  }
  function changeFormat(value: ActivityKind) {
    if (!editor || value === editor.kind) return;
    if (!confirm("Mudar o formato recria as rodadas. Continuar?")) return;
    const difficulty =
      value === "sentence"
        ? "advanced"
        : value === "association" || value === "memory"
          ? "intermediate"
          : "beginner";
    const round: Round =
      value === "matching"
        ? {
            prompt:
              "Vamos ligar as figuras? Toque numa figura e depois no lugar dela.",
            hint: "Converse sobre cada par.",
            answer: "ABELHA → MEL, PEIXE → RIO, VACA → LEITE",
            choices: [],
            matchPairs: [
              {
                from: { name: "ABELHA", emoji: "🐝" },
                to: { name: "MEL", emoji: "🍯" },
                phrase: "A abelha faz o mel!",
              },
              {
                from: { name: "PEIXE", emoji: "🐟" },
                to: { name: "RIO", emoji: "🏞️" },
                phrase: "O peixe mora no rio.",
              },
              {
                from: { name: "VACA", emoji: "🐄" },
                to: { name: "LEITE", emoji: "🥛" },
                phrase: "A vaca dá o leite.",
              },
            ],
          }
        : value === "sequence"
          ? {
              prompt: "Vamos contar uma história? Toque nas figuras na ordem.",
              hint: "Converse sobre o que acontece primeiro, depois e por último.",
              answer: "PLANTAR → BROTAR → CRESCER",
              choices: [],
              sequence: [
                { name: "PLANTAR", emoji: "🌱" },
                { name: "BROTAR", emoji: "🌿" },
                { name: "CRESCER", emoji: "🪴" },
              ],
              stepPhrases: [
                "Plantei o feijão na terra.",
                "A sementinha brotou.",
                "A planta cresceu bem alto.",
              ],
            }
          : value === "sentence"
            ? {
                prompt: "Vamos contar uma história?",
                hint: "Observe e converse com a criança.",
                answer: "O gato quer a bola.",
                choices: [],
                sequence: [
                  { name: "GATO", emoji: "🐱" },
                  { name: "QUER", emoji: "🤲" },
                  { name: "BOLA", emoji: "⚽" },
                ],
              }
            : blankRound();
    if (value === "puzzle") {
      round.choices = round.choices.slice(0, 1);
      round.prompt = "Vamos montar a figura?";
      round.hint = "Arraste as quatro peças, ou toque na peça e no espaço.";
    }
    setEditor({
      ...editor,
      kind: value,
      difficulty,
      content: { id: editor.id, rounds: [round] },
    });
  }
  async function save(event: FormEvent) {
    event.preventDefault();
    if (!editor || busy || uploading) return;
    const data = validateActivity(editor);
    if (!data) {
      setMessage(
        "Confira os títulos, as imagens e as respostas de cada rodada. Use nomes diferentes para cada opção.",
      );
      return;
    }
    setBusy(true);
    try {
      await api(
        creating
          ? "/api/admin/activities"
          : `/api/admin/activities/${editor.id}`,
        {
          method: creating ? "POST" : "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        },
      );
      setGroup(activityGroup(data.kind));
      setCategoryFilter("");
      setLevelFilter("");
      setStatusFilter("");
      setQuery("");
      setEditor(null);
      setMessage(
        "Atividade salva. Os assinantes verão as alterações ao recarregar a biblioteca.",
      );
      await load();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Não foi possível salvar.");
    } finally {
      setBusy(false);
    }
  }
  async function remove(activity: ManagedActivity) {
    if (
      !window.confirm(
        `Apagar “${activity.title}” e suas rodadas? Essa ação remove a atividade da biblioteca.`,
      )
    )
      return;
    setBusy(true);
    try {
      await api(
        `/api/admin/activities/${activity.id}?revision=${activity.revision}`,
        { method: "DELETE" },
      );
      setMessage("Atividade apagada.");
      await load();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Não foi possível apagar.");
    } finally {
      setBusy(false);
    }
  }
  async function seed() {
    if (
      !window.confirm(
        "Importar as atividades iniciais? As atividades existentes não serão sobrescritas. Atividades iniciais que você apagou serão recriadas.",
      )
    )
      return;
    setBusy(true);
    try {
      const data = await api("/api/admin/seed", { method: "POST" });
      setMessage(`${data.imported} atividades importadas.`);
      await load();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Falha na importação.");
    } finally {
      setBusy(false);
    }
  }
  async function upload(file: File, index: number, choiceIndex: number) {
    setUploading(true);
    try {
      const form = new FormData();
      form.set("file", file);
      const data = await api("/api/admin/media", {
        method: "POST",
        body: form,
      });
      updateChoice(index, choiceIndex, { image_url: data.url });
      setMessage("Ilustração enviada. Salve a atividade para aplicar.");
    } catch (e) {
      setMessage(
        e instanceof Error ? e.message : "Não foi possível enviar a imagem.",
      );
    } finally {
      setUploading(false);
    }
  }
  function showPreview() {
    const valid = validateActivity(editor);
    if (!valid) {
      setMessage("Preencha os campos da atividade antes de abrir a prévia.");
      return;
    }
    setPreview(valid);
  }
  const PreviewGame =
    preview?.kind === "puzzle"
      ? PuzzleActivity
      : preview?.kind === "memory"
        ? MemoryActivity
        : preview?.kind === "scene"
          ? SceneActivity
          : preview?.kind === "sequence"
            ? SequenceActivity
            : preview?.kind === "matching"
              ? MatchingActivity
              : Activity;
  const visibleActivities = activities.filter(
    (a) =>
      activityGroup(a.kind) === group &&
      (!categoryFilter || a.category === categoryFilter) &&
      (!levelFilter || a.difficulty === levelFilter) &&
      (!statusFilter || a.published === (statusFilter === "published")) &&
      `${a.title} ${categories[a.category]}`
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  return (
    <>
      <header className="family-header">
        <Link className="brand" href="/">
          FalaBrinca
        </Link>
        <div className="admin-header-links">
          <span className="pill">MASTER</span>
          <Link className="adult-link" href="/admin">
            Dashboard master
          </Link>
          <Link className="adult-link" href="/atividades">
            Ver biblioteca
          </Link>
          <Link className="adult-link" href="/conta?gerenciar=1">
            Minha conta
          </Link>
        </div>
      </header>
      <main className="admin-main">
        <span className="eyebrow">PAINEL DO PROPRIETÁRIO</span>
        <h1>Seu conteúdo, do seu jeito.</h1>
        <p>
          Crie, edite e organize os cards. Alterações publicadas ficam
          disponíveis para os assinantes ao atualizar a biblioteca.
        </p>
        <div className="admin-status" role="status">
          {message}
        </div>
        {loading ? (
          <p>Carregando…</p>
        ) : !allowed ? (
          <div className="notice">
            <h2>Acesso master necessário</h2>
            <p>
              Use sua conta confirmada e vincule o ID do usuário na variável
              MASTER_USER_ID da Vercel. Se a conta já estiver vinculada, confira
              a atualização do banco.
            </p>
            <Link className="primary" href="/conta?modo=login">
              Entrar na minha conta
            </Link>
            <button className="secondary" onClick={() => void load()}>
              Verificar acesso novamente
            </button>
          </div>
        ) : editor ? (
          <form className="admin-editor" onSubmit={save}>
            <div className="admin-editor-heading">
              <h2>{creating ? "Criar atividade" : "Editar atividade"}</h2>
              <button
                type="button"
                className="back"
                onClick={() => {
                  if (
                    window.confirm("Sair do editor sem salvar as alterações?")
                  )
                    setEditor(null);
                }}
              >
                Voltar à lista
              </button>
            </div>
            <div className="editor-grid">
              <label>
                Título do card
                <input
                  required
                  minLength={3}
                  maxLength={80}
                  value={editor.title}
                  onChange={(e) =>
                    setEditor({ ...editor, title: e.target.value })
                  }
                />
              </label>
              <label>
                Figura do card
                <input
                  required
                  maxLength={16}
                  value={editor.emoji}
                  onChange={(e) =>
                    setEditor({ ...editor, emoji: e.target.value })
                  }
                />
              </label>
              <label>
                Categoria
                <select
                  value={editor.category}
                  onChange={(e) =>
                    setEditor({
                      ...editor,
                      category: e.target.value as ManagedActivity["category"],
                    })
                  }
                >
                  {Object.entries(categories).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Formato da atividade
                <select
                  aria-label="Formato da atividade"
                  value={editor.kind}
                  disabled={busy || uploading}
                  onChange={(e) => changeFormat(e.target.value as ActivityKind)}
                >
                  {Object.entries(kindLabels).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Dificuldade
                <select
                  disabled={uploading || busy}
                  value={editor.difficulty}
                  onChange={(e) => changeLevel(e.target.value as Difficulty)}
                >
                  {Object.entries(difficulties).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="full-width">
                Descrição para o responsável
                <textarea
                  required
                  minLength={3}
                  maxLength={240}
                  value={editor.description}
                  onChange={(e) =>
                    setEditor({ ...editor, description: e.target.value })
                  }
                />
              </label>
              <label>
                Cor do card
                <select
                  value={editor.color}
                  onChange={(e) =>
                    setEditor({ ...editor, color: e.target.value })
                  }
                >
                  {[
                    ["mint", "Verde"],
                    ["peach", "Pêssego"],
                    ["lavender", "Lilás"],
                    ["sky", "Azul"],
                    ["butter", "Amarelo"],
                  ].map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="checkbox editor-publish">
                <input
                  type="checkbox"
                  checked={editor.published}
                  onChange={(e) =>
                    setEditor({ ...editor, published: e.target.checked })
                  }
                />
                Publicar na biblioteca dos assinantes
              </label>
            </div>
            <div className="notice">
              <p>
                {editor.kind === "puzzle"
                  ? "Quebra-cabeça de quatro peças: escolha uma figura por rodada. A imagem é dividida automaticamente; também pode usar uma ilustração própria e gravar sua pronúncia."
                  : editor.kind === "memory"
                    ? "Jogo da memória: escolha três figuras diferentes por rodada. O app cria os pares automaticamente."
                    : editor.kind === "figures"
                      ? "Nível inicial: o app mostra a figura, fala a palavra, convida a criança a repetir e depois libera a seleção. A repetição é incentivada, não avaliada."
                      : editor.kind === "scene"
                        ? "Cena: use a mesma pista visual (a cena) em todas as rodadas e escreva uma pergunta por rodada — quem, o quê, onde. Marque a resposta correta entre as três figuras."
                        : editor.kind === "sequence"
                          ? "Sequência: uma historinha por rodada, com 3 ou 4 etapas ilustradas na ordem (primeiro, depois, por último). A criança toca nas cartas na ordem e ouve a frase de cada etapa; no fim, a história inteira é narrada."
                          : editor.kind === "matching"
                            ? "Ligar as figuras: 3 pares figura → destino por rodada (abelha → mel). A criança toca na figura, ouve o nome, toca no destino e ouve a frase de relação do par."
                            : editor.kind === "association"
                              ? "Escreva a pergunta falada, escolha uma pista visual e marque a resposta correta."
                              : "Escreva a frase que será narrada e escolha as figuras da sequência. As palavras não aparecem para a criança."}
              </p>
            </div>
            {editor.content.rounds.map((round, index) => (
              <fieldset className="round-editor" key={index}>
                <legend>Rodada {index + 1}</legend>
                <div className="editor-grid">
                  <label className="full-width">
                    {editor.kind === "sentence"
                      ? "Frase que será falada"
                      : "Instrução falada"}
                    <input
                      required
                      minLength={2}
                      maxLength={240}
                      value={
                        editor.kind === "sentence" ? round.answer : round.prompt
                      }
                      onChange={(e) =>
                        patchRound(
                          index,
                          editor.kind === "sentence"
                            ? { answer: e.target.value }
                            : { prompt: e.target.value },
                        )
                      }
                    />
                  </label>
                  {editor.kind !== "figures" && (
                    <label>
                      Pista visual (desenhos/emoji)
                      <input
                        maxLength={60}
                        value={round.scene || ""}
                        onChange={(e) =>
                          patchRound(index, { scene: e.target.value })
                        }
                      />
                    </label>
                  )}
                  <label
                    className={editor.kind === "figures" ? "full-width" : ""}
                  >
                    Orientação ao responsável
                    <input
                      maxLength={240}
                      value={round.hint}
                      onChange={(e) =>
                        patchRound(index, { hint: e.target.value })
                      }
                    />
                  </label>
                </div>
                <div className="choice-editors">
                  {(editor.kind === "matching"
                    ? (round.matchPairs ?? []).flatMap((pair) => [
                        pair.from,
                        pair.to,
                      ])
                    : editor.kind === "sentence" || editor.kind === "sequence"
                      ? round.sequence!
                      : round.choices
                  ).map((choice, choiceIndex) => (
                    <div className="choice-editor" key={choiceIndex}>
                      <div className="choice-preview">
                        {choice.image_url ? (
                          <img src={choice.image_url} alt={choice.name} />
                        ) : (
                          <span>{choice.emoji}</span>
                        )}
                      </div>
                      <label>
                        Nome para o áudio
                        <input
                          required
                          maxLength={60}
                          value={choice.name}
                          onChange={(e) =>
                            updateChoice(index, choiceIndex, {
                              name: e.target.value,
                            })
                          }
                        />
                      </label>
                      <label>
                        Desenho/emoji
                        <input
                          required
                          maxLength={16}
                          value={choice.emoji}
                          onChange={(e) =>
                            updateChoice(index, choiceIndex, {
                              emoji: e.target.value,
                            })
                          }
                        />
                      </label>
                      <label className="upload-label">
                        Enviar ilustração
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          disabled={uploading}
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) void upload(file, index, choiceIndex);
                            e.target.value = "";
                          }}
                        />
                      </label>
                      {choice.image_url && (
                        <button
                          type="button"
                          className="back"
                          onClick={() =>
                            updateChoice(index, choiceIndex, { image_url: "" })
                          }
                        >
                          Usar apenas o desenho/emoji
                        </button>
                      )}
                      <AudioRecorder
                        name={choice.name}
                        value={choice.audio_url}
                        disabled={busy || uploading}
                        onBusy={setUploading}
                        onChange={(url) =>
                          updateChoice(index, choiceIndex, { audio_url: url })
                        }
                        upload={async (file) => {
                          const form = new FormData();
                          form.set("file", file);
                          const data = await api("/api/admin/audio", {
                            method: "POST",
                            body: form,
                          });
                          return data.url;
                        }}
                      />
                      {(editor.kind === "figures" ||
                        editor.kind === "association") && (
                        <label className="checkbox">
                          <input
                            type="radio"
                            name={`correct-${index}`}
                            checked={round.answer === choice.name}
                            onChange={() =>
                              patchRound(index, { answer: choice.name })
                            }
                          />
                          Figura correta
                        </label>
                      )}
                    </div>
                  ))}
                </div>
                {editor.kind === "matching" && (
                  <div className="editor-grid">
                    {(round.matchPairs ?? []).map((pair, pairIndex) => (
                      <label key={pairIndex}>
                        Frase do par {pairIndex + 1} ({pair.from.name} →{" "}
                        {pair.to.name})
                        <input
                          required
                          minLength={2}
                          maxLength={160}
                          value={pair.phrase}
                          onChange={(e) =>
                            patchRound(index, {
                              matchPairs: (round.matchPairs ?? []).map(
                                (p, i) =>
                                  i === pairIndex
                                    ? { ...p, phrase: e.target.value }
                                    : p,
                              ),
                            })
                          }
                        />
                      </label>
                    ))}
                  </div>
                )}
                {editor.kind === "sequence" && (
                  <div className="editor-grid">
                    {(round.stepPhrases ?? []).map((phrase, stepIndex) => (
                      <label key={stepIndex}>
                        Frase da etapa {stepIndex + 1}
                        <input
                          required
                          minLength={2}
                          maxLength={160}
                          value={phrase}
                          onChange={(e) =>
                            patchRound(index, {
                              stepPhrases: (round.stepPhrases ?? []).map(
                                (p, i) =>
                                  i === stepIndex ? e.target.value : p,
                              ),
                            })
                          }
                        />
                      </label>
                    ))}
                  </div>
                )}
                <button
                  type="button"
                  className="back"
                  disabled={
                    uploading || busy || editor.content.rounds.length === 1
                  }
                  onClick={() =>
                    setEditor({
                      ...editor,
                      content: {
                        ...editor.content,
                        rounds: editor.content.rounds.filter(
                          (_, i) => i !== index,
                        ),
                      },
                    })
                  }
                >
                  Remover rodada
                </button>
              </fieldset>
            ))}
            <div className="admin-actions">
              <button
                type="button"
                className="secondary"
                disabled={
                  uploading || busy || editor.content.rounds.length >= 12
                }
                onClick={() =>
                  setEditor({
                    ...editor,
                    content: {
                      ...editor.content,
                      rounds: [
                        ...editor.content.rounds,
                        structuredClone(
                          editor.content.rounds[
                            editor.content.rounds.length - 1
                          ],
                        ),
                      ],
                    },
                  })
                }
              >
                + Adicionar rodada
              </button>
              <button type="button" className="secondary" onClick={showPreview}>
                Ver prévia
              </button>
              <button className="primary" disabled={busy || uploading}>
                {busy ? "Salvando…" : "Salvar atividade"}
              </button>
            </div>
          </form>
        ) : (
          <>
            <nav
              className="admin-toolbar"
              aria-label="Modalidades de atividades"
            >
              {Object.entries(activityGroups).map(([key, label]) => (
                <button
                  className={group === key ? "primary" : "secondary"}
                  aria-pressed={group === key}
                  key={key}
                  onClick={() => setGroup(key as ActivityGroup)}
                >
                  {label} (
                  {
                    activities.filter((a) => activityGroup(a.kind) === key)
                      .length
                  }
                  )
                </button>
              ))}
            </nav>
            <div className="admin-toolbar">
              <label>
                Categoria
                <select
                  aria-label="Filtrar categoria"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                >
                  <option value="">Todas as categorias</option>
                  {Object.entries(categories).map(([key, label]) => (
                    <option value={key} key={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Dificuldade
                <select
                  aria-label="Filtrar dificuldade"
                  value={levelFilter}
                  onChange={(e) => setLevelFilter(e.target.value)}
                >
                  <option value="">Todas as dificuldades</option>
                  {Object.entries(difficulties).map(([key, label]) => (
                    <option value={key} key={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Publicação
                <select
                  aria-label="Filtrar publicação"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="">Publicadas e rascunhos</option>
                  <option value="published">Publicadas</option>
                  <option value="draft">Rascunhos</option>
                </select>
              </label>
            </div>
            <div className="admin-toolbar">
              <label className="search-box">
                <span>⌕</span>
                <input
                  type="search"
                  aria-label="Buscar atividade"
                  placeholder="Buscar atividade…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </label>
              <button
                className="primary"
                onClick={() => {
                  setCreating(true);
                  const activity = blank();
                  if (group !== "learning") {
                    activity.kind = group;
                    activity.difficulty =
                      group === "memory" ? "intermediate" : "beginner";
                    if (group === "puzzle")
                      activity.content.rounds[0].choices =
                        activity.content.rounds[0].choices.slice(0, 1);
                    if (group === "matching")
                      activity.content.rounds = [
                        {
                          prompt:
                            "Vamos ligar as figuras? Toque numa figura e depois no lugar dela.",
                          hint: "Converse sobre cada par.",
                          answer: "ABELHA → MEL, PEIXE → RIO, VACA → LEITE",
                          choices: [],
                          matchPairs: [
                            {
                              from: { name: "ABELHA", emoji: "🐝" },
                              to: { name: "MEL", emoji: "🍯" },
                              phrase: "A abelha faz o mel!",
                            },
                            {
                              from: { name: "PEIXE", emoji: "🐟" },
                              to: { name: "RIO", emoji: "🏞️" },
                              phrase: "O peixe mora no rio.",
                            },
                            {
                              from: { name: "VACA", emoji: "🐄" },
                              to: { name: "LEITE", emoji: "🥛" },
                              phrase: "A vaca dá o leite.",
                            },
                          ],
                        },
                      ];
                    if (group === "sequence")
                      activity.content.rounds = [
                        {
                          prompt:
                            "Vamos contar uma história? Toque nas figuras na ordem.",
                          hint: "Converse sobre o que acontece primeiro, depois e por último.",
                          answer: "PLANTAR → BROTAR → CRESCER",
                          choices: [],
                          sequence: [
                            { name: "PLANTAR", emoji: "🌱" },
                            { name: "BROTAR", emoji: "🌿" },
                            { name: "CRESCER", emoji: "🪴" },
                          ],
                          stepPhrases: [
                            "Plantei o feijão na terra.",
                            "A sementinha brotou.",
                            "A planta cresceu bem alto.",
                          ],
                        },
                      ];
                  }
                  setEditor(activity);
                  setMessage("");
                }}
              >
                + Nova atividade
              </button>
              <button
                className="secondary"
                disabled={busy}
                onClick={() => void seed()}
              >
                Importar biblioteca ({catalog.length})
              </button>
            </div>
            <div className="admin-summary">
              <span>{activities.length} atividades</span>
              <span>
                {activities.filter((a) => a.published).length} publicadas
              </span>
              <span>
                {activities.filter((a) => !a.published).length} rascunhos
              </span>
            </div>
            <div className="admin-activity-list">
              {visibleActivities.map((a) => (
                <article key={a.id}>
                  <span className="admin-card-icon">{a.emoji}</span>
                  <div>
                    <h2>{a.title}</h2>
                    <p>
                      {categories[a.category]} · {kindLabels[a.kind]} ·{" "}
                      {difficulties[a.difficulty]} · {a.content.rounds.length}{" "}
                      rodadas
                    </p>
                    <small>
                      {a.published
                        ? "Publicada"
                        : "Rascunho · não aparece para os assinantes"}
                    </small>
                  </div>
                  <div className="admin-row-actions">
                    <button
                      className="secondary"
                      disabled={busy}
                      onClick={() => {
                        setCreating(false);
                        setEditor(structuredClone(a));
                        setMessage("");
                      }}
                    >
                      Editar
                    </button>
                    <button
                      className="delete-button"
                      disabled={busy}
                      onClick={() => void remove(a)}
                    >
                      Apagar
                    </button>
                  </div>
                </article>
              ))}
            </div>
            {!!activities.length && !visibleActivities.length && (
              <p role="status">
                Nenhuma atividade nesta seleção. Escolha outra modalidade ou
                ajuste os filtros.
              </p>
            )}
            {!activities.length && (
              <div className="empty-state">
                <h2>Sua biblioteca está pronta para começar.</h2>
                <p>Importe as atividades iniciais ou crie seu primeiro card.</p>
              </div>
            )}
          </>
        )}
        {preview && (
          <div className="admin-preview">
            <button className="secondary" onClick={() => setPreview(null)}>
              Fechar prévia
            </button>
            <PreviewGame
              key={preview.id}
              voiceSettings={{ volume: 1, rate: 0.8 }}
              onWord={() => {}}
              onAttempt={() => {}}
              onPause={() => {}}
              adventure={preview}
              content={preview.content}
              sound={true}
              onExit={() => setPreview(null)}
              onComplete={() => {
                setPreview(null);
                setMessage(
                  "Prévia concluída. Salve a atividade para publicar as alterações.",
                );
              }}
            />
          </div>
        )}
      </main>
    </>
  );
}

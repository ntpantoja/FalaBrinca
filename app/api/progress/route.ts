import { NextResponse } from "next/server";
import {
  failure,
  HttpError,
  requireOrigin,
  requireUser,
} from "../../../lib/server";
import { parseServerProgress } from "../../../lib/progress";
const headers = { "Cache-Control": "private, no-store" };
const MAX_BODY_BYTES = 512000;
const MIGRATION_ERROR =
  "O progresso no servidor ainda não está disponível. A migração de sincronização precisa ser aplicada no Supabase.";
export async function GET(request: Request) {
  try {
    const { user, db } = await requireUser(request);
    const { data, error } = await db
      .from("user_progress")
      .select(
        "stars,words,attempts,sessions,daily_usage,rule_version,updated_at",
      )
      .eq("user_id", user.id)
      .maybeSingle();
    if (error) throw new HttpError(503, MIGRATION_ERROR);
    if (!data) return NextResponse.json({ progress: null }, { headers });
    const progress = parseServerProgress(data);
    if (!progress) throw new HttpError(503, MIGRATION_ERROR);
    return NextResponse.json({ progress }, { headers });
  } catch (error) {
    return failure(error);
  }
}
export async function PUT(request: Request) {
  try {
    requireOrigin(request);
    const { user, db } = await requireUser(request);
    const text = await request.text();
    if (text.length > MAX_BODY_BYTES)
      throw new HttpError(413, "Os dados enviados são muito longos.");
    let input: unknown;
    try {
      input = JSON.parse(text);
    } catch {
      throw new HttpError(400, "Confira os dados do progresso.");
    }
    const progress = parseServerProgress(input);
    if (!progress)
      throw new HttpError(
        400,
        "Confira os dados do progresso: estrelas, palavras, tentativas e sessões precisam estar no formato esperado.",
      );
    const { data: existing, error: readError } = await db
      .from("user_progress")
      .select(
        "stars,words,attempts,sessions,daily_usage,rule_version,updated_at",
      )
      .eq("user_id", user.id)
      .maybeSingle();
    if (readError) throw new HttpError(503, MIGRATION_ERROR);
    if (existing?.updated_at) {
      const serverUpdatedAt = Date.parse(existing.updated_at as string);
      // O servidor só vence se for mais recente; o cliente precisa
      // juntar (merge) o progresso do servidor ao local e tentar de novo.
      if (
        Number.isFinite(serverUpdatedAt) &&
        Date.parse(progress.updated_at) < serverUpdatedAt
      ) {
        const serverProgress = parseServerProgress(existing);
        if (!serverProgress) throw new HttpError(503, MIGRATION_ERROR);
        return NextResponse.json(
          { progress: serverProgress, conflict: true },
          { headers },
        );
      }
    }
    const { error } = await db.from("user_progress").upsert(
      {
        user_id: user.id,
        stars: progress.stars,
        words: progress.words,
        attempts: progress.attempts,
        sessions: progress.sessions,
        daily_usage: progress.daily_usage,
        rule_version: progress.rule_version,
        updated_at: progress.updated_at,
      },
      { onConflict: "user_id" },
    );
    if (error) throw new HttpError(503, MIGRATION_ERROR);
    return NextResponse.json({ progress, conflict: false }, { headers });
  } catch (error) {
    return failure(error);
  }
}

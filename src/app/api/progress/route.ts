import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { progress } from "@/db/schema";
import { getUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const u = await getUser();
  if (!u) return NextResponse.json({ done: null });
  const rows = await db.select().from(progress).where(eq(progress.userId, u.id));
  return NextResponse.json({ done: rows.map((r) => r.lessonId) });
}

export async function POST(req: Request) {
  const u = await getUser();
  if (!u) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { lessonId, done } = (await req.json()) as { lessonId: string; done: boolean };
  if (!lessonId) return NextResponse.json({ error: "bad" }, { status: 400 });
  if (done) await db.insert(progress).values({ userId: u.id, lessonId }).onConflictDoNothing();
  else await db.delete(progress).where(and(eq(progress.userId, u.id), eq(progress.lessonId, lessonId)));
  return NextResponse.json({ ok: true });
}

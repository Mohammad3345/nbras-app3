import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { savedItems } from "@/db/schema";
import { getUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const u = await getUser();
  if (!u) return NextResponse.json({ items: [] });
  const items = await db.select().from(savedItems).where(eq(savedItems.userId, u.id)).orderBy(desc(savedItems.createdAt)).limit(50);
  return NextResponse.json({ items });
}

export async function POST(req: Request) {
  const u = await getUser();
  if (!u) return NextResponse.json({ error: "سجّل الدخول لحفظ النتائج" }, { status: 401 });
  const b = (await req.json()) as { kind: string; title: string; subjectId?: string; content: unknown };
  const [row] = await db
    .insert(savedItems)
    .values({ userId: u.id, kind: b.kind, title: String(b.title).slice(0, 160), subjectId: b.subjectId ?? null, content: b.content as object })
    .returning();
  return NextResponse.json({ ok: true, id: row.id });
}

export async function DELETE(req: Request) {
  const u = await getUser();
  if (!u) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const id = Number(new URL(req.url).searchParams.get("id"));
  await db.delete(savedItems).where(and(eq(savedItems.id, id), eq(savedItems.userId, u.id)));
  return NextResponse.json({ ok: true });
}

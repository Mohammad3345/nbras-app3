import { NextResponse } from "next/server";
import { mkdir, writeFile, unlink } from "fs/promises";
import path from "path";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { bookMeta, bookPages, userBooks } from "@/db/schema";
import { getUser } from "@/lib/auth";
import { UPLOAD_DIR, ingestBook } from "@/lib/books";
import { getSubject } from "@/lib/catalog";

export const maxDuration = 300;
const MAX = 80 * 1024 * 1024;

export async function POST(req: Request) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "سجّل الدخول أولًا لرفع كتاب" }, { status: 401 });
  const form = await req.formData();
  const file = form.get("file");
  const subjectId = String(form.get("subjectId") ?? "");
  const title = String(form.get("title") ?? "").trim().slice(0, 120);
  const publisher = String(form.get("publisher") ?? "").trim().slice(0, 60);
  if (!(file instanceof File) || !getSubject(subjectId) || !title) {
    return NextResponse.json({ error: "اختر الملف والمادة واكتب اسم الكتاب" }, { status: 400 });
  }
  if (file.size > MAX) return NextResponse.json({ error: "الحد الأقصى لحجم الكتاب 80 ميجا" }, { status: 400 });
  const buf = new Uint8Array(await file.arrayBuffer());
  if (String.fromCharCode(...buf.slice(0, 4)) !== "%PDF") {
    return NextResponse.json({ error: "الملف يجب أن يكون PDF" }, { status: 400 });
  }
  const [row] = await db
    .insert(userBooks)
    .values({ userId: user.id, subjectId, title, publisher: publisher || null, isPublic: false })
    .returning();
  await mkdir(UPLOAD_DIR, { recursive: true });
  const file2 = path.join(UPLOAD_DIR, `${row.id}.pdf`);
  await writeFile(file2, buf);
  try {
    await ingestBook(`u${row.id}`, buf.slice());
    const { pageCount } = await import("@/lib/books");
    const pages = await pageCount(`u${row.id}`);
    await db.update(userBooks).set({ pages }).where(eq(userBooks.id, row.id));
    return NextResponse.json({ ok: true, id: row.id, pages });
  } catch (e) {
    await db.delete(userBooks).where(eq(userBooks.id, row.id));
    await unlink(file2).catch(() => {});
    return NextResponse.json({ error: "تعذر قراءة الكتاب: " + (e as Error).message }, { status: 422 });
  }
}

export async function DELETE(req: Request) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "غير مسموح" }, { status: 401 });
  const id = Number(new URL(req.url).searchParams.get("id"));
  const [b] = await db.select().from(userBooks).where(eq(userBooks.id, id)).limit(1);
  if (!b || b.userId !== user.id) return NextResponse.json({ error: "غير موجود" }, { status: 404 });
  await db.delete(userBooks).where(eq(userBooks.id, id));
  await db.delete(bookPages).where(eq(bookPages.bookId, `u${id}`));
  await db.delete(bookMeta).where(eq(bookMeta.bookId, `u${id}`));
  await unlink(path.join(UPLOAD_DIR, `${id}.pdf`)).catch(() => {});
  return NextResponse.json({ ok: true });
}

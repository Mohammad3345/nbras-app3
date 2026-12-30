import { NextRequest } from "next/server";
import { readFile, stat } from "fs/promises";
import path from "path";
import { findBook } from "@/lib/catalog";
import { UPLOAD_DIR, isUserBook } from "@/lib/books";
import { getUser } from "@/lib/auth";
import { db } from "@/db";
import { userBooks } from "@/db/schema";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

/** Serves a book from our own origin so it can be read inside the site (no external link). */
export async function GET(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const range = req.headers.get("range");

  if (isUserBook(id)) {
    const num = Number(id.slice(1));
    const [b] = await db.select().from(userBooks).where(eq(userBooks.id, num)).limit(1);
    if (!b) return new Response("Not found", { status: 404 });
    if (!b.isPublic) {
      const u = await getUser();
      if (!u || u.id !== b.userId) return new Response("Forbidden", { status: 403 });
    }
    const file = path.join(UPLOAD_DIR, `${num}.pdf`);
    const size = (await stat(file)).size;
    const buf = await readFile(file);
    const headers: Record<string, string> = {
      "Content-Type": "application/pdf",
      "Accept-Ranges": "bytes",
      "Content-Disposition": "inline",
    };
    const m = range?.match(/bytes=(\d*)-(\d*)/);
    if (m) {
      const start = m[1] ? Number(m[1]) : 0;
      const end = m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
      return new Response(new Uint8Array(buf.subarray(start, end + 1)), {
        status: 206,
        headers: { ...headers, "Content-Range": `bytes ${start}-${end}/${size}`, "Content-Length": String(end - start + 1) },
      });
    }
    return new Response(new Uint8Array(buf), { headers: { ...headers, "Content-Length": String(size) } });
  }

  const book = findBook(id);
  if (!book) return new Response("Not found", { status: 404 });
  const upstream = await fetch(book.url, { headers: range ? { Range: range } : {} });
  if (!upstream.ok && upstream.status !== 206) return new Response("تعذر تحميل الكتاب", { status: 502 });
  const h = new Headers();
  h.set("Content-Type", "application/pdf");
  h.set("Content-Disposition", "inline");
  h.set("Accept-Ranges", "bytes");
  h.set("Cache-Control", "public, max-age=86400");
  for (const k of ["content-length", "content-range"]) {
    const v = upstream.headers.get(k);
    if (v) h.set(k, v);
  }
  return new Response(upstream.body, { status: upstream.status, headers: h });
}

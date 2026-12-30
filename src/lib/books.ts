import { and, asc, eq, gte, inArray, lte } from "drizzle-orm";
import { readFile } from "fs/promises";
import path from "path";
import { db } from "@/db";
import { bookMeta, bookPages, lessonPages, subjectIndex, userBooks } from "@/db/schema";
import { findBook, findLesson, getSubject } from "@/lib/catalog";

export const UPLOAD_DIR = path.join(process.cwd(), ".data", "uploads");

/* ------------------------------ text helpers ------------------------------ */

export function norm(s: string) {
  return s
    .toLowerCase()
    .replace(/[\u064b-\u0652\u0640\u0670]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660));
}
const STOP = new Set(["في", "من", "على", "الى", "عن", "مع", "او", "ان", "هو", "هي", "ما", "بين", "the", "of", "and", "in", "to"]);
export function tokens(s: string) {
  return norm(s)
    .split(/[^\p{L}\p{N}]+/u)
    .map((t) => (t.startsWith("ال") && t.length > 4 ? t.slice(2) : t))
    .filter((t) => t.length > 1 && !STOP.has(t));
}

/** Strip control / private-use junk produced by broken PDF font maps. */
export function cleanPageText(t: string) {
  return t
    .replace(/[\u0000-\u0008\u000b-\u001f\u007f-\u009f]/g, "")
    .replace(/[\ue000-\uf8ff\ufffd]/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/* ------------------------------- book source ------------------------------ */

export function isUserBook(id: string) {
  return /^u\d+$/.test(id);
}

export async function getBookBuffer(bookId: string): Promise<Uint8Array> {
  if (isUserBook(bookId)) {
    const buf = await readFile(path.join(UPLOAD_DIR, `${bookId.slice(1)}.pdf`));
    return new Uint8Array(buf);
  }
  const b = findBook(bookId);
  if (!b) throw new Error("كتاب غير معروف");
  const res = await fetch(b.url);
  if (!res.ok) throw new Error(`تعذر تحميل الكتاب (${res.status})`);
  return new Uint8Array(await res.arrayBuffer());
}

/* -------------------------------- ingestion ------------------------------- */

const running = new Map<string, Promise<void>>();

export async function ingestBook(bookId: string, buf?: Uint8Array): Promise<void> {
  const [meta] = await db.select().from(bookMeta).where(eq(bookMeta.bookId, bookId)).limit(1);
  if (meta?.status === "ready") return;
  const existing = running.get(bookId);
  if (existing) return existing;
  const p = (async () => {
    try {
      await db
        .insert(bookMeta)
        .values({ bookId, status: "working" })
        .onConflictDoUpdate({ target: bookMeta.bookId, set: { status: "working", error: null, updatedAt: new Date() } });
      const data = buf ?? (await getBookBuffer(bookId));
      const { getDocumentProxy, extractText } = await import("unpdf");
      const pdf = await getDocumentProxy(data);
      const { totalPages, text } = await extractText(pdf, { mergePages: false });
      await db.delete(bookPages).where(eq(bookPages.bookId, bookId));
      const rows = (text as string[]).map((t, i) => ({ bookId, page: i + 1, body: cleanPageText(t) }));
      for (let i = 0; i < rows.length; i += 80) {
        await db.insert(bookPages).values(rows.slice(i, i + 80));
      }
      await db
        .update(bookMeta)
        .set({ pages: totalPages, status: "ready", updatedAt: new Date() })
        .where(eq(bookMeta.bookId, bookId));
    } catch (e) {
      await db
        .update(bookMeta)
        .set({ status: "error", error: String((e as Error).message).slice(0, 300), updatedAt: new Date() })
        .where(eq(bookMeta.bookId, bookId));
      throw e;
    } finally {
      running.delete(bookId);
    }
  })();
  running.set(bookId, p);
  return p;
}

/* ------------------------- lesson → pages mapping ------------------------- */

function coverage(titleTok: string[], hay: string) {
  if (!titleTok.length) return 0;
  const h = norm(hay);
  let n = 0;
  for (const t of titleTok) if (h.includes(t)) n++;
  return n / titleTok.length;
}

export async function indexSubject(subjectId: string): Promise<{ ok: boolean; mapped: number }> {
  const subject = getSubject(subjectId);
  if (!subject) return { ok: false, mapped: 0 };
  const [done] = await db.select().from(subjectIndex).where(eq(subjectIndex.subjectId, subjectId)).limit(1);
  if (done?.status === "ready") return { ok: true, mapped: -1 };

  for (const b of subject.books) {
    try {
      await ingestBook(b.id);
    } catch {
      /* a book that fails to load is simply skipped */
    }
  }
  const ids = subject.books.map((b) => b.id);
  const pages = ids.length
    ? await db.select().from(bookPages).where(inArray(bookPages.bookId, ids)).orderBy(asc(bookPages.bookId), asc(bookPages.page))
    : [];
  const prepared = pages.map((p) => ({
    bookId: p.bookId,
    page: p.page,
    top: norm(p.body.slice(0, 110)),
    head: norm(p.body.slice(0, 260)),
    full: norm(p.body),
  }));

  type Hit = { lessonId: string; bookId: string; page: number; score: number };
  const hits: Hit[] = [];
  let cursor: { bookId: string; page: number } | null = null;
  for (const unit of subject.units) {
    for (const lesson of unit.lessons) {
      const tt = tokens(lesson.title);
      let best: Hit | null = null;
      for (const p of prepared) {
        const ct = coverage(tt, p.top);
        const ch = coverage(tt, p.head);
        const cf = coverage(tt, p.full);
        let sc = ct * 70 + ch * 40 + cf * 15;
        const bt = bookTitleOf(p.bookId);
        if (unit.part.includes("الأول") && bt.includes("الثاني")) sc -= 30;
        if (unit.part.includes("الثاني") && bt.includes("الأول")) sc -= 30;
        // lessons come in book order: gently prefer pages after the previous hit
        if (cursor && cursor.bookId === p.bookId) {
          if (p.page < cursor.page) sc -= 40;
          else if (p.page === cursor.page) sc -= 14;
          else if (p.page > cursor.page + 45) sc -= 15;
        }
        if (!best || sc > best.score) best = { lessonId: lesson.id, bookId: p.bookId, page: p.page, score: Math.round(sc) };
      }
      if (best) {
        hits.push(best);
        if (best.score >= 70) cursor = { bookId: best.bookId, page: best.page };
      }
    }
  }
  // enforce book order: a hit that jumps backwards/forwards past its neighbours is interpolated
  for (let i = 0; i < hits.length; i++) {
    const h = hits[i];
    const prev = [...hits.slice(0, i)].reverse().find((o) => o.bookId === h.bookId);
    const later = hits.slice(i + 1).filter((o) => o.bookId === h.bookId && o.score >= 70).map((o) => o.page);
    const nextMin = later.length ? Math.min(...later) : Infinity;
    if ((prev && h.page < prev.page) || h.page > nextMin) {
      const from = prev ? prev.page : h.page;
      h.page = Math.min(from + 1, nextMin === Infinity ? from + 1 : Math.max(from, nextMin - 1));
      h.score = 50;
    }
  }
  const rows = hits.map((h) => {
    const same = hits.filter((o) => o.bookId === h.bookId && o.score >= 70 && o.page > h.page);
    const nextStart = same.length ? Math.min(...same.map((o) => o.page)) : h.page + 8;
    const end = Math.max(h.page, Math.min(nextStart - 1, h.page + 11));
    return {
      lessonId: h.lessonId,
      subjectId,
      bookId: h.bookId,
      startPage: h.page,
      endPage: end,
      score: h.score,
    };
  });
  await db.delete(lessonPages).where(eq(lessonPages.subjectId, subjectId));
  for (let i = 0; i < rows.length; i += 100) {
    if (rows.slice(i, i + 100).length) await db.insert(lessonPages).values(rows.slice(i, i + 100));
  }
  await db
    .insert(subjectIndex)
    .values({ subjectId, status: "ready" })
    .onConflictDoUpdate({ target: subjectIndex.subjectId, set: { status: "ready", updatedAt: new Date() } });
  return { ok: true, mapped: rows.length };
}

/* -------------------------------- retrieval ------------------------------- */

export type LessonSource = {
  lessonId: string;
  title: string;
  bookId: string;
  bookTitle: string;
  startPage: number;
  endPage: number;
  confidence: "high" | "medium" | "low";
  text: string;
};

export async function readLesson(lessonId: string, maxChars = 9000): Promise<LessonSource | null> {
  const info = findLesson(lessonId);
  if (!info) return null;
  await indexSubject(info.subject.id);
  const [lp] = await db.select().from(lessonPages).where(eq(lessonPages.lessonId, lessonId)).limit(1);
  if (!lp) return null;
  const rows = await db
    .select()
    .from(bookPages)
    .where(and(eq(bookPages.bookId, lp.bookId), gte(bookPages.page, lp.startPage), lte(bookPages.page, lp.endPage)))
    .orderBy(asc(bookPages.page));
  let text = "";
  for (const r of rows) {
    const chunk = `[ص ${r.page}]\n${r.body}\n\n`;
    if (text.length + chunk.length > maxChars) {
      text += chunk.slice(0, Math.max(0, maxChars - text.length));
      break;
    }
    text += chunk;
  }
  return {
    lessonId,
    title: info.lesson.title,
    bookId: lp.bookId,
    bookTitle: findBook(lp.bookId)?.title ?? "",
    startPage: lp.startPage,
    endPage: lp.endPage,
    confidence: lp.score >= 90 ? "high" : lp.score >= 55 ? "medium" : "low",
    text,
  };
}

export type PageHit = { bookId: string; bookTitle: string; page: number; body: string; score: number };

/** Keyword search over book pages (used for free questions and for collecting questions). */
export async function searchPages(bookIds: string[], query: string, limit = 6): Promise<PageHit[]> {
  if (!bookIds.length) return [];
  const qt = tokens(query);
  if (!qt.length) return [];
  const rows = await db.select().from(bookPages).where(inArray(bookPages.bookId, bookIds));
  const hits: PageHit[] = [];
  for (const r of rows) {
    const full = norm(r.body);
    const head = full.slice(0, 260);
    let sc = 0;
    for (const t of qt) {
      if (full.includes(t)) sc += 1;
      if (head.includes(t)) sc += 1.5;
    }
    if (sc > 0) hits.push({ bookId: r.bookId, bookTitle: bookTitleOf(r.bookId), page: r.page, body: r.body, score: sc / qt.length });
  }
  hits.sort((a, b) => b.score - a.score);
  return hits.slice(0, limit);
}

export async function userBookTitle(id: number) {
  const [b] = await db.select().from(userBooks).where(eq(userBooks.id, id)).limit(1);
  return b?.title ?? `كتاب ${id}`;
}

const titleCache = new Map<string, string>();
export function bookTitleOf(bookId: string) {
  if (isUserBook(bookId)) return titleCache.get(bookId) ?? "كتاب خارجي";
  return findBook(bookId)?.title ?? bookId;
}
export function rememberTitle(bookId: string, title: string) {
  titleCache.set(bookId, title);
}

export async function pageCount(bookId: string) {
  const [m] = await db.select().from(bookMeta).where(eq(bookMeta.bookId, bookId)).limit(1);
  return m?.pages ?? 0;
}

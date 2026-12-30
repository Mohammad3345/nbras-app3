import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { lessonPages, userBooks } from "@/db/schema";
import { findBook, findLesson, getSubject } from "@/lib/catalog";
import { getUser } from "@/lib/auth";
import PdfReader from "@/components/PdfReader";

export const dynamic = "force-dynamic";

export default async function BookPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ page?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  let title = "";
  let subjectId = "";
  let toc: { lessonId: string; title: string; start: number }[] = [];

  if (/^u\d+$/.test(id)) {
    const [b] = await db.select().from(userBooks).where(eq(userBooks.id, Number(id.slice(1)))).limit(1);
    if (!b) notFound();
    const u = await getUser();
    if (!b.isPublic && (!u || u.id !== b.userId)) notFound();
    title = b.title;
    subjectId = b.subjectId;
  } else {
    const b = findBook(id);
    if (!b) notFound();
    title = b.title;
    subjectId = b.subject.id;
    const rows = await db.select().from(lessonPages).where(eq(lessonPages.bookId, id)).orderBy(asc(lessonPages.startPage));
    toc = rows.filter((r) => r.score >= 55).map((r) => ({ lessonId: r.lessonId, title: findLesson(r.lessonId)?.lesson.title ?? "", start: r.startPage }));
  }
  const subject = getSubject(subjectId);
  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <nav className="text-sm text-slate-500">
        <Link href="/books" className="hover:underline">الكتب</Link> / <Link href={`/subjects/${subjectId}`} className="hover:underline">{subject?.title}</Link>
      </nav>
      <h1 className="mt-2 text-2xl font-black text-indigo-950 md:text-3xl">📖 {title}</h1>
      <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_260px]">
        <PdfReader src={`/api/books/${id}/file`} title={title} initialPage={page}
          assistantHref={`/assistant?subject=${subjectId}${/^u\d+$/.test(id) ? `&books=${id}` : ""}`} />
        <aside className="order-first lg:order-none">
          <div className="rounded-2xl border border-indigo-100 bg-white p-4 lg:sticky lg:top-[72px]">
            <h2 className="font-extrabold text-indigo-950">فهرس الدروس</h2>
            {toc.length === 0 ? (
              <p className="mt-2 text-xs leading-6 text-slate-500">سيظهر فهرس الدروس هنا بعد أن يقرأ المساعد هذا الكتاب لأول مرة.</p>
            ) : (
              <ul className="mt-2 max-h-[60vh] space-y-1 overflow-auto text-sm">
                {toc.map((t) => (
                  <li key={t.lessonId}>
                    <Link href={`/books/${id}?page=${t.start}`} className="flex justify-between gap-2 rounded-lg px-2 py-1.5 hover:bg-indigo-50">
                      <span>{t.title}</span><span className="text-xs text-slate-400">ص {t.start}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

import Link from "next/link";
import { desc, eq, or } from "drizzle-orm";
import { db } from "@/db";
import { userBooks } from "@/db/schema";
import { getUser } from "@/lib/auth";
import { GRADES, getSubject, subjects } from "@/lib/catalog";
import UploadBook from "@/components/UploadBook";
import DeleteBookButton from "@/components/DeleteBookButton";

export const metadata = { title: "الكتب | نبراس" };
export const dynamic = "force-dynamic";

export default async function BooksPage({ searchParams }: { searchParams: Promise<{ subject?: string }> }) {
  const sp = await searchParams;
  const user = await getUser().catch(() => null);
  const mine = user
    ? await db.select().from(userBooks).where(or(eq(userBooks.userId, user.id))).orderBy(desc(userBooks.createdAt))
    : [];
  const total = subjects.reduce((n, s) => n + s.books.length, 0);
  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <h1 className="text-3xl font-black text-indigo-950">📚 مكتبة نبراس</h1>
      <p className="mt-2 max-w-3xl leading-8 text-slate-600">
        {total} كتابًا وزاريًا تقرؤها <b>داخل الموقع</b> بقارئ مدمج (بدون روابط خارجية)، ويستطيع المساعد الذكي قراءتها وتحليل أي درس منها. يمكنك أيضًا رفع كتبك الخارجية (الامتحان، الأضواء، المعاصر…) ليجمع منها المساعد الأسئلة.
      </p>

      <section id="upload" className="mt-8 rounded-3xl border border-amber-200 bg-amber-50/60 p-5">
        <h2 className="text-xl font-black text-indigo-950">📘 مكتبتي — الكتب الخارجية</h2>
        <p className="mt-1 text-sm leading-7 text-slate-600">ارفع نسختك الخاصة من كتاب الامتحان أو الأضواء أو غيره (PDF). تبقى الكتب المرفوعة خاصة بحسابك فقط، ويقرؤها المساعد لاستخراج أسئلة الدرس.</p>
        {user ? (
          <>
            <UploadBook defaultSubject={sp.subject} />
            {mine.length > 0 && (
              <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                {mine.map((b) => (
                  <li key={b.id} className="flex items-center gap-2 rounded-xl border border-amber-200 bg-white p-3">
                    <Link href={`/books/u${b.id}`} className="flex-1">
                      <p className="font-bold text-indigo-950">{b.title}</p>
                      <p className="text-xs text-slate-500">{getSubject(b.subjectId)?.title} • {b.pages} صفحة{b.publisher ? ` • ${b.publisher}` : ""}</p>
                    </Link>
                    <Link href={`/assistant?subject=${b.subjectId}&mode=questions&books=u${b.id}`} className="rounded-lg bg-amber-100 px-2 py-1 text-xs font-bold text-amber-900">🗂️ اجمع أسئلة</Link>
                    <DeleteBookButton id={b.id} />
                  </li>
                ))}
              </ul>
            )}
          </>
        ) : (
          <p className="mt-3 rounded-xl bg-white p-4 text-sm font-bold text-slate-700">
            <Link href="/login" className="text-indigo-700 underline">سجّل الدخول</Link> (أو اربط حساب جوجل) لرفع كتبك الخارجية.
          </p>
        )}
      </section>

      {(["bac2", "sec3"] as const).map((g) => (
        <section key={g} className="mt-10">
          <h2 className="text-2xl font-black text-indigo-900">🎓 {GRADES[g].short}</h2>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {subjects.filter((s) => s.grade === g).map((s) => (
              <div key={s.id} id={s.id} className="rounded-2xl border border-indigo-100 bg-white p-5">
                <div className="flex items-center justify-between">
                  <h3 className="font-extrabold text-indigo-950">{s.emoji} {s.title}</h3>
                  <Link href={`/subjects/${s.id}`} className="text-xs font-bold text-indigo-700 hover:underline">الدروس</Link>
                </div>
                <p className="mt-3 text-xs font-bold text-slate-500">كتب الوزارة</p>
                <ul className="mt-1 space-y-1.5">
                  {s.books.map((b) => (
                    <li key={b.id}>
                      <Link href={`/books/${b.id}`} className="flex items-center justify-between rounded-lg bg-emerald-50 px-3 py-2 text-sm font-bold text-emerald-900 hover:bg-emerald-100">
                        <span>{b.title}</span><span>📖 اقرأ</span>
                      </Link>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-xs font-bold text-slate-500">كتب خارجية يمكن رفعها واستخدامها في المساعد</p>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {s.external.map((e) => (
                    <span key={e} className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-900">{e}</span>
                  ))}
                  <Link href={`/books?subject=${s.id}#upload`} className="rounded-full bg-indigo-700 px-2.5 py-1 text-xs font-bold text-white">⬆ رفع</Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

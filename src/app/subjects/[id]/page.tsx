import Link from "next/link";
import { notFound } from "next/navigation";
import { getSubject, lessonCount, teachersOfSubject, GRADES, lectureUrl, type Subject } from "@/lib/catalog";
import { getUser } from "@/lib/auth";
import LessonList from "@/components/LessonList";
import TeacherAvatar from "@/components/TeacherAvatar";

export default async function SubjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const s = getSubject(id);
  if (!s) notFound();
  const user = await getUser().catch(() => null);
  const tchs = teachersOfSubject(s);
  const lessons = lessonCount(s);
  const lecturesByLesson = Object.fromEntries(
    s.units.flatMap((u) => u.lessons).map((l) => [l.id, tchs.map((t) => ({ slug: t.slug, name: t.name, photo: t.photo, url: lectureUrl(t, s as Subject, l.title) }))]),
  );
  return (
    <>
      <section className="hero-bg text-white">
        <div className="mx-auto max-w-7xl px-4 py-10">
          <nav className="text-sm text-indigo-200">
            <Link href="/" className="hover:underline">الرئيسية</Link> / <Link href={`/grades/${s.grade}`} className="hover:underline">{GRADES[s.grade].short}</Link> / {s.title}
          </nav>
          <div className="mt-4 flex items-center gap-4">
            <span className="grid h-16 w-16 place-items-center rounded-2xl bg-white/15 text-4xl">{s.emoji}</span>
            <div>
              <h1 className="text-3xl font-black md:text-4xl">{s.title}</h1>
              <p className="text-indigo-200">{s.gradeLabel}</p>
              <p className="text-sm text-indigo-200">{s.role}</p>
            </div>
          </div>
          {s.desc && <p className="mt-4 max-w-3xl leading-8 text-indigo-100">{s.desc}</p>}
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href={`/assistant?subject=${s.id}&mode=summary`} className="rounded-xl bg-amber-400 px-4 py-2 text-sm font-black text-indigo-950 hover:bg-amber-300">✨ لخّص مع المساعد</Link>
            <Link href={`/assistant?subject=${s.id}&mode=exam`} className="rounded-xl bg-white/15 px-4 py-2 text-sm font-bold hover:bg-white/25">📝 أنشئ امتحانًا</Link>
            <Link href={`/assistant?subject=${s.id}&mode=questions`} className="rounded-xl bg-white/15 px-4 py-2 text-sm font-bold hover:bg-white/25">🗂️ اجمع أسئلة من الكتب</Link>
          </div>
        </div>
      </section>

      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 lg:grid-cols-[1fr_340px]">
        <div className="space-y-8">
          <section>
            <h2 className="mb-3 text-2xl font-black text-indigo-950">📚 كتب الوزارة (داخل الموقع)</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {s.books.map((b) => (
                <Link key={b.id} href={`/books/${b.id}`} className="card-lift flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-900">
                  <span>{b.title}</span>
                  <span>📖 اقرأ</span>
                </Link>
              ))}
            </div>
          </section>

          {lessons > 0 ? (
            <section>
              <h2 className="mb-3 text-2xl font-black text-indigo-950">🗂️ الدروس والمحاضرات</h2>
              <LessonList subjectId={s.id} units={s.units} lectures={lecturesByLesson} loggedIn={!!user} />
            </section>
          ) : (
            <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm leading-8 text-amber-900">
              هذه المادة مكوّنة من كتب رسمية فقط. افتح الكتاب من الأعلى، أو استخدم <Link className="font-bold underline" href={`/assistant?subject=${s.id}`}>المساعد الذكي</Link> واكتب عنوان أي درس ليبحث عنه داخل الكتاب ويشرحه.
            </section>
          )}
        </div>

        <aside className="space-y-6">
          <div className="rounded-2xl border border-indigo-100 bg-white p-5">
            <h3 className="font-extrabold text-indigo-950">🧑‍🏫 مدرسو المادة</h3>
            {tchs.length === 0 && <p className="mt-2 text-sm text-slate-500">لا يوجد مدرسون مضافون لهذه المادة بعد.</p>}
            <ul className="mt-3 space-y-3">
              {tchs.map((t) => (
                <li key={t.slug}>
                  <Link href={`/teachers/${t.slug}`} className="flex items-center gap-3 rounded-xl p-1 hover:bg-indigo-50">
                    <TeacherAvatar t={t} size={48} />
                    <span className="text-sm font-bold text-indigo-900">{t.name}<span className="block text-xs font-normal text-slate-500">{t.channelName}</span></span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-2xl border border-indigo-100 bg-white p-5">
            <h3 className="font-extrabold text-indigo-950">📘 كتب خارجية</h3>
            <p className="mt-1 text-xs leading-6 text-slate-500">ارفع نسختك من هذه الكتب في مكتبتك ليجمع منها المساعد الأسئلة.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {s.external.map((e) => (
                <span key={e} className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">{e}</span>
              ))}
            </div>
            <Link href={`/books?subject=${s.id}#upload`} className="mt-3 inline-block rounded-lg bg-indigo-700 px-3 py-2 text-xs font-bold text-white hover:bg-indigo-800">⬆ ارفع كتابًا خارجيًا</Link>
          </div>
        </aside>
      </div>
    </>
  );
}

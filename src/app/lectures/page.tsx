import Link from "next/link";
import { GRADES, getSubject, getTeacher, lectureUrl, subjects, teachersOfSubject } from "@/lib/catalog";
import TeacherAvatar from "@/components/TeacherAvatar";

export const metadata = { title: "المحاضرات المجانية | نبراس" };

export default async function LecturesPage({ searchParams }: { searchParams: Promise<{ subject?: string }> }) {
  const sp = await searchParams;
  const sel = getSubject(sp.subject ?? "");
  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <h1 className="text-3xl font-black text-indigo-950">🎥 المحاضرات المجانية</h1>
      <p className="mt-2 max-w-3xl leading-8 text-slate-600">اختر المادة ثم الدرس، وستجد روابط محاضرات كل مدرس لهذا الدرس على يوتيوب.</p>

      {(["bac2", "sec3"] as const).map((g) => (
        <section key={g} className="mt-6">
          <h2 className="text-xl font-black text-indigo-900">🎓 {GRADES[g].short}</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {subjects.filter((s) => s.grade === g).map((s) => (
              <Link key={s.id} href={`/lectures?subject=${s.id}#lessons`} scroll
                className={`rounded-xl px-3 py-2 text-sm font-bold ${sel?.id === s.id ? "bg-indigo-700 text-white" : "bg-white text-indigo-900 ring-1 ring-indigo-200 hover:bg-indigo-50"}`}>
                {s.emoji} {s.title}
              </Link>
            ))}
          </div>
        </section>
      ))}

      <div id="lessons" className="mt-8 scroll-mt-24">
        {!sel ? (
          <div className="rounded-2xl border border-dashed border-indigo-200 bg-white/60 p-10 text-center text-slate-500">اختر مادة من الأعلى لعرض محاضراتها.</div>
        ) : (
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-2xl font-black text-indigo-950">{sel.emoji} {sel.title} — {GRADES[sel.grade].short}</h2>
              <span className="flex -space-x-2 space-x-reverse">{teachersOfSubject(sel).slice(0, 6).map((t) => <TeacherAvatar key={t.slug} t={t} size={36} />)}</span>
            </div>
            {sel.units.length === 0 && <p className="mt-3 text-sm text-slate-500">لا توجد دروس مفهرسة لهذه المادة. <Link className="font-bold text-indigo-700 underline" href={`/subjects/${sel.id}`}>افتح صفحة المادة</Link></p>}
            {sel.units.map((u) => (
              <div key={u.n} className="mt-5">
                <p className="mb-2 font-black text-indigo-800">{u.title}</p>
                <ul className="space-y-2">
                  {u.lessons.map((l) => (
                    <li key={l.id} className="rounded-xl border border-indigo-100 bg-white p-3">
                      <p className="text-sm font-bold text-slate-800">{l.title}</p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {sel.teachers.map((slug) => {
                          const t = getTeacher(slug);
                          return t ? (
                            <a key={slug} href={lectureUrl(t, sel, l.title)} target="_blank" rel="noopener noreferrer" className="rounded-full bg-rose-50 px-2.5 py-1 text-xs font-bold text-rose-700 hover:bg-rose-100">▶ {t.name}</a>
                          ) : null;
                        })}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

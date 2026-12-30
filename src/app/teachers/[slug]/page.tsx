import Link from "next/link";
import { notFound } from "next/navigation";
import { GRADES, getTeacher, lectureUrl, subjectsOfTeacher, teacherChannelUrl } from "@/lib/catalog";
import TeacherAvatar from "@/components/TeacherAvatar";

export default async function TeacherPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const t = getTeacher(slug);
  if (!t) notFound();
  const subs = subjectsOfTeacher(slug);
  const total = subs.reduce((n, s) => n + s.units.reduce((m, u) => m + u.lessons.length, 0), 0);
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <nav className="text-sm text-slate-500"><Link href="/teachers" className="hover:underline">المدرسون</Link> / {t.name}</nav>
      <div className="mt-4 flex flex-col items-center gap-5 rounded-3xl border border-indigo-100 bg-white p-6 text-center sm:flex-row sm:text-start">
        <TeacherAvatar t={t} size={132} />
        <div className="flex-1">
          <h1 className="text-3xl font-black text-indigo-950">{t.name}</h1>
          <p className="font-bold text-amber-700">{t.channelName}</p>
          <p className="mt-2 leading-8 text-slate-600">{t.desc}</p>
          <div className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
            <a href={teacherChannelUrl(t)} target="_blank" rel="noopener noreferrer" className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-bold text-white hover:bg-rose-700">▶ القناة على يوتيوب</a>
            <span className="rounded-xl bg-indigo-50 px-4 py-2 text-sm font-bold text-indigo-800">{total} رابط محاضرة</span>
          </div>
        </div>
      </div>
      {subs.map((s) => (
        <details key={s.id} className="group mt-5 overflow-hidden rounded-2xl border border-indigo-100 bg-white">
          <summary className="flex cursor-pointer items-center gap-3 bg-indigo-50/60 px-5 py-4">
            <span className="text-2xl">{s.emoji}</span>
            <span className="flex-1 font-extrabold text-indigo-950">{s.title} — {GRADES[s.grade].short}
              <span className="ms-2 text-xs font-normal text-slate-500">{s.units.reduce((m, u) => m + u.lessons.length, 0) || "كتاب رسمي"} درس</span></span>
            <span className="text-indigo-700 transition group-open:rotate-180">▾</span>
          </summary>
          <div className="space-y-3 p-4">
            {s.units.map((u) => (
              <div key={u.n}>
                <p className="mb-1 text-sm font-black text-indigo-800">{u.title}</p>
                <ul className="grid gap-1 sm:grid-cols-2">
                  {u.lessons.map((l) => (
                    <li key={l.id}>
                      <a href={lectureUrl(t, s, l.title)} target="_blank" rel="noopener noreferrer" className="block rounded-lg px-3 py-2 text-sm hover:bg-rose-50">▶ {l.title}</a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            <Link href={`/subjects/${s.id}`} className="inline-block text-sm font-bold text-indigo-700 underline">صفحة المادة كاملة</Link>
          </div>
        </details>
      ))}
    </div>
  );
}

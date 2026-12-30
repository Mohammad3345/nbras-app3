import Link from "next/link";
import { subjects, teachers, teacherChannelUrl, getTeacher, type Teacher } from "@/lib/catalog";
import TeacherAvatar from "@/components/TeacherAvatar";

export const metadata = { title: "المدرسون | نبراس" };

export default function TeachersPage() {
  const groups: { title: string; emoji: string; list: Teacher[] }[] = [];
  for (const s of subjects) {
    let g = groups.find((x) => x.title === s.title.replace(/ \(.*\)/, ""));
    if (!g) groups.push((g = { title: s.title.replace(/ \(.*\)/, ""), emoji: s.emoji, list: [] }));
    for (const slug of s.teachers) {
      const t = getTeacher(slug);
      if (t && !g.list.includes(t)) g.list.push(t);
    }
  }
  const official = teachers.find((t) => t.official);
  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <h1 className="text-3xl font-black text-indigo-950">🧑‍🏫 المدرسون</h1>
      <p className="mt-2 max-w-3xl leading-8 text-slate-600">
        مدرسون يقدّمون شروحاتهم مجانًا على يوتيوب. الصور المعروضة هي الصور العامة لقنواتهم الرسمية، والضغط على أي مدرس يفتح صفحته وقائمة محاضراته حسب المادة والدرس.
      </p>
      {official && (
        <section className="mt-6">
          <h2 className="mb-3 text-xl font-black text-indigo-900">🏫 القناة الرسمية</h2>
          <div className="card-lift flex items-center gap-4 rounded-2xl border border-indigo-100 bg-white p-4 md:w-1/2">
            <TeacherAvatar t={official} size={64} />
            <div className="flex-1">
              <p className="font-extrabold text-indigo-950">{official.name}</p>
              <p className="text-xs leading-6 text-slate-600">{official.desc}</p>
            </div>
            <a href={teacherChannelUrl(official)} target="_blank" rel="noopener noreferrer" className="rounded-lg bg-rose-50 px-3 py-1 text-xs font-bold text-rose-700">القناة ↗</a>
          </div>
        </section>
      )}
      {groups.filter((g) => g.list.length).map((g) => (
        <section key={g.title} className="mt-8">
          <h2 className="mb-3 text-xl font-black text-indigo-900">{g.emoji} {g.title} <span className="text-sm font-bold text-slate-400">({g.list.length})</span></h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {g.list.map((t) => (
              <div key={t.slug} className="card-lift flex gap-4 rounded-2xl border border-indigo-100 bg-white p-4">
                <TeacherAvatar t={t} size={72} />
                <div className="min-w-0 flex-1">
                  <Link href={`/teachers/${t.slug}`} className="block truncate text-lg font-extrabold text-indigo-950 hover:text-indigo-700">{t.name}</Link>
                  <p className="truncate text-xs font-semibold text-amber-700">{t.channelName}</p>
                  <p className="mt-1 line-clamp-2 text-xs leading-6 text-slate-600">{t.desc}</p>
                  <div className="mt-2 flex gap-2 text-xs font-bold">
                    <Link href={`/teachers/${t.slug}`} className="rounded-lg bg-indigo-700 px-3 py-1 text-white hover:bg-indigo-800">المحاضرات</Link>
                    <a href={teacherChannelUrl(t)} target="_blank" rel="noopener noreferrer" className="rounded-lg bg-rose-50 px-3 py-1 text-rose-700 hover:bg-rose-100">القناة ↗</a>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

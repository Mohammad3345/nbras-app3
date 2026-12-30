import Link from "next/link";
import { notFound } from "next/navigation";
import { GRADES, lessonCount, subjectsOfGrade } from "@/lib/catalog";

export default async function GradePage({ params }: { params: Promise<{ grade: string }> }) {
  const { grade } = await params;
  if (grade !== "bac2" && grade !== "sec3") notFound();
  const g = GRADES[grade];
  const list = subjectsOfGrade(grade);
  const tracks: string[] = [];
  for (const s of list) if (!tracks.includes(s.track)) tracks.push(s.track);
  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <p className="text-sm font-bold text-amber-700">{grade === "bac2" ? "البكالوريا المصرية" : "الثانوية العامة"}</p>
      <h1 className="mt-1 text-3xl font-black text-indigo-950 md:text-4xl">🎓 {g.title}</h1>
      <p className="mt-2 max-w-3xl leading-8 text-slate-600">
        {grade === "bac2"
          ? "ثلاث مواد أساسية لكل المسارات (العربية، اللغة الأجنبية الأولى، التاريخ المصري) + مادة تخصص واحدة حسب المسار. كل مادة من 100 درجة."
          : "مواد الصف الثالث الثانوي حسب الشعبة: علمي علوم، علمي رياضة، وأدبي."}
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Link href="/assistant" className="rounded-xl bg-indigo-700 px-4 py-2 text-sm font-bold text-white hover:bg-indigo-800">المساعد الذكي ✨</Link>
        <Link href="/books" className="rounded-xl bg-white px-4 py-2 text-sm font-bold text-indigo-800 ring-1 ring-indigo-200 hover:bg-indigo-50">كتب هذه المرحلة 📚</Link>
        <Link href={`/grades/${grade === "bac2" ? "sec3" : "bac2"}`} className="rounded-xl bg-white px-4 py-2 text-sm font-bold text-indigo-800 ring-1 ring-indigo-200 hover:bg-indigo-50">
          إلى {grade === "bac2" ? "تالتة ثانوي" : "تانية بكالوريا"} ←
        </Link>
      </div>
      {tracks.map((tr) => (
        <section key={tr} className="mt-8">
          <h2 className="text-xl font-black text-indigo-900">{tr}</h2>
          <div className="mt-3 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {list.filter((s) => s.track === tr).map((s) => (
              <Link key={s.id} href={`/subjects/${s.id}`} className="card-lift rounded-2xl border border-indigo-100 bg-white p-5">
                <div className="flex items-center gap-3">
                  <span className="grid h-12 w-12 place-items-center rounded-xl bg-indigo-50 text-2xl">{s.emoji}</span>
                  <div>
                    <h3 className="font-extrabold text-indigo-950">{s.title}</h3>
                    <p className="text-xs text-slate-500">{s.role.length < 90 ? s.role : s.track}</p>
                  </div>
                </div>
                {s.desc && <p className="mt-3 line-clamp-3 text-sm leading-7 text-slate-600">{s.desc}</p>}
                <div className="mt-3 flex flex-wrap gap-2 text-xs font-bold">
                  <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-indigo-800">{lessonCount(s) ? `${lessonCount(s)} درس` : "كتاب رسمي"}</span>
                  <span className="rounded-full bg-rose-50 px-2.5 py-1 text-rose-700">{s.teachers.length} مدرس</span>
                  <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-emerald-800">{s.books.length} كتاب داخل الموقع</span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

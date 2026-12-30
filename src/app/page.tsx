import Link from "next/link";
import { GRADES, allBooks, allLessons, subjects, teachers } from "@/lib/catalog";
import TeacherAvatar from "@/components/TeacherAvatar";

export default function HomePage() {
  const lessons = allLessons().length;
  const books = allBooks().length;
  const featured = teachers.filter((t) => t.photo).slice(0, 10);
  const stats = [
    { n: subjects.length, l: "مادة دراسية" },
    { n: lessons, l: "درس من كتب الوزارة" },
    { n: books, l: "كتاب وزاري داخل الموقع" },
    { n: teachers.filter((t) => !t.official).length, l: "مدرس بصورته" },
  ];
  const features = [
    { i: "📚", t: "الكتب داخل الموقع", d: "اقرأ كتب الوزارة PDF مباشرة داخل نبراس بقارئ مدمج، من غير ما تغادر الصفحة، وارفع كتبك الخارجية (الامتحان، الأضواء…)." },
    { i: "🧠", t: "مساعد يقرأ الدرس أولًا", d: "المساعد الذكي يفتح صفحات الدرس من الكتاب ويحلّلها، ثم يلخّص ويشرح ويضع الأسئلة بناءً على ما قرأه، مع رقم الصفحة." },
    { i: "🗂️", t: "يجمع الأسئلة من الكتب", d: "يستخرج أسئلة الدرس من كتاب الوزارة ومن كتب الامتحان والأضواء والمعاصر التي ترفعها، ويكمّل بأسئلة بنفس الأسلوب." },
    { i: "🎥", t: "محاضرات مجانية مصنفة", d: "لكل درس محاضرات مدرسين مجانية، مصنفة حسب المادة والمدرس." },
    { i: "🧑‍🏫", t: "وجوه المدرسين الحقيقية", d: "صور المدرسين من قنواتهم الرسمية على يوتيوب، مع روابط قنواتهم ومحاضراتهم." },
    { i: "🔐", t: "الدخول وربط جوجل", d: "أنشئ حسابًا واربطه بحساب جوجل لحفظ تقدمك وملخصاتك وامتحاناتك على كل أجهزتك." },
  ];
  return (
    <>
      <section className="hero-bg text-white">
        <div className="mx-auto max-w-7xl px-4 py-16 md:py-24">
          <span className="inline-block rounded-full bg-white/15 px-4 py-1 text-sm font-bold">🪔 منصة مجانية • عام دراسي 2026/2027</span>
          <h1 className="mt-5 text-4xl font-black leading-tight md:text-6xl">
            نبراس <span className="text-amber-300">منارتك</span> نحو التفوّق
          </h1>
          <p className="mt-4 max-w-2xl text-lg leading-9 text-indigo-100">
            كل ما يحتاجه طالب <b>تانية بكالوريا</b> و<b>تالتة ثانوي</b> في مكان واحد: كتب الوزارة داخل الموقع، محاضرات المدرسين المجانية، ومساعد ذكي يقرأ درسك ثم يلخّصه ويشرحه ويمتحنك.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/assistant" className="rounded-xl bg-amber-400 px-6 py-3 font-black text-indigo-950 hover:bg-amber-300">جرّب المساعد الذكي ✨</Link>
            <Link href="/books" className="rounded-xl bg-white/15 px-6 py-3 font-bold hover:bg-white/25">تصفّح الكتب 📚</Link>
          </div>
          <div className="mt-10 grid grid-cols-2 gap-3 md:grid-cols-4">
            {stats.map((s) => (
              <div key={s.l} className="rounded-2xl bg-white/10 p-4 text-center backdrop-blur">
                <p className="text-3xl font-black text-amber-300">{s.n}</p>
                <p className="text-sm text-indigo-100">{s.l}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12">
        <h2 className="text-3xl font-black text-indigo-950">اختر مرحلتك</h2>
        <p className="mt-1 text-slate-600">نفس الأدوات والمزايا لكل مرحلة.</p>
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          {Object.values(GRADES).map((g) => {
            const list = subjects.filter((s) => s.grade === g.id);
            return (
              <Link key={g.id} href={`/grades/${g.id}`} className="card-lift rounded-3xl border border-indigo-100 bg-white p-6">
                <p className="text-2xl font-black text-indigo-900">🎓 {g.short}</p>
                <p className="mt-1 text-sm text-slate-600">{g.title}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {list.slice(0, 8).map((s) => (
                    <span key={s.id} className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-800">{s.emoji} {s.title}</span>
                  ))}
                  {list.length > 8 && <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">+{list.length - 8}</span>}
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-6">
        <h2 className="text-3xl font-black text-indigo-950">ماذا يقدّم نبراس؟</h2>
        <div className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <div key={f.t} className="card-lift rounded-2xl border border-indigo-100 bg-white p-5">
              <p className="text-3xl">{f.i}</p>
              <h3 className="mt-2 text-lg font-extrabold text-indigo-950">{f.t}</h3>
              <p className="mt-1 text-sm leading-7 text-slate-600">{f.d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-10">
        <div className="flex items-end justify-between">
          <h2 className="text-3xl font-black text-indigo-950">وجوه المدرسين</h2>
          <Link href="/teachers" className="text-sm font-bold text-indigo-700 hover:underline">كل المدرسين ←</Link>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
          {featured.map((t) => (
            <Link key={t.slug} href={`/teachers/${t.slug}`} className="card-lift flex flex-col items-center rounded-2xl border border-indigo-100 bg-white p-4 text-center">
              <TeacherAvatar t={t} size={88} />
              <p className="mt-2 text-sm font-extrabold text-indigo-950">{t.name}</p>
              <p className="line-clamp-1 text-xs text-amber-700">{t.channelName}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4">
        <div className="hero-bg flex flex-col items-start justify-between gap-4 rounded-3xl p-8 text-white md:flex-row md:items-center">
          <div>
            <h2 className="text-2xl font-black">مساعد نبراس الذكي ✨</h2>
            <p className="mt-2 max-w-2xl leading-8 text-indigo-100">
              اختر المادة والدرس، فيقرأ المساعد صفحات الدرس من كتاب الوزارة ثم يعطيك <b>ملخصًا</b> أو <b>شرحًا</b> أو <b>امتحانًا</b> (50% اختيار + 50% مقالي) أو <b>أسئلة مجمّعة من الكتب</b>.
            </p>
          </div>
          <Link href="/assistant" className="shrink-0 rounded-xl bg-amber-400 px-6 py-3 font-black text-indigo-950 hover:bg-amber-300">جرّب الآن</Link>
        </div>
      </section>
    </>
  );
}

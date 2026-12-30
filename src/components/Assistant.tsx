"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { GRADES, subjects, getSubject } from "@/lib/catalog";
import Markdown from "@/components/Markdown";

type Mode = "summary" | "explain" | "exam" | "questions" | "ask";
type UserBook = { id: string; title: string; subjectId: string; publisher: string | null; pages: number };
type SourceInfo = { lessonId: string; title: string; bookId: string; bookTitle: string; startPage: number; endPage: number; confidence: "high" | "medium" | "low"; chars: number };
type Mcq = { q: string; options: string[]; answer: number; explanation?: string; page?: number };
type Essay = { q: string; answer: string; marks?: number; page?: number };
type QItem = { type: string; q: string; options?: string[]; answer: string; origin: string; source?: string };
type Result = {
  mode: Mode; markdown?: string; sources?: SourceInfo[]; degraded?: boolean;
  exam?: { title?: string; mcq?: Mcq[]; essay?: Essay[] };
  items?: QItem[]; external?: { bookId: string; bookTitle: string; page: number }[]; usedExternal?: boolean;
  refs?: { bookId: string; bookTitle: string; page: number }[];
};

const MODES: { id: Mode; label: string; icon: string; hint: string }[] = [
  { id: "summary", label: "ملخص", icon: "📝", hint: "ملخص منظّم بعد قراءة الدرس" },
  { id: "explain", label: "شرح", icon: "👨‍🏫", hint: "شرح مفصّل كأنك مع مدرس" },
  { id: "exam", label: "امتحان", icon: "🎯", hint: "50% اختيار + 50% مقالي مع تصحيح" },
  { id: "questions", label: "أسئلة من الكتب", icon: "🗂️", hint: "يجمع أسئلة الدرس من الكتب" },
  { id: "ask", label: "اسأل", icon: "💬", hint: "اسأل عن أي نقطة في الدرس" },
];
const STEPS = ["📖 يفتح كتاب الوزارة…", "🔎 يحدّد صفحات الدرس…", "👀 يقرأ نص الدرس ويحلّله…", "🧠 يبني الإجابة من الدرس…", "✍️ يكتب النتيجة…"];

export default function Assistant({
  loggedIn, initial, userBooks,
}: { loggedIn: boolean; initial: { subject?: string; lessons?: string[]; mode?: string; books?: string[] }; userBooks: UserBook[] }) {
  const [subjectId, setSubjectId] = useState(initial.subject && getSubject(initial.subject) ? initial.subject : "bac2-physics");
  const [lessons, setLessons] = useState<string[]>(initial.lessons ?? []);
  const [mode, setMode] = useState<Mode>((MODES.find((m) => m.id === initial.mode)?.id ?? "summary") as Mode);
  const [extra, setExtra] = useState<string[]>(initial.books ?? []);
  const [count, setCount] = useState(10);
  const [question, setQuestion] = useState("");
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [saved, setSaved] = useState("");
  const resRef = useRef<HTMLDivElement>(null);
  const subject = getSubject(subjectId)!;
  const myBooks = userBooks.filter((b) => b.subjectId === subjectId);
  const lessonTitle = useMemo(() => {
    const all = subject.units.flatMap((u) => u.lessons);
    return lessons.map((id) => all.find((l) => l.id === id)?.title).filter(Boolean).join("، ");
  }, [lessons, subject]);

  useEffect(() => {
    if (!busy) return;
    setStep(0);
    const t = setInterval(() => setStep((s) => Math.min(STEPS.length - 1, s + 1)), 4500);
    return () => clearInterval(t);
  }, [busy]);

  function changeSubject(id: string) {
    setSubjectId(id);
    setLessons([]);
    setExtra([]);
    setResult(null);
  }
  const toggleLesson = (id: string) => setLessons((l) => (l.includes(id) ? l.filter((x) => x !== id) : l.length >= 6 ? l : [...l, id]));

  async function run() {
    setError("");
    setSaved("");
    if (mode !== "ask" && lessons.length === 0) return setError("اختر درسًا واحدًا على الأقل ليقرأه المساعد.");
    if (mode === "ask" && !question.trim()) return setError("اكتب سؤالك أولًا.");
    setBusy(true);
    setResult(null);
    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode, subjectId, lessonIds: lessons, extraBookIds: extra, question, count }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error ?? "حدث خطأ");
      setResult(d);
      setTimeout(() => resRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 100);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function save() {
    if (!result) return;
    const res = await fetch("/api/saved", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: result.mode, title: `${subject.title}: ${lessonTitle || question.slice(0, 50)}`, subjectId, content: result }),
    });
    const d = await res.json();
    setSaved(res.ok ? "تم الحفظ في حسابك ✅" : d.error);
  }

  const chip = (on: boolean) => `rounded-xl px-3 py-2 text-sm font-bold transition ${on ? "bg-indigo-700 text-white shadow" : "bg-white text-indigo-900 ring-1 ring-indigo-200 hover:bg-indigo-50"}`;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-3xl font-black text-indigo-950">مساعد نبراس الذكي ✨</h1>
      <p className="mt-2 max-w-3xl leading-8 text-slate-600">
        اختر المادة والدرس: يفتح المساعد <b>كتاب الوزارة</b> ويقرأ صفحات الدرس ويحلّلها، ثم يبني <b>الملخص والشرح والأسئلة</b> مما قرأه (مع رقم الصفحة). ويمكنه أيضًا <b>جمع الأسئلة من الكتب</b> مثل الامتحان والأضواء التي ترفعها.
      </p>

      <div className="mt-6 grid gap-5 lg:grid-cols-[380px_1fr]">
        {/* ---------------- controls ---------------- */}
        <div className="space-y-4">
          <div className="rounded-2xl border border-indigo-100 bg-white p-4">
            <label className="text-sm font-black text-indigo-950">1) المادة</label>
            <select value={subjectId} onChange={(e) => changeSubject(e.target.value)} className="mt-2 w-full rounded-xl border border-indigo-200 bg-white px-3 py-2.5 text-sm font-bold">
              {(["bac2", "sec3"] as const).map((g) => (
                <optgroup key={g} label={GRADES[g].short}>
                  {subjects.filter((s) => s.grade === g).map((s) => <option key={s.id} value={s.id}>{s.emoji} {s.title}</option>)}
                </optgroup>
              ))}
            </select>
          </div>

          <div className="rounded-2xl border border-indigo-100 bg-white p-4">
            <div className="flex items-center justify-between">
              <label className="text-sm font-black text-indigo-950">2) الدروس (حتى 6)</label>
              {lessons.length > 0 && <button onClick={() => setLessons([])} className="text-xs font-bold text-rose-600">مسح ({lessons.length})</button>}
            </div>
            {subject.units.length === 0 ? (
              <p className="mt-2 rounded-lg bg-amber-50 p-3 text-xs leading-6 text-amber-900">لا توجد قائمة دروس لهذه المادة. اختر وضع «اسأل» واكتب عنوان الدرس أو سؤالك ليبحث المساعد عنه داخل الكتاب.</p>
            ) : (
              <div className="mt-2 max-h-80 space-y-1 overflow-auto pe-1">
                {subject.units.map((u) => (
                  <details key={u.n} open={u.lessons.some((l) => lessons.includes(l.id)) || u.n === 1}>
                    <summary className="cursor-pointer rounded-lg bg-indigo-50 px-3 py-2 text-xs font-black text-indigo-900">{u.title}</summary>
                    <ul className="py-1">
                      {u.lessons.map((l) => (
                        <li key={l.id}>
                          <label className="flex cursor-pointer items-start gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-indigo-50">
                            <input type="checkbox" checked={lessons.includes(l.id)} onChange={() => toggleLesson(l.id)} className="mt-1 h-4 w-4 accent-indigo-700" />
                            <span>{l.title}</span>
                          </label>
                        </li>
                      ))}
                    </ul>
                  </details>
                ))}
              </div>
            )}
          </div>

          {(mode === "questions" || mode === "ask") && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
              <p className="text-sm font-black text-indigo-950">3) كتب خارجية للجمع منها</p>
              {!loggedIn ? (
                <p className="mt-2 text-xs leading-6 text-slate-600"><Link href="/login" className="font-bold text-indigo-700 underline">سجّل الدخول</Link> لرفع كتاب الامتحان أو الأضواء أو غيرهما ليجمع المساعد الأسئلة منها.</p>
              ) : myBooks.length === 0 ? (
                <p className="mt-2 text-xs leading-6 text-slate-600">لم ترفع كتبًا لهذه المادة بعد. <Link href={`/books?subject=${subjectId}#upload`} className="font-bold text-indigo-700 underline">ارفع كتاب الامتحان أو الأضواء</Link>.</p>
              ) : (
                <ul className="mt-2 space-y-1">
                  {myBooks.map((b) => (
                    <li key={b.id}>
                      <label className="flex cursor-pointer items-center gap-2 text-sm">
                        <input type="checkbox" checked={extra.includes(b.id)} onChange={() => setExtra((x) => (x.includes(b.id) ? x.filter((y) => y !== b.id) : [...x, b.id]))} className="h-4 w-4 accent-amber-600" />
                        <span className="font-bold">{b.title}</span><span className="text-xs text-slate-500">{b.pages} ص</span>
                      </label>
                    </li>
                  ))}
                </ul>
              )}
              <p className="mt-2 text-[11px] leading-5 text-slate-500">كتاب الوزارة يُقرأ دائمًا. الكتب الخارجية تُضاف من مكتبتك فقط.</p>
            </div>
          )}
        </div>

        {/* ---------------- main ---------------- */}
        <div>
          <div className="rounded-2xl border border-indigo-100 bg-white p-4">
            <div className="flex flex-wrap gap-2">
              {MODES.map((m) => (
                <button key={m.id} onClick={() => { setMode(m.id); setResult(null); }} className={chip(mode === m.id)}>{m.icon} {m.label}</button>
              ))}
            </div>
            <p className="mt-2 text-xs text-slate-500">{MODES.find((m) => m.id === mode)?.hint}</p>
            {lessons.length > 0 && <p className="mt-3 rounded-lg bg-indigo-50 p-2 text-sm font-bold text-indigo-900">الدروس: {lessonTitle}</p>}

            {mode === "ask" && (
              <textarea value={question} onChange={(e) => setQuestion(e.target.value)} rows={3} placeholder="اكتب سؤالك عن الدرس… (مثال: ما الفرق بين السرعة النسبية والسرعة المتجهة؟)"
                className="mt-3 w-full rounded-xl border border-indigo-200 p-3 text-sm outline-none focus:border-indigo-500" />
            )}
            {(mode === "exam" || mode === "questions") && (
              <div className="mt-3 flex items-center gap-3 text-sm">
                <label className="font-bold">عدد الأسئلة</label>
                <select value={count} onChange={(e) => setCount(Number(e.target.value))} className="rounded-lg border border-indigo-200 px-2 py-1.5">
                  {[6, 10, 14, 20].map((n) => <option key={n}>{n}</option>)}
                </select>
                {mode === "exam" && <span className="text-xs text-slate-500">نصفها اختيار من متعدد ونصفها مقالي</span>}
              </div>
            )}
            <button onClick={run} disabled={busy} className="mt-4 w-full rounded-xl bg-gradient-to-l from-amber-400 to-amber-500 px-6 py-3 text-lg font-black text-indigo-950 shadow hover:brightness-105 disabled:opacity-60 sm:w-auto">
              {busy ? "جارٍ العمل…" : mode === "summary" ? "لخّص الآن ✨" : mode === "explain" ? "اشرح لي ✨" : mode === "exam" ? "أنشئ الامتحان ✨" : mode === "questions" ? "اجمع الأسئلة ✨" : "أجبني ✨"}
            </button>
            {error && <p className="mt-3 rounded-lg bg-rose-50 p-3 text-sm font-bold text-rose-700">{error}</p>}
          </div>

          {busy && (
            <div className="mt-4 rounded-2xl border border-indigo-100 bg-white p-5">
              <ul className="space-y-2 text-sm">
                {STEPS.map((s, i) => (
                  <li key={s} className={`flex items-center gap-2 ${i <= step ? "font-bold text-indigo-900" : "text-slate-300"}`}>
                    {i < step ? "✅" : i === step ? <span className="flex gap-0.5"><i className="dot h-1.5 w-1.5 rounded-full bg-indigo-700" /><i className="dot h-1.5 w-1.5 rounded-full bg-indigo-700" /><i className="dot h-1.5 w-1.5 rounded-full bg-indigo-700" /></span> : "⏳"} {s}
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-xs text-slate-500">أول مرة لكل مادة قد يستغرق فتح الكتاب وفهرسته دقيقة أو أكثر.</p>
            </div>
          )}

          {!busy && !result && !error && (
            <div className="mt-4 rounded-2xl border border-dashed border-indigo-200 bg-white/60 p-8 text-center text-slate-500">
              <p className="text-4xl">🪔</p>
              <p className="mt-2 leading-8">اختر الدروس ثم اضغط الزر ليقرأ المساعد الدرس من الكتاب ويجيبك بناءً عليه.</p>
            </div>
          )}

          {result && (
            <div ref={resRef} className="mt-4 scroll-mt-24 space-y-4">
              <SourcesPanel result={result} />
              <div className="rounded-2xl border border-indigo-100 bg-white p-5">
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-indigo-700 px-3 py-1 text-xs font-bold text-white">{MODES.find((m) => m.id === result.mode)?.label}</span>
                  {result.degraded && <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">وضع مبسّط (الذكاء الاصطناعي غير متاح الآن)</span>}
                  <span className="flex-1" />
                  {saved ? <span className="text-xs font-bold text-emerald-700">{saved}</span> : loggedIn ? <button onClick={save} className="rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-800 hover:bg-indigo-100">💾 حفظ</button> : <Link href="/login" className="text-xs font-bold text-indigo-700 underline">سجّل الدخول للحفظ</Link>}
                  <button onClick={() => window.print()} className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700">🖨 طباعة</button>
                </div>
                {result.markdown && <Markdown>{result.markdown}</Markdown>}
                {result.exam && <ExamView exam={result.exam} subjectTitle={subject.title} />}
                {result.items && <QuestionsView items={result.items} />}
                {result.mode === "ask" && result.refs && result.refs.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-100 pt-3 text-xs">
                    <span className="font-bold text-slate-500">صفحات رجع إليها:</span>
                    {result.refs.map((r, i) => <Link key={i} href={`/books/${r.bookId}?page=${r.page}`} className="rounded-full bg-indigo-50 px-2.5 py-1 font-bold text-indigo-800">{r.bookTitle} ص{r.page}</Link>)}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function SourcesPanel({ result }: { result: Result }) {
  const src = result.sources ?? [];
  if (!src.length && !result.external?.length) return null;
  const conf = { high: ["bg-emerald-100 text-emerald-800", "تطابق عالٍ"], medium: ["bg-amber-100 text-amber-900", "تطابق متوسط"], low: ["bg-rose-100 text-rose-800", "تطابق ضعيف"] } as const;
  return (
    <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4">
      <p className="text-sm font-black text-emerald-900">📖 ما الذي قرأه المساعد قبل الإجابة؟</p>
      <ul className="mt-2 space-y-1.5 text-sm">
        {src.map((s) => (
          <li key={s.lessonId} className="flex flex-wrap items-center gap-2">
            <span className="font-bold text-slate-800">{s.title}</span>
            <Link href={`/books/${s.bookId}?page=${s.startPage}`} className="rounded-full bg-white px-2.5 py-0.5 text-xs font-bold text-indigo-800 ring-1 ring-indigo-200 hover:bg-indigo-50">
              {s.bookTitle} — ص {s.startPage}–{s.endPage} ↗
            </Link>
            <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${conf[s.confidence][0]}`}>{conf[s.confidence][1]}</span>
            <span className="text-[11px] text-slate-400">{s.chars.toLocaleString("ar-EG")} حرف</span>
          </li>
        ))}
      </ul>
      {result.external && result.external.length > 0 && (
        <div className="mt-2 flex flex-wrap items-center gap-2 border-t border-emerald-200 pt-2 text-xs">
          <span className="font-bold text-slate-600">كتب خارجية رجع إليها:</span>
          {result.external.map((r, i) => <Link key={i} href={`/books/${r.bookId}?page=${r.page}`} className="rounded-full bg-white px-2 py-0.5 font-bold text-amber-800 ring-1 ring-amber-200">{r.bookTitle} ص{r.page}</Link>)}
        </div>
      )}
      {result.mode === "questions" && !result.usedExternal && (
        <p className="mt-2 text-xs leading-6 text-slate-600">الأسئلة مجمّعة من كتاب الوزارة. لإضافة أسئلة الامتحان أو الأضواء، <Link href="/books#upload" className="font-bold text-indigo-700 underline">ارفع الكتاب</Link> واختره من القائمة.</p>
      )}
    </div>
  );
}

function ExamView({ exam }: { exam: NonNullable<Result["exam"]>; subjectTitle: string }) {
  const mcq = exam.mcq ?? [];
  const essay = exam.essay ?? [];
  const [picked, setPicked] = useState<Record<number, number>>({});
  const [written, setWritten] = useState<Record<number, string>>({});
  const [graded, setGraded] = useState(false);
  const [grading, setGrading] = useState(false);
  const [essayRes, setEssayRes] = useState<Record<number, { score: number; feedback: string }>>({});

  async function submit() {
    setGraded(true);
    setGrading(true);
    const out: Record<number, { score: number; feedback: string }> = {};
    const idx = essay.map((_, i) => i).filter((i) => (written[i] ?? "").trim());
    essay.forEach((_, i) => { if (!idx.includes(i)) out[i] = { score: 0, feedback: "لم تكتب إجابة." }; });
    if (idx.length) {
      try {
        const r = await fetch("/api/assistant", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ mode: "grade", items: idx.map((i) => ({ question: essay[i].q, modelAnswer: essay[i].answer, answer: written[i] })) }) });
        const d = await r.json();
        idx.forEach((i, k) => { out[i] = d.results?.[k] ?? { score: 0, feedback: "تعذر التصحيح الآلي، قارن بالإجابة النموذجية." }; });
      } catch {
        idx.forEach((i) => { out[i] = { score: 0, feedback: "تعذر التصحيح الآلي، قارن بالإجابة النموذجية." }; });
      }
    }
    setEssayRes(out);
    setGrading(false);
  }
  const mcqScore = mcq.filter((m, i) => picked[i] === Number(m.answer)).length;
  const essayMax = essay.reduce((n, e) => n + (e.marks ?? 3), 0);
  const essayScore = essay.reduce((n, e, i) => n + (essayRes[i]?.score ?? 0) * (e.marks ?? 3), 0);
  const letters = ["أ", "ب", "ج", "د"];

  return (
    <div>
      <h2 className="text-xl font-black text-indigo-950">{exam.title || "امتحان تجريبي"}</h2>
      {mcq.length > 0 && <h3 className="mt-4 rounded-lg bg-indigo-50 px-3 py-2 font-black text-indigo-900">أولًا: اختر الإجابة الصحيحة ({mcq.length} أسئلة — 50%)</h3>}
      <ol className="mt-3 space-y-5">
        {mcq.map((m, i) => (
          <li key={i} className="rounded-xl border border-slate-100 p-3">
            <p className="font-bold leading-8">{i + 1}. {m.q} {m.page ? <span className="text-xs font-normal text-slate-400">(ص {m.page})</span> : null}</p>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {m.options.map((o, j) => {
                const correct = graded && j === Number(m.answer);
                const wrong = graded && picked[i] === j && j !== Number(m.answer);
                return (
                  <label key={j} className={`flex cursor-pointer items-start gap-2 rounded-lg border px-3 py-2 text-sm ${correct ? "border-emerald-400 bg-emerald-50" : wrong ? "border-rose-400 bg-rose-50" : picked[i] === j ? "border-indigo-400 bg-indigo-50" : "border-slate-200 hover:bg-slate-50"}`}>
                    <input type="radio" name={`m${i}`} disabled={graded} checked={picked[i] === j} onChange={() => setPicked({ ...picked, [i]: j })} className="mt-1 accent-indigo-700" />
                    <span><b>{letters[j]})</b> {o}</span>
                  </label>
                );
              })}
            </div>
            {graded && m.explanation && <p className="mt-2 rounded-lg bg-amber-50 p-2 text-sm leading-7 text-amber-900">💡 {m.explanation}</p>}
          </li>
        ))}
      </ol>
      {essay.length > 0 && <h3 className="mt-6 rounded-lg bg-indigo-50 px-3 py-2 font-black text-indigo-900">ثانيًا: الأسئلة المقالية ({essay.length} أسئلة — 50%)</h3>}
      <ol className="mt-3 space-y-5">
        {essay.map((e, i) => (
          <li key={i} className="rounded-xl border border-slate-100 p-3">
            <p className="font-bold leading-8">{mcq.length + i + 1}. {e.q} <span className="text-xs font-normal text-slate-400">({e.marks ?? 3} درجات{e.page ? ` • ص ${e.page}` : ""})</span></p>
            <textarea disabled={graded} value={written[i] ?? ""} onChange={(ev) => setWritten({ ...written, [i]: ev.target.value })} rows={3} placeholder="اكتب إجابتك هنا…" className="mt-2 w-full rounded-lg border border-slate-200 p-2 text-sm" />
            {graded && (
              <div className="mt-2 space-y-2 text-sm leading-7">
                {essayRes[i] && <p className="rounded-lg bg-indigo-50 p-2 text-indigo-900">📊 {Math.round(essayRes[i].score * 100)}% — {essayRes[i].feedback}</p>}
                <p className="rounded-lg bg-emerald-50 p-2 text-emerald-900"><b>الإجابة النموذجية:</b> {e.answer}</p>
              </div>
            )}
          </li>
        ))}
      </ol>
      {!graded ? (
        <button onClick={submit} className="mt-5 rounded-xl bg-indigo-700 px-6 py-3 font-black text-white hover:bg-indigo-800">تسليم وتصحيح ✅</button>
      ) : (
        <div className="mt-5 rounded-2xl bg-gradient-to-l from-indigo-700 to-indigo-900 p-5 text-white">
          {grading ? <p className="font-bold">جارٍ تصحيح الأسئلة المقالية…</p> : (
            <>
              <p className="text-lg font-black">نتيجتك: {mcqScore + Math.round(essayScore * 10) / 10} / {mcq.length + essayMax}</p>
              <p className="text-sm text-indigo-200">الاختيار من متعدد: {mcqScore}/{mcq.length} • المقالي: {Math.round(essayScore * 10) / 10}/{essayMax}</p>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function QuestionsView({ items }: { items: QItem[] }) {
  const [show, setShow] = useState<Record<number, boolean>>({});
  const [filter, setFilter] = useState("all");
  const labels: Record<string, string> = { mcq: "اختيار من متعدد", truefalse: "صح/خطأ", complete: "أكمل", essay: "مقالي" };
  const list = items.map((it, i) => ({ it, i })).filter(({ it }) => filter === "all" || it.origin === filter);
  const nExt = items.filter((i) => i.origin === "extracted").length;
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2 text-xs font-bold">
        <button onClick={() => setFilter("all")} className={`rounded-full px-3 py-1 ${filter === "all" ? "bg-indigo-700 text-white" : "bg-indigo-50 text-indigo-800"}`}>الكل ({items.length})</button>
        <button onClick={() => setFilter("extracted")} className={`rounded-full px-3 py-1 ${filter === "extracted" ? "bg-emerald-700 text-white" : "bg-emerald-50 text-emerald-800"}`}>من الكتب ({nExt})</button>
        <button onClick={() => setFilter("composed")} className={`rounded-full px-3 py-1 ${filter === "composed" ? "bg-amber-600 text-white" : "bg-amber-50 text-amber-800"}`}>على نمط الكتب ({items.length - nExt})</button>
        <button onClick={() => setShow(Object.fromEntries(items.map((_, i) => [i, true])))} className="me-auto rounded-full bg-slate-100 px-3 py-1 text-slate-700">إظهار كل الإجابات</button>
      </div>
      <ol className="space-y-3">
        {list.map(({ it, i }, n) => (
          <li key={i} className="rounded-xl border border-slate-100 p-3">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-600">{labels[it.type] ?? it.type}</span>
              <span className={`rounded-full px-2 py-0.5 ${it.origin === "extracted" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>{it.origin === "extracted" ? "من الكتاب" : "على نمط الكتب"}</span>
              {it.source && <span className="text-slate-400">{it.source}</span>}
            </div>
            <p className="mt-1 font-bold leading-8">{n + 1}. {it.q}</p>
            {it.options && it.options.length > 0 && (
              <ul className="mt-1 grid gap-1 text-sm sm:grid-cols-2">{it.options.map((o, j) => <li key={j} className="rounded bg-slate-50 px-2 py-1">{["أ", "ب", "ج", "د"][j]}) {o}</li>)}</ul>
            )}
            <button onClick={() => setShow({ ...show, [i]: !show[i] })} className="mt-2 text-xs font-bold text-indigo-700">{show[i] ? "إخفاء الإجابة" : "إظهار الإجابة"}</button>
            {show[i] && <p className="mt-1 rounded-lg bg-emerald-50 p-2 text-sm leading-7 text-emerald-900">✔ {typeof it.answer === "string" ? it.answer : JSON.stringify(it.answer)}</p>}
          </li>
        ))}
      </ol>
    </div>
  );
}

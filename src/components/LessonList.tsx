"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { Unit } from "@/lib/catalog";

type Lec = { slug: string; name: string; photo: string | null; url: string };
const KEY = "nbras_progress_v1";

export default function LessonList({
  subjectId, units, lectures, loggedIn,
}: { subjectId: string; units: Unit[]; lectures: Record<string, Lec[]>; loggedIn: boolean }) {
  const [done, setDone] = useState<Record<string, boolean>>({});
  const [open, setOpen] = useState<string | null>(null);
  const total = useMemo(() => units.reduce((n, u) => n + u.lessons.length, 0), [units]);

  useEffect(() => {
    let local: Record<string, boolean> = {};
    try { local = JSON.parse(localStorage.getItem(KEY) ?? "{}"); } catch {}
    setDone(local);
    if (loggedIn) {
      fetch("/api/progress").then((r) => r.json()).then((d: { done?: string[] }) => {
        if (!d.done) return;
        const merged = { ...local };
        d.done.forEach((id) => (merged[id] = true));
        setDone(merged);
        localStorage.setItem(KEY, JSON.stringify(merged));
        // push local-only items to the account
        Object.keys(local).filter((id) => local[id] && !d.done!.includes(id) && id.startsWith(subjectId))
          .forEach((id) => fetch("/api/progress", { method: "POST", body: JSON.stringify({ lessonId: id, done: true }) }));
      }).catch(() => {});
    }
  }, [loggedIn, subjectId]);

  function toggle(id: string) {
    const next = { ...done, [id]: !done[id] };
    setDone(next);
    localStorage.setItem(KEY, JSON.stringify(next));
    if (loggedIn) fetch("/api/progress", { method: "POST", body: JSON.stringify({ lessonId: id, done: next[id] }) }).catch(() => {});
  }
  const count = units.reduce((n, u) => n + u.lessons.filter((l) => done[l.id]).length, 0);
  const pct = total ? Math.round((count / total) * 100) : 0;

  return (
    <div>
      <div className="mb-5 rounded-2xl border border-indigo-100 bg-white p-4">
        <div className="flex items-center justify-between text-sm font-bold">
          <span>تقدّمك في المادة</span>
          <span className="text-indigo-700">{count} / {total} ({pct}%)</span>
        </div>
        <div className="mt-2 h-3 overflow-hidden rounded-full bg-indigo-50">
          <div className="h-full rounded-full bg-gradient-to-l from-amber-400 to-indigo-600 transition-all" style={{ width: `${pct}%` }} />
        </div>
        <p className="mt-2 text-xs text-slate-500">
          {loggedIn ? "تقدمك محفوظ في حسابك." : <>التقدم محفوظ على جهازك. <Link href="/login" className="font-bold text-indigo-700 underline">سجّل الدخول</Link> لحفظه في حسابك.</>}
        </p>
      </div>
      <div className="space-y-4">
        {units.map((u, ui) => {
          const ids = u.lessons.map((l) => l.id).join(",");
          const c = u.lessons.filter((l) => done[l.id]).length;
          return (
            <details key={u.n} open={ui === 0} className="group overflow-hidden rounded-2xl border border-indigo-100 bg-white">
              <summary className="flex cursor-pointer items-center gap-3 bg-indigo-50/60 px-5 py-4 hover:bg-indigo-50">
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-indigo-700 text-sm font-black text-white">{u.n}</span>
                <div className="flex-1">
                  <h3 className="font-extrabold text-indigo-950">{u.title}</h3>
                  <p className="text-xs text-slate-500">{u.part} • {u.lessons.length} درس • أنجزت {c}</p>
                </div>
                <Link href={`/assistant?subject=${subjectId}&lessons=${ids}&mode=exam`} className="hidden rounded-lg bg-amber-100 px-3 py-1.5 text-xs font-bold text-amber-900 hover:bg-amber-200 sm:inline">امتحان على الوحدة</Link>
                <span className="text-indigo-700 transition group-open:rotate-180">▾</span>
              </summary>
              <ul className="divide-y divide-slate-100">
                {u.lessons.map((l) => {
                  const lec = lectures[l.id] ?? [];
                  return (
                    <li key={l.id} className="px-5 py-3">
                      <div className="flex flex-wrap items-center gap-3">
                        <input type="checkbox" checked={!!done[l.id]} onChange={() => toggle(l.id)} aria-label={`تم إنجاز ${l.title}`} className="h-5 w-5 accent-indigo-700" />
                        <span className={`flex-1 font-semibold ${done[l.id] ? "text-slate-400 line-through" : "text-slate-800"}`}>{l.title}</span>
                        <div className="flex flex-wrap gap-2 text-xs font-bold">
                          <button onClick={() => setOpen(open === l.id ? null : l.id)} className="rounded-lg bg-rose-50 px-3 py-1.5 text-rose-700 hover:bg-rose-100">🎥 محاضرات ({lec.length})</button>
                          <Link href={`/assistant?subject=${subjectId}&lessons=${l.id}&mode=summary`} className="rounded-lg bg-indigo-50 px-3 py-1.5 text-indigo-800 hover:bg-indigo-100">✨ لخّص</Link>
                          <Link href={`/assistant?subject=${subjectId}&lessons=${l.id}&mode=exam`} className="rounded-lg bg-emerald-50 px-3 py-1.5 text-emerald-800 hover:bg-emerald-100">📝 امتحنّي</Link>
                          <Link href={`/assistant?subject=${subjectId}&lessons=${l.id}&mode=questions`} className="rounded-lg bg-amber-50 px-3 py-1.5 text-amber-800 hover:bg-amber-100">🗂️ أسئلة</Link>
                        </div>
                      </div>
                      {open === l.id && (
                        <div className="mt-3 grid gap-2 sm:grid-cols-2">
                          {lec.length === 0 && <p className="text-sm text-slate-500">لا توجد محاضرات مضافة.</p>}
                          {lec.map((t) => (
                            <a key={t.slug} href={t.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 rounded-xl border border-rose-100 bg-rose-50/50 p-2 text-sm font-bold text-rose-800 hover:bg-rose-50">
                              {t.photo ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={t.photo} alt="" className="h-8 w-8 rounded-full object-cover" /> : <span>▶</span>}
                              <span className="flex-1">{t.name}</span><span>↗</span>
                            </a>
                          ))}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </details>
          );
        })}
      </div>
    </div>
  );
}

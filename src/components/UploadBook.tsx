"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { subjects } from "@/lib/catalog";

const PUBLISHERS = ["الامتحان", "الأضواء", "المعاصر", "البرهان", "سلاح التلميذ", "الوسام", "أخرى"];

export default function UploadBook({ defaultSubject }: { defaultSubject?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [subject, setSubject] = useState(defaultSubject && subjects.some((s) => s.id === defaultSubject) ? defaultSubject : subjects[0].id);
  const [pub, setPub] = useState(PUBLISHERS[0]);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    fd.set("subjectId", subject);
    fd.set("publisher", pub);
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/books/upload", { method: "POST", body: fd });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error);
      setMsg({ ok: true, t: `تمت إضافة الكتاب (${d.pages} صفحة) وقرأه المساعد.` });
      form.reset();
      router.refresh();
    } catch (err) {
      setMsg({ ok: false, t: (err as Error).message || "فشل الرفع" });
    } finally {
      setBusy(false);
    }
  }
  const f = "w-full rounded-xl border border-amber-200 bg-white px-3 py-2 text-sm";
  return (
    <form onSubmit={submit} className="mt-4 grid gap-3 md:grid-cols-2">
      <select value={subject} onChange={(e) => setSubject(e.target.value)} className={f} aria-label="المادة">
        {subjects.map((s) => <option key={s.id} value={s.id}>{s.grade === "bac2" ? "ب2" : "ث3"} — {s.title}</option>)}
      </select>
      <select value={pub} onChange={(e) => setPub(e.target.value)} className={f} aria-label="الناشر">
        {PUBLISHERS.map((p) => <option key={p}>{p}</option>)}
      </select>
      <input name="title" required placeholder="اسم الكتاب (مثال: الامتحان في الفيزياء 2027)" className={`${f} md:col-span-2`} />
      <input name="file" type="file" accept="application/pdf" required className={`${f} md:col-span-2`} />
      <button disabled={busy} className="rounded-xl bg-indigo-700 px-4 py-2.5 font-bold text-white hover:bg-indigo-800 disabled:opacity-60 md:col-span-2">
        {busy ? "جارٍ الرفع وقراءة الكتاب… (قد يستغرق دقيقة)" : "⬆ ارفع الكتاب"}
      </button>
      {msg && <p className={`text-sm font-bold md:col-span-2 ${msg.ok ? "text-emerald-700" : "text-rose-700"}`}>{msg.t}</p>}
    </form>
  );
}

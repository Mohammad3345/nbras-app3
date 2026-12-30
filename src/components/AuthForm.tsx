"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function AuthForm({ googleEnabled, error }: { googleEnabled: boolean; error?: string }) {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(error ?? "");
  const errors: Record<string, string> = {
    google_not_configured: "الدخول بجوجل غير مفعّل بعد على هذا الخادم (يحتاج GOOGLE_CLIENT_ID و GOOGLE_CLIENT_SECRET). يمكنك الآن التسجيل بالبريد ثم ربط جوجل لاحقًا.",
    google_state: "انتهت صلاحية محاولة الدخول، حاول مرة أخرى.",
    google_token: "تعذر التحقق من حساب جوجل.",
    google_profile: "تعذر قراءة بيانات حساب جوجل.",
    google_email: "هذا البريد مسجّل بحساب آخر غير موثّق. سجّل الدخول بكلمة المرور ثم اربط جوجل من صفحة حسابك.",
  };
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    const fd = Object.fromEntries(new FormData(e.currentTarget));
    const res = await fetch(`/api/auth/${mode}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(fd) });
    const d = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setMsg(d.error ?? "حدث خطأ");
    router.push("/assistant");
    router.refresh();
  }
  const f = "w-full rounded-xl border border-indigo-200 bg-white px-4 py-3 text-sm outline-none focus:border-indigo-500";
  return (
    <div className="mx-auto w-full max-w-md rounded-3xl border border-indigo-100 bg-white p-7 shadow-sm">
      <p className="text-center text-4xl">🪔</p>
      <h1 className="mt-2 text-center text-2xl font-black text-indigo-950">{mode === "login" ? "تسجيل الدخول" : "إنشاء حساب"}</h1>
      <p className="mt-1 text-center text-sm text-slate-500">احفظ ملخصاتك وامتحاناتك وتقدمك، وارفع كتبك الخارجية.</p>

      <a href="/api/auth/google?mode=login" className="mt-5 flex items-center justify-center gap-3 rounded-xl border border-slate-300 bg-white px-4 py-3 font-bold text-slate-800 hover:bg-slate-50">
        <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden><path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.3 0-9.7-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z"/></svg>
        المتابعة بحساب جوجل
      </a>
      {!googleEnabled && <p className="mt-2 text-center text-xs text-amber-700">الدخول بجوجل يحتاج إعداد مفاتيح Google OAuth على الخادم.</p>}

      <div className="my-5 flex items-center gap-3 text-xs text-slate-400"><span className="h-px flex-1 bg-slate-200" />أو بالبريد الإلكتروني<span className="h-px flex-1 bg-slate-200" /></div>
      <form onSubmit={submit} className="space-y-3">
        {mode === "register" && <input name="name" required placeholder="الاسم" className={f} />}
        <input name="email" type="email" required placeholder="البريد الإلكتروني" className={f} dir="ltr" />
        <input name="password" type="password" required minLength={6} placeholder="كلمة المرور (6 أحرف على الأقل)" className={f} dir="ltr" />
        {msg && <p className="rounded-lg bg-rose-50 p-3 text-sm font-bold leading-6 text-rose-700">{errors[msg] ?? msg}</p>}
        <button disabled={busy} className="w-full rounded-xl bg-indigo-700 py-3 font-black text-white hover:bg-indigo-800 disabled:opacity-60">
          {busy ? "…" : mode === "login" ? "دخول" : "إنشاء الحساب"}
        </button>
      </form>
      <button onClick={() => { setMode(mode === "login" ? "register" : "login"); setMsg(""); }} className="mt-4 w-full text-center text-sm font-bold text-indigo-700 hover:underline">
        {mode === "login" ? "ليس لديك حساب؟ أنشئ حسابًا" : "لديك حساب؟ سجّل الدخول"}
      </button>
    </div>
  );
}

import Link from "next/link";
import { redirect } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { progress, savedItems } from "@/db/schema";
import { getUser, googleEnabled } from "@/lib/auth";
import { getSubject, allLessons } from "@/lib/catalog";
import { DeleteSaved, LogoutButton, UnlinkGoogle } from "@/components/ProfileActions";

export const metadata = { title: "حسابي | نبراس" };
export const dynamic = "force-dynamic";

export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ linked?: string; error?: string }> }) {
  const sp = await searchParams;
  const user = await getUser();
  if (!user) redirect("/login");
  const done = await db.select().from(progress).where(eq(progress.userId, user.id));
  const saved = await db.select().from(savedItems).where(eq(savedItems.userId, user.id)).orderBy(desc(savedItems.createdAt)).limit(30);
  const total = allLessons().length;
  const kindLabel: Record<string, string> = { summary: "ملخص", explain: "شرح", exam: "امتحان", questions: "أسئلة", ask: "إجابة" };
  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <div className="flex flex-wrap items-center gap-4 rounded-3xl border border-indigo-100 bg-white p-6">
        {user.picture ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={user.picture} alt="" referrerPolicy="no-referrer" className="h-20 w-20 rounded-full" />
        ) : (
          <span className="grid h-20 w-20 place-items-center rounded-full bg-indigo-700 text-3xl font-black text-white">{user.name.slice(0, 1)}</span>
        )}
        <div className="flex-1">
          <h1 className="text-2xl font-black text-indigo-950">{user.name}</h1>
          <p className="text-sm text-slate-500" dir="ltr">{user.email}</p>
          <p className="mt-1 text-sm font-bold text-indigo-700">أنجزت {done.length} من {total} درس</p>
        </div>
        <LogoutButton />
      </div>

      <section className="mt-6 rounded-3xl border border-indigo-100 bg-white p-6">
        <h2 className="text-xl font-black text-indigo-950">🔗 ربط الحساب بجوجل</h2>
        {sp.linked && <p className="mt-2 rounded-lg bg-emerald-50 p-3 text-sm font-bold text-emerald-800">تم ربط حسابك بجوجل بنجاح ✅</p>}
        {sp.error === "google_taken" && <p className="mt-2 rounded-lg bg-rose-50 p-3 text-sm font-bold text-rose-700">حساب جوجل هذا مرتبط بحساب نبراس آخر.</p>}
        {sp.error === "google_not_configured" && <p className="mt-2 rounded-lg bg-amber-50 p-3 text-sm font-bold text-amber-800">ربط جوجل غير مفعّل على الخادم بعد (يحتاج مفاتيح Google OAuth).</p>}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm leading-7 text-slate-600">
            {user.googleLinked
              ? "حسابك مرتبط بجوجل، يمكنك تسجيل الدخول بضغطة واحدة من أي جهاز."
              : "اربط حسابك بجوجل لتسجّل الدخول بضغطة واحدة وتحافظ على بياناتك."}
          </p>
          {user.googleLinked ? (
            <div className="flex items-center gap-3"><span className="rounded-full bg-emerald-100 px-3 py-1 text-sm font-bold text-emerald-800">✓ مرتبط</span><UnlinkGoogle /></div>
          ) : (
            <a href="/api/auth/google?mode=link" className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-bold hover:bg-slate-50">ربط حساب جوجل</a>
          )}
        </div>
        {!googleEnabled() && !user.googleLinked && <p className="mt-2 text-xs text-amber-700">ملاحظة للمسؤول: عيّن GOOGLE_CLIENT_ID و GOOGLE_CLIENT_SECRET وأضف عنوان الرجوع /api/auth/google/callback في Google Cloud.</p>}
      </section>

      <section className="mt-6 rounded-3xl border border-indigo-100 bg-white p-6">
        <h2 className="text-xl font-black text-indigo-950">💾 محفوظاتي</h2>
        {saved.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">لا توجد عناصر محفوظة. اضغط «حفظ» في المساعد الذكي لحفظ الملخصات والامتحانات هنا.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {saved.map((s) => {
              const md = (s.content as { markdown?: string })?.markdown;
              return (
                <li key={s.id} className="rounded-xl border border-slate-100 p-3">
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-bold text-indigo-800">{kindLabel[s.kind] ?? s.kind}</span>
                    <span className="flex-1 font-bold text-slate-800">{s.title}</span>
                    <span className="text-xs text-slate-400">{getSubject(s.subjectId ?? "")?.title}</span>
                    <DeleteSaved id={s.id} />
                  </div>
                  {md && <details className="mt-2"><summary className="cursor-pointer text-sm font-bold text-indigo-700">عرض</summary><pre className="mt-2 whitespace-pre-wrap text-sm leading-8">{md}</pre></details>}
                </li>
              );
            })}
          </ul>
        )}
        <Link href="/assistant" className="mt-4 inline-block text-sm font-bold text-indigo-700 underline">فتح المساعد الذكي</Link>
      </section>
    </div>
  );
}

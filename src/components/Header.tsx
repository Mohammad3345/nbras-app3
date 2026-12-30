import Link from "next/link";
import { getUser } from "@/lib/auth";

const links = [
  { href: "/grades/bac2", label: "تانية بكالوريا" },
  { href: "/grades/sec3", label: "تالتة ثانوي" },
  { href: "/lectures", label: "المحاضرات المجانية" },
  { href: "/teachers", label: "المدرسون" },
  { href: "/books", label: "الكتب" },
  { href: "/assistant", label: "المساعد الذكي ✨" },
];

export default async function Header() {
  const user = await getUser().catch(() => null);
  return (
    <header className="sticky top-0 z-40 border-b border-indigo-100 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3">
        <Link href="/" className="flex items-center gap-2 text-2xl font-black text-indigo-900">
          <span>🪔</span>
          <span>نبراس</span>
        </Link>
        <nav className="hidden flex-1 items-center gap-1 text-sm font-bold lg:flex">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="rounded-lg px-3 py-2 text-slate-700 hover:bg-indigo-50 hover:text-indigo-800">
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="mr-auto flex items-center gap-2 lg:mr-0">
          {user ? (
            <Link href="/profile" className="flex items-center gap-2 rounded-full border border-indigo-100 bg-indigo-50 py-1 pe-3 ps-1 text-sm font-bold text-indigo-900 hover:bg-indigo-100">
              {user.picture ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={user.picture} alt="" referrerPolicy="no-referrer" className="h-7 w-7 rounded-full" />
              ) : (
                <span className="grid h-7 w-7 place-items-center rounded-full bg-indigo-700 text-xs text-white">{user.name.slice(0, 1)}</span>
              )}
              <span className="max-w-[8rem] truncate">{user.name}</span>
            </Link>
          ) : (
            <Link href="/login" className="rounded-xl bg-indigo-700 px-4 py-2 text-sm font-bold text-white hover:bg-indigo-800">
              تسجيل الدخول
            </Link>
          )}
          <details className="relative lg:hidden">
            <summary className="grid h-10 w-10 cursor-pointer list-none place-items-center rounded-lg border border-indigo-100 text-lg">☰</summary>
            <div className="absolute start-0 mt-2 w-56 rounded-xl border border-indigo-100 bg-white p-2 shadow-xl">
              {links.map((l) => (
                <Link key={l.href} href={l.href} className="block rounded-lg px-3 py-2 text-sm font-bold hover:bg-indigo-50">
                  {l.label}
                </Link>
              ))}
            </div>
          </details>
        </div>
      </div>
    </header>
  );
}

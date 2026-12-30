"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function LogoutButton() {
  const router = useRouter();
  return (
    <button onClick={async () => { await fetch("/api/auth/logout", { method: "POST" }); router.push("/"); router.refresh(); }}
      className="rounded-xl bg-slate-100 px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-200">تسجيل الخروج</button>
  );
}

export function UnlinkGoogle() {
  const router = useRouter();
  const [msg, setMsg] = useState("");
  return (
    <div>
      <button onClick={async () => {
        const r = await fetch("/api/auth/unlink-google", { method: "POST" });
        const d = await r.json();
        if (!r.ok) setMsg(d.error); else router.refresh();
      }} className="rounded-xl bg-rose-50 px-4 py-2 text-sm font-bold text-rose-700 hover:bg-rose-100">فك الربط</button>
      {msg && <p className="mt-2 text-xs font-bold text-rose-700">{msg}</p>}
    </div>
  );
}

export function DeleteSaved({ id }: { id: number }) {
  const router = useRouter();
  return (
    <button onClick={async () => { await fetch(`/api/saved?id=${id}`, { method: "DELETE" }); router.refresh(); }}
      className="rounded-lg bg-rose-50 px-2 py-1 text-xs font-bold text-rose-700">حذف</button>
  );
}

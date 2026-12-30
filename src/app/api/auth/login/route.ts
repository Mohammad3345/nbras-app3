import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { startSession, verifyPassword } from "@/lib/auth";

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const email = String(body.email ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");
  const [u] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  if (!u) return NextResponse.json({ error: "بيانات الدخول غير صحيحة" }, { status: 401 });
  if (!u.passwordHash) {
    return NextResponse.json(
      { error: "هذا الحساب أُنشئ عبر جوجل. استخدم زر «المتابعة بجوجل»." },
      { status: 401 },
    );
  }
  if (!verifyPassword(password, u.passwordHash)) {
    return NextResponse.json({ error: "بيانات الدخول غير صحيحة" }, { status: 401 });
  }
  await startSession(u.id);
  return NextResponse.json({ ok: true });
}

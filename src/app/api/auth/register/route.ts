import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { hashPassword, startSession } from "@/lib/auth";

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const name = String(body.name ?? "").trim().slice(0, 80);
  const email = String(body.email ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");
  if (!name || !/^\S+@\S+\.\S+$/.test(email)) {
    return NextResponse.json({ error: "أدخل اسمًا وبريدًا إلكترونيًا صحيحًا" }, { status: 400 });
  }
  if (password.length < 6) {
    return NextResponse.json({ error: "كلمة المرور يجب ألا تقل عن 6 أحرف" }, { status: 400 });
  }
  const [exists] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  if (exists) {
    return NextResponse.json({ error: "هذا البريد مسجّل بالفعل، سجّل الدخول بدلًا من ذلك" }, { status: 409 });
  }
  const [u] = await db
    .insert(users)
    .values({ name, email, passwordHash: hashPassword(password) })
    .returning();
  await startSession(u.id);
  return NextResponse.json({ ok: true });
}

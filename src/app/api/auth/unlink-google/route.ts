import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { getUser } from "@/lib/auth";

export async function POST() {
  const u = await getUser();
  if (!u) return NextResponse.json({ error: "سجّل الدخول أولًا" }, { status: 401 });
  if (!u.hasPassword) {
    return NextResponse.json(
      { error: "لا يمكن فك الربط لأن جوجل هي طريقة الدخول الوحيدة لحسابك." },
      { status: 400 },
    );
  }
  await db.update(users).set({ googleSub: null }).where(eq(users.id, u.id));
  return NextResponse.json({ ok: true });
}

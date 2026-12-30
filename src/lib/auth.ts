import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "crypto";
import { cookies, headers } from "next/headers";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";

const COOKIE = "nbras_session";
const MAX_AGE = 60 * 60 * 24 * 30;

function secret() {
  return process.env.AUTH_SECRET || `nbras::${process.env.DATABASE_URL ?? "dev"}::secret`;
}
function sign(v: string) {
  return createHmac("sha256", secret()).update(v).digest("base64url");
}

export function makeToken(payload: string, ttlSec = MAX_AGE) {
  const body = `${payload}.${Math.floor(Date.now() / 1000) + ttlSec}`;
  return `${body}.${sign(body)}`;
}
export function readToken(token?: string | null): string | null {
  if (!token) return null;
  const i = token.lastIndexOf(".");
  if (i < 0) return null;
  const body = token.slice(0, i);
  const sig = token.slice(i + 1);
  const expected = sign(body);
  if (sig.length !== expected.length) return null;
  if (!timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  const j = body.lastIndexOf(".");
  const exp = Number(body.slice(j + 1));
  if (!exp || exp < Date.now() / 1000) return null;
  return body.slice(0, j);
}

export function hashPassword(pw: string) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(pw, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}
export function verifyPassword(pw: string, stored: string | null) {
  if (!stored) return false;
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const h = scryptSync(pw, salt, 64);
  const b = Buffer.from(hash, "hex");
  return b.length === h.length && timingSafeEqual(h, b);
}

export async function startSession(userId: number) {
  const jar = await cookies();
  jar.set(COOKIE, makeToken(`u${userId}`), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production" && process.env.INSECURE_COOKIES !== "1",
    path: "/",
    maxAge: MAX_AGE,
  });
}
export async function endSession() {
  const jar = await cookies();
  jar.delete(COOKIE);
}

export type SessionUser = {
  id: number;
  email: string;
  name: string;
  picture: string | null;
  hasPassword: boolean;
  googleLinked: boolean;
};

export async function getUser(): Promise<SessionUser | null> {
  const jar = await cookies();
  const p = readToken(jar.get(COOKIE)?.value);
  if (!p || !p.startsWith("u")) return null;
  const id = Number(p.slice(1));
  if (!id) return null;
  const [u] = await db.select().from(users).where(eq(users.id, id)).limit(1);
  if (!u) return null;
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    picture: u.picture,
    hasPassword: !!u.passwordHash,
    googleLinked: !!u.googleSub,
  };
}

export function googleEnabled() {
  return !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}

export async function origin() {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

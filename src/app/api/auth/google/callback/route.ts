import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { getUser, googleEnabled, origin, readToken, startSession } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const base = await origin();
  const fail = (e: string, to = "/login") => NextResponse.redirect(`${base}${to}?error=${e}`);
  if (!googleEnabled()) return fail("google_not_configured");

  const code = req.nextUrl.searchParams.get("code");
  const state = req.nextUrl.searchParams.get("state");
  const cookieState = req.cookies.get("nbras_oauth_state")?.value;
  const payload = readToken(state);
  if (!code || !state || state !== cookieState || !payload) return fail("google_state");
  const mode = payload.startsWith("link") ? "link" : "login";

  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      redirect_uri: `${base}/api/auth/google/callback`,
      grant_type: "authorization_code",
    }),
  });
  if (!tokenRes.ok) return fail("google_token");
  const tok = (await tokenRes.json()) as { access_token?: string };
  const infoRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
    headers: { Authorization: `Bearer ${tok.access_token}` },
  });
  if (!infoRes.ok) return fail("google_profile");
  const info = (await infoRes.json()) as {
    sub: string;
    email?: string;
    email_verified?: boolean;
    name?: string;
    picture?: string;
  };
  if (!info.sub || !info.email) return fail("google_profile");
  const email = info.email.toLowerCase();

  const current = await getUser();
  let to = "/profile";

  if (mode === "link" && current) {
    const [other] = await db.select().from(users).where(eq(users.googleSub, info.sub)).limit(1);
    if (other && other.id !== current.id) return fail("google_taken", "/profile");
    await db
      .update(users)
      .set({ googleSub: info.sub, picture: current.picture ?? info.picture ?? null })
      .where(eq(users.id, current.id));
    to = "/profile?linked=1";
  } else {
    let [u] = await db.select().from(users).where(eq(users.googleSub, info.sub)).limit(1);
    if (!u) {
      const [byEmail] = await db.select().from(users).where(eq(users.email, email)).limit(1);
      if (byEmail && info.email_verified !== false) {
        // Same verified email: link Google to the existing account.
        [u] = await db
          .update(users)
          .set({ googleSub: info.sub, picture: byEmail.picture ?? info.picture ?? null })
          .where(eq(users.id, byEmail.id))
          .returning();
      } else if (!byEmail) {
        [u] = await db
          .insert(users)
          .values({ email, name: info.name ?? email.split("@")[0], picture: info.picture ?? null, googleSub: info.sub })
          .returning();
      } else {
        return fail("google_email");
      }
    }
    await startSession(u.id);
    to = "/assistant";
  }
  const res = NextResponse.redirect(`${base}${to}`);
  res.cookies.delete("nbras_oauth_state");
  return res;
}

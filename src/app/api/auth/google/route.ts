import { NextRequest, NextResponse } from "next/server";
import { googleEnabled, makeToken, origin } from "@/lib/auth";
import { randomBytes } from "crypto";

export async function GET(req: NextRequest) {
  const base = await origin();
  if (!googleEnabled()) {
    return NextResponse.redirect(`${base}/login?error=google_not_configured`);
  }
  const mode = req.nextUrl.searchParams.get("mode") === "link" ? "link" : "login";
  const state = makeToken(`${mode}:${randomBytes(8).toString("hex")}`, 600);
  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!,
    redirect_uri: `${base}/api/auth/google/callback`,
    response_type: "code",
    scope: "openid email profile",
    state,
    prompt: "select_account",
  });
  const res = NextResponse.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params}`);
  res.cookies.set("nbras_oauth_state", state, { httpOnly: true, path: "/", maxAge: 600, sameSite: "lax" });
  return res;
}

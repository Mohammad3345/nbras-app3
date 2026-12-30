import { NextRequest, NextResponse } from "next/server";
import { indexSubject } from "@/lib/books";
import { subjects } from "@/lib/catalog";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/** Warm up: read the ministry books of a subject and map every lesson to its pages. */
export async function GET(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("subject");
  const list = id ? [id] : subjects.map((s) => s.id);
  const out: Record<string, unknown> = {};
  for (const sid of list) {
    try {
      out[sid] = await indexSubject(sid);
    } catch (e) {
      out[sid] = { error: String((e as Error).message) };
    }
  }
  return NextResponse.json(out);
}

import { desc, eq, or } from "drizzle-orm";
import { db } from "@/db";
import { userBooks } from "@/db/schema";
import { getUser } from "@/lib/auth";
import Assistant from "@/components/Assistant";

export const metadata = { title: "المساعد الذكي | نبراس" };
export const dynamic = "force-dynamic";

export default async function AssistantPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const user = await getUser().catch(() => null);
  const books = user
    ? await db.select().from(userBooks).where(or(eq(userBooks.userId, user.id))).orderBy(desc(userBooks.createdAt))
    : [];
  return (
    <Assistant
      loggedIn={!!user}
      initial={{ subject: sp.subject, lessons: sp.lessons?.split(",").filter(Boolean), mode: sp.mode, books: sp.books?.split(",").filter(Boolean) }}
      userBooks={books.map((b) => ({ id: `u${b.id}`, title: b.title, subjectId: b.subjectId, publisher: b.publisher, pages: b.pages }))}
    />
  );
}

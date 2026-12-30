import { NextResponse } from "next/server";
import { chat, parseJson } from "@/lib/ai";
import { findLesson, getSubject } from "@/lib/catalog";
import { LessonSource, readLesson, searchPages } from "@/lib/books";
import { db } from "@/db";
import { userBooks } from "@/db/schema";
import { and, eq, inArray, or } from "drizzle-orm";
import { getUser } from "@/lib/auth";

export const maxDuration = 300;
export const dynamic = "force-dynamic";

type Body = {
  mode: "summary" | "explain" | "exam" | "questions" | "ask" | "grade";
  subjectId?: string;
  lessonIds?: string[];
  extraBookIds?: string[];
  question?: string;
  count?: number;
  items?: { question: string; modelAnswer: string; answer: string }[];
};

const BASE = `أنت «مساعد نبراس»، مدرّس خبير بمناهج الثانوية العامة والبكالوريا المصرية 2026/2027.
سيصلك نص مُستخرَج آليًا من صفحات كتاب الوزارة (مع رقم كل صفحة بين [ص n]). قد تحتوي بعض الكلمات على رموز مشوّهة أو حروف ناقصة بسبب الاستخراج، فأعد بناء المعنى من السياق بحذر.
القواعد: اعتمد حصريًا على نص الدرس المرفق؛ لا تخترع معلومات أو قوانين غير موجودة فيه؛ إن لم يكفِ النص فاذكر ذلك صراحةً. اكتب بالعربية الفصحى المبسطة (وأبقِ المصطلحات والنصوص الإنجليزية كما هي). أشِر إلى أرقام الصفحات بصيغة (ص n) عند الاقتضاء.`;

function langNote(subjectId: string) {
  return /english|lang2/.test(subjectId)
    ? "مادة لغة أجنبية: اكتب الأسئلة والاختيارات بلغة الكتاب (الإنجليزية)، واجعل الشرح والتفسير بالعربية."
    : "";
}

async function gather(body: Body) {
  const subject = getSubject(body.subjectId ?? "");
  if (!subject) throw new Error("اختر المادة أولًا");
  const ids = (body.lessonIds ?? []).filter((id) => findLesson(id)?.subject.id === subject.id).slice(0, 6);
  const per = Math.max(2200, Math.floor(11000 / Math.max(1, ids.length)));
  const lessons: LessonSource[] = [];
  for (const id of ids) {
    const l = await readLesson(id, per);
    if (l && l.text.trim()) lessons.push(l);
  }
  // external books the student may use (own uploads + public)
  const user = await getUser();
  const wanted = (body.extraBookIds ?? []).filter((x) => /^u\d+$/.test(x)).map((x) => Number(x.slice(1)));
  let extraIds: string[] = [];
  if (wanted.length) {
    const rows = await db
      .select()
      .from(userBooks)
      .where(and(inArray(userBooks.id, wanted), user ? or(eq(userBooks.userId, user.id), eq(userBooks.isPublic, true)) : eq(userBooks.isPublic, true)));
    extraIds = rows.map((r) => `u${r.id}`);
  }
  return { subject, lessons, extraIds };
}

function srcBlock(lessons: LessonSource[]) {
  return lessons
    .map((l) => `=== درس: ${l.title} — ${l.bookTitle} (ص ${l.startPage}–${l.endPage}) ===\n${l.text}`)
    .join("\n\n");
}

function degradedQuestions(lessons: LessonSource[]) {
  const items: { type: string; q: string; answer: string; origin: string; source: string }[] = [];
  for (const l of lessons) {
    for (const line of l.text.split("\n")) {
      const t = line.trim();
      const clean = t.replace(/[^\p{L}\p{N}\s.,؟?!:؛()\-+=/×÷%]/gu, "").length / Math.max(1, t.length) > 0.93;
      if (clean && t.length > 12 && t.length < 260 && (/[؟?]/.test(t) || /^(علل|اذكر|اشرح|قارن|عرّف|احسب|what|why|how|explain)/i.test(t))) {
        items.push({ type: "essay", q: t, answer: "راجع الدرس في الكتاب.", origin: "extracted", source: `${l.bookTitle} — ${l.title}` });
      }
    }
  }
  return items.slice(0, 20);
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as Body;
  try {
    /* ---------- essay grading (batched in one call) ---------- */
    if (body.mode === "grade") {
      const items = (body.items ?? []).slice(0, 12);
      const out = await chat([
        { role: "system", content: "أنت مصحّح امتحانات للثانوية العامة المصرية. قارن إجابة كل طالب بالإجابة النموذجية بإنصاف، وأعد JSON فقط." },
        {
          role: "user",
          content: `${items.map((it, i) => `### سؤال ${i}\nالسؤال: ${it.question}\nالإجابة النموذجية: ${it.modelAnswer}\nإجابة الطالب: ${it.answer || "(فارغة)"}`).join("\n\n")}\n\nأعد JSON بالشكل: {"results":[{"score": رقم بين 0 و 1, "feedback": "تعليق موجز بالعربية يوضح ما أصاب فيه وما ينقصه"}]} بنفس ترتيب الأسئلة (${items.length} عناصر).`,
        },
      ]);
      const j = parseJson<{ results?: { score: number; feedback: string }[] }>(out);
      const results = items.map((_, i) => ({
        score: Math.max(0, Math.min(1, Number(j?.results?.[i]?.score ?? 0))),
        feedback: j?.results?.[i]?.feedback ?? "تعذر التصحيح الآلي، قارن بالإجابة النموذجية.",
      }));
      return NextResponse.json({ results });
    }

    const { subject, lessons, extraIds } = await gather(body);
    const readInfo = lessons.map((l) => ({
      lessonId: l.lessonId,
      title: l.title,
      bookId: l.bookId,
      bookTitle: l.bookTitle,
      startPage: l.startPage,
      endPage: l.endPage,
      confidence: l.confidence,
      chars: l.text.length,
    }));

    /* ---------- free question: retrieve pages ---------- */
    if (body.mode === "ask") {
      const q = (body.question ?? "").trim();
      if (!q) return NextResponse.json({ error: "اكتب سؤالك" }, { status: 400 });
      let context = srcBlock(lessons);
      const refs: { bookId: string; bookTitle: string; page: number }[] = [];
      if (!lessons.length) {
        const ids = [...subject.books.map((b) => b.id), ...extraIds];
        const hits = await searchPages(ids, q, 4);
        context = hits.map((h) => `=== ${h.bookTitle} [ص ${h.page}] ===\n${h.body.slice(0, 2500)}`).join("\n\n");
        hits.forEach((h) => refs.push({ bookId: h.bookId, bookTitle: h.bookTitle, page: h.page }));
        if (!hits.length) {
          return NextResponse.json({ mode: "ask", markdown: "لم أجد في كتب هذه المادة صفحات مرتبطة بسؤالك. حاول اختيار الدرس أو إعادة الصياغة.", sources: [], refs: [] });
        }
      }
      const md = await chat([
        { role: "system", content: `${BASE}\nأجب عن سؤال الطالب اعتمادًا على النص فقط، بشرح واضح وخطوات إن لزم، وفي النهاية اذكر المصدر.` },
        { role: "user", content: `${context}\n\nسؤال الطالب: ${q}` },
      ]);
      return NextResponse.json({ mode: "ask", markdown: md, sources: readInfo, refs });
    }

    if (!lessons.length) {
      return NextResponse.json(
        { error: "لم أتمكن من العثور على نص الدرس في كتاب الوزارة. اختر درسًا من القائمة وحاول مجددًا." },
        { status: 422 },
      );
    }
    const text = srcBlock(lessons);
    const lang = langNote(subject.id);

    /* ---------- summary / explain ---------- */
    if (body.mode === "summary" || body.mode === "explain") {
      const task =
        body.mode === "summary"
          ? `لخّص الدروس تلخيصًا منظّمًا للمذاكرة السريعة بهذا الشكل (Markdown):
## عنوان الدرس
- **الفكرة العامة** (جملتان)
- **المفاهيم والتعريفات** (نقاط)
- **القوانين/القواعد/الأحداث المهمة** (نقاط أو جدول)
- **ملاحظات وأخطاء شائعة**
- **أسئلة متوقعة في الامتحان** (3–5 أسئلة قصيرة بدون إجابات)
اجعل التلخيص مبنيًا على ما قرأته في الصفحات المرفقة فقط.`
          : `اشرح الدروس شرحًا تفصيليًا كمدرس يتحدث مع طالب: ابدأ بتمهيد بسيط، ثم اشرح كل فكرة بترتيب الكتاب مع أمثلة (وحلّ مسألة واحدة على الأقل إن كان الدرس يحوي قوانين)، ثم اختم بخلاصة من 5 نقاط. استخدم Markdown وعناوين فرعية.`;
      try {
        const md = await chat([
          { role: "system", content: `${BASE}\n${lang}` },
          { role: "user", content: `${text}\n\nالمطلوب: ${task}` },
        ]);
        return NextResponse.json({ mode: body.mode, markdown: md, sources: readInfo });
      } catch {
        const lines = lessons.flatMap((l) => l.text.split("\n").map((x) => x.trim()).filter((x) => x.length > 25).slice(0, 14));
        return NextResponse.json({
          mode: body.mode,
          degraded: true,
          markdown: "## نص الدرس كما قرأه المساعد\n> خدمة الذكاء الاصطناعي غير متاحة الآن، هذه أهم الفقرات المستخرجة من الكتاب:\n\n" + lines.map((x) => `- ${x}`).join("\n"),
          sources: readInfo,
        });
      }
    }

    /* ---------- exam: 50% MCQ + 50% essay ---------- */
    if (body.mode === "exam") {
      const n = Math.max(4, Math.min(20, body.count ?? 10));
      const nm = Math.ceil(n / 2);
      const ne = n - nm;
      const out = await chat(
        [
          { role: "system", content: `${BASE}\n${lang}\nأنت تضع امتحانًا بنظام الوزارة الجديد: 50% اختيار من متعدد و50% أسئلة مقالية. أعد JSON فقط بدون أي شرح خارجه.` },
          {
            role: "user",
            content: `${text}\n\nضع امتحانًا من ${n} سؤالًا مبنيًا على الدروس أعلاه فقط: ${nm} سؤال اختيار من متعدد (4 اختيارات، إجابة واحدة صحيحة) و${ne} أسئلة مقالية متدرجة الصعوبة (تذكر/فهم/تطبيق/تحليل). 
الشكل المطلوب بالضبط:
{"title":"عنوان الامتحان","mcq":[{"q":"","options":["","","",""],"answer":0,"explanation":"سبب الإجابة الصحيحة","page":0}],"essay":[{"q":"","answer":"إجابة نموذجية مفصّلة","marks":3,"page":0}]}
answer هو رقم الاختيار الصحيح (من 0 إلى 3) — حلّ السؤال بنفسك أولًا وتأكد أن الرقم يطابق الاختيار الصحيح فعلًا، ووزّع مواضع الإجابات الصحيحة بين 0 و1 و2 و3. page هو رقم الصفحة في الكتاب التي يستند إليها السؤال.`,
          },
        ],
        { temperature: 0.5 },
      );
      const j = parseJson<{ title?: string; mcq?: unknown[]; essay?: unknown[] }>(out);
      if (!j || (!j.mcq?.length && !j.essay?.length)) {
        return NextResponse.json({ error: "تعذر توليد الامتحان هذه المرة، حاول مرة أخرى." }, { status: 502 });
      }
      return NextResponse.json({ mode: "exam", exam: j, sources: readInfo });
    }

    /* ---------- collect questions from books ---------- */
    if (body.mode === "questions") {
      const n = Math.max(5, Math.min(25, body.count ?? 12));
      // pull matching pages from the external books (الامتحان/الأضواء… uploaded by the student)
      let external = "";
      const extRefs: { bookId: string; bookTitle: string; page: number }[] = [];
      if (extraIds.length) {
        for (const l of lessons) {
          const hits = await searchPages(extraIds, l.title, 3);
          for (const h of hits) {
            if (external.length > 7000) break;
            external += `=== كتاب خارجي: ${h.bookTitle} [ص ${h.page}] (عن: ${l.title}) ===\n${h.body.slice(0, 2300)}\n\n`;
            extRefs.push({ bookId: h.bookId, bookTitle: h.bookTitle, page: h.page });
          }
        }
      }
      try {
        const out = await chat(
          [
            { role: "system", content: `${BASE}\n${lang}\nمهمتك جمع أسئلة الدروس من الكتب المرفقة وإخراجها JSON فقط.` },
            {
              role: "user",
              content: `${text}\n\n${external ? `--- صفحات من كتب خارجية ---\n${external}` : ""}
المطلوب: اجمع حتى ${n} سؤالًا خاصًا بهذه الدروس.
1) ابدأ بالأسئلة والتدريبات الموجودة فعلًا في صفحات الكتب أعلاه (أسئلة الكتاب المدرسي والكتب الخارجية) وانقلها بعد تصحيح الكلمات المشوهة، وضع لها origin="extracted" مع إجابة صحيحة تستنتجها من نص الدرس.
2) إن لم تكفِ الأسئلة الموجودة فاستكمل بأسئلة جديدة بنفس أسلوب الامتحانات وضع لها origin="composed".
3) نوّع بين: mcq (اختيار من متعدد)، truefalse (صح/خطأ)، complete (أكمل)، essay (مقالي).
الشكل: {"items":[{"type":"mcq","q":"","options":["","","",""],"answer":"نص الإجابة الصحيحة","origin":"extracted","source":"اسم الكتاب ص n"}]}
options فقط لنوع mcq. لا تنسب سؤالًا لكتاب لم يرد فيه.`,
            },
          ],
          { temperature: 0.3 },
        );
        const j = parseJson<{ items?: unknown[] }>(out);
        if (!j?.items?.length) throw new Error("no items");
        return NextResponse.json({ mode: "questions", items: j.items, sources: readInfo, external: extRefs, usedExternal: extraIds.length > 0 });
      } catch {
        const items = degradedQuestions(lessons);
        return NextResponse.json({ mode: "questions", degraded: true, items, sources: readInfo, external: extRefs, usedExternal: extraIds.length > 0 });
      }
    }

    return NextResponse.json({ error: "وضع غير معروف" }, { status: 400 });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message || "حدث خطأ" }, { status: 500 });
  }
}


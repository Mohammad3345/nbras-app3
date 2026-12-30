import raw from "@/data/catalog.json";

export type Lesson = { id: string; title: string };
export type Unit = { n: number; title: string; part: string; lessons: Lesson[] };
export type Book = { id: string; title: string; url: string };
export type Subject = {
  id: string;
  grade: "bac2" | "sec3";
  title: string;
  emoji: string;
  gradeLabel: string;
  role: string;
  track: string;
  desc: string;
  books: Book[];
  external: string[];
  teachers: string[];
  units: Unit[];
};
export type Teacher = {
  slug: string;
  name: string;
  channelName: string;
  desc: string;
  photo: string | null;
  channelId: string | null;
  official?: boolean;
  url?: string;
};

export const subjects = raw.subjects as unknown as Subject[];
export const teachers = raw.teachers as unknown as Teacher[];

export const GRADES = {
  bac2: { id: "bac2", short: "تانية بكالوريا", title: "الصف الثاني الثانوي — البكالوريا المصرية" },
  sec3: { id: "sec3", short: "تالتة ثانوي", title: "الصف الثالث الثانوي — الثانوية العامة" },
} as const;

export function getSubject(id: string) {
  return subjects.find((s) => s.id === id);
}
export function getTeacher(slug: string) {
  return teachers.find((t) => t.slug === slug);
}
export function subjectsOfGrade(g: string) {
  return subjects.filter((s) => s.grade === g);
}
export function allLessons() {
  const out: { subject: Subject; unit: Unit; lesson: Lesson }[] = [];
  for (const subject of subjects)
    for (const unit of subject.units)
      for (const lesson of unit.lessons) out.push({ subject, unit, lesson });
  return out;
}
export function findLesson(id: string) {
  return allLessons().find((x) => x.lesson.id === id);
}
export function allBooks() {
  return subjects.flatMap((s) => s.books.map((b) => ({ ...b, subject: s })));
}
export function findBook(id: string) {
  return allBooks().find((b) => b.id === id);
}
export function teachersOfSubject(s: Subject) {
  return s.teachers.map(getTeacher).filter((t): t is Teacher => !!t);
}
export function subjectsOfTeacher(slug: string) {
  return subjects.filter((s) => s.teachers.includes(slug));
}
export function lessonCount(s: Subject) {
  return s.units.reduce((n, u) => n + u.lessons.length, 0);
}
export function youtubeSearch(q: string) {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;
}
export function teacherChannelUrl(t: Teacher) {
  if (t.url) return t.url;
  if (t.channelId) return `https://www.youtube.com/channel/${t.channelId}`;
  return youtubeSearch(`${t.name} ${t.channelName}`);
}
/** Free-lecture link for a given teacher + lesson (YouTube search scoped to the lesson). */
export function lectureUrl(t: Teacher, s: Subject, lessonTitle: string) {
  const base = t.channelId ? `${t.channelName} ` : `${t.name} `;
  return youtubeSearch(`${base}${s.title} ${lessonTitle}`);
}

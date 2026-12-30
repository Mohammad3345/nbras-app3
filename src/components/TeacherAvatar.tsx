import type { Teacher } from "@/lib/catalog";

export default function TeacherAvatar({ t, size = 72 }: { t: Teacher; size?: number }) {
  const style = { width: size, height: size };
  if (t.photo) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={t.photo} alt={`صورة ${t.name}`} width={size} height={size} loading="lazy" style={style}
        className="shrink-0 rounded-full bg-indigo-50 object-cover ring-2 ring-white shadow" />
    );
  }
  const initial = t.official ? "🏫" : t.name.replace(/^(أ|م|د)\.\s*/, "").slice(0, 1);
  return (
    <span style={{ ...style, fontSize: size * 0.42 }}
      className="grid shrink-0 place-items-center rounded-full bg-gradient-to-br from-indigo-600 to-indigo-900 font-black text-white ring-2 ring-white shadow">
      {initial}
    </span>
  );
}

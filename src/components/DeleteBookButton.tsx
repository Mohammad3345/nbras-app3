"use client";
import { useRouter } from "next/navigation";

export default function DeleteBookButton({ id }: { id: number }) {
  const router = useRouter();
  return (
    <button
      onClick={async () => {
        if (!confirm("حذف هذا الكتاب من مكتبتك؟")) return;
        await fetch(`/api/books/upload?id=${id}`, { method: "DELETE" });
        router.refresh();
      }}
      className="rounded-lg bg-rose-50 px-2 py-1 text-xs font-bold text-rose-700 hover:bg-rose-100"
      aria-label="حذف"
    >🗑</button>
  );
}

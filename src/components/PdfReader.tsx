"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";

type PDFDoc = import("pdfjs-dist").PDFDocumentProxy;

export default function PdfReader({
  src, title, initialPage = 1, assistantHref,
}: { src: string; title: string; initialPage?: number; assistantHref?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [doc, setDoc] = useState<PDFDoc | null>(null);
  const [page, setPage] = useState(Math.max(1, initialPage));
  const [total, setTotal] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(true);
  const [fallback, setFallback] = useState(false);
  const [jump, setJump] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
        const task = pdfjs.getDocument({
          url: src,
          cMapUrl: "/pdfjs/cmaps/",
          cMapPacked: true,
          standardFontDataUrl: "/pdfjs/standard_fonts/",
        });
        const d = await task.promise;
        if (cancelled) return;
        setDoc(d);
        setTotal(d.numPages);
        setPage((p) => Math.min(Math.max(1, p), d.numPages));
      } catch (e) {
        if (!cancelled) setErr((e as Error).message || "تعذر فتح الكتاب");
      }
    })();
    return () => { cancelled = true; };
  }, [src]);

  const render = useCallback(async () => {
    if (!doc || !canvasRef.current || !wrapRef.current) return;
    setLoading(true);
    const p = await doc.getPage(page);
    const base = p.getViewport({ scale: 1 });
    const avail = Math.min(wrapRef.current.clientWidth - 8, 1100);
    const scale = (avail / base.width) * zoom;
    const vp = p.getViewport({ scale: scale * (window.devicePixelRatio || 1) });
    const canvas = canvasRef.current;
    canvas.width = vp.width;
    canvas.height = vp.height;
    canvas.style.width = `${vp.width / (window.devicePixelRatio || 1)}px`;
    canvas.style.height = `${vp.height / (window.devicePixelRatio || 1)}px`;
    const task = p.render({ canvas, viewport: vp });
    try { await task.promise; } catch { /* cancelled */ }
    setLoading(false);
  }, [doc, page, zoom]);

  useEffect(() => { render(); }, [render]);
  useEffect(() => {
    const h = () => render();
    window.addEventListener("resize", h);
    return () => window.removeEventListener("resize", h);
  }, [render]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === "INPUT") return;
      if (e.key === "ArrowLeft") setPage((p) => Math.min(total || p, p + 1));
      if (e.key === "ArrowRight") setPage((p) => Math.max(1, p - 1));
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [total]);

  if (fallback) {
    return (
      <div>
        <button onClick={() => setFallback(false)} className="mb-2 text-sm font-bold text-indigo-700 underline">العودة للقارئ</button>
        <iframe title={title} src={`${src}#page=${page}`} className="h-[80vh] w-full rounded-xl border border-indigo-100 bg-white" />
      </div>
    );
  }

  const btn = "rounded-lg bg-white px-3 py-1.5 text-sm font-bold text-indigo-800 ring-1 ring-indigo-200 hover:bg-indigo-50 disabled:opacity-40";
  return (
    <div>
      <div className="sticky top-[57px] z-30 flex flex-wrap items-center gap-2 rounded-xl border border-indigo-100 bg-white/95 p-2 shadow-sm backdrop-blur">
        <button className={btn} disabled={page <= 1} onClick={() => setPage(page - 1)}>→ السابقة</button>
        <span className="px-2 text-sm font-bold text-slate-700">صفحة {page} / {total || "…"}</span>
        <button className={btn} disabled={!!total && page >= total} onClick={() => setPage(page + 1)}>التالية ←</button>
        <form className="flex items-center gap-1" onSubmit={(e) => { e.preventDefault(); const n = Number(jump); if (n >= 1 && n <= total) setPage(n); setJump(""); }}>
          <input value={jump} onChange={(e) => setJump(e.target.value)} inputMode="numeric" placeholder="اذهب لصفحة" className="w-28 rounded-lg border border-indigo-200 px-2 py-1.5 text-sm" />
          <button className={btn}>اذهب</button>
        </form>
        <div className="flex items-center gap-1">
          <button className={btn} onClick={() => setZoom((z) => Math.max(0.5, +(z - 0.2).toFixed(1)))}>−</button>
          <span className="w-12 text-center text-xs font-bold">{Math.round(zoom * 100)}%</span>
          <button className={btn} onClick={() => setZoom((z) => Math.min(3, +(z + 0.2).toFixed(1)))}>+</button>
        </div>
        <div className="mr-auto flex items-center gap-2">
          {assistantHref && <Link href={assistantHref} className="rounded-lg bg-amber-400 px-3 py-1.5 text-sm font-black text-indigo-950 hover:bg-amber-300">✨ اسأل المساعد</Link>}
          <button className={btn} onClick={() => setFallback(true)}>عارض المتصفح</button>
        </div>
      </div>
      <div ref={wrapRef} className="relative mt-3 flex min-h-[60vh] justify-center overflow-auto rounded-xl bg-slate-200/70 p-2">
        {err ? (
          <div className="m-auto max-w-md rounded-xl bg-white p-6 text-center">
            <p className="font-bold text-rose-700">تعذر عرض الكتاب داخل القارئ</p>
            <p className="mt-1 text-sm text-slate-600">{err}</p>
            <button className={`${btn} mt-3`} onClick={() => setFallback(true)}>جرّب عارض المتصفح</button>
          </div>
        ) : (
          <>
            {loading && <div className="absolute inset-0 z-10 grid place-items-center bg-white/50 text-sm font-bold text-indigo-800">جارٍ تحميل الصفحة…</div>}
            <canvas ref={canvasRef} className="max-w-none rounded bg-white shadow-lg" />
          </>
        )}
      </div>
    </div>
  );
}

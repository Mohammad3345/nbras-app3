import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Cairo } from "next/font/google";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

const cairo = Cairo({ subsets: ["arabic", "latin"], variable: "--font-cairo", display: "swap" });

export const metadata: Metadata = {
  title: "نبراس — منارتك نحو التفوّق",
  description: "منصة مجانية لطلاب تانية بكالوريا وتالتة ثانوي: كتب الوزارة داخل الموقع، محاضرات المدرسين، ومساعد ذكي يقرأ الدرس ويلخّص ويمتحنك.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ar" dir="rtl" className={cairo.variable}>
      <body className="min-h-screen bg-[#f6f7fd] text-slate-900 antialiased">
        <Header />
        <main>{children}</main>
        <Footer />
      </body>
    </html>
  );
}

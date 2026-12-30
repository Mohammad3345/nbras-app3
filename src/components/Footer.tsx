import Link from "next/link";

export default function Footer() {
  return (
    <footer className="mt-16 bg-indigo-950 text-indigo-100">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 md:grid-cols-3">
        <div>
          <p className="text-2xl font-black">🪔 نبراس</p>
          <p className="mt-2 text-sm leading-7 text-indigo-200">
            منصة تعليمية مجانية لطلاب الصف الثاني الثانوي (البكالوريا المصرية) والصف الثالث الثانوي (الثانوية العامة)، مبنية على كتب وزارة التربية والتعليم.
          </p>
        </div>
        <div>
          <p className="font-extrabold">المنصة</p>
          <ul className="mt-2 space-y-1 text-sm">
            <li><Link href="/grades/bac2" className="hover:underline">تانية بكالوريا</Link></li>
            <li><Link href="/grades/sec3" className="hover:underline">تالتة ثانوي</Link></li>
            <li><Link href="/books" className="hover:underline">مكتبة الكتب</Link></li>
            <li><Link href="/assistant" className="hover:underline">المساعد الذكي</Link></li>
          </ul>
        </div>
        <div>
          <p className="font-extrabold">مصادر رسمية</p>
          <ul className="mt-2 space-y-1 text-sm">
            <li><a href="https://ellibrary.moe.gov.eg/" target="_blank" rel="noopener noreferrer" className="hover:underline">المكتبة الإلكترونية للوزارة ↗</a></li>
            <li><a href="https://www.youtube.com/@madrasetnatv" target="_blank" rel="noopener noreferrer" className="hover:underline">قناة مدرستنا ↗</a></li>
            <li><a href="https://study.ekb.eg" target="_blank" rel="noopener noreferrer" className="hover:underline">بنك المعرفة المصري ↗</a></li>
          </ul>
        </div>
      </div>
      <p className="border-t border-indigo-900 px-4 py-4 text-center text-xs leading-6 text-indigo-300">
        نبراس منصة مستقلة وغير تابعة لوزارة التربية والتعليم. المرجع الأول دائمًا هو كتاب الوزارة. أسماء المدرسين وقنواتهم تخص أصحابها، والصور المعروضة هي صور قنواتهم العامة على يوتيوب.
      </p>
    </footer>
  );
}

import { redirect } from "next/navigation";
import AuthForm from "@/components/AuthForm";
import { getUser, googleEnabled } from "@/lib/auth";

export const metadata = { title: "تسجيل الدخول | نبراس" };
export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const sp = await searchParams;
  if (await getUser()) redirect("/profile");
  return (
    <div className="px-4 py-12">
      <AuthForm googleEnabled={googleEnabled()} error={sp.error} />
    </div>
  );
}

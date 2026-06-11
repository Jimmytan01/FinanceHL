import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

import LoginForm from "./login-form";

export default async function LoginPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    redirect("/dashboard");
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-md">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold text-slate-900">HL</h1>
          <p className="mt-2 text-lg text-slate-600">
            Penjualan &amp; Piutang
          </p>
        </div>
        <LoginForm />
      </div>
    </main>
  );
}

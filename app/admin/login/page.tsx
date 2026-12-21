import { LoadingState } from "@/components/loading-indicator";
import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/admin/login-form";
import { readAdmin } from "@/lib/admin/auth";
import { signIn } from "@/lib/admin/auth-actions";

async function Login() {
  await connection();
  if (await readAdmin()) redirect("/admin/dashboard");
  return <LoginForm action={signIn} />;
}

export default function LoginPage() {
  return <Suspense fallback={<LoadingState label="Loading sign-in…" />}><Login /></Suspense>;
}

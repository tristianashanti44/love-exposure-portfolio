"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import type { LoginResult } from "@/components/admin/login-form";
import { createServerSupabase } from "@/lib/supabase/server";
import { getAdminProfile } from "./auth";

const credentials = z.object({
  email: z.email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password."),
});

export async function signIn(_previous: LoginResult, formData: FormData): Promise<LoginResult> {
  const parsed = credentials.safeParse({ email: formData.get("email"), password: formData.get("password") });
  if (!parsed.success) {
    const errors = z.flattenError(parsed.error).fieldErrors;
    return { errors: { email: errors.email?.[0], password: errors.password?.[0] } };
  }

  const client = await createServerSupabase();
  const { data, error } = await client.auth.signInWithPassword(parsed.data);
  if (error || !data.user) return { message: "Unable to sign in. Check your credentials and try again." };

  try {
    if (!await getAdminProfile(client, data.user.id)) {
      await client.auth.signOut({ scope: "local" });
      return { message: "Unable to sign in. Check your credentials and try again." };
    }
  } catch {
    await client.auth.signOut({ scope: "local" });
    return { message: "Unable to verify administrator access. Try again." };
  }

  redirect("/admin/dashboard");
}

export async function signOut() {
  const client = await createServerSupabase();
  const { error } = await client.auth.signOut({ scope: "local" });
  if (error) throw new Error("Could not sign out. Try again.");
}

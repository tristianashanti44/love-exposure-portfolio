import { redirect } from "next/navigation";
import { cache } from "react";
import { createServerSupabase } from "@/lib/supabase/server";

export async function getAdminProfile(client: Awaited<ReturnType<typeof createServerSupabase>>, userId: string) {
  const { data, error } = await client.from("admin_profiles").select("display_name, avatar_path").eq("user_id", userId).eq("active", true).maybeSingle();
  if (error) throw new Error("Administrator access could not be checked.");
  return data;
}

export const readAdmin = cache(async function readAdmin() {
  const client = await createServerSupabase();
  const { data } = await client.auth.getUser();
  if (!data.user) return null;
  const profile = await getAdminProfile(client, data.user.id);
  return profile ? { client, user: data.user, profile } : null;
});

export async function requireAdmin() {
  const admin = await readAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
}


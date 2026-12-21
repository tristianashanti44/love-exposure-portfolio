import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

export const localAdminAvailable = Boolean(process.env.LOVE_EXPOSURE_E2E_SUPABASE_URL && process.env.LOVE_EXPOSURE_E2E_SERVICE_KEY);

export function localAdminClient() {
  const url = new URL(process.env.LOVE_EXPOSURE_E2E_SUPABASE_URL ?? "");
  if (url.protocol !== "http:" || !["127.0.0.1", "localhost", "[::1]"].includes(url.hostname) || url.username || url.password) {
    throw new Error("The Playwright Supabase URL must use an HTTP loopback address.");
  }
  const key = process.env.LOVE_EXPOSURE_E2E_SERVICE_KEY;
  if (!key) throw new Error("The local test service key is required.");
  return createClient(url.origin, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

export async function createTestAccount(profile: "active" | "inactive" | "none") {
  const client = localAdminClient();
  const email = randomUUID() + "@example.test";
  const password = randomUUID();
  const { data, error } = await client.auth.admin.createUser({ email, password, email_confirm: true });
  if (error || !data.user) throw new Error("Could not create a local test account.");
  const id = data.user.id;
  if (profile !== "none") {
    const result = await client.from("admin_profiles").insert({ user_id: id, display_name: "Local test administrator", active: profile === "active" });
    if (result.error) {
      await client.auth.admin.deleteUser(id);
      throw new Error("Could not create a local test profile.");
    }
  }
  return {
    id, email, password, client,
    dispose: async () => { await client.auth.admin.deleteUser(id); },
  };
}

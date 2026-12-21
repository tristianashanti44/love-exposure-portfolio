import { createServerClient } from "@supabase/ssr";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { getSupabaseConfig } from "./config";
import type { Database } from "./database.types";

export async function createServerSupabase() {
  const { url, key } = getSupabaseConfig();
  const store = await cookies();
  // Supabase checks session expiry with Date.now(), which must run at request time.
  await io();
  return createServerClient<Database>(url, key, {
    cookies: {
      getAll: () => store.getAll(),
      setAll(changes) {
        try {
          changes.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch (error) {
          // Proxy refreshes cookies for Server Components, where writes are disallowed.
          if (!(error instanceof Error) || !error.message.includes("Cookies can only be modified")) throw error;
        }
      },
    },
  });
}

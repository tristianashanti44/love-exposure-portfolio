import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseConfig } from "@/lib/supabase/config";
import { createPublicSupabase } from "@/lib/supabase/public";

export async function proxy(request: NextRequest) {
  if (request.nextUrl.pathname.startsWith("/works/")) {
    const slug = request.nextUrl.pathname.slice("/works/".length).replace(/\/$/, "");
    const missing = () => NextResponse.rewrite(new URL("/404", request.url), {
      headers: { "Cache-Control": "no-store" },
    });
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return missing();

    // Check existence before Cache Components can stream a 200 shell.
    const { data, error } = await createPublicSupabase().from("public_categories")
      .select("id").eq("slug", slug).maybeSingle();
    return !error && !data ? missing() : NextResponse.next();
  }

  const { url, key } = getSupabaseConfig();
  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(changes, headers) {
        changes.forEach(({ name, value }) => request.cookies.set(name, value));
        const refreshed = NextResponse.next({ request });
        response.cookies.getAll().forEach((cookie) => refreshed.cookies.set(cookie));
        response.headers.forEach((value, name) => {
          if (["cache-control", "pragma", "expires"].includes(name)) refreshed.headers.set(name, value);
        });
        changes.forEach(({ name, value, options }) => refreshed.cookies.set(name, value, options));
        Object.entries(headers).forEach(([name, value]) => refreshed.headers.set(name, value));
        response = refreshed;
      },
    },
  });
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims && request.nextUrl.pathname !== "/admin/login") {
    const url = new URL("/admin/login", request.url);
    const redirect = NextResponse.redirect(url);
    response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
    response.headers.forEach((value, name) => {
      if (["cache-control", "pragma", "expires"].includes(name)) redirect.headers.set(name, value);
    });
    response = redirect;
  }
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export const config = { matcher: ["/admin/:path*", "/works/:slug"] };

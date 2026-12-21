import { readAdmin } from "@/lib/admin/auth";

const noStore = { "Cache-Control": "private, no-store" };

export async function GET(request: Request) {
  const admin = await readAdmin();
  if (!admin || !admin.profile.avatar_path) {
    return new Response(null, { status: 404, headers: noStore });
  }

  const { data: file, error } = await admin.client.storage
    .from("admin-avatars")
    .download(admin.profile.avatar_path);

  if (error || !file) {
    return new Response(null, { status: 404, headers: noStore });
  }

  const version = new URL(request.url).searchParams.get("v");
  const cacheControl = version === admin.profile.avatar_path
    ? "private, max-age=3600"
    : "private, no-store";

  return new Response(file.stream(), {
    headers: {
      "Content-Type": "image/webp",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": cacheControl,
    },
  });
}

import { AdminDashboard } from "@/components/admin/admin-dashboard";
import { requireAdmin } from "@/lib/admin/auth";

export default async function Dashboard() {
  const { client } = await requireAdmin();
  const categories = () => client.from("categories").select("id", { count: "exact", head: true });
  const [total, published, draft, uploads] = await Promise.all([
    categories(),
    categories().eq("publication_status", "published"),
    categories().eq("publication_status", "draft"),
    client.from("media_assets").select("id", { count: "exact", head: true }).eq("lifecycle_state", "ready"),
  ]);
  const counts = total.error || published.error || draft.error || uploads.error ? null : {
    total: total.count ?? 0,
    published: published.count ?? 0,
    draft: draft.count ?? 0,
    uploads: uploads.count ?? 0,
  };
  return <AdminDashboard counts={counts} />;
}

import { notFound, redirect } from "next/navigation";
import { mediaId } from "@/lib/portfolio/media";

export default async function EditCategory({ params }: PageProps<"/admin/categories/[id]/edit">) {
  const { id } = await params;
  if (!mediaId.safeParse(id).success) notFound();
  redirect("/admin/categories?edit=" + id);
}

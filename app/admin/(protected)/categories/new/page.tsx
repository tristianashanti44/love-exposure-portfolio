import { redirect } from "next/navigation";

export default async function NewCategory() {
  redirect("/admin/categories?create=1");
}

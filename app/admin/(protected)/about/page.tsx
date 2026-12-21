import { AboutEditor } from "@/components/admin/about-editor";
import styles from "@/components/admin/admin.module.css";
import { saveAbout } from "@/lib/admin/about-actions";
import { requireAdmin } from "@/lib/admin/auth";
import { getMediaInventory } from "@/lib/admin/media-inventory";
import { aboutProfile } from "@/lib/portfolio/about";

export default async function AdminAboutPage() {
  const { client } = await requireAdmin();
  const [content, inventory] = await Promise.all([
    client.from("about_content").select("stage,profile,portrait_media_id"),
    getMediaInventory(),
  ]);
  if (content.error?.code === "PGRST205" && content.error.message.includes("'public.about_content'")) {
    return <header className={styles.pageHeading}>
      <h1>About</h1>
      <p>The About editor is unavailable until the About content migration is applied to the connected database.</p>
    </header>;
  }
  if (content.error) throw new Error("The About editor could not be loaded.", { cause: content.error });
  const entry = content.data.find((row) => row.stage === "draft") ?? content.data.find((row) => row.stage === "published");
  if (!entry) throw new Error("The About page has not been initialized.");
  return <AboutEditor initial={aboutProfile.parse(entry.profile)} initialPortraitId={entry.portrait_media_id} choices={inventory.choices} save={saveAbout} />;
}

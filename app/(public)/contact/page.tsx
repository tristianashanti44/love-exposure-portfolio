import type { Metadata } from "next";
import { connection } from "next/server";
import { ContactView } from "@/components/public/contact-view";
import { aboutProfile } from "@/lib/portfolio/about";
import { createPublicSupabase } from "@/lib/supabase/public";

export const metadata: Metadata = {
  title: "Contact — Love Exposure",
  description:
    "Reach out to Ashanti for video editing and production across music videos, films, brands, and content creators.",
};

async function readPublishedContactEmail(): Promise<string> {
  try {
    const { data, error } = await createPublicSupabase()
      .from("about_content")
      .select("profile")
      .eq("stage", "published")
      .maybeSingle();
    if (error || !data?.profile) return "";
    const parsed = aboutProfile.safeParse(data.profile);
    return parsed.success ? parsed.data.email : "";
  } catch {
    return "";
  }
}

export default async function ContactPage() {
  await connection();
  const email = await readPublishedContactEmail();
  return (
    <main>
      <ContactView email={email} />
    </main>
  );
}

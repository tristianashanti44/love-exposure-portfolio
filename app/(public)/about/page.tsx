import { connection } from "next/server";
import { AboutProfileView } from "@/components/public/about-profile";
import { aboutPortrait, aboutProfile } from "@/lib/portfolio/about";
import { createPublicSupabase } from "@/lib/supabase/public";

export default async function AboutPage() {
  await connection();
  const { data, error } = await createPublicSupabase().from("about_content")
    .select("profile,portrait_media_id").eq("stage", "published").single();
  if (error) throw new Error("The About page could not be loaded.");
  const profile = aboutProfile.parse(data.profile);
  return <main><AboutProfileView profile={profile} portrait={aboutPortrait(profile, data.portrait_media_id)} /></main>;
}

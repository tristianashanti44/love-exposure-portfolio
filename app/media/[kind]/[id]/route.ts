import { mediaResponse } from "@/lib/portfolio/media-response";
import { createPublicSupabase } from "@/lib/supabase/public";

export async function GET(_request: Request, { params }: RouteContext<"/media/[kind]/[id]">) {
  return mediaResponse(createPublicSupabase(), await params);
}

import { LoadingState } from "@/components/loading-indicator";
import { Suspense, type ReactNode } from "react";
import { connection } from "next/server";
import { AdminShell } from "@/components/admin/admin-shell";
import { requireAdmin } from "@/lib/admin/auth";
import { signOut } from "@/lib/admin/auth-actions";
import { Toaster } from "sonner";

async function AuthorizedShell({ children }: { children: ReactNode }) {
  await connection();
  const { user, profile } = await requireAdmin();
  const avatarUrl = profile.avatar_path
    ? `/admin/account/avatar?v=${encodeURIComponent(profile.avatar_path)}`
    : null;
  return <AdminShell displayName={profile.display_name} email={user.email ?? ""} avatarUrl={avatarUrl} signOut={signOut}>{children}<Toaster /></AdminShell>;
}

export default function ProtectedLayout({ children }: { children: ReactNode }) {
  return <Suspense fallback={<LoadingState label="Loading administrator workspace…" />}><AuthorizedShell>{children}</AuthorizedShell></Suspense>;
}

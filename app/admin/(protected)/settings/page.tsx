import { requireAdmin } from "@/lib/admin/auth";
import { signOut } from "@/lib/admin/auth-actions";
import { AccountSettings } from "@/components/admin/account-settings";
import styles from "@/components/admin/admin.module.css";

export default async function Settings() {
  const { user, profile } = await requireAdmin();
  const avatarUrl = profile.avatar_path
    ? `/admin/account/avatar?v=${encodeURIComponent(profile.avatar_path)}`
    : null;

  return (
    <section className={styles.settingsPage}>
      <header className={styles.pageHeading}>
        <p className={styles.eyebrow}>Account</p>
        <h1>Settings</h1>
        <p>Manage your administrator profile, email address, and security.</p>
      </header>
      <AccountSettings
        displayName={profile.display_name}
        email={user.email ?? ""}
        pendingEmail={user.new_email ?? null}
        avatarUrl={avatarUrl}
        lastSignInAt={user.last_sign_in_at ?? null}
        signOut={signOut}
      />
    </section>
  );
}

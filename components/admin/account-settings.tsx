"use client";

import { useActionState, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  removeAvatar,
  updateDisplayName,
  updateEmail,
  updatePassword,
  uploadAvatar,
  type AccountActionResult,
} from "@/lib/admin/account-actions";
import { AdminAvatar } from "./admin-avatar";
import { CmsCloseButton } from "./close-button";
import styles from "./admin.module.css";

type AccountSettingsProps = {
  displayName: string;
  email: string;
  pendingEmail: string | null;
  avatarUrl: string | null;
  lastSignInAt: string | null;
  signOut: () => Promise<void>;
};

const initialResult: AccountActionResult = {};

function formatSignInDate(value: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC",
  }).format(date) + " UTC";
}

function PasswordInput({
  id,
  name,
  label,
  autoComplete,
  minLength,
  error,
  value,
  onChange,
}: {
  id: string;
  name: string;
  label: string;
  autoComplete: string;
  minLength?: number;
  error?: string;
  value: string;
  onChange: (next: string) => void;
}) {
  const [visible, setVisible] = useState(false);
  const errorId = `${id}-error`;
  return (
    <div className={styles.settingsField}>
      <label htmlFor={id}>{label}</label>
      <div className={styles.passwordField}>
        <input
          id={id}
          name={name}
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          minLength={minLength}
          required
          value={value}
          onChange={(event) => onChange(event.target.value)}
          aria-invalid={!!error}
          aria-describedby={error ? errorId : undefined}
        />
        <button
          type="button"
          className={styles.settingsPasswordToggle}
          aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          aria-pressed={visible}
          onClick={() => setVisible((prev) => !prev)}
        >
          {visible ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
        </button>
      </div>
      {error && (
        <p id={errorId} className={styles.error} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export function AccountSettings({
  displayName,
  email,
  pendingEmail,
  avatarUrl,
  lastSignInAt,
  signOut,
}: AccountSettingsProps) {
  const router = useRouter();

  // Avatar state (derived against latest server prop to avoid setState in effect)
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [avatarOverride, setAvatarOverride] = useState<{
    base: string | null;
    value: string | null;
  } | null>(null);
  const currentAvatarUrl =
    avatarOverride && avatarOverride.base === avatarUrl ? avatarOverride.value : avatarUrl;
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const [avatarPending, startAvatarTransition] = useTransition();

  // Display name form
  const [nameInput, setNameInput] = useState(displayName);
  const [nameState, nameAction, namePending] = useActionState(
    async (prev: AccountActionResult, formData: FormData) => {
      const result = await updateDisplayName(prev, formData);
      if (result.ok && result.message) {
        toast.success(result.message);
        router.refresh();
      } else if (!result.ok && result.message) {
        toast.error(result.message);
      }
      return result;
    },
    initialResult,
  );

  // Email form
  const [emailInput, setEmailInput] = useState("");
  const [emailState, emailAction, emailPending] = useActionState(
    async (prev: AccountActionResult, formData: FormData) => {
      const result = await updateEmail(prev, formData);
      if (result.ok && result.message) {
        setEmailInput("");
        toast.success(result.message);
        router.refresh();
      } else if (!result.ok && result.message) {
        toast.error(result.message);
      }
      return result;
    },
    initialResult,
  );
  const activePendingEmail = emailState.pendingEmail ?? pendingEmail;

  // Password form
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordState, passwordAction, passwordPending] = useActionState(
    async (prev: AccountActionResult, formData: FormData) => {
      const result = await updatePassword(prev, formData);
      if (result.ok && result.message) {
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
        toast.success(result.message);
      } else if (!result.ok && result.message) {
        toast.error(result.message);
      }
      return result;
    },
    initialResult,
  );

  // Sign out confirmation dialog
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState(false);

  const handleAvatarChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setAvatarError(null);
    const formData = new FormData();
    formData.set("avatar", file);

    startAvatarTransition(async () => {
      const result = await uploadAvatar(formData);
      if (result.ok && result.avatarUrl) {
        setAvatarOverride({ base: avatarUrl, value: result.avatarUrl });
        toast.success(result.message ?? "Profile picture updated.");
        router.refresh();
      } else {
        const message = result.message ?? "Could not upload your profile picture.";
        setAvatarError(message);
        toast.error(message);
      }
    });
  };

  const handleAvatarRemove = () => {
    setAvatarError(null);
    startAvatarTransition(async () => {
      const result = await removeAvatar();
      if (result.ok) {
        setAvatarOverride({ base: avatarUrl, value: null });
        toast.success(result.message ?? "Profile picture removed.");
        router.refresh();
      } else {
        const message = result.message ?? "Could not remove your profile picture.";
        setAvatarError(message);
        toast.error(message);
      }
    });
  };

  const confirmSignOut = () => {
    setSigningOut(true);
    setSignOutError(false);
    void signOut()
      .then(() => {
        setLogoutOpen(false);
        router.replace("/admin/login");
        router.refresh();
      })
      .catch(() => {
        setSignOutError(true);
        setSigningOut(false);
        toast.error("Could not log out. Try again.");
      });
  };

  return (
    <div className={styles.settingsStack}>
      {/* Profile card: Avatar + Display Name */}
      <article className={styles.profileCard} aria-labelledby="profile-heading">
        <h2 id="profile-heading">Profile</h2>
        <div className={styles.avatarEditor}>
          <AdminAvatar avatarUrl={currentAvatarUrl} displayName={nameInput || displayName} size="lg" />
          <div className={styles.avatarMeta}>
            <div className={styles.avatarActions}>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleAvatarChange}
                className={styles.srOnly}
                aria-label="Upload profile picture"
              />
              <button
                type="button"
                className={styles.secondaryButton}
                disabled={avatarPending}
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload size={15} aria-hidden="true" />
                {avatarPending
                  ? "Uploading…"
                  : currentAvatarUrl
                    ? "Change photo"
                    : "Upload photo"}
              </button>
              {currentAvatarUrl && (
                <button
                  type="button"
                  className={styles.ghostButton}
                  disabled={avatarPending}
                  onClick={handleAvatarRemove}
                >
                  <Trash2 size={15} aria-hidden="true" />
                  Remove
                </button>
              )}
            </div>
            <p className={styles.fieldHint}>JPEG, PNG, or WebP up to 5 MB.</p>
            {avatarError && (
              <p className={styles.error} role="alert">
                {avatarError}
              </p>
            )}
          </div>
        </div>

        <form action={nameAction} className={styles.settingsForm}>
          <div className={styles.settingsField}>
            <label htmlFor="account-display-name">Display name</label>
            <input
              id="account-display-name"
              name="displayName"
              type="text"
              maxLength={80}
              required
              value={nameInput}
              onChange={(event) => setNameInput(event.target.value)}
              aria-invalid={!!nameState.errors?.displayName}
              aria-describedby={nameState.errors?.displayName ? "display-name-error" : undefined}
            />
            {nameState.errors?.displayName && (
              <p id="display-name-error" className={styles.error} role="alert">
                {nameState.errors.displayName}
              </p>
            )}
          </div>
          {nameState.message && !nameState.ok && (
            <p className={styles.error} role="alert">
              {nameState.message}
            </p>
          )}
          {nameState.ok && nameState.message && (
            <p className={styles.settingsSuccess} role="status">
              {nameState.message}
            </p>
          )}
          <div className={styles.settingsActions}>
            <button type="submit" className={styles.primaryButton} disabled={namePending}>
              {namePending ? "Saving…" : "Save profile"}
            </button>
          </div>
        </form>
      </article>

      {/* Email address card */}
      <article className={styles.profileCard} aria-labelledby="email-heading">
        <h2 id="email-heading">Email address</h2>
        <p className={styles.settingsLead}>
          Current email: <strong>{email}</strong>
        </p>
        {activePendingEmail && (
          <p className={styles.pendingNotice} role="status">
            Confirmation pending for <strong>{activePendingEmail}</strong>. Check your inbox to
            complete the change.
          </p>
        )}
        <form action={emailAction} className={styles.settingsForm}>
          <div className={styles.settingsField}>
            <label htmlFor="account-new-email">New email</label>
            <input
              id="account-new-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              placeholder="name@example.com"
              value={emailInput}
              onChange={(event) => setEmailInput(event.target.value)}
              aria-invalid={!!emailState.errors?.email}
              aria-describedby={emailState.errors?.email ? "new-email-error" : undefined}
            />
            {emailState.errors?.email && (
              <p id="new-email-error" className={styles.error} role="alert">
                {emailState.errors.email}
              </p>
            )}
          </div>
          {emailState.message && !emailState.ok && (
            <p className={styles.error} role="alert">
              {emailState.message}
            </p>
          )}
          <div className={styles.settingsActions}>
            <button type="submit" className={styles.primaryButton} disabled={emailPending}>
              {emailPending ? "Updating…" : "Update email"}
            </button>
          </div>
        </form>
      </article>

      {/* Password card */}
      <article className={styles.profileCard} aria-labelledby="password-heading">
        <h2 id="password-heading">Password</h2>
        <form action={passwordAction} className={styles.settingsForm}>
          <PasswordInput
            id="account-current-password"
            name="currentPassword"
            label="Current password"
            autoComplete="current-password"
            value={currentPassword}
            onChange={setCurrentPassword}
            error={passwordState.errors?.currentPassword}
          />
          <PasswordInput
            id="account-new-password"
            name="newPassword"
            label="New password"
            autoComplete="new-password"
            minLength={8}
            value={newPassword}
            onChange={setNewPassword}
            error={passwordState.errors?.newPassword}
          />
          <PasswordInput
            id="account-confirm-password"
            name="confirmPassword"
            label="Confirm new password"
            autoComplete="new-password"
            minLength={8}
            value={confirmPassword}
            onChange={setConfirmPassword}
            error={passwordState.errors?.confirmPassword}
          />
          {passwordState.message && !passwordState.ok && (
            <p className={styles.error} role="alert">
              {passwordState.message}
            </p>
          )}
          {passwordState.ok && passwordState.message && (
            <p className={styles.settingsSuccess} role="status">
              {passwordState.message}
            </p>
          )}
          <div className={styles.settingsActions}>
            <button type="submit" className={styles.primaryButton} disabled={passwordPending}>
              {passwordPending ? "Updating…" : "Update password"}
            </button>
          </div>
        </form>
      </article>

      {/* Account info card */}
      <article className={styles.profileCard} aria-labelledby="account-info-heading">
        <h2 id="account-info-heading">Account info</h2>
        <dl className={styles.profileDetails}>
          <div>
            <dt>Access</dt>
            <dd>Administrator</dd>
          </div>
          <div>
            <dt>Email</dt>
            <dd>{email}</dd>
          </div>
          <div>
            <dt>Last sign-in</dt>
            <dd>{formatSignInDate(lastSignInAt)}</dd>
          </div>
        </dl>
        <div className={styles.settingsActions}>
          <button
            type="button"
            className={styles.secondaryButton}
            onClick={() => {
              setSignOutError(false);
              setLogoutOpen(true);
            }}
          >
            Log Out
          </button>
        </div>
      </article>

      <Dialog
        open={logoutOpen}
        onOpenChange={(open) => {
          if (!signingOut) setLogoutOpen(open);
        }}
      >
        <DialogPortal>
          <DialogOverlay className={styles.confirmOverlay} />
          <DialogContent
            className={styles.confirmDialog}
            aria-describedby="settings-logout-description"
          >
            <CmsCloseButton label="Close logout confirmation" disabled={signingOut} />
            <DialogTitle>Log out of Love Exposure?</DialogTitle>
            <DialogDescription id="settings-logout-description">
              Your current administrator session will end on this device.
            </DialogDescription>
            {signOutError && (
              <p className={styles.error} role="alert">
                Could not sign out. Try again.
              </p>
            )}
            <div className={styles.confirmActions}>
              <DialogClose asChild>
                <button type="button" className={styles.secondaryButton} disabled={signingOut}>
                  Cancel
                </button>
              </DialogClose>
              <button
                type="button"
                className={styles.destructiveButton}
                disabled={signingOut}
                onClick={confirmSignOut}
              >
                {signingOut ? "Logging out…" : "Log Out"}
              </button>
            </div>
          </DialogContent>
        </DialogPortal>
      </Dialog>
    </div>
  );
}

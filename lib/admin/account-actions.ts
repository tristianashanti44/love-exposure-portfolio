"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import sharp from "sharp";
import { z } from "zod";
import { requireAdmin } from "./auth";

export type AccountActionResult = {
  ok?: boolean;
  message?: string;
  errors?: Record<string, string>;
  pendingEmail?: string;
};

const AVATAR_BUCKET = "admin-avatars";
const AVATAR_MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_AVATAR_MIMES = new Set(["image/jpeg", "image/png", "image/webp"]);
const ALLOWED_SHARP_FORMATS = new Set(["jpeg", "png", "webp"]);

const displayNameSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(1, "Enter a display name.")
    .max(80, "Display name must be 80 characters or fewer."),
});

const emailSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address.")),
});

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password."),
    newPassword: z
      .string()
      .min(8, "New password must be at least 8 characters.")
      .max(128, "New password must be 128 characters or fewer."),
    confirmPassword: z.string().min(1, "Confirm your new password."),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  });

export async function updateDisplayName(
  _previous: AccountActionResult,
  formData: FormData,
): Promise<AccountActionResult> {
  const { client, user } = await requireAdmin();
  const parsed = displayNameSchema.safeParse({
    displayName: formData.get("displayName"),
  });
  if (!parsed.success) {
    const fieldErrors = z.flattenError(parsed.error).fieldErrors;
    return { errors: { displayName: fieldErrors.displayName?.[0] ?? "Enter a valid display name." } };
  }

  const { error } = await client
    .from("admin_profiles")
    .update({ display_name: parsed.data.displayName })
    .eq("user_id", user.id);

  if (error) {
    return { message: "Could not save your display name. Try again." };
  }

  revalidatePath("/admin", "layout");
  revalidatePath("/admin/settings");
  return { ok: true, message: "Display name updated." };
}

export async function uploadAvatar(
  formData: FormData,
): Promise<AccountActionResult & { avatarUrl?: string }> {
  const { client, user, profile } = await requireAdmin();
  const entry = formData.get("avatar");
  if (!(entry instanceof File) || entry.size === 0) {
    return { message: "Choose an image to upload." };
  }
  if (!ALLOWED_AVATAR_MIMES.has(entry.type)) {
    return { message: "Choose a JPEG, PNG, or WebP image." };
  }
  if (entry.size > AVATAR_MAX_BYTES) {
    return { message: "Profile picture must be 5 MB or smaller." };
  }

  let processed: Buffer;
  try {
    const source = Buffer.from(await entry.arrayBuffer());
    const image = sharp(source, { limitInputPixels: 40_000_000, failOn: "warning" });
    const metadata = await image.metadata();
    if (!metadata.format || !ALLOWED_SHARP_FORMATS.has(metadata.format)) {
      return { message: "Choose a valid JPEG, PNG, or WebP image." };
    }
    processed = await image
      .rotate()
      .resize(256, 256, { fit: "cover" })
      .webp({ quality: 84 })
      .toBuffer();
  } catch {
    return { message: "The selected file could not be processed as an image." };
  }

  const nextPath = `${user.id}/${randomUUID()}.webp`;
  const { error: uploadError } = await client.storage
    .from(AVATAR_BUCKET)
    .upload(nextPath, processed, { contentType: "image/webp", upsert: false });

  if (uploadError) {
    return { message: "Could not upload your profile picture. Try again." };
  }

  const { error: updateError } = await client
    .from("admin_profiles")
    .update({ avatar_path: nextPath })
    .eq("user_id", user.id);

  if (updateError) {
    await client.storage.from(AVATAR_BUCKET).remove([nextPath]);
    return { message: "Could not save your profile picture. Try again." };
  }

  if (profile.avatar_path && profile.avatar_path !== nextPath) {
    await client.storage.from(AVATAR_BUCKET).remove([profile.avatar_path]);
  }

  revalidatePath("/admin", "layout");
  revalidatePath("/admin/settings");
  return {
    ok: true,
    message: "Profile picture updated.",
    avatarUrl: `/admin/account/avatar?v=${encodeURIComponent(nextPath)}`,
  };
}

export async function removeAvatar(): Promise<AccountActionResult> {
  const { client, user, profile } = await requireAdmin();
  if (!profile.avatar_path) {
    return { ok: true, message: "Profile picture removed." };
  }

  const previousPath = profile.avatar_path;
  const { error } = await client
    .from("admin_profiles")
    .update({ avatar_path: null })
    .eq("user_id", user.id);

  if (error) {
    return { message: "Could not remove your profile picture. Try again." };
  }

  await client.storage.from(AVATAR_BUCKET).remove([previousPath]);
  revalidatePath("/admin", "layout");
  revalidatePath("/admin/settings");
  return { ok: true, message: "Profile picture removed." };
}

export async function updateEmail(
  _previous: AccountActionResult,
  formData: FormData,
): Promise<AccountActionResult & { pendingEmail?: string }> {
  const { client, user } = await requireAdmin();
  const parsed = emailSchema.safeParse({ email: formData.get("email") });
  if (!parsed.success) {
    const fieldErrors = z.flattenError(parsed.error).fieldErrors;
    return { errors: { email: fieldErrors.email?.[0] ?? "Enter a valid email address." } };
  }

  const nextEmail = parsed.data.email;
  if (nextEmail === (user.email ?? "").trim().toLowerCase()) {
    return { errors: { email: "Enter a different email address." } };
  }

  const { error } = await client.auth.updateUser({ email: nextEmail });
  if (error) {
    return { message: error.message || "Could not start the email change. Try again." };
  }

  revalidatePath("/admin/settings");
  return {
    ok: true,
    pendingEmail: nextEmail,
    message: "Confirmation email sent. Check your inbox to complete the change.",
  };
}

export async function updatePassword(
  _previous: AccountActionResult,
  formData: FormData,
): Promise<AccountActionResult> {
  const { client, user } = await requireAdmin();
  const parsed = passwordSchema.safeParse({
    currentPassword: formData.get("currentPassword"),
    newPassword: formData.get("newPassword"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) {
    const fieldErrors = z.flattenError(parsed.error).fieldErrors;
    return {
      errors: {
        currentPassword: fieldErrors.currentPassword?.[0] ?? "",
        newPassword: fieldErrors.newPassword?.[0] ?? "",
        confirmPassword: fieldErrors.confirmPassword?.[0] ?? "",
      },
    };
  }

  if (!user.email) {
    return { message: "Your account email could not be verified." };
  }

  const { error: verifyError } = await client.auth.signInWithPassword({
    email: user.email,
    password: parsed.data.currentPassword,
  });
  if (verifyError) {
    return { errors: { currentPassword: "Current password is incorrect." } };
  }

  const { error: updateError } = await client.auth.updateUser({
    password: parsed.data.newPassword,
  });
  if (updateError) {
    return { message: updateError.message || "Could not update your password. Try again." };
  }

  return { ok: true, message: "Password updated." };
}

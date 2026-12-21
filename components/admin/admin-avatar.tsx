"use client";

import styles from "./admin.module.css";

export function getInitials(displayName: string) {
  const parts = displayName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "A";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function AdminAvatar({
  avatarUrl,
  displayName,
  size = "sm",
}: {
  avatarUrl: string | null;
  displayName: string;
  size?: "sm" | "md" | "lg";
}) {
  const sizeClass =
    size === "lg" ? styles.avatarLg : size === "md" ? styles.avatarMd : styles.avatarSm;

  if (avatarUrl) {
    return (
      <span className={`${styles.avatarCircle} ${sizeClass}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={avatarUrl} alt="" className={styles.avatarImage} />
      </span>
    );
  }

  return (
    <span className={`${styles.avatarCircle} ${sizeClass}`} data-avatar-initials="" aria-hidden="true">
      {getInitials(displayName)}
    </span>
  );
}

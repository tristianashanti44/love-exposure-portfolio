"use client";

import { X } from "lucide-react";
import { DialogClose } from "@/components/ui/dialog";
import styles from "./admin.module.css";

export function CmsCloseButton({ label = "Close dialog", disabled }: {
  label?: string;
  disabled?: boolean;
}) {
  return <DialogClose asChild>
    <button type="button" className={styles.cmsClose} aria-label={label} title={label} disabled={disabled}>
      <X size={20} aria-hidden="true" />
    </button>
  </DialogClose>;
}

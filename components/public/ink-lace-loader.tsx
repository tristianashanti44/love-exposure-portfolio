import styles from "./ink-lace-loader.module.css";

type PublicLoaderVariant = "about" | "contact" | "category";

const VARIANT_CAPTION: Record<PublicLoaderVariant, string> = {
  about: "opening about…",
  contact: "opening contact…",
  category: "turning the page…",
};

export function InkLaceLoader({
  variant = "category",
  label = "Loading…",
}: {
  variant?: PublicLoaderVariant;
  label?: string;
}) {
  return (
    <main className={styles.stage} role="status" aria-busy="true" aria-label={label} data-ink-lace-loader>
      <span className={styles.srOnly}>{label}</span>
      <div className={styles.stack} aria-hidden="true">
        <div className={styles.backing} />
        <div className={styles.lace} />
        <div className={styles.slip}>
          <svg className={styles.nibSvg} viewBox="0 0 120 48">
            <path
              className={styles.nibPath}
              d="M12,30 C22,12 42,10 52,24 C60,35 76,36 86,20 C93,10 104,12 108,26 C100,36 74,39 48,34"
            />
          </svg>
          <p className={styles.caption}>{VARIANT_CAPTION[variant]}</p>
        </div>
      </div>
    </main>
  );
}

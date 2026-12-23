import type { AboutProfile } from "@/lib/portfolio/about";
import { AboutEmailSlip } from "./about-email-slip";
import styles from "./about.module.css";

export function AboutProfileView({ profile, portrait }: { profile: AboutProfile; portrait?: string }) {
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1>About</h1>
        <svg className={styles.titleUnderline} viewBox="0 0 180 14" fill="none" aria-hidden="true">
          <path
            d="M3 9 C42 4, 118 11, 175 5"
            stroke="rgba(251,243,230,0.82)"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      </header>

      <div className={styles.profile} data-portrait={portrait ? "present" : undefined}>
        {portrait && (
          <div className={styles.portraitStack}>
            <div className={styles.portraitBacking} aria-hidden="true" />
            <div className={styles.portraitLace} data-about-lace aria-hidden="true" />
            <div className={styles.portraitPrint}>
              <div className={styles.portraitStitch} aria-hidden="true" />
              {/* eslint-disable-next-line @next/next/no-img-element -- CMS uploads may lack intrinsic dimensions. */}
              <img className={styles.portrait} src={portrait} alt={profile.portraitAlt} width={340} height={340} decoding="async" />
              {profile.name && (
                <span className={styles.portraitCaption} aria-hidden="true">
                  {profile.name.toLowerCase()}
                </span>
              )}
            </div>
          </div>
        )}
        <div className={styles.copy}>
          {profile.name && <h2>{profile.name}</h2>}
          {profile.roles && <p className={styles.roles}>{profile.roles}</p>}
          {profile.education && <p className={styles.education}>{profile.education}</p>}
          {profile.bio && <p className={styles.bio}>{profile.bio}</p>}
          {(profile.email || profile.socials.length > 0) && (
            <div className={styles.actions}>
              {profile.email && <AboutEmailSlip email={profile.email} />}
              {profile.socials.length > 0 && (
                <ul className={styles.socials} aria-label="Social links">
                  {profile.socials.map(({ label, url }, index) => (
                    <li key={index}>
                      <a href={url} target="_blank" rel="noopener noreferrer">{label}</a>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

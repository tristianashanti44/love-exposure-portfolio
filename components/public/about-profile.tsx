import type { AboutProfile } from "@/lib/portfolio/about";
import styles from "./about.module.css";

export function AboutProfileView({ profile, portrait }: { profile: AboutProfile; portrait?: string }) {
  return (
    <div className={styles.page}>
      <h1>About</h1>
      <div className={styles.profile} data-portrait={portrait ? "present" : undefined}>
        {portrait && (
          // eslint-disable-next-line @next/next/no-img-element -- CMS uploads may lack intrinsic dimensions.
          <img className={styles.portrait} src={portrait} alt={profile.portraitAlt} width={340} height={340} />
        )}
        <div className={styles.copy}>
          {profile.name && <h2>{profile.name}</h2>}
          {profile.roles && <p className={styles.roles}>{profile.roles}</p>}
          {profile.education && <p>{profile.education}</p>}
          {profile.bio && <p className={styles.bio}>{profile.bio}</p>}
          {(profile.email || profile.socials.length > 0) && (
            <div className={styles.actions}>
              {profile.email && <a className={styles.email} href={`mailto:${profile.email}`}>{profile.email}</a>}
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

import Link from 'next/link';
import { ArrowUpRight, FolderPlus, Images } from 'lucide-react';
import styles from './admin.module.css';

export type DashboardCounts = { total: number; published: number; draft: number; uploads: number };

export function AdminDashboard({ counts }: { counts: DashboardCounts | null }) {
  const statistics = counts && [
    { label: 'Total categories', value: counts.total },
    { label: 'Published', value: counts.published },
    { label: 'Drafts', value: counts.draft },
    { label: 'Available uploads', value: counts.uploads },
  ];
  return <div className={styles.dashboard}>
    <header className={styles.dashboardHeading}>
      <h1>Dashboard</h1>
      <p>Manage your portfolio content.</p>
    </header>
    <section aria-labelledby="overview-heading">
      <h2 id="overview-heading">Overview</h2>
      {statistics ? <dl className={styles.statistics}>
        {statistics.map(({ label, value }) => <div className={styles.statCard} key={label}><dt>{label}</dt><dd>{value.toLocaleString()}</dd></div>)}
      </dl> : <div className={styles.dashboardError} role="alert">
        <p>Could not load your overview. Please try again.</p>
        <a href="/admin/dashboard">Retry</a>
      </div>}
    </section>
    <section aria-labelledby="quick-actions-heading" className={styles.quickSection}>
      <h2 id="quick-actions-heading">Quick actions</h2>
      <div className={styles.quickActions}>
        <Link href="/admin/categories?create=1"><FolderPlus size={19} aria-hidden="true" /><span>Add Category</span><ArrowUpRight size={17} aria-hidden="true" /></Link>
        <Link href="/admin/media"><Images size={19} aria-hidden="true" /><span>Open Media Library</span><ArrowUpRight size={17} aria-hidden="true" /></Link>
      </div>
    </section>
  </div>;
}

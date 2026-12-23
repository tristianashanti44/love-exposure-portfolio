"use client";
import { CmsCloseButton } from "./close-button";
import { AdminAvatar } from "./admin-avatar";
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Dialog, DialogTrigger, DialogPortal, DialogOverlay, DialogContent, DialogTitle, DialogDescription, DialogClose } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuPortal, DropdownMenuContent, DropdownMenuGroup, DropdownMenuLabel, DropdownMenuItem, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { LayoutDashboard, FolderOpen, Images, Settings, Menu, ExternalLink, UserRound, ChevronDown, LogOut } from 'lucide-react';
import styles from './admin.module.css';

const links = [
  { href: '/admin/dashboard', label: 'Dashboard', Icon: LayoutDashboard },
  { href: '/admin/categories', label: 'Categories', Icon: FolderOpen },
  { href: '/admin/about', label: 'About', Icon: UserRound },
  { href: '/admin/media', label: 'Media Library', Icon: Images },
  { href: '/admin/settings', label: 'Settings', Icon: Settings },
];

export function AdminShell({ displayName, email, avatarUrl, signOut, children }: { displayName: string; email: string; avatarUrl: string | null; signOut: () => Promise<void>; children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState(false);
  const accountTrigger = useRef<HTMLButtonElement>(null);
  const openingLogoutRef = useRef(false);
  useEffect(() => {
    const reset = () => {
      setLogoutOpen(false);
      setSignOutError(false);
      setSigningOut(false);
    };
    window.addEventListener('pageshow', reset);
    return () => window.removeEventListener('pageshow', reset);
  }, []);
  const current = links.find(item => path === item.href || path.startsWith(item.href + '/'));
  const navigation = <nav aria-label="Administration">{links.map(({ href, label, Icon }) => <Link key={href} href={href} className={styles.navLink} aria-current={current?.href === href ? 'page' : undefined} onClick={() => setDrawerOpen(false)}><Icon size={19} aria-hidden="true" />{label}</Link>)}</nav>;
  const requestSignOut = () => {
    openingLogoutRef.current = true;
    setLogoutOpen(true);
    setSignOutError(false);
  };
  const confirmSignOut = () => {
    setSigningOut(true);
    setSignOutError(false);
    void signOut().then(() => {
      setLogoutOpen(false);
      router.replace('/admin/login');
      router.refresh();
    }).catch(() => {
      setSignOutError(true);
      setSigningOut(false);
      toast.error('Could not log out. Try again.');
    });
  };
  return <div className={styles.shell}>
    <aside className={styles.sidebar}>
      <div className={styles.brand}>
        <Image src="/portfolio-assets/Logo.png" alt="" width={38} height={22} className={styles.brandLogo} priority />
        <div>Love Exposure <span>Studio</span></div>
      </div>
      {navigation}
    </aside>
    <div className={styles.content}>
      <header className={styles.header}>
        <Dialog open={drawerOpen} onOpenChange={setDrawerOpen}>
          <DialogTrigger asChild><button type="button" className={styles.mobileMenu} aria-label="Open menu"><Menu size={20} /></button></DialogTrigger>
          <DialogPortal><DialogOverlay className={styles.drawerOverlay} /><DialogContent className={styles.drawer} aria-describedby={undefined}>
            <div className={styles.drawerHead}>
              <div className={styles.drawerBrand}>
                <Image src="/portfolio-assets/Logo.png" alt="" width={34} height={20} className={styles.brandLogo} />
                <DialogTitle>Love Exposure</DialogTitle>
              </div>
              <CmsCloseButton label="Close menu" />
            </div>{navigation}
          </DialogContent></DialogPortal>
        </Dialog>
        <nav aria-label="Breadcrumb" className={styles.breadcrumb}><Link href="/admin/dashboard">Studio</Link><span aria-hidden="true">/</span><span aria-current="page">{current?.label ?? 'Dashboard'}</span></nav>
        <div className={styles.headerActions}><Link href="/" target="_blank" rel="noopener noreferrer" className={styles.viewSite} aria-label="View Website (opens in a new tab)" title="View Website (opens in a new tab)">View Website <ExternalLink size={15} aria-hidden="true" /></Link>
          <DropdownMenu modal={false}><DropdownMenuTrigger asChild><button type="button" ref={accountTrigger} className={styles.accountTrigger} aria-label={`Account: ${displayName}`}><AdminAvatar avatarUrl={avatarUrl} displayName={displayName} size="sm" /><span className={styles.accountName}>{displayName}</span><ChevronDown size={14} className={styles.accountChevron} aria-hidden="true" /></button></DropdownMenuTrigger>
            <DropdownMenuPortal><DropdownMenuContent className={styles.accountPanel} align="end" sideOffset={8} collisionPadding={12} onCloseAutoFocus={event => { if (openingLogoutRef.current) { event.preventDefault(); openingLogoutRef.current = false; } }}>
              <DropdownMenuLabel className={styles.accountLabel}>
                <AdminAvatar avatarUrl={avatarUrl} displayName={displayName} size="md" />
                <div className={styles.accountMeta}><strong>{displayName}</strong><span>{email}</span></div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator className={styles.accountSeparator} />
              <DropdownMenuGroup className={styles.accountGroup}>
                <DropdownMenuItem asChild className={styles.accountItem}><Link href="/admin/settings"><Settings size={15} aria-hidden="true" />Settings</Link></DropdownMenuItem>
                <DropdownMenuItem className={`${styles.accountItem} ${styles.accountItemDanger}`} onSelect={requestSignOut}><LogOut size={15} aria-hidden="true" />Log Out</DropdownMenuItem>
              </DropdownMenuGroup>
            </DropdownMenuContent></DropdownMenuPortal>
          </DropdownMenu>
        </div>
      </header>
      <main className={styles.main}>{children}</main>
    </div>
    <Dialog open={logoutOpen} onOpenChange={open => { if (!signingOut) setLogoutOpen(open); }}>
      <DialogPortal>
        <DialogOverlay className={styles.confirmOverlay} />
        <DialogContent className={styles.confirmDialog} aria-describedby="logout-description" onCloseAutoFocus={event => { event.preventDefault(); accountTrigger.current?.focus(); }}>
          <CmsCloseButton label="Close logout confirmation" disabled={signingOut} />
          <DialogTitle>Log out of Love Exposure?</DialogTitle>
          <DialogDescription id="logout-description">Your current administrator session will end on this device.</DialogDescription>
          {signOutError && <p className={styles.error} role="alert">Could not sign out. Try again.</p>}
          <div className={styles.confirmActions}>
            <DialogClose asChild><button type="button" className={styles.secondaryButton} disabled={signingOut}>Cancel</button></DialogClose>
            <button type="button" className={styles.destructiveButton} disabled={signingOut} onClick={confirmSignOut}>{signingOut ? 'Logging out…' : 'Log Out'}</button>
          </div>
        </DialogContent>
      </DialogPortal>
    </Dialog>
  </div>;
}


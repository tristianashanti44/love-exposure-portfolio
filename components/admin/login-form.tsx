"use client";
import { LoadingIndicator } from "@/components/loading-indicator";
import { useActionState } from 'react';
import { useState } from 'react';
import Image from 'next/image';
import { Eye, EyeOff } from 'lucide-react';
import styles from './admin.module.css';

export type LoginResult = { message?: string; errors?: { email?: string; password?: string } };

export function LoginForm({ action }: { action: (previous: LoginResult, data: FormData) => Promise<LoginResult> }) {
  const [result, formAction, pending] = useActionState(action, {});
  const [showPassword, setShowPassword] = useState(false);
  return <main className={styles.loginPage}>
    {pending && <div className={styles.loginPending} role="status" aria-live="polite">
      <LoadingIndicator />
      <p>Signing you in…</p>
    </div>}
    <div className={styles.loginCard} hidden={pending}>
      <Image className={styles.loginLogo} src="/portfolio-assets/Logo.png" alt="Love Exposure" width={188} height={108} priority />
      <p className={`${styles.eyebrow} text-center`}>Love Exposure</p>
      <h1>Sign in</h1>
      <p>Sign in to manage your portfolio.</p>
      {/* Browser autofill can add fdprocessedid before React hydrates these controls. */}
      <form action={formAction} className={styles.loginForm}>
        <label htmlFor="admin-email">Email</label>
        <input id="admin-email" suppressHydrationWarning name="email" type="email" autoComplete="username" required aria-invalid={!!result.errors?.email} aria-describedby={result.errors?.email ? 'admin-email-error' : undefined} />
        {result.errors?.email && <p id="admin-email-error" className={styles.error}>{result.errors.email}</p>}
        <label htmlFor="admin-password">Password</label>
        <div className={styles.passwordField}>
          <input id="admin-password" suppressHydrationWarning name="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" required aria-invalid={!!result.errors?.password} aria-describedby={result.errors?.password ? 'admin-password-error' : undefined} />
          <button type="button" suppressHydrationWarning className={styles.passwordToggle} aria-label={showPassword ? 'Hide password' : 'Show password'} title={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword} onClick={() => setShowPassword(value => !value)}>
            {showPassword ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
          </button>
        </div>
        {result.errors?.password && <p id="admin-password-error" className={styles.error}>{result.errors.password}</p>}
        {result.message && <p role="alert" className={styles.error}>{result.message}</p>}
        <button type="submit" suppressHydrationWarning disabled={pending}>Sign in</button>
      </form>
    </div>
  </main>;
}

import { InkLaceLoader } from "@/components/public/ink-lace-loader";

type AdminSkeletonVariant =
  | "shell"
  | "login"
  | "dashboard"
  | "categories"
  | "projects"
  | "media"
  | "settings"
  | "about";

type PublicSkeletonVariant = "about" | "contact" | "category";

function Bar({ className = "" }: { className?: string }) {
  return (
    <div
      className={`animate-pulse rounded-md bg-[#e6e6e4] motion-reduce:animate-none ${className}`}
      aria-hidden="true"
    />
  );
}

export function AdminPageSkeleton({
  variant = "dashboard",
  label = "Loading…",
}: {
  variant?: AdminSkeletonVariant;
  label?: string;
}) {
  if (variant === "login") {
    return (
      <main className="grid min-h-screen place-items-center bg-[#f7f7f6] p-6" aria-busy="true" aria-label={label}>
        <span className="sr-only">{label}</span>
        <div className="w-full max-w-[420px] rounded-xl border border-[#e4e4e2] bg-white p-9">
          <Bar className="mx-auto mb-3 h-24 w-44" />
          <Bar className="mx-auto mb-6 h-4 w-28" />
          <Bar className="mb-2 h-8 w-24" />
          <Bar className="mb-7 h-4 w-56" />
          <div className="grid gap-4">
            <Bar className="h-4 w-16" />
            <Bar className="h-11 w-full" />
            <Bar className="h-4 w-20" />
            <Bar className="h-11 w-full" />
            <Bar className="mt-2 h-11 w-full" />
          </div>
        </div>
      </main>
    );
  }

  if (variant === "shell") {
    return (
      <div className="min-h-screen bg-[#f7f7f6]" aria-busy="true" aria-label={label}>
        <span className="sr-only">{label}</span>
        <aside className="fixed inset-y-0 left-0 hidden w-60 border-r border-[#e6e6e4] bg-white p-7 md:block">
          <div className="mb-9 flex items-center gap-3 px-2">
            <Bar className="h-6 w-9 shrink-0" />
            <div className="grid gap-1.5">
              <Bar className="h-4 w-28" />
              <Bar className="h-3 w-14" />
            </div>
          </div>
          <div className="grid gap-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <Bar key={i} className="h-10 w-full" />
            ))}
          </div>
        </aside>
        <div className="md:ml-60">
          <header className="flex h-[72px] items-center justify-between border-b border-[#e6e6e4] bg-white px-8">
            <Bar className="h-4 w-36" />
            <div className="flex items-center gap-3">
              <Bar className="h-8 w-28" />
              <Bar className="h-9 w-36 rounded-full" />
            </div>
          </header>
          <main className="mx-auto max-w-[1440px] p-8">
            <AdminPageSkeleton variant="dashboard" label={label} />
          </main>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-7" aria-busy="true" aria-label={label}>
      <span className="sr-only">{label}</span>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="grid gap-2">
          <Bar className="h-4 w-28" />
          <Bar className="h-8 w-48" />
          <Bar className="h-4 w-72 max-w-full" />
        </div>
        {(variant === "categories" || variant === "projects") && <Bar className="h-10 w-36" />}
      </div>

      {variant === "dashboard" && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="rounded-[9px] border border-[#e6e6e4] bg-white p-5">
                <Bar className="h-4 w-24" />
                <Bar className="mt-4 h-8 w-16" />
              </div>
            ))}
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Bar key={i} className="h-[72px] w-full rounded-[9px]" />
            ))}
          </div>
        </>
      )}

      {(variant === "categories" || variant === "projects" || variant === "media") && (
        <>
          <div className="flex flex-wrap gap-4 rounded-[9px] border border-[#e6e6e4] bg-white p-4">
            <Bar className="h-10 w-64 max-w-full" />
            <Bar className="h-10 w-44" />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="overflow-hidden rounded-[10px] border border-[#e6e6e4] bg-white">
                <Bar className="aspect-[16/10] w-full rounded-none" />
                <div className="grid gap-2.5 p-4">
                  <Bar className="h-5 w-2/3" />
                  <Bar className="h-4 w-1/2" />
                  <Bar className="mt-2 h-9 w-full" />
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {(variant === "settings" || variant === "about") && (
        <div className="grid max-w-[760px] gap-5">
          {Array.from({ length: variant === "settings" ? 3 : 2 }).map((_, i) => (
            <div key={i} className="grid gap-4 rounded-[9px] border border-[#e6e6e4] bg-white p-6">
              <Bar className="h-6 w-36" />
              <Bar className="h-10 w-full max-w-[480px]" />
              <Bar className="h-10 w-full max-w-[480px]" />
              <Bar className="h-10 w-32" />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function PublicPageSkeleton({
  variant = "category",
  label = "Loading…",
}: {
  variant?: PublicSkeletonVariant;
  label?: string;
}) {
  return <InkLaceLoader variant={variant} label={label} />;
}

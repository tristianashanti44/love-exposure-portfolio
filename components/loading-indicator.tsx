import { TwinOrbit } from "@/components/twin-orbit";

export function LoadingIndicator({ children }: { children?: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span className="inline-grid size-6 shrink-0 place-items-center rounded-full bg-white text-[#be1c24]">
        <TwinOrbit className="size-1.5 motion-reduce:[&>span]:!animate-none" aria-hidden="true" role="presentation" />
      </span>
      {children}
    </span>
  );
}

export function LoadingState({ label }: { label: string }) {
  return (
    <div className="grid min-h-[60vh] place-items-center bg-[#f7f7f6] p-6 text-[#252525]" role="status">
      <div className="grid justify-items-center gap-4 text-center">
        <LoadingIndicator />
        <p className="m-0">{label}</p>
      </div>
    </div>
  );
}

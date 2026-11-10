import Image from "next/image";

/**
 * The real dashboard, captured from the running app. It replaces the hand-built
 * mock on the landing page; the interactive mock now lives on /fitur.
 */
export function DashboardShot({ label }: { label: string }) {
  return (
    <div className="relative">
      <div
        aria-hidden
        className="pointer-events-none absolute -inset-6 -z-10 bg-hud-grid [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]"
      />
      <div className="relative overflow-hidden rounded-2xl border bg-card shadow-xl">
        <div className="h-0.5 w-full bg-brand-bright" />
        <div className="flex items-center justify-between border-b px-4 py-2.5">
          <div className="flex items-center gap-2">
            <span className="size-1.5 rounded-full bg-brand-bright" />
            <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
              {label}
            </span>
          </div>
          <div className="flex gap-1" aria-hidden>
            <span className="size-1.5 rounded-full bg-muted-foreground/30" />
            <span className="size-1.5 rounded-full bg-muted-foreground/30" />
            <span className="size-1.5 rounded-full bg-muted-foreground/30" />
          </div>
        </div>

        <Image
          src="/app-preview-light.png"
          alt={label}
          width={1440}
          height={900}
          priority
          sizes="(min-width: 1024px) 620px, 100vw"
          className="block h-auto w-full dark:hidden"
        />
        <Image
          src="/app-preview-dark.png"
          alt={label}
          width={1440}
          height={900}
          sizes="(min-width: 1024px) 620px, 100vw"
          className="hidden h-auto w-full dark:block"
        />

        <span aria-hidden className="pointer-events-none absolute inset-0">
          <span className="absolute left-2 top-2 size-2 border-l border-t border-brand-bright/40" />
          <span className="absolute right-2 top-2 size-2 border-r border-t border-brand-bright/40" />
          <span className="absolute bottom-2 left-2 size-2 border-b border-l border-brand-bright/40" />
          <span className="absolute bottom-2 right-2 size-2 border-b border-r border-brand-bright/40" />
        </span>
      </div>
    </div>
  );
}

// Watermark: © 2026 a1nzzz211 — https://github.com/a1nzzz211
import Image from "next/image";
import { cn } from "@/lib/utils";

export function BrandLogo({
  className,
  priority = false,
}: {
  className?: string;
  priority?: boolean;
}) {
  return (
    <Image
      src="/app-logo.jpg"
      alt="Ainzz's Planner"
      width={128}
      height={128}
      priority={priority}
      className={cn("shrink-0 rounded-lg object-cover", className)}
    />
  );
}

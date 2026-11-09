"use client";

import dynamic from "next/dynamic";

export const AppPreviewLazy = dynamic(
  () =>
    import("@/components/landing/app-preview").then((mod) => mod.AppPreview),
  { ssr: true },
);

"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";
import type { ThemeMode } from "@/lib/types";

export function ThemeProvider({
  children,
  defaultTheme,
  nonce,
}: {
  children: React.ReactNode;
  defaultTheme: ThemeMode;
  nonce?: string;
}) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme={defaultTheme}
      enableSystem
      nonce={nonce}
    >
      {children}
    </NextThemesProvider>
  );
}

import type { CSSProperties } from "react";
import { fontClassFor } from "@/lib/fonts";
import type { Theme } from "@/lib/schema/theme";

export function ThemeProvider({
  theme,
  children,
}: {
  theme: Theme;
  children: React.ReactNode;
}) {
  // Declared on this wrapper rather than :root so the accent resolves per
  // proposal subtree — Tailwind's accent utilities read var(--color-accent).
  const style = { "--color-accent": theme.accentColor } as CSSProperties;

  return (
    <div style={style} className={`${fontClassFor(theme.fontFamily)} bg-surface text-ink`}>
      {children}
    </div>
  );
}

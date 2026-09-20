import type { CSSProperties } from "react";
import type { Theme } from "@/lib/schema/theme";

export function ThemeProvider({
  theme,
  children,
}: {
  theme: Theme;
  children: React.ReactNode;
}) {
  // Declared on this wrapper rather than :root so the accent resolves per
  // proposal subtree. The typeface is fixed by the design, not by the theme.
  const style = { "--color-accent": theme.accentColor } as CSSProperties;

  return (
    <div style={style} className="bg-paper text-ink">
      {children}
    </div>
  );
}

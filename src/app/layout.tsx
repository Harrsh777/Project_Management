import type { Metadata } from "next";
import "@fontsource-variable/inter";
import { Providers } from "@/components/Providers";
import "./globals.css";

export const metadata: Metadata = { title: "EaseHawk Tasks" };

// Applies the saved (or system) theme before first paint to avoid a light-mode flash.
const THEME_SCRIPT = `try{var t=localStorage.getItem("theme")||(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} /></head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}

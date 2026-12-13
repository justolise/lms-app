import type { Metadata } from "next";
import { Lora, Manrope } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";
import { Providers } from "./providers";

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-manrope",
  display: "swap",
});

const lora = Lora({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-lora",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "ComPlace — Knowledge. Community. Opportunity.",
    template: "%s | ComPlace",
  },
  description:
    "ComPlace is a shared digital home for schools, educational institutions, and community libraries in Kenya and East Africa.",
  icons: {
    icon: [{ url: "/brand/complace-mark.svg", type: "image/svg+xml" }],
    shortcut: ["/brand/complace-mark.svg"],
  },
};

// Inline script to prevent theme flash (FOUC)
const themeScript = `
(function() {
  try {
    var stored = localStorage.getItem('lms-theme-preference');
    var isDark = stored === 'dark' || ((!stored || stored === 'system') && window.matchMedia('(prefers-color-scheme: dark)').matches);
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  } catch (e) {}
})();
`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${manrope.variable} ${lora.variable} h-full antialiased`}
    >
      <head>
        <script>{themeScript}</script>
      </head>
      <body className="min-h-full flex flex-col bg-background text-foreground font-sans">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}

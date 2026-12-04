import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Script from "next/script";
import { ThemeProvider } from "next-themes";

import { AppFrame } from "@/components/layout/app-frame";
import { Toaster } from "@/components/ui/sonner";
import { DEFAULT_THEME, THEME_IDS, paletteBootstrapScript } from "@/modules/appearance/appearance";
import { TooltipProvider } from "@/components/ui/tooltip";

import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  applicationName: "Gestão de Projetos — IGEPPS",
  title: "Gestão de Projetos",
  description: "Escritório de projetos do IGEPPS",
  // PWA / instalação (Chrome e Edge no Windows). Manifest em app/manifest.ts (rota /manifest.webmanifest).
  appleWebApp: {
    capable: true,
    title: "Gestão de Projetos",
    statusBarStyle: "default",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  other: {
    "mobile-web-app-capable": "yes",
  },
};

export const viewport = {
  themeColor: "#13294f",
  colorScheme: "light dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pt-BR"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} min-h-svh antialiased`}
    >
      {/* min-h-svh: login e páginas públicas. Com shell autenticado, globals.css força height:100%. */}
      <body className="min-h-svh">
        <Script id="palette-bootstrap" strategy="beforeInteractive">
          {paletteBootstrapScript()}
        </Script>
        <ThemeProvider attribute="class" themes={[...THEME_IDS]} defaultTheme={DEFAULT_THEME} enableSystem={false}>
          <TooltipProvider>
            <AppFrame>{children}</AppFrame>
          </TooltipProvider>
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}

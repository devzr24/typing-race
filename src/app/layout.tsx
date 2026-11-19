import type { Metadata } from "next";
import { Barlow, Barlow_Condensed, JetBrains_Mono } from "next/font/google";
import { FeedbackProvider } from "@/components/gadgets";
import { SiteHeader } from "@/components/site-header";
import { I18nProvider } from "@/i18n/client";
import { getFeedbackPreferences, getLocale, getMessages, getTheme } from "@/i18n/server";
import "./globals.css";

// Polices de la direction artistique ; leur usage est défini dans globals.css.
const display = Barlow_Condensed({ weight: ["600", "800"], subsets: ["latin", "latin-ext"], variable: "--font-barlow-condensed" });
const logo = Barlow_Condensed({ weight: "800", style: "italic", subsets: ["latin", "latin-ext"], variable: "--font-barlow-condensed-italic" });
const barlow = Barlow({ weight: ["400", "500", "600"], subsets: ["latin", "latin-ext"], variable: "--font-barlow" });
const jetbrainsMono = JetBrains_Mono({ subsets: ["latin", "latin-ext"], variable: "--font-jetbrains-mono", preload: false });
const fontVariables = [display, logo, barlow, jetbrainsMono].map((f) => f.variable).join(" ");

export async function generateMetadata(): Promise<Metadata> {
  const m = await getMessages();
  return { title: m.app.name, description: m.app.tagline };
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const [locale, theme, m, feedback] = await Promise.all([
    getLocale(),
    getTheme(),
    getMessages(),
    getFeedbackPreferences(),
  ]);
  return (
    // Classes de thème et d'effets rendues côté serveur depuis les cookies : pas de flash.
    <html
      lang={locale}
      className={`${fontVariables} h-full antialiased ${theme ?? ""} ${feedback.effects ? "" : "fx-off"}`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col">
        <I18nProvider locale={locale}>
          <FeedbackProvider initialSound={feedback.sound} initialEffects={feedback.effects}>
            <a href="#contenu" className="skip-link">{m.app.skipToContent}</a>
            <SiteHeader theme={theme} />
            <div className="flex-1">{children}</div>
            <footer className="border-t border-line px-4 py-3 text-center text-sm text-mist">
              {m.app.footer}
            </footer>
          </FeedbackProvider>
        </I18nProvider>
      </body>
    </html>
  );
}

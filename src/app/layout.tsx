import type { Metadata } from "next";
import { Toaster } from "sonner";
import { ThemeProvider } from "@/components/theme-provider";
import { LocaleProvider } from "@/components/locale-provider";
import { translate } from "@/lib/i18n";
import { resolveRequestLocale } from "@/lib/i18n.server";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await resolveRequestLocale();

  return {
    title: {
      default: "SubDeck",
      template: "%s · SubDeck"
    },
    description: translate(locale, "app.description"),
    applicationName: "SubDeck"
  };
}

export default async function RootLayout({
  children
}: Readonly<{ children: React.ReactNode }>) {
  const locale = await resolveRequestLocale();

  return (
    <html lang={locale} suppressHydrationWarning>
      <body>
        <LocaleProvider locale={locale}>
          <ThemeProvider>
            {children}
            <Toaster richColors closeButton />
          </ThemeProvider>
        </LocaleProvider>
      </body>
    </html>
  );
}

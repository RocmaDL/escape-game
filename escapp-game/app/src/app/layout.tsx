import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { SwRegister } from "@/client/SwRegister";

// Inter 4 (graisses 100 à 900, sous-ensemble latin, licence OFL : fonts/OFL.txt). Elle passe
// après -apple-system et BlinkMacSystemFont dans --font (globals.css) : les appareils Apple
// gardent San Francisco, Android et les ordinateurs affichent Inter plutôt que Roboto.
const inter = localFont({
  src: "./fonts/InterVariable-latin.woff2",
  weight: "100 900",
  style: "normal",
  display: "swap",
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "L’Afterwork",
  description: "Une enquête comique à jouer à 1 à 4, chacun sur son téléphone. Vous êtes en garde à vue. Prouvez votre innocence.",
  applicationName: "L’Afterwork",
  appleWebApp: { capable: true, title: "L’Afterwork", statusBarStyle: "black-translucent" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  themeColor: "#000000",
  colorScheme: "dark",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={inter.variable}>
      <body>
        {children}
        <SwRegister />
      </body>
    </html>
  );
}

import type { Metadata, Viewport } from "next";
import "./globals.css";
import { SwRegister } from "@/client/SwRegister";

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
    <html lang="fr">
      <body>
        {children}
        <SwRegister />
      </body>
    </html>
  );
}

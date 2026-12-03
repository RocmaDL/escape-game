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
    <html lang="fr" className={inter.variable} suppressHydrationWarning>
      <body>
        {/* Avant le premier rendu : « in-browser » sur un vrai téléphone (iOS y affiche
            déjà sa propre barre d’état, au-dessus de celle du jeu), « vue-safari » pour l’aperçu sur ordinateur. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var d=document.documentElement,m=window.matchMedia;if(m("(pointer: coarse)").matches&&m("(max-width: 559px)").matches)d.classList.add("in-browser");if(/[?&]vue=safari\b/.test(location.search))d.classList.add("in-browser","vue-safari")}catch(e){}})()`,
          }}
        />
        {children}
        {/* Téléphone couché : le jPhone, comme un iPhone, reste en portrait (voir globals.css). */}
        <div className="rotate-hint" aria-live="polite">
          <svg width="56" height="56" viewBox="0 0 56 56" aria-hidden><rect x="17" y="6" width="22" height="44" rx="5" fill="none" stroke="currentColor" strokeWidth="3" /><path d="M8 34a20 20 0 0 0 14 15M48 22A20 20 0 0 0 34 7" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" /></svg>
          <p>Redresse ton téléphone</p>
        </div>
        <SwRegister />
      </body>
    </html>
  );
}

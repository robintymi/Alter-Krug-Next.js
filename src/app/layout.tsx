import type { Metadata } from "next";
import { Cormorant_Garamond, Manrope, Tangerine } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import { getSiteContent } from "@/lib/content";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { CookieConsent } from "@/components/CookieConsent";
import { GoogleTagManager } from "@/components/GoogleTagManager";

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-sans",
});

const cormorant = Cormorant_Garamond({
  weight: ["400", "500", "600", "700"],
  subsets: ["latin"],
  variable: "--font-serif",
});

const tangerine = Tangerine({
  weight: ["400", "700"],
  subsets: ["latin"],
  variable: "--font-tangerine",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://alter-krug-kallinchen.de"),
  title: "Alter Krug Kallinchen",
  description: "Hotel & Restaurant am Motzener See",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const content = await getSiteContent();

  return (
    <html lang="de" className="scroll-smooth">
      <head>
        {/* Consent Mode + GTM bootstrap before hydration: a stored
            statistics consent must reach GTM on every page load,
            not only in the moment the banner is accepted. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){window.dataLayer=window.dataLayer||[];window.gtag=window.gtag||function(){window.dataLayer.push(arguments)};gtag('consent','default',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',wait_for_update:500});window.__consentDefaultSet=true;try{var c=JSON.parse(localStorage.getItem('cookie_consent')||'null');if(c&&c.statistics===true){gtag('consent','update',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});window.dataLayer.push({'gtm.start':Date.now(),event:'gtm.js'});window.__gtmLoaded=true;var s=document.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtm.js?id=GTM-KVTRXLW5';document.head.appendChild(s);}}catch(e){}})();`,
          }}
        />
      </head>
      <body
        className={cn(
          "min-h-screen antialiased",
          manrope.variable,
          cormorant.variable,
          tangerine.variable
        )}
      >
        {content && <Header content={content.header} />}
        <div className="relative z-0 min-h-screen">{children}</div>
        {content && <Footer content={content.footer} />}
        <GoogleTagManager />
        <CookieConsent />
      </body>
    </html>
  );
}

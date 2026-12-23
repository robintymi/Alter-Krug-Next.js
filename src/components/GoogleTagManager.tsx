"use client";

import { useEffect } from "react";
import { hasStatisticsConsent } from "@/components/CookieConsent";

const GTM_ID = "GTM-KVTRXLW5";

type DataLayerWindow = Window & {
  dataLayer?: Record<string, unknown>[];
  gtag?: (...args: unknown[]) => void;
  __consentDefaultSet?: boolean;
  __gtmLoaded?: boolean;
};

function pushEvent(event: string, linkUrl: string, linkText: string) {
  const w = window as DataLayerWindow;
  w.dataLayer = w.dataLayer || [];
  w.dataLayer.push({ event, link_url: linkUrl, link_text: linkText });
}

export function GoogleTagManager() {
  useEffect(() => {
    const w = window as DataLayerWindow;
    w.dataLayer = w.dataLayer || [];
    w.gtag =
      w.gtag ||
      function gtag() {
        // GTM Consent Mode only recognises the arguments object,
        // not a plain array.
        // eslint-disable-next-line prefer-rest-params
        w.dataLayer?.push(arguments as unknown as Record<string, unknown>);
      };

    // Consent Mode v2 default is set by the inline script in layout.tsx
    // before hydration; only set it here as a fallback.
    if (!w.__consentDefaultSet) {
      w.gtag("consent", "default", {
        analytics_storage: "denied",
        ad_storage: "denied",
        ad_user_data: "denied",
        ad_personalization: "denied",
        wait_for_update: 500,
      });
      w.__consentDefaultSet = true;
    }

    function loadGtm() {
      if (w.__gtmLoaded) return;
      w.__gtmLoaded = true;
      w.gtag?.("consent", "update", {
        analytics_storage: "granted",
        ad_storage: "denied",
        ad_user_data: "denied",
        ad_personalization: "denied",
      });
      // Official GTM bootstrap: without this push the All Pages
      // trigger (gtm.js) never fires and no GA4 tag starts.
      w.dataLayer?.push({ "gtm.start": Date.now(), event: "gtm.js" });
      const script = document.createElement("script");
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`;
      document.head.appendChild(script);
    }

    if (hasStatisticsConsent()) loadGtm();

    function onConsentChange(event: Event) {
      const detail = (event as CustomEvent).detail as
        | { statistics?: boolean }
        | undefined;
      if (detail?.statistics === true) {
        loadGtm();
      } else if (detail?.statistics === false && w.__gtmLoaded) {
        // Revocation: stop analytics storage immediately.
        w.gtag?.("consent", "update", {
          analytics_storage: "denied",
          ad_storage: "denied",
          ad_user_data: "denied",
          ad_personalization: "denied",
        });
      }
    }
    window.addEventListener("cookie-consent-change", onConsentChange);

    function onClick(event: MouseEvent) {
      const target = event.target as HTMLElement | null;
      const anchor = target?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!anchor) return;
      const href = anchor.getAttribute("href") || "";
      let name: string | null = null;
      if (href.startsWith("tel:")) name = "click_to_call";
      else if (href.startsWith("mailto:")) name = "click_email";
      else if (/cultbooking/i.test(href)) name = "booking_click";
      else if (/yovite/i.test(href)) name = "voucher_click";
      else if (/google\.[^/]*\/maps|maps\.google|goo\.gl\/maps/i.test(href))
        name = "route_click";
      else if (/speisekarte|getraenke/.test(href)) name = "menu_view";
      else if (/\/events\//.test(href)) name = "event_click";
      if (name) {
        pushEvent(name, href, (anchor.textContent || "").trim().slice(0, 80));
      }
    }
    document.addEventListener("click", onClick, true);

    return () => {
      window.removeEventListener("cookie-consent-change", onConsentChange);
      document.removeEventListener("click", onClick, true);
    };
  }, []);

  return null;
}

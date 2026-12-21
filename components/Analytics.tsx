import Script from "next/script";
import { Suspense } from "react";
import PixelTracker from "./PixelTracker";

const GTM_ID = process.env.NEXT_PUBLIC_GTM_ID ?? "GTM-MJ756M56";
// Every event goes to all of these. Override with a comma-separated NEXT_PUBLIC_META_PIXEL_ID ("" turns the pixel off).
const PIXEL_IDS = (process.env.NEXT_PUBLIC_META_PIXEL_ID ?? "815554136708950,4692433594412694")
  .split(",")
  .map((id) => id.trim())
  .filter(Boolean);

// Google Tag Manager + Meta (Facebook) Pixel. Production only, so local/dev traffic doesn't pollute the analytics.
export default function Analytics() {
  if (process.env.NODE_ENV !== "production") return null;
  return (
    <>
      {PIXEL_IDS.length > 0 && (
        <>
          <Script id="meta-pixel" strategy="afterInteractive">{`
            !function(f,b,e,v,n,t,s)
            {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
            n.callMethod.apply(n,arguments):n.queue.push(arguments)};
            if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
            n.queue=[];t=b.createElement(e);t.async=!0;
            t.src=v;s=b.getElementsByTagName(e)[0];
            s.parentNode.insertBefore(t,s)}(window, document,'script',
            'https://connect.facebook.net/en_US/fbevents.js');
            fbq.disablePushState = true; // PixelTracker reports route changes, so don't count them twice
            ${PIXEL_IDS.map((id) => `fbq('init', '${id}');`).join(" ")}
            fbq('track', 'PageView');
          `}</Script>
          {/* useSearchParams needs a Suspense boundary */}
          <Suspense fallback={null}>
            <PixelTracker />
          </Suspense>
        </>
      )}
      {GTM_ID && (
        <>
      <Script id="gtm" strategy="afterInteractive">{`
        window.dataLayer = window.dataLayer || [];
        function gtag(){dataLayer.push(arguments);}
        gtag('js', new Date());
        (function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});
        var f=d.getElementsByTagName(s)[0],j=d.createElement(s);j.async=true;
        j.src='https://www.googletagmanager.com/gtm.js?id='+i;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${GTM_ID}');
      `}</Script>
        </>
      )}
    </>
  );
}

// <noscript> fallbacks for GTM and the pixel; render as the first child of <body>.
export function AnalyticsNoScript() {
  if (process.env.NODE_ENV !== "production") return null;
  return (
    <>
      {GTM_ID && (
        <noscript>
          <iframe src={`https://www.googletagmanager.com/ns.html?id=${GTM_ID}`} height="0" width="0" style={{ display: "none", visibility: "hidden" }} />
        </noscript>
      )}
      {PIXEL_IDS.map((id) => (
        <noscript key={id}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img height="1" width="1" style={{ display: "none" }} alt="" src={`https://www.facebook.com/tr?id=${id}&ev=PageView&noscript=1`} />
        </noscript>
      ))}
    </>
  );
}

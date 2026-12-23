import React, { useEffect, useRef } from "react";

const publisher = import.meta.env.VITE_ADSENSE_CLIENT;
const slot = import.meta.env.VITE_ADSENSE_HOME_SLOT;
const enabled = import.meta.env.PROD && /^ca-pub-\d{16}$/.test(publisher) && /^\d+$/.test(slot);

export default function HomeDisplayAd() {
  const requested = useRef(false);
  useEffect(() => {
    if (!enabled || requested.current) return;
    const src = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=" + publisher;
    if (!document.querySelector(`script[src="${src}"]`)) {
      const script = document.createElement("script");
      script.async = true;
      script.crossOrigin = "anonymous";
      script.src = src;
      document.head.appendChild(script);
    }
    requested.current = true;
    (window.adsbygoogle = window.adsbygoogle || []).push({});
  }, []);

  if (!enabled && !import.meta.env.DEV) return null;
  return (
    <aside className="home-display-ad" aria-label="Advertisements">
      <span>Advertisements</span>
      {enabled
        ? <ins className="adsbygoogle" style={{ display: "block", width: 200, height: 200 }}
            data-ad-client={publisher} data-ad-slot={slot} />
        : <div className="display-ad-preview">200 × 200</div>}
    </aside>
  );
}

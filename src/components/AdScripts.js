"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import Script from "next/script";

export default function AdScripts() {
  const pathname = usePathname();

  useEffect(() => {
    // Disable right-click menu globally (except on admin dashboard)
    const handleContextMenu = (e) => e.preventDefault();

    // Disable keyboard shortcuts for inspecting (F12, Inspect, View Source)
    const handleKeyDown = (e) => {
      // F12 key
      if (e.keyCode === 123) {
        e.preventDefault();
        return false;
      }
      // Ctrl+Shift+I
      if (e.ctrlKey && e.shiftKey && e.keyCode === 73) {
        e.preventDefault();
        return false;
      }
      // Ctrl+Shift+J
      if (e.ctrlKey && e.shiftKey && e.keyCode === 74) {
        e.preventDefault();
        return false;
      }
      // Ctrl+Shift+C
      if (e.ctrlKey && e.shiftKey && e.keyCode === 67) {
        e.preventDefault();
        return false;
      }
      // Ctrl+U (View Source)
      if (e.ctrlKey && e.keyCode === 85) {
        e.preventDefault();
        return false;
      }
    };

    document.addEventListener("contextmenu", handleContextMenu);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("contextmenu", handleContextMenu);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  // Active cleanup hook to wipe any background-injected push/banner ads when returning to the home screen
  useEffect(() => {
    if (pathname === "/") {
      const cleanAds = () => {
        const elements = Array.from(document.body.children)
          .concat(Array.from(document.documentElement.children));

        elements.forEach(el => {
          if (!el) return;
          const tagName = el.tagName;
          
          // Protect main layout containers (MAIN, HEADER, NAV) from being deleted
          if (
            tagName === 'BODY' || 
            tagName === 'HEAD' || 
            tagName === 'HTML' || 
            tagName === 'MAIN' || 
            tagName === 'HEADER' || 
            tagName === 'NAV' || 
            el.id === '__next'
          ) {
            return;
          }

          try {
            const id = el.id || '';
            const className = typeof el.className === 'string' ? el.className : '';
            
            // Check computed styles for dynamic fixed/absolute position ads with high z-index
            const computedStyle = window.getComputedStyle(el);
            const position = computedStyle.position;
            const zIndexStr = computedStyle.zIndex;
            const zIndex = zIndexStr ? parseInt(zIndexStr, 10) : 0;

            // Strict check for ad network signatures (avoiding checking innerHTML of containers)
            const isAdText = 
              id.startsWith('asg-') ||
              className.includes('native-ad') ||
              id.includes('adsterra') ||
              className.includes('adsterra') ||
              id.includes('monetag') ||
              className.includes('monetag') ||
              (el.tagName === 'SCRIPT' && (
                el.src.includes('effectivecpmnetwork') || 
                el.src.includes('nap5k') || 
                el.src.includes('highperformanceformat') ||
                el.src.includes('5gvci') ||
                el.src.includes('omg10') ||
                el.src.includes('pl297478')
              )) ||
              (el.tagName === 'IFRAME' && (
                el.src.includes('effectivecpmnetwork') || 
                el.src.includes('nap5k') || 
                el.src.includes('highperformanceformat') ||
                el.src.includes('5gvci') ||
                el.src.includes('omg10') ||
                el.src.includes('pl297478')
              )) ||
              (el.tagName === 'DIV' && (position === 'fixed' || position === 'absolute') && (zIndexStr === '9999999' || zIndexStr === '2147483647' || zIndex === 9999999 || zIndex === 2147483647));

            if (isAdText) {
              // Preserving NextJS developer overlays/error boundaries in local dev environment
              if (
                id === 'webpack-hot-middleware-clientOverlay' || 
                className.includes('nextjs-toast-errors-parent') || 
                id === '__next-route-announcer__'
              ) {
                return;
              }
              el.remove();
            }
          } catch (err) {
            // Ignore security/access errors for cross-origin or special elements
          }
        });
      };

      cleanAds();
      const interval = setInterval(cleanAds, 500);
      return () => clearInterval(interval);
    }
  }, [pathname]);

  // Disable ads completely on all admin panel pages
  if (pathname && pathname.startsWith("/admin")) {
    return null;
  }

  // Disable push, popunder, and floating redirect ads on the homepage to avoid user annoyance
  if (pathname === "/") {
    return null;
  }

  return (
    <>
      {/* --- Monetag Ads --- */}
      {/* Monetag Push Notifications Script */}
      <Script
        src="https://5gvci.com/act/files/tag.min.js?z=11149629"
        data-cfasync="false"
        strategy="afterInteractive"
      />
      {/* Monetag In-Page Push Banner Script */}
      <Script id="monetag-in-page-push" strategy="afterInteractive">
        {`
          (function(s){
            s.dataset.zone='11149631';
            s.src='https://nap5k.com/tag.min.js';
          })([document.documentElement, document.body].filter(Boolean).pop().appendChild(document.createElement('script')));
        `}
      </Script>

      {/* --- Adsterra Ads --- */}
      {/* Adsterra Popunder Script */}
      <Script
        src="https://pl29747853.effectivecpmnetwork.com/39/6b/ce/396bce9f118c58863355ba3d56c05e3f.js"
        strategy="afterInteractive"
      />
      {/* Adsterra Social Bar Script */}
      <Script
        src="https://pl29747856.effectivecpmnetwork.com/ef/1f/36/ef1f365fa0eb7b7de43e319d2bcae130.js"
        strategy="afterInteractive"
      />
    </>
  );
}


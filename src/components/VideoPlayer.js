"use client";

import React, { useEffect, useRef, useState } from 'react';

export default function VideoPlayer({ src, title, isFlv }) {
  const videoRef = useRef(null);
  const flvPlayerRef = useRef(null);
  const hlsPlayerRef = useRef(null);
  const [isSecurityPaused, setIsSecurityPaused] = useState(false);

  useEffect(() => {
    let interval;
    const checkDevTools = () => {
      const threshold = 160;
      // 1. Check docked devtools by checking screen inner/outer bounds
      const isDocked = (window.outerWidth - window.innerWidth > threshold) || 
                       (window.outerHeight - window.innerHeight > threshold);
      
      // 2. Check using debugger timing (floating devtools or open console)
      const start = performance.now();
      debugger;
      const end = performance.now();
      const isDebuggerActive = (end - start > 100);

      if (isDocked || isDebuggerActive) {
        setIsSecurityPaused(true);
        if (videoRef.current && !videoRef.current.paused) {
          videoRef.current.pause();
        }
      } else {
        setIsSecurityPaused(false);
      }
    };

    interval = setInterval(checkDevTools, 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const videoElement = videoRef.current;
    if (!videoElement) return;

    // Clean up previous instances when src changes
    if (flvPlayerRef.current) {
      flvPlayerRef.current.unload();
      flvPlayerRef.current.detachMediaElement();
      flvPlayerRef.current.destroy();
      flvPlayerRef.current = null;
    }
    if (hlsPlayerRef.current) {
      hlsPlayerRef.current.destroy();
      hlsPlayerRef.current = null;
    }

    if (isFlv) {
      // Initialize flv.js for FLV streams
      if (typeof window !== 'undefined') {
        import('flv.js').then((flvjsModule) => {
          const flvjs = flvjsModule.default;
          if (flvjs.isSupported()) {
            const flvPlayer = flvjs.createPlayer({
              type: 'flv',
              url: src,
              isLive: true,
              hasAudio: true,
              hasVideo: true,
            });
            flvPlayer.attachMediaElement(videoElement);
            flvPlayer.load();
            
            const playPromise = flvPlayer.play();
            if (playPromise !== undefined) {
              playPromise.catch(e => {
                videoElement.muted = true;
                flvPlayer.play().catch(err => console.error("FLV muted play failed:", err));
              });
            }
            flvPlayerRef.current = flvPlayer;
          }
        });
      }
    } else if (src.includes('.m3u8')) {
      // Initialize Hls.js for M3U8 streams
      if (typeof window !== 'undefined') {
        import('hls.js').then((hlsModule) => {
          const Hls = hlsModule.default;
          if (Hls.isSupported()) {
            const hls = new Hls({
              enableWorker: true,
              lowLatencyMode: true,
            });
            hls.loadSource(src);
            hls.attachMedia(videoElement);
            hls.on(Hls.Events.MANIFEST_PARSED, function () {
              const playPromise = videoElement.play();
              if (playPromise !== undefined) {
                playPromise.catch(() => {
                  videoElement.muted = true;
                  videoElement.play();
                });
              }
            });
            hls.on(Hls.Events.ERROR, function (event, data) {
              if (data.fatal) {
                switch (data.type) {
                  case Hls.ErrorTypes.NETWORK_ERROR:
                    console.error("HLS Network Error:", data);
                    hls.startLoad();
                    break;
                  case Hls.ErrorTypes.MEDIA_ERROR:
                    console.error("HLS Media Error:", data);
                    hls.recoverMediaError();
                    break;
                  default:
                    console.error("HLS Fatal Error:", data);
                    hls.destroy();
                    break;
                }
              }
            });
            hlsPlayerRef.current = hls;
          } else if (videoElement.canPlayType('application/vnd.apple.mpegurl')) {
            // Safari fallback
            videoElement.src = src;
            videoElement.addEventListener('loadedmetadata', () => {
              videoElement.play().catch(() => {
                videoElement.muted = true;
                videoElement.play();
              });
            });
          }
        });
      }
    } else {
      // MP4 or generic
      videoElement.src = src;
      videoElement.play().catch(() => {
        videoElement.muted = true;
        videoElement.play();
      });
    }

  }, [src, isFlv]);

  // Dispose players on unmount
  useEffect(() => {
    return () => {
      if (flvPlayerRef.current) {
        flvPlayerRef.current.unload();
        flvPlayerRef.current.detachMediaElement();
        flvPlayerRef.current.destroy();
      }
      if (hlsPlayerRef.current) {
        hlsPlayerRef.current.destroy();
      }
    };
  }, []);

  return (
    <div className="w-full relative rounded-2xl overflow-hidden border border-white/10 shadow-2xl bg-black aspect-video group">
      {/* Security Overlay (DevTools active) */}
      {isSecurityPaused && (
        <div className="absolute inset-0 bg-black/95 flex flex-col items-center justify-center z-50 p-6 text-center">
          <div className="p-3.5 bg-red-500/10 rounded-full border border-red-500/20 text-red-500 mb-4 animate-pulse">
            <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <h3 className="text-white text-lg font-bold mb-2">Developer Tools Detected</h3>
          <p className="text-gray-400 text-sm max-w-sm leading-relaxed">
            Please close the browser developer tools / inspect element to resume watching the live stream.
          </p>
        </div>
      )}

      {/* Title overlay */}
      {title && (
        <div className="absolute top-0 left-0 right-0 p-5 bg-gradient-to-b from-black/90 via-black/40 to-transparent z-10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none">
          <h2 className="text-white text-lg font-semibold tracking-wide drop-shadow">
            {title}
          </h2>
          <div className="flex items-center gap-1.5 mt-1.5">
            <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
            <span className="text-red-500 font-bold text-xs uppercase tracking-wider">Live Stream</span>
          </div>
        </div>
      )}

      {/* Custom Channel Logo Overlay (Top Right) */}
      <div className="absolute top-4 right-4 z-20 pointer-events-none opacity-90 select-none">
        <div className="bg-black/60 backdrop-blur-sm border border-white/10 p-2 rounded-xl flex items-center justify-center min-w-[120px] h-[40px] shadow-lg">
          <span className="text-white font-black tracking-widest text-sm uppercase">LIVESPORTS</span>
        </div>
      </div>

      {/* Video element container */}
      <div className="w-full h-full relative z-0">
        <video
          ref={videoRef}
          controls
          autoPlay
          className="w-full h-full object-contain"
          playsInline
        />
      </div>
    </div>
  );
}

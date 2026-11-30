import React, { useEffect, useRef } from 'react';

interface ViewportVideoProps {
  src: string;
  poster?: string;
  muted?: boolean;
  loop?: boolean;
  active?: boolean;
  className?: string;
  onVideoError?: () => void;
}

/**
 * Mobile-safe HTML5 video player with IntersectionObserver viewport gating
 * and prefers-reduced-motion compliance for smooth performance on Chiloé 4G.
 */
export const ViewportVideo: React.FC<ViewportVideoProps> = ({
  src,
  poster,
  muted = true,
  loop = true,
  active = true,
  className = 'w-full h-full object-cover object-top',
  onVideoError,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const inViewRef = useRef<boolean>(true);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const syncPlayback = () => {
      if (!video) return;
      if (prefersReducedMotion || !active || !inViewRef.current) {
        video.pause();
      } else {
        const playPromise = video.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => {
            // Autoplay fallback handled silently by poster image
          });
        }
      }
    };

    if (typeof IntersectionObserver === 'undefined') {
      inViewRef.current = true;
      syncPlayback();
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        inViewRef.current = Boolean(entry?.isIntersecting);
        syncPlayback();
      },
      { threshold: 0.15 }
    );

    observer.observe(video);
    syncPlayback();

    return () => {
      observer.disconnect();
      video.pause();
    };
  }, [src, active]);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.muted = muted;
    }
  }, [muted]);

  return (
    <video
      ref={videoRef}
      src={src}
      poster={poster}
      autoPlay
      muted={muted}
      loop={loop}
      playsInline
      preload="metadata"
      onError={onVideoError}
      className={className}
    />
  );
};

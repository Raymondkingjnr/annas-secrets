"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { HeroBanner } from "@/lib/api";
import { cn } from "@/lib/utils";
import { containerClass } from "./section-header";

// Every hero CTA goes to the products page.
const CTA_HREF = "/products";
const CTA_LABEL = "Shop now";
const AUTOPLAY_MS = 5000;

type Slide = {
  key: string;
  image: string;
  alt: string;
  title: string;
  text: string;
  cta: string;
  // Lorem Picsum placeholders skip the optimizer; Sanity CDN images use it.
  unoptimized: boolean;
  objectPosition: string;
};

// Shown until the owner adds a banner in Admin Studio → Banners.
// Seeded Lorem Picsum photos, so server and client renders match.
const picsum = (seed: string) => `https://picsum.photos/seed/${seed}/1600/600`;

const DEFAULT_SLIDES: Slide[] = [
  {
    key: "default-glow",
    image: picsum("annas-glow"),
    alt: "",
    title: "Love Your Skin, Every Day",
    text: "Clean, science-backed skincare for skin that looks healthy at every age.",
    cta: "Shop skincare",
    unoptimized: true,
    objectPosition: "center",
  },
  {
    key: "default-curves",
    image: picsum("annas-curves"),
    alt: "",
    title: "Embrace Your Curves. Own Your Confidence.",
    text: "Your beauty, your body, your journey. Discover a collection inspired by you.",
    cta: "Explore body care",
    unoptimized: true,
    objectPosition: "center",
  },
  {
    key: "default-secret",
    image: picsum("annas-secret"),
    alt: "",
    title: "Your Glow. Your Secret.",
    text: "Carefully selected beauty essentials for a radiant, irresistible glow.",
    cta: "Discover your glow",
    unoptimized: true,
    objectPosition: "center",
  },
];

// Keep the hotspot chosen in Sanity in view at every aspect ratio.
const toObjectPosition = (hotspot: HeroBanner["hotspot"]) => {
  const x = hotspot?.x;
  const y = hotspot?.y;
  if (typeof x !== "number" || typeof y !== "number") return "center";
  return `${Math.round(x * 100)}% ${Math.round(y * 100)}%`;
};

const toSlide = (banner: HeroBanner): Slide => ({
  key: banner._id,
  image: banner.imageUrl,
  alt: banner.alt ?? "",
  title: banner.title ?? "",
  text: banner.description ?? "",
  cta: CTA_LABEL,
  unoptimized: false,
  objectPosition: toObjectPosition(banner.hotspot),
});

const Hero = ({ banners = [] }: { banners?: HeroBanner[] }) => {
  const slides = useMemo(() => {
    const fromCms = banners.filter((b) => Boolean(b.imageUrl)).map(toSlide);
    return fromCms.length > 0 ? fromCms : DEFAULT_SLIDES;
  }, [banners]);

  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [touchX, setTouchX] = useState<number | null>(null);
  const count = slides.length;
  const hasMany = count > 1;
  const current = Math.min(active, count - 1);

  const goTo = useCallback(
    (i: number) => setActive((i + count) % count),
    [count],
  );
  const next = useCallback(() => setActive((i) => (i + 1) % count), [count]);
  const prev = useCallback(
    () => setActive((i) => (i - 1 + count) % count),
    [count],
  );

  useEffect(() => {
    if (paused || !hasMany) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(next, AUTOPLAY_MS);
    return () => window.clearInterval(id);
  }, [paused, hasMany, next]);

  return (
    <section
      className={`${containerClass} pt-5`}
      aria-roledescription={hasMany ? "carousel" : undefined}
      aria-label="Featured"
    >
      <div
        className="relative min-w-0"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocusCapture={() => setPaused(true)}
        onBlurCapture={() => setPaused(false)}
        onTouchStart={(e) => setTouchX(e.touches[0]?.clientX ?? null)}
        onTouchEnd={(e) => {
          const endX = e.changedTouches[0]?.clientX;
          if (hasMany && touchX !== null && endX !== undefined) {
            const dx = endX - touchX;
            if (dx > 40) prev();
            if (dx < -40) next();
          }
          setTouchX(null);
        }}
        onKeyDown={(e) => {
          if (!hasMany) return;
          if (e.key === "ArrowRight") next();
          if (e.key === "ArrowLeft") prev();
        }}
      >
        <div className="relative aspect-[4/3] select-none overflow-hidden rounded-brand-lg border border-line bg-ink-dark sm:aspect-[16/7] md:aspect-[16/5]">
          {slides.map((slide, i) => {
            const isActive = i === current;
            return (
              <div
                key={slide.key}
                role={hasMany ? "group" : undefined}
                aria-roledescription={hasMany ? "slide" : undefined}
                aria-label={hasMany ? `${i + 1} of ${count}` : undefined}
                aria-hidden={!isActive}
                className={cn(
                  "absolute inset-0 transition-opacity duration-700 ease-in-out motion-reduce:transition-none",
                  isActive ? "opacity-100" : "pointer-events-none opacity-0",
                )}
              >
                <Image
                  src={slide.image}
                  alt={slide.alt}
                  fill
                  unoptimized={slide.unoptimized}
                  priority={i === 0}
                  sizes="(max-width: 1440px) 100vw, 1440px"
                  className="object-cover"
                  style={{ objectPosition: slide.objectPosition }}
                />
                <div className="absolute inset-0 bg-gradient-to-r from-ink-dark/75 via-ink-dark/35 to-transparent" />
                <div className="absolute inset-0 flex items-end pb-10 md:items-center md:pb-0">
                  <div className="w-full px-6 md:max-w-[600px] md:px-14">
                    {slide.title && (
                      <h2 className="line-clamp-3 break-words text-2xl font-bold leading-tight text-white md:line-clamp-2 md:text-5xl md:leading-[1.1]">
                        {slide.title}
                      </h2>
                    )}
                    {slide.text && (
                      <p className="mt-2 line-clamp-2 break-words text-sm leading-relaxed text-white/90 md:mt-4 md:line-clamp-3 md:text-base">
                        {slide.text}
                      </p>
                    )}
                    <Link
                      href={CTA_HREF}
                      tabIndex={isActive ? 0 : -1}
                      className="mt-4 inline-flex items-center rounded-brand-pill bg-brand px-5 py-2.5 text-sm font-bold text-white shadow-brand-md transition-colors hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white md:mt-6"
                    >
                      {slide.cta}
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}

          {/* Dots */}
          {hasMany && (
            <div className="absolute bottom-3.5 left-6 z-10 flex gap-1.5 md:left-14">
              {slides.map((slide, i) => (
                <button
                  key={slide.key}
                  type="button"
                  onClick={() => goTo(i)}
                  aria-label={`Go to slide ${i + 1}`}
                  aria-current={i === current}
                  className={cn(
                    "h-2.5 rounded-full transition-all duration-300",
                    i === current ? "w-6 bg-brand" : (
                      "w-2.5 bg-white/70 hover:bg-white"
                    ),
                  )}
                />
              ))}
            </div>
          )}
        </div>

        {/* Arrows */}
        {hasMany && (
          <>
            <button
              type="button"
              onClick={prev}
              aria-label="Previous slide"
              className="absolute left-2 top-1/2 z-10 hidden h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-ink-dark shadow-brand-lg transition-colors hover:bg-white sm:flex md:-left-3 md:h-11 md:w-11"
            >
              <ChevronLeft className="h-5 w-5 md:h-6 md:w-6" aria-hidden />
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Next slide"
              className="absolute right-2 top-1/2 z-10 hidden h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-ink-dark shadow-brand-lg transition-colors hover:bg-white sm:flex md:-right-3 md:h-11 md:w-11"
            >
              <ChevronRight className="h-5 w-5 md:h-6 md:w-6" aria-hidden />
            </button>
          </>
        )}
      </div>
    </section>
  );
};

export default Hero;

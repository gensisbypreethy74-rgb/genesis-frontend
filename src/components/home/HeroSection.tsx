"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useScroll, useTransform, useReducedMotion } from "framer-motion";
import { ButtonLink } from "../ui/Button";
import { cldOptimize, hideBrokenImage } from "../../lib/image";
import type { StoreBanner } from "../../lib/banners";
import { safeHref } from "../../lib/safeHref";

const ease = [0.16, 1, 0.3, 1] as const;

/** Below this, phones get the banner's tall crop. Matches Tailwind's `md`. */
const MOBILE_BREAKPOINT = "(max-width: 767px)";

/** Auto-advance interval between banners. */
const SLIDE_MS = 6000;

/**
 * `banners` is every ACTIVE banner, newest first, fetched by the home page on
 * the server — so the first paint already shows the studio's image and copy.
 * More than one → auto-scrolling carousel. None (or a failed load) leaves the
 * plain sand ground: no bundled stand-in photo or copy is substituted.
 */
export default function HeroSection({ banners }: { banners: StoreBanner[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const [index, setIndex] = useState(0);

  // Auto-advance. Paused for a single banner and under reduced-motion (an
  // auto-moving carousel is exactly what that setting asks us not to do).
  useEffect(() => {
    if (reduce || banners.length <= 1) return;
    const id = setInterval(() => {
      setIndex((i) => (i + 1) % banners.length);
    }, SLIDE_MS);
    return () => clearInterval(id);
  }, [reduce, banners.length]);

  const current = banners[index] ?? null;

  // Copy comes from the current banner only; a field the studio left blank is
  // simply not shown.
  const heroEyebrow = current?.eyebrow ?? "";
  const heroTitle = current?.title ?? "";
  const ctaLabel = current?.ctaLabel ?? "";
  const ctaHref = safeHref(current?.ctaHref, "");

  // Subtle parallax: the background drifts slower than the scroll.
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["0%", reduce ? "0%" : "16%"]);

  return (
    <section
      ref={ref}
      className="relative h-[70svh] min-h-[450px] sm:h-[100svh] sm:min-h-[600px] w-full overflow-hidden bg-sand"
    >
      {/* Background carousel (parallax) — stacked layers crossfade on advance. */}
      <motion.div style={{ y }} className="absolute inset-0 z-0">
        {banners.map((b, i) => {
          const active = i === index;
          const desktop = cldOptimize(b.image, 1920);
          const mobile = cldOptimize(b.mobileImage || b.image, 1080);
          return (
            <div
              key={b.id}
              aria-hidden={!active}
              className={`absolute inset-0 transition-opacity duration-1000 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                active ? "opacity-100" : "opacity-0"
              }`}
            >
              {/*
                <picture> so a phone downloads only the tall crop. Only the
                first banner is high-priority (it's the LCP); the rest lazy so
                they don't compete with it.
              */}
              <picture>
                <source media={MOBILE_BREAKPOINT} srcSet={mobile} />
                <img
                  src={desktop}
                  alt={b.title || "Genesis by Preethy — editorial"}
                  fetchPriority={i === 0 ? "high" : "auto"}
                  loading={i === 0 ? "eager" : "lazy"}
                  // A dead URL leaves the sand ground showing — never a stand-in photo.
                  ref={hideBrokenImage}
                  onError={(e) => hideBrokenImage(e.currentTarget)}
                  className="h-[116%] w-full object-cover object-center"
                />
              </picture>
            </div>
          );
        })}
      </motion.div>

      {/* Legibility scrim (darkens the left where the text sits) */}
      <div className="absolute inset-0 z-0 bg-gradient-to-r from-ink/55 via-ink/25 to-transparent" />

      {/* Text — re-keyed per slide so the copy transitions with the image.
          Phones: heading at the top under the header, button at the bottom,
          leaving the people in the photograph clear. From `sm` up: one block,
          vertically centred. */}
      <div className="relative z-10 h-full max-w-[1500px] mx-auto px-6 sm:px-10 lg:px-16 flex pt-20 pb-15 sm:items-center sm:pt-0 sm:pb-0">
        <motion.div
          key={index}
          // Fixed `y` keeps server and client markup identical; the root
          // MotionConfig skips the movement under reduced motion.
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease }}
          className="max-w-2xl flex flex-col sm:block"
        >
          {heroEyebrow && <p className="eyebrow mb-6 text-ivory/85">{heroEyebrow}</p>}
          {heroTitle && (
            <h1 className="font-display font-light leading-[1.06] text-[clamp(2.4rem,6vw,4.6rem)] text-ivory">
              {heroTitle}
            </h1>
          )}
          {/* Phones: the button at 73% (10% smaller, three times), held at its bottom-left corner. */}
          {ctaLabel && ctaHref && (
            <div className="mt-auto pt-6 origin-bottom-left scale-73 sm:mt-10 sm:pt-0 sm:scale-100">
              <ButtonLink href={ctaHref} variant="solid-ivory">
                {ctaLabel}
              </ButtonLink>
            </div>
          )}
        </motion.div>
      </div>

      {/* Slide indicators — only with more than one banner. */}
      {banners.length > 1 && (
        <div className="absolute z-10 bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-2.5">
          {banners.map((b, i) => (
            <button
              key={b.id}
              onClick={() => setIndex(i)}
              aria-label={`Show banner ${i + 1}`}
              aria-current={i === index}
              className={`h-1.5 rounded-full transition-all duration-500 ${
                i === index ? "w-6 bg-ivory" : "w-1.5 bg-ivory/50 hover:bg-ivory/80"
              }`}
            />
          ))}
        </div>
      )}
    </section>
  );
}

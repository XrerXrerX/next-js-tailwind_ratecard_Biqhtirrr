/** @format */

"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { CSSProperties, PointerEvent as ReactPointerEvent, ReactNode, RefObject } from "react";
import { SITE_CONTENT, T } from "@/lib/site-content";

// ─── Rate card (/ratecard) ─────────────────────────────────────────────────────
// "Soft blush" media kit as a single-page app (Home / Analytics / Ratecard via
// the URL hash). Responsive: desktop layout above 760px, a phone layout with a
// bottom tab bar below it (switched with the .d-only / .m-only classes in CSS
// below, so there is no layout flash on load). All content comes from
// SITE_CONTENT in lib/site-content.ts.

const C = SITE_CONTENT;
const SERIF = "var(--font-fraunces), Georgia, 'Times New Roman', serif";

// Brand-collab pills: anything under MIN_VIEWS is kept in the data as an archive
// but not shown. Lower it to show more.
const MIN_VIEWS = 100_000;
const BRAND_PALETTE = { rose: T.rose, purple: T.purple, amber: T.plum, sky: T.sky } as const;

const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

// ─── Helpers ────────────────────────────────────────────────────────────────────

function parseViews(v: string): number {
  const m = v.replace(",", ".").match(/([\d.]+)\s*([KMB])?/i);
  if (!m) return 0;
  const n = parseFloat(m[1]);
  const unit = (m[2] || "").toUpperCase();
  return n * (unit === "B" ? 1e9 : unit === "M" ? 1e6 : unit === "K" ? 1e3 : 1);
}

function compact(n: number): string {
  if (n >= 1e6) return String(Math.floor(n / 1e5) / 10) + "M";
  if (n >= 1e3) return Math.floor(n / 1e3) + "K";
  return String(n);
}

function pct(v: number): string {
  return String(v).replace(".", ",") + "%";
}

/** Animates the first number inside a stat string ("245K", "13,9M", "~100K", "2.6M++"). */
function countStat(text: string, k: number): string {
  if (k >= 1) return text;
  const m = text.match(/^([^\d]*)(\d+(?:[.,]\d+)?)(.*)$/);
  if (!m) return text;
  const raw = m[2];
  const comma = raw.includes(",");
  const decimals = (raw.split(/[.,]/)[1] || "").length;
  const out = (parseFloat(raw.replace(",", ".")) * k).toFixed(decimals);
  return m[1] + (comma ? out.replace(".", ",") : out) + m[3];
}

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

// ─── Static data derived from SITE_CONTENT ──────────────────────────────────────

const { profile, demographics, packages, analytics, contact } = C;

const WA_NUMBER = contact.whatsapp.replace(/\D/g, "");
const RECAP = profile.updateDate.charAt(0).toUpperCase() + profile.updateDate.slice(1);

const COLLABS = C.brandCollabs
  .flatMap((b) =>
    b.videos.map((v) => ({ brand: b.brand, color: BRAND_PALETTE[b.color], views: v.views, url: v.url, n: parseViews(v.views) })),
  )
  .filter((v) => v.n >= MIN_VIEWS)
  .sort((a, b) => b.n - a.n);
const ROW_1 = COLLABS.filter((_, i) => i % 2 === 0);
const ROW_2 = COLLABS.filter((_, i) => i % 2 === 1);
const CAMPAIGN_VIEWS = compact(COLLABS.reduce((sum, v) => sum + v.n, 0)) + "+";

const AGES: [string, number][] = Object.entries(demographics.age).map(([k, v]) => [k.replace("-", "–"), v]);
const TOP_AGE = AGES.reduce((a, b) => (b[1] > a[1] ? b : a), AGES[0]);
const AUDIENCE = {
  gender: {
    label: "Gender",
    insight: `${Math.round(demographics.gender.female / 10)} in 10 viewers are women.`,
    items: [
      ["Female", demographics.gender.female],
      ["Male", demographics.gender.male],
      ["Others", demographics.gender.others],
    ] as [string, number][],
  },
  age: { label: "Age", insight: `Core audience aged ${TOP_AGE[0]}.`, items: AGES },
  location: {
    label: "Location",
    insight: `${pct(demographics.location.indonesia)} of viewers watch from Indonesia.`,
    items: [
      ["Indonesia", demographics.location.indonesia],
      ["Others", demographics.location.others],
    ] as [string, number][],
  },
};
type TabKey = keyof typeof AUDIENCE;
const TAB_KEYS = Object.keys(AUDIENCE) as TabKey[];

type Pkg = (typeof packages)[number];
const isCustom = (p: Pkg) => p.id === "custom" || p.features.length === 0;
const DEFAULT_PKG = (packages.find((p) => p.popular) ?? packages[0])?.id ?? "";

const EVIDENCE = [
  { key: "ov", title: "Overview", img: analytics.overviewImage, caption: analytics.overviewCaption, alt: "TikTok Studio overview screenshot, last 28 days" },
  { key: "vi", title: "Viewers", img: analytics.audienceImage, caption: analytics.audienceCaption, alt: "TikTok Studio viewers screenshot, last 28 days" },
];

// ─── Hooks ──────────────────────────────────────────────────────────────────────

function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return reduced;
}

/** 0 → 1 easing progress for count-up numbers. Server HTML shows the final values. */
function useCountUp(reduced: boolean, delay: number, target?: RefObject<HTMLElement>): number {
  const [k, setK] = useState(1);
  useIsoLayoutEffect(() => {
    if (reduced || prefersReducedMotion()) {
      setK(1);
      return;
    }
    let raf = 0;
    let alive = true;
    let io: IntersectionObserver | null = null;
    const run = () => {
      const start = performance.now() + delay;
      const step = (now: number) => {
        if (!alive) return;
        const t = Math.min(1, Math.max(0, (now - start) / 1700));
        setK(t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));
        if (t < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    };
    setK(0);
    const el = target?.current;
    if (el && "IntersectionObserver" in window) {
      io = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            io?.disconnect();
            io = null;
            run();
          }
        },
        { threshold: 0.25 },
      );
      io.observe(el);
    } else {
      run();
    }
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      io?.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced]);
  return k;
}

/** Pointer-follow 3D tilt + glare for the hero photo card. */
function useTilt(reduced: boolean) {
  const [s, setS] = useState({ rx: 0, ry: 0, gx: 50, gy: 30, hover: false });
  const onPointerMove = (e: ReactPointerEvent<HTMLElement>) => {
    if (reduced) return;
    const r = e.currentTarget.getBoundingClientRect();
    const px = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    const py = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
    setS({ rx: (0.5 - py) * 10, ry: (px - 0.5) * 12, gx: px * 100, gy: py * 100, hover: true });
  };
  const onPointerLeave = () => setS({ rx: 0, ry: 0, gx: 50, gy: 30, hover: false });
  const cardStyle: CSSProperties = {
    transform: `perspective(1100px) rotateX(${s.rx.toFixed(2)}deg) rotateY(${s.ry.toFixed(2)}deg) scale(${s.hover ? 1.015 : 1})`,
    transition: s.hover ? "transform .14s ease-out" : "transform .9s cubic-bezier(.2,1.45,.35,1)",
  };
  const glareStyle: CSSProperties = {
    background: `radial-gradient(circle at ${s.gx.toFixed(1)}% ${s.gy.toFixed(1)}%, rgba(255,255,255,.38), rgba(255,255,255,0) 52%)`,
    opacity: s.hover ? 1 : 0,
  };
  return { onPointerMove, onPointerLeave, cardStyle, glareStyle };
}

// ─── Icons ──────────────────────────────────────────────────────────────────────

type IconProps = { size?: number; color?: string; style?: CSSProperties };
const stroke = (size: number, color: string, sw = 2) => ({
  width: size,
  height: size,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: color,
  strokeWidth: sw,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
});

const Ico = {
  play: ({ size = 18, color = "currentColor" }: IconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={color} aria-hidden="true">
      <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.4-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" />
    </svg>
  ),
  check: ({ size = 18, color = "currentColor", style }: IconProps) => (
    <svg {...stroke(size, color, 2.8)} style={style}>
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  ),
  verified: ({ size = 16 }: IconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" role="img" aria-label="Verified">
      <circle cx="12" cy="12" r="10" fill={T.rose} />
      <path d="M8 12.3l2.6 2.6 5-5.2" fill="none" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  badge: ({ size = 20 }: IconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 2l2.4 1.8 3-.2.9 2.9 2.5 1.7-1 2.8 1 2.8-2.5 1.7-.9 2.9-3-.2L12 22l-2.4-1.8-3 .2-.9-2.9-2.5-1.7 1-2.8-1-2.8 2.5-1.7.9-2.9 3 .2z" fill={T.rose} />
      <path d="M8.5 12.2l2.4 2.4 4.6-4.8" fill="none" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  arrowRight: ({ size = 18, color = "currentColor" }: IconProps) => (
    <svg {...stroke(size, color, 2.2)}>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  ),
  arrowUpRight: ({ size = 14, color = "currentColor" }: IconProps) => (
    <svg {...stroke(size, color, 2.4)}>
      <path d="M7 17L17 7M9 7h8v8" />
    </svg>
  ),
  chevronDown: ({ size = 12, color = "currentColor" }: IconProps) => (
    <svg {...stroke(size, color, 2.6)}>
      <path d="M6 9l6 6 6-6" />
    </svg>
  ),
  copy: ({ size = 18, color = "currentColor" }: IconProps) => (
    <svg {...stroke(size, color)}>
      <rect x="9" y="9" width="12" height="12" rx="3" />
      <path d="M5 15V6a3 3 0 0 1 3-3h9" />
    </svg>
  ),
  mail: ({ size = 18, color = "currentColor" }: IconProps) => (
    <svg {...stroke(size, color)}>
      <rect x="3" y="5" width="18" height="14" rx="3" />
      <path d="M3.5 7l8.5 6 8.5-6" />
    </svg>
  ),
  chat: ({ size = 20, color = "currentColor" }: IconProps) => (
    <svg {...stroke(size, color)}>
      <path d="M20.5 11.6a8.5 8.5 0 0 1-12.6 7.4L3.5 20.5l1.6-4.2A8.5 8.5 0 1 1 20.5 11.6z" />
    </svg>
  ),
  instagram: ({ size = 18, color = "currentColor" }: IconProps) => (
    <svg {...stroke(size, color)}>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="1" fill={color} />
    </svg>
  ),
  tiktok: ({ size = 18, color = "currentColor" }: IconProps) => (
    <svg {...stroke(size, color)}>
      <path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5" />
      <path d="M14 3c.5 2.8 2.4 4.6 5 5" />
    </svg>
  ),
  eye: ({ size = 22, color = "currentColor" }: IconProps) => (
    <svg {...stroke(size, color)}>
      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  ),
  heart: ({ size = 22, color = "currentColor" }: IconProps) => (
    <svg {...stroke(size, color)}>
      <path d="M12 20s-7-4.3-8.8-8.6C2 8.4 4 5 7.2 5c2 0 3.4 1.1 4.8 2.8C13.4 6.1 14.8 5 16.8 5 20 5 22 8.4 20.8 11.4 19 15.7 12 20 12 20z" />
    </svg>
  ),
  heartFill: ({ size = 16, color = T.blush2 }: IconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={color} aria-hidden="true">
      <path d="M12 21s-7.5-4.6-9.5-9.2C1.2 8.6 3.3 5 6.8 5c2.1 0 3.6 1.2 5.2 3 1.6-1.8 3.1-3 5.2-3 3.5 0 5.6 3.6 4.3 6.8C19.5 16.4 12 21 12 21z" />
    </svg>
  ),
  female: ({ size = 22, color = "currentColor" }: IconProps) => (
    <svg {...stroke(size, color)}>
      <circle cx="12" cy="9" r="5" />
      <path d="M12 14v8M9 19h6" />
    </svg>
  ),
  users: ({ size = 18, color = "currentColor" }: IconProps) => (
    <svg {...stroke(size, color)}>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20a6.5 6.5 0 0 1 13 0" />
      <path d="M16 4.5a3.5 3.5 0 0 1 0 7M18.5 20a6.5 6.5 0 0 0-3-5.5" />
    </svg>
  ),
  clock: ({ size = 22, color = "currentColor" }: IconProps) => (
    <svg {...stroke(size, color)}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  ),
  home: ({ size = 20, color = "currentColor" }: IconProps) => (
    <svg {...stroke(size, color)}>
      <path d="M3.5 10.5L12 4l8.5 6.5V19a1.5 1.5 0 0 1-1.5 1.5h-4v-6h-6v6H5A1.5 1.5 0 0 1 3.5 19z" />
    </svg>
  ),
  chart: ({ size = 20, color = "currentColor" }: IconProps) => (
    <svg {...stroke(size, color)}>
      <path d="M4 20V10M10 20V4M16 20v-7M21 20H3" />
    </svg>
  ),
  tag: ({ size = 20, color = "currentColor" }: IconProps) => (
    <svg {...stroke(size, color)}>
      <path d="M3.5 12.2V4.5a1 1 0 0 1 1-1h7.7a1 1 0 0 1 .7.3l7.8 7.8a1 1 0 0 1 0 1.4l-7.7 7.7a1 1 0 0 1-1.4 0l-7.8-7.8a1 1 0 0 1-.3-.7z" />
      <circle cx="8.5" cy="8.5" r="1.5" />
    </svg>
  ),
  shield: ({ size = 22, color = "currentColor" }: IconProps) => (
    <svg {...stroke(size, color)}>
      <path d="M12 3l7.5 3v5.5c0 4.6-3.2 8.3-7.5 9.5-4.3-1.2-7.5-4.9-7.5-9.5V6z" />
      <path d="M8.8 12.2l2.2 2.2 4.4-4.6" />
    </svg>
  ),
};

// ─── Shared styles ──────────────────────────────────────────────────────────────

const container: CSSProperties = { maxWidth: 1200, margin: "0 auto" };
const eyebrow: CSSProperties = { fontSize: 13, fontWeight: 700, letterSpacing: 1.6, textTransform: "uppercase", color: T.roseText };
const h2Base: CSSProperties = { margin: 0, fontFamily: SERIF, fontWeight: 500, lineHeight: 1.1, color: T.ink };
const cardBase: CSSProperties = { background: T.surface, border: `1px solid ${T.border}` };
const iconTile = (bg: string, color: string, size = 48, radius = 16): CSSProperties => ({
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  flex: "none",
  width: size,
  height: size,
  borderRadius: radius,
  background: bg,
  color,
});
const blob = (bg: string, size: number, pos: CSSProperties, opacity = 0.7, blur = 90): CSSProperties => ({
  position: "absolute",
  width: size,
  height: size,
  borderRadius: "50%",
  background: bg,
  filter: `blur(${blur}px)`,
  opacity,
  pointerEvents: "none",
  ...pos,
});
const primaryBtn: CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  gap: 10,
  minHeight: 56,
  padding: "0 28px",
  borderRadius: 999,
  background: T.rose,
  color: "#FFFFFF",
  fontSize: 16,
  fontWeight: 700,
  textDecoration: "none",
  border: 0,
  cursor: "pointer",
};
const ghostBtn: CSSProperties = {
  ...primaryBtn,
  padding: "0 24px",
  background: T.surface,
  border: `1.5px solid ${T.borderStrong}`,
  color: T.ink,
  font: "inherit",
  fontSize: 16,
  fontWeight: 700,
};
const floatChip: CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: 10,
  padding: "10px 16px 10px 10px",
  borderRadius: 18,
  background: T.surface,
  boxShadow: "0 18px 36px -18px rgba(74,21,48,.45)",
};

const CSS = `
.rc *{box-sizing:border-box}
.rc a:focus-visible,.rc button:focus-visible{outline:3px solid ${T.rose};outline-offset:3px}
@keyframes rcRise{from{opacity:0;transform:translateY(28px) scale(.985)}}
@keyframes rcFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-10px)}}
@keyframes rcDrift{0%,100%{transform:translate(0,0) scale(1)}50%{transform:translate(36px,-24px) scale(1.08)}}
@keyframes rcMarq{from{transform:translateX(0)}to{transform:translateX(-33.3333%)}}
@keyframes rcMarqR{from{transform:translateX(-33.3333%)}to{transform:translateX(0)}}
@keyframes rcPulse{0%{box-shadow:0 0 0 0 rgba(194,48,106,.45)}70%{box-shadow:0 0 0 10px rgba(194,48,106,0)}100%{box-shadow:0 0 0 0 rgba(194,48,106,0)}}
@keyframes rcPop{0%{transform:scale(.4);opacity:0}60%{transform:scale(1.15)}100%{transform:scale(1)}}
@keyframes rcBarUp{from{transform:translateY(130%)}}
@keyframes rcZoom{from{opacity:.4;transform:scale(.97)}}
@keyframes rcView{from{opacity:0;transform:translateY(16px)}}
.rc-view{animation:rcView .6s cubic-bezier(.2,.9,.25,1.05) both}
.rc-navtab{transition:background-color .25s ease,color .25s ease}
.rc-navtab:hover{color:${T.roseText} !important}
.rc-tabitem{transition:transform .3s cubic-bezier(.2,1.4,.4,1),color .25s ease}
.rc-tabitem:active{transform:scale(.94)}
.rc-tabicon{transition:background-color .3s ease,border-color .3s ease}
@keyframes rcHint{0%,100%{box-shadow:0 0 0 0 rgba(194,48,106,0)}50%{box-shadow:0 0 0 4px rgba(194,48,106,.08)}}
.rc-hint{animation:rcHint 3.2s ease-in-out infinite}
@keyframes rcScribble{0%{stroke-dashoffset:1;opacity:1}30%{stroke-dashoffset:0;opacity:1}82%{stroke-dashoffset:0;opacity:1}100%{stroke-dashoffset:0;opacity:0}}
.rc-scribble path{animation:rcScribble 4.2s cubic-bezier(.6,.05,.3,1) infinite}
.rc-navtab-hint:hover{background-color:${T.surfaceTint} !important;color:${T.roseText} !important}
.rc-navtab-hint:hover .rc-scribble path{animation-play-state:paused;stroke-dashoffset:0;opacity:1}
.rc-rise{animation:rcRise .95s cubic-bezier(.2,.9,.25,1.12) both}
.rc-float{animation:rcFloat 6s ease-in-out infinite}
.rc-drift{animation:rcDrift 16s ease-in-out infinite}
.rc-marq{animation:rcMarq 46s linear infinite}
.rc-marq.rev{animation:rcMarqR 52s linear infinite}
.rc-mq:hover .rc-marq{animation-play-state:paused}
.rc-pulse{animation:rcPulse 2.2s ease-out infinite}
.rc-pop{animation:rcPop .5s cubic-bezier(.2,1.4,.4,1) both}
.rc-barup{animation:rcBarUp .8s cubic-bezier(.2,1.2,.35,1) .6s both}
.rc-zoom{animation:rcZoom .6s cubic-bezier(.2,1.2,.35,1) both}
.rc-btn{transition:transform .35s cubic-bezier(.2,1.4,.4,1),box-shadow .35s ease,background-color .25s ease}
.rc-btn:hover{transform:translateY(-2px)}
.rc-btn:active{transform:translateY(0) scale(.97);transition-duration:.08s}
.rc-btn-primary:hover{box-shadow:0 16px 32px -12px rgba(194,48,106,.6)}
.rc-btn-ghost:hover{background-color:${T.blush} !important}
.rc-lift{transition:transform .55s cubic-bezier(.2,1.2,.35,1),box-shadow .55s ease}
.rc-lift:hover{transform:translateY(-6px);box-shadow:0 28px 54px -26px rgba(74,21,48,.4)}
.rc-lift img{transition:transform 1s cubic-bezier(.2,.9,.3,1)}
.rc-lift:hover img{transform:scale(1.06)}
.rc-pkg{transition:transform .6s cubic-bezier(.2,1.3,.35,1),box-shadow .5s ease,border-color .3s ease,background-color .3s ease;cursor:pointer}
.rc-bar{transition:width 1.1s cubic-bezier(.2,1,.3,1)}
.rc-tab{transition:background-color .3s ease,color .3s ease,box-shadow .3s ease;cursor:pointer}
.rc-pill{transition:background-color .25s ease,transform .4s cubic-bezier(.2,1.4,.4,1),border-color .25s ease}
.rc-pill:hover{background-color:${T.blush} !important;border-color:${T.barSoft} !important;transform:translateY(-2px)}
.rc-navlink{transition:color .2s ease}
.rc-navlink:hover{color:${T.roseText} !important}
.rc-ev{transition:transform .55s cubic-bezier(.2,1.2,.35,1),box-shadow .5s ease,border-color .3s ease}
.rc-ev:hover{transform:translateY(-4px);box-shadow:0 26px 50px -26px rgba(74,21,48,.4);border-color:${T.barSoft} !important}
.rc-ev-img{transition:width .6s cubic-bezier(.2,1.1,.3,1)}
.rc-noscroll{scrollbar-width:none}
.rc-noscroll::-webkit-scrollbar{display:none}
@media (min-width:761px){.m-only{display:none !important}}
@media (max-width:760px){
.d-only{display:none !important}
.rc{padding-bottom:108px}
.rc-header-inner{padding:10px 20px !important}
.rc-wordmark{font-size:25px !important}
.rc-hero{padding:24px 20px 40px !important}
.rc-hero-col{gap:20px !important}
.rc-lead{font-size:16px !important}
.rc-ctas{flex-direction:column}
.rc-ctas > *{width:100%;justify-content:center;min-height:54px !important}
.rc-stats{display:grid !important;grid-template-columns:repeat(3,minmax(0,1fr));padding:16px 0 !important;border-bottom:1px solid ${T.line2}}
.rc-stats > *{padding:0 0 0 14px !important}
.rc-stats > *:first-child{padding-left:0 !important}
.rc-stat-num{font-size:28px !important}
.rc-stat-label{font-size:12px !important}
.rc-section{padding-left:20px !important;padding-right:20px !important}
.rc-pad-y{padding-top:48px !important;padding-bottom:48px !important}
.rc-perf-sec{padding-top:48px !important;padding-bottom:24px !important}
.rc-aud-sec{padding-top:24px !important;padding-bottom:48px !important}
.rc-proof{padding:40px 0 44px !important}
.rc-proof-head{padding:0 20px 20px !important}
.rc-h2{font-size:30px !important}
.rc-h2-lg{font-size:34px !important}
.rc-perf-grid{grid-template-columns:repeat(2,minmax(0,1fr)) !important;gap:12px !important}
.rc-perf-card{padding:18px !important;border-radius:22px !important;gap:12px !important}
.rc-perf-num{font-size:32px !important}
.rc-ev-wrap{padding:18px !important;border-radius:26px !important}
.rc-ev-card{grid-column:auto !important;order:0 !important}
.rc-ev-card:hover{transform:none}
.rc-ev-card.is-open .rc-ev-img{width:230% !important}
.rc-aud-card{padding:22px 18px !important;border-radius:26px !important}
.rc-top-grid{grid-template-columns:repeat(2,minmax(0,1fr)) !important;gap:12px !important}
.rc-top-card:first-child{grid-column:1 / -1;flex-direction:row !important}
.rc-top-card:first-child .rc-top-media{flex:0 0 140px}
.rc-top-card:first-child .rc-top-body{justify-content:center}
.rc-top-card:first-child .rc-top-views{font-size:30px !important}
.rc-top-views{font-size:21px !important}
.rc-pkg-grid{gap:20px !important}
.rc-pkg{padding:20px !important}
.rc-pkg.is-collapsed .rc-pkg-features{display:none !important}
.rc-contact{padding:40px 22px !important;border-radius:32px !important;gap:20px !important}
.rc-contact-h2{font-size:34px !important}
.rc-lift:hover{transform:none}
}
@media (prefers-reduced-motion: reduce){
.rc-rise,.rc-float,.rc-drift,.rc-marq,.rc-marq.rev,.rc-pulse,.rc-pop,.rc-barup,.rc-zoom,.rc-view,.rc-hint,.rc-scribble path{animation:none !important}
.rc-btn,.rc-lift,.rc-lift img,.rc-pkg,.rc-bar,.rc-tab,.rc-pill,.rc-ev,.rc-ev-img,.rc-navtab,.rc-tabitem,.rc-tabicon{transition:none !important}
}
`;

// ─── Small pieces ───────────────────────────────────────────────────────────────

function SectionHead({ kicker, title, children, center }: { kicker: string; title: ReactNode; children?: ReactNode; center?: boolean }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10, alignItems: center ? "center" : "flex-start", textAlign: center ? "center" : "left" }}>
      <span style={eyebrow}>{kicker}</span>
      {title}
      {children}
    </div>
  );
}

function BrandPill({ v }: { v: (typeof COLLABS)[number] }) {
  return (
    <a
      className="rc-pill"
      href={v.url}
      target="_blank"
      rel="noopener noreferrer"
      style={{
        display: "flex",
        alignItems: "center",
        gap: 12,
        padding: "10px 18px 10px 10px",
        borderRadius: 999,
        background: T.bg,
        border: `1px solid ${T.border}`,
        textDecoration: "none",
        color: T.ink,
        whiteSpace: "nowrap",
      }}
    >
      <span style={{ ...iconTile(v.color, "#FFFFFF", 36, 999), fontFamily: SERIF, fontWeight: 600, fontSize: 16 }}>{v.brand.charAt(0)}</span>
      <span style={{ fontSize: 16, fontWeight: 700 }}>{v.brand}</span>
      <span style={{ fontSize: 14, fontWeight: 600, color: T.muted }}>{v.views} views</span>
      <Ico.arrowUpRight color={T.roseText} />
    </a>
  );
}

// ─── Views (single-page app) ────────────────────────────────────────────────────
// Home / Analytics / Ratecard are switched in place via the URL hash
// (#home, #analytics, #ratecard), so links are shareable and Back works.
// Every view ends with the same shared bottom: audience + top content,
// "Let's work together" and the footer.

const VIEWS = [
  { key: "home", label: "Home" },
  { key: "analytics", label: "Analytics" },
  { key: "ratecard", label: "Ratecard" },
] as const;
type View = (typeof VIEWS)[number]["key"];

function viewFromHash(): View {
  const h = window.location.hash.replace("#", "");
  return (VIEWS.find((v) => v.key === h)?.key ?? "home") as View;
}

type Shared = {
  reduced: boolean;
  copyEmail: () => void;
  copyLabel: string;
  waLink: string;
};

// ─── Home view: hero, trusted brands, why brands book ───────────────────────────

function HomeView({ reduced, copyEmail, copyLabel }: Shared) {
  const k = useCountUp(reduced, 350);
  const tilt = useTilt(reduced);
  const top = analytics.topVideos;

  // Hero photo card (rendered twice: desktop column + phone flow).
  const photoCard = (mobile: boolean) => (
    <div style={{ position: "relative", borderRadius: mobile ? 28 : 32, overflow: "hidden", aspectRatio: mobile ? "4 / 5" : "3 / 4", boxShadow: `0 40px 80px -32px rgba(74,21,48,.55), 0 0 0 ${mobile ? 5 : 6}px #FFFFFF`, willChange: "transform", ...tilt.cardStyle }}>
      <img src={C.profileImage} alt={`${profile.name}, TikTok creator`} style={{ display: "block", width: "100%", height: "100%", objectFit: "cover", objectPosition: "50% 20%" }} />
      <div aria-hidden="true" style={{ position: "absolute", inset: 0, transition: "opacity .4s ease", pointerEvents: "none", ...tilt.glareStyle }} />
      {mobile && (
        <>
          <div className="rc-float" style={{ position: "absolute", top: 14, left: 14 }}>
            <span style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 12px 8px 8px", borderRadius: 14, background: "rgba(255,255,255,.9)", backdropFilter: "blur(10px)", boxShadow: "0 12px 24px -14px rgba(74,21,48,.5)" }}>
              <span style={iconTile(T.blush, T.rose, 28, 9)}>
                <Ico.play size={14} />
              </span>
              <span style={{ fontSize: 13, fontWeight: 800 }}>{top[0]?.views}</span>
            </span>
          </div>
          <div className="rc-float" style={{ position: "absolute", top: 64, right: 14, animationDelay: "-2.5s" }}>
            <span style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 12px", borderRadius: 999, background: T.ink, color: "#FFFFFF", fontSize: 13, fontWeight: 700 }}>
              <Ico.heartFill size={14} />
              {analytics.femaleAudience} female
            </span>
          </div>
        </>
      )}
      <div style={{ position: "absolute", left: mobile ? 12 : 16, right: mobile ? 12 : 16, bottom: mobile ? 12 : 16, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, padding: "12px 12px 12px 16px", borderRadius: mobile ? 18 : 20, background: "rgba(255,255,255,.84)", backdropFilter: "blur(14px)" }}>
        <span style={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
          <span style={{ display: "flex", alignItems: "center", gap: 6, fontSize: mobile ? 15 : 16, fontWeight: 800, color: T.ink }}>
            {profile.handle}
            <Ico.verified size={mobile ? 15 : 16} />
          </span>
          <span style={{ fontSize: mobile ? 12 : 13, fontWeight: 600, color: T.inkSoft }}>{profile.followers} followers on TikTok</span>
        </span>
        <a className="rc-btn" href={profile.tiktokUrl} target="_blank" rel="noopener noreferrer" aria-label="Open TikTok profile" style={{ ...iconTile(T.ink, "#FFFFFF", 44, 999) }}>
          <Ico.play size={16} />
        </a>
      </div>
    </div>
  );

  return (
    <>
      {/* ── Hero ── */}
      <section className="rc-hero" style={{ position: "relative", padding: "72px 24px 104px" }}>
        <div className="rc-drift" aria-hidden="true" style={blob(T.glowPink, 520, { top: -120, right: -80 })} />
        <div className="rc-drift" aria-hidden="true" style={{ ...blob(T.glowLilac, 420, { bottom: -60, left: -120 }, 0.75), animationDelay: "-7s" }} />
        <div style={{ ...container, position: "relative", display: "flex", flexWrap: "wrap", alignItems: "center", gap: 64 }}>
          <div className="rc-hero-col" style={{ flex: "1 1 520px", minWidth: 0, display: "flex", flexDirection: "column", gap: 28 }}>
            <div className="rc-rise" style={{ display: "inline-flex", alignSelf: "flex-start", alignItems: "center", gap: 8, padding: "8px 16px 8px 10px", borderRadius: 999, ...cardBase, boxShadow: "0 6px 18px -12px rgba(74,21,48,.3)", fontSize: 14, fontWeight: 600 }}>
              <Ico.badge />
              TikTok Creator · Beauty &amp; Lifestyle
            </div>
            <h1 className="rc-rise" style={{ margin: 0, fontFamily: SERIF, fontWeight: 500, fontSize: "clamp(40px, 5.2vw, 72px)", lineHeight: 1.05, letterSpacing: -1.5, textWrap: "balance", animationDelay: ".08s" } as CSSProperties}>
              {profile.headline} <em style={{ fontStyle: "italic", color: T.rose }}>{profile.headlineAccent}</em>
            </h1>

            <div className="m-only rc-rise" onPointerMove={tilt.onPointerMove} onPointerLeave={tilt.onPointerLeave} style={{ display: "block", position: "relative", animationDelay: ".12s" }}>
              {photoCard(true)}
            </div>

            <p className="rc-rise rc-lead" style={{ margin: 0, maxWidth: 580, fontSize: 18, lineHeight: 1.65, color: T.inkSoft, animationDelay: ".16s" }}>
              {profile.aboutText1}
            </p>
            <div className="rc-rise rc-ctas" style={{ display: "flex", flexWrap: "wrap", gap: 12, animationDelay: ".24s" }}>
              <a className="rc-btn rc-btn-primary" href="#ratecard" style={primaryBtn}>
                See packages <Ico.arrowRight />
              </a>
              <button className="rc-btn rc-btn-ghost" type="button" onClick={copyEmail} style={ghostBtn}>
                <Ico.copy /> {copyLabel}
              </button>
            </div>
            <div className="rc-rise rc-stats" style={{ display: "flex", flexWrap: "wrap", paddingTop: 20, borderTop: `1px solid ${T.line2}`, animationDelay: ".32s" }}>
              {[
                [countStat(profile.followers, k), "Followers"],
                [countStat(profile.totalLikes, k), "Total likes"],
                [countStat(profile.avgViews, k), "Avg. views per video"],
              ].map(([num, label], i) => (
                <div key={label} style={{ flex: "1 1 140px", padding: i === 0 ? "0 20px 0 0" : i === 2 ? "0 0 0 20px" : "0 20px", borderLeft: i === 0 ? undefined : `1px solid ${T.line2}` }}>
                  <div className="rc-stat-num" style={{ fontFamily: SERIF, fontSize: 40, fontWeight: 600, lineHeight: 1.1 }}>
                    {num}
                  </div>
                  <div className="rc-stat-label" style={{ fontSize: 14, fontWeight: 600, color: T.muted, marginTop: 4 }}>
                    {label}
                  </div>
                </div>
              ))}
            </div>
            <div className="rc-rise" style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 13, fontWeight: 600, color: T.muted, animationDelay: ".4s" }}>
              <span className="rc-pulse" style={{ width: 8, height: 8, borderRadius: "50%", background: T.rose, flex: "none" }} />
              {RECAP}
            </div>
          </div>

          <div className="d-only" style={{ flex: "0 1 440px", minWidth: 0, display: "flex", justifyContent: "center" }}>
            <div onPointerMove={tilt.onPointerMove} onPointerLeave={tilt.onPointerLeave} style={{ position: "relative", width: "min(420px, 100%)", padding: "28px 0" }}>
              <div aria-hidden="true" style={{ position: "absolute", inset: "40px 8px 16px 8px", borderRadius: 36, background: T.blush2, transform: "rotate(-6deg)" }} />
              <div aria-hidden="true" style={{ position: "absolute", inset: "48px 4px 20px 16px", borderRadius: 36, background: T.glowLilac, transform: "rotate(4deg)" }} />
              <div className="rc-rise" style={{ position: "relative", animationDelay: ".15s" }}>
                {photoCard(false)}
              </div>
              <div className="rc-float" style={{ position: "absolute", top: 56, left: -44 }}>
                <div className="rc-rise" style={{ ...floatChip, animationDelay: ".5s" }}>
                  <span style={iconTile(T.blush, T.rose, 36, 12)}>
                    <Ico.play />
                  </span>
                  <span style={{ display: "flex", flexDirection: "column" }}>
                    <span style={{ fontSize: 16, fontWeight: 800 }}>{top[0]?.views}</span>
                    <span style={{ fontSize: 12, fontWeight: 600, color: T.muted }}>Top video</span>
                  </span>
                </div>
              </div>
              <div className="rc-float" style={{ position: "absolute", top: "46%", right: -52, animationDelay: "-2s" }}>
                <div className="rc-rise" style={{ ...floatChip, animationDelay: ".62s" }}>
                  <span style={iconTile(T.lilac, T.lilacText, 36, 12)}>
                    <Ico.users />
                  </span>
                  <span style={{ display: "flex", flexDirection: "column" }}>
                    <span style={{ fontSize: 16, fontWeight: 800 }}>{analytics.femaleAudience} female</span>
                    <span style={{ fontSize: 12, fontWeight: 600, color: T.muted }}>Audience</span>
                  </span>
                </div>
              </div>
              <div className="rc-float" style={{ position: "absolute", bottom: 120, left: -36, animationDelay: "-4s" }}>
                <div className="rc-rise" style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 16px", borderRadius: 999, background: T.ink, color: "#FFFFFF", boxShadow: "0 18px 36px -18px rgba(74,21,48,.6)", fontSize: 14, fontWeight: 700, animationDelay: ".74s" }}>
                  <Ico.heartFill />
                  {profile.totalLikes} likes
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Trusted brands ── */}
      {COLLABS.length > 0 && (
        <section className="rc-proof" style={{ padding: "56px 0 64px", background: T.surface, borderTop: `1px solid ${T.line}`, borderBottom: `1px solid ${T.line}` }}>
          <div className="rc-proof-head" style={{ ...container, padding: "0 24px 32px", display: "flex", flexWrap: "wrap", alignItems: "flex-end", justifyContent: "space-between", gap: 16 }}>
            <SectionHead kicker="Trusted by brands" title={<h2 className="rc-h2" style={{ ...h2Base, fontSize: 36, lineHeight: 1.15 }}>Campaigns that people actually watched</h2>} />
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
              <span style={{ padding: "8px 14px", borderRadius: 999, background: T.blush, color: T.inkSoft, fontSize: 14, fontWeight: 700 }}>{CAMPAIGN_VIEWS} campaign views</span>
              <span style={{ padding: "8px 14px", borderRadius: 999, background: T.lilac, color: T.lilacText, fontSize: 14, fontWeight: 700 }}>
                {COLLABS.length} videos above {compact(MIN_VIEWS)}
              </span>
            </div>
          </div>
          <div className="rc-mq" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {[ROW_1, ROW_2].map((row, r) =>
              row.length ? (
                <div key={r} style={{ overflow: "hidden" }}>
                  <div className={r === 0 ? "rc-marq" : "rc-marq rev"} style={{ display: "flex", gap: 14, width: "max-content", padding: "4px 0" }}>
                    {[...row, ...row, ...row].map((v, i) => (
                      <BrandPill key={`${r}-${i}`} v={v} />
                    ))}
                  </div>
                </div>
              ) : null,
            )}
          </div>
        </section>
      )}

      {/* ── Why brands book ── */}
      <section className="rc-section rc-pad-y" style={{ padding: "96px 24px" }}>
        <div style={{ ...container, display: "flex", flexWrap: "wrap", gap: 48, alignItems: "flex-start" }}>
          <div style={{ flex: "1 1 360px", minWidth: 0 }}>
            <SectionHead kicker={`Why brands book ${profile.name}`} title={<h2 className="rc-h2" style={{ ...h2Base, fontSize: 44 }}>More than exposure: real connection</h2>}>
              <p style={{ margin: 0, fontSize: 17, lineHeight: 1.65, color: T.inkSoft }}>{profile.aboutText2}</p>
            </SectionHead>
          </div>
          <div style={{ flex: "1.4 1 520px", minWidth: 0, display: "flex", flexDirection: "column", gap: 16 }}>
            {profile.highlights.map((h, i) => (
              <div key={i} className="rc-lift" style={{ display: "flex", gap: 20, alignItems: "flex-start", padding: "24px 28px", borderRadius: 24, ...cardBase }}>
                <span style={{ flex: "none", fontFamily: SERIF, fontStyle: "italic", fontSize: 32, fontWeight: 600, lineHeight: 1, color: T.rose }}>{String(i + 1).padStart(2, "0")}</span>
                <span style={{ fontSize: 17, lineHeight: 1.55, fontWeight: 600 }}>{h}</span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

// ─── Analytics view: last 28 days + evidence screenshots ────────────────────────

function AnalyticsView({ reduced }: Shared) {
  const k = useCountUp(reduced, 250);
  const [evOpen, setEvOpen] = useState<string | null>(null);

  return (
    <section className="rc-section rc-perf-sec" style={{ padding: "80px 24px 40px" }}>
      <div style={{ ...container, display: "flex", flexDirection: "column", gap: 36 }}>
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-end", justifyContent: "space-between", gap: 16 }}>
          <SectionHead kicker="Last 28 days" title={<h1 className="rc-h2" style={{ ...h2Base, fontSize: 44 }}>Performance at a glance</h1>} />
          <p style={{ margin: 0, maxWidth: 420, fontSize: 16, lineHeight: 1.6, color: T.inkSoft }}>{profile.highlights[1] ?? ""}, straight from TikTok analytics.</p>
        </div>
        <div className="rc-perf-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(240px, 100%), 1fr))", gap: 20 }}>
          {[
            { icon: <Ico.eye />, tile: iconTile(T.blush, T.rose), num: countStat(analytics.monthlyViews, k), label: "Monthly views", dark: false },
            { icon: <Ico.heart />, tile: iconTile(T.blush, T.rose), num: countStat(analytics.monthlyLikes, k), label: "Monthly likes", dark: false },
            { icon: <Ico.female />, tile: iconTile(T.lilac, T.lilacText), num: countStat(analytics.femaleAudience, k), label: "Female audience", dark: false },
            { icon: <Ico.clock />, tile: iconTile("rgba(248,201,218,.16)", T.blush2), num: analytics.primaryAge.replace("-", "–"), label: "Primary age group", dark: true },
          ].map((s, i) => (
            <div key={s.label} className="rc-lift rc-perf-card rc-rise" style={{ padding: 28, borderRadius: 28, display: "flex", flexDirection: "column", gap: 18, animationDelay: `${0.06 * i}s`, ...(s.dark ? { background: T.ink } : cardBase) }}>
              <span style={s.tile}>{s.icon}</span>
              <div>
                <div className="rc-perf-num" style={{ fontFamily: SERIF, fontSize: 48, fontWeight: 600, lineHeight: 1, color: s.dark ? "#FFFFFF" : T.ink }}>
                  {s.num}
                </div>
                <div style={{ marginTop: 8, fontSize: 15, fontWeight: 600, color: s.dark ? T.blush2 : T.muted }}>{s.label}</div>
              </div>
            </div>
          ))}
        </div>

        <div className="rc-ev-wrap rc-rise" style={{ display: "flex", flexDirection: "column", gap: 20, padding: 28, borderRadius: 32, animationDelay: ".24s", ...cardBase }}>
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 16 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <span style={iconTile(T.blush, T.rose)}>
                <Ico.shield />
              </span>
              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <h2 style={{ ...h2Base, fontSize: 28, lineHeight: 1.15 }}>Analytics evidence</h2>
                <p style={{ margin: 0, fontSize: 14, color: T.inkSoft }}>Real screenshots from TikTok Studio · {RECAP}</p>
              </div>
            </div>
            <span className="d-only" style={{ padding: "8px 14px", borderRadius: 999, background: T.surfaceTint, color: T.inkSoft, fontSize: 13, fontWeight: 700 }}>
              Click a screenshot to enlarge
            </span>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(420px, 100%), 1fr))", gap: 20, alignItems: "start" }}>
            {EVIDENCE.map((ev) => {
              const open = evOpen === ev.key;
              const toggle = () => setEvOpen(open ? null : ev.key);
              return (
                <div
                  key={ev.key}
                  className={`rc-ev rc-ev-card${open ? " is-open" : ""}`}
                  style={{ gridColumn: evOpen ? "1 / -1" : "auto", order: open ? 0 : 1, display: "flex", flexDirection: "column", border: `1px solid ${T.border}`, borderRadius: 24, overflow: "hidden", background: T.bg }}
                >
                  <div className="rc-noscroll" style={{ margin: "12px 12px 0", overflowX: "auto", borderRadius: 14, border: `1px solid ${T.border}`, background: T.surface }}>
                    <button type="button" className="rc-ev-img" onClick={toggle} aria-expanded={open} aria-label={`${open ? "Shrink" : "Enlarge"} ${ev.title} screenshot`} style={{ display: "block", width: "100%", padding: 0, border: 0, background: "none", cursor: open ? "zoom-out" : "zoom-in" }}>
                      <img key={open ? "open" : "closed"} className={open ? "rc-zoom" : undefined} src={ev.img} alt={ev.alt} style={{ display: "block", width: "100%", height: "auto" }} />
                    </button>
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 12, padding: "16px 20px" }}>
                    <span style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                      <span style={{ fontSize: 16, fontWeight: 800 }}>{ev.title}</span>
                      <span style={{ fontSize: 14, fontWeight: 500, color: T.muted }}>{ev.caption}</span>
                    </span>
                    <button type="button" onClick={toggle} style={{ minHeight: 44, padding: "0 4px", border: 0, background: "none", font: "inherit", fontSize: 13, fontWeight: 700, color: T.roseText, cursor: "pointer" }}>
                      <span className="d-only">{open ? "Click to shrink" : "Click to enlarge"}</span>
                      <span className="m-only">{open ? "Swipe · tap to fit" : "Tap to zoom"}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── Ratecard view: packages only ───────────────────────────────────────────────

function RatecardView({ picked, setPicked, pickedPkg, waLink }: { picked: string; setPicked: (id: string) => void; pickedPkg: Pkg; waLink: string }) {
  return (
    <section className="rc-section rc-pad-y" style={{ padding: "80px 24px 96px", background: T.surface, borderBottom: `1px solid ${T.line}` }}>
      <div style={{ ...container, display: "flex", flexDirection: "column", gap: 40 }}>
        <SectionHead
          center
          kicker="Rate card"
          title={
            <h1 className="rc-h2-lg rc-rise" style={{ ...h2Base, fontSize: 48, lineHeight: 1.08 }}>
              Choose your <em style={{ fontStyle: "italic", color: T.rose }}>collab</em> package
            </h1>
          }
        >
          <p style={{ margin: 0, maxWidth: 520, fontSize: 16, lineHeight: 1.6, color: T.inkSoft }}>
            <span className="d-only">Click a package to select it, then send it straight to WhatsApp.</span>
            <span className="m-only">Tap a package to see what&apos;s included.</span>
          </p>
        </SectionHead>
        <div className="rc-pkg-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(300px, 100%), 1fr))", gap: 20, alignItems: "stretch" }}>
          {packages.map((p, idx) => {
            const sel = p.id === picked;
            const custom = isCustom(p);
            return (
              <button
                key={p.id}
                className={`rc-pkg rc-rise${sel ? "" : " is-collapsed"}`}
                type="button"
                aria-pressed={sel}
                onClick={() => setPicked(p.id)}
                style={{
                  position: "relative",
                  gridColumn: custom ? "1 / -1" : "auto",
                  display: "flex",
                  flexDirection: custom ? "row" : "column",
                  flexWrap: "wrap",
                  alignItems: custom ? "center" : "stretch",
                  justifyContent: custom ? "space-between" : "flex-start",
                  gap: custom ? "20px 32px" : 20,
                  padding: custom ? "28px 80px 28px 32px" : "28px 24px",
                  borderRadius: 28,
                  textAlign: "left",
                  font: "inherit",
                  color: custom ? "#FFFFFF" : T.ink,
                  background: custom ? T.ink : sel ? T.bg : T.surface,
                  border: `2px solid ${sel ? T.rose : custom ? T.ink : T.border}`,
                  boxShadow: sel ? "0 30px 60px -28px rgba(194,48,106,.55)" : "0 10px 28px -22px rgba(74,21,48,.35)",
                  transform: sel ? "translateY(-8px)" : "translateY(0)",
                  animationDelay: `${0.06 * idx}s`,
                }}
              >
                {p.popular && (
                  <span style={{ position: "absolute", top: -14, left: 24, padding: "6px 12px", borderRadius: 999, background: T.ink, color: "#FFFFFF", fontSize: 12, fontWeight: 800, letterSpacing: 0.6, textTransform: "uppercase" }}>Most popular</span>
                )}
                {sel && (
                  <span className="rc-pop" style={{ position: "absolute", top: 20, right: 20, ...iconTile(T.rose, "#FFFFFF", 30, 999) }}>
                    <Ico.check size={16} />
                  </span>
                )}
                <span style={{ display: "flex", flexDirection: "column", gap: 6, paddingRight: custom ? 0 : 32 }}>
                  <span style={{ fontSize: 19, fontWeight: 800 }}>{p.name}</span>
                  <span style={{ fontSize: 14, lineHeight: 1.5, color: custom ? T.blush2 : T.muted }}>{p.subtitle}</span>
                </span>
                <span style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  <span style={{ fontFamily: SERIF, fontSize: 32, fontWeight: 600, lineHeight: 1.1, letterSpacing: -0.5 }}>{p.price}</span>
                  <span style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
                    <span style={{ fontSize: 14, fontWeight: 600, color: custom ? T.blush2 : T.muted }}>{p.priceNote}</span>
                    {p.save && <span style={{ padding: "4px 10px", borderRadius: 999, background: T.blush, color: T.roseDeep, fontSize: 12, fontWeight: 800 }}>{p.save}</span>}
                  </span>
                </span>
                {p.features.length > 0 && (
                  <>
                    <span className="rc-pkg-features" style={{ display: "flex", flexDirection: "column", gap: 12, paddingTop: 20, borderTop: `1px solid ${T.border}` }}>
                      {p.features.map((f) => (
                        <span key={f} style={{ display: "flex", alignItems: "flex-start", gap: 10, fontSize: 14, lineHeight: 1.45 }}>
                          <Ico.check size={18} color={T.rose} style={{ flex: "none", marginTop: 1 }} />
                          <span>{f}</span>
                        </span>
                      ))}
                    </span>
                    {!sel && (
                      <span className="m-only" style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 700, color: T.roseText }}>
                        See what&apos;s included <Ico.chevronDown />
                      </span>
                    )}
                  </>
                )}
              </button>
            );
          })}
        </div>
        <div className="d-only" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 20, padding: "20px 20px 20px 28px", borderRadius: 28, background: T.surfaceTint, border: `1px solid ${T.border}` }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <span style={{ fontSize: 13, fontWeight: 700, letterSpacing: 1.2, textTransform: "uppercase", color: T.muted }}>Your selection</span>
            <span style={{ fontSize: 20, fontWeight: 800 }}>
              {pickedPkg.name} <span style={{ fontWeight: 600, color: T.roseText }}>· {pickedPkg.price}</span>
            </span>
          </div>
          <a className="rc-btn rc-btn-primary" href={waLink} target="_blank" rel="noopener noreferrer" style={primaryBtn}>
            <Ico.chat /> Book this via WhatsApp
          </a>
        </div>
      </div>
    </section>
  );
}

// ─── Shared bottom on every view: audience + top content, contact, footer ───────

function SharedBottom({ copyEmail, copyLabel, waLink }: Shared) {
  const [tab, setTab] = useState<TabKey>("gender");
  const audience = AUDIENCE[tab];
  const maxVal = Math.max(...audience.items.map((it) => it[1]));
  const top = analytics.topVideos;

  return (
    <>
      {/* ── Audience + top content ── */}
      <section className="rc-section rc-aud-sec" style={{ padding: "72px 24px 96px" }}>
        <div style={{ ...container, display: "flex", flexWrap: "wrap", gap: 24, alignItems: "stretch" }}>
          <div className="rc-aud-card" style={{ flex: "1 1 400px", minWidth: 0, padding: 32, borderRadius: 32, ...cardBase, display: "flex", flexDirection: "column", gap: 24 }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <h2 style={{ ...h2Base, fontSize: 30 }}>Who&apos;s watching</h2>
              <p style={{ margin: 0, fontSize: 15, color: T.inkSoft }}>{audience.insight}</p>
            </div>
            <div role="tablist" aria-label="Audience breakdown" style={{ display: "flex", gap: 6, padding: 6, borderRadius: 999, background: T.surfaceTint }}>
              {TAB_KEYS.map((key) => {
                const active = key === tab;
                return (
                  <button
                    key={key}
                    className="rc-tab"
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setTab(key)}
                    style={{ flex: "1 1 0", minHeight: 44, border: 0, borderRadius: 999, font: "inherit", fontSize: 15, fontWeight: 700, background: active ? T.surface : "transparent", color: active ? T.roseText : T.inkSoft, boxShadow: active ? "0 6px 16px -8px rgba(74,21,48,.35)" : "none" }}
                  >
                    {AUDIENCE[key].label}
                  </button>
                );
              })}
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
              {audience.items.map(([label, value], i) => (
                <div key={i} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 15, fontWeight: 700 }}>
                    <span>{label}</span>
                    <span style={{ color: T.roseText }}>{pct(value)}</span>
                  </div>
                  <div style={{ height: 14, borderRadius: 999, background: T.barTrack, overflow: "hidden" }}>
                    <div className="rc-bar" style={{ height: "100%", width: `${Math.max(1.5, value)}%`, borderRadius: 999, background: value === maxVal ? T.rose : T.barSoft }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div style={{ flex: "2 1 560px", minWidth: 0, display: "flex", flexDirection: "column", gap: 20 }}>
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "baseline", justifyContent: "space-between", gap: 8 }}>
              <h2 style={{ ...h2Base, fontSize: 30 }}>Top performing content</h2>
              <a href={profile.tiktokUrl} target="_blank" rel="noopener noreferrer" style={{ fontSize: 15, fontWeight: 700, textDecoration: "none", color: T.roseText }}>
                View all on TikTok
              </a>
            </div>
            <div className="rc-top-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(180px, 100%), 1fr))", gap: 16 }}>
              {top.map((v, i) => (
                <a key={i} className="rc-lift rc-top-card" href={profile.tiktokUrl} target="_blank" rel="noopener noreferrer" style={{ display: "flex", flexDirection: "column", borderRadius: 24, overflow: "hidden", ...cardBase, textDecoration: "none", color: T.ink }}>
                  <span className="rc-top-media" style={{ position: "relative", display: "block", aspectRatio: "3 / 4", overflow: "hidden" }}>
                    <img src={v.image} alt={v.title} style={{ display: "block", width: "100%", height: "100%", objectFit: "cover" }} />
                    <span style={{ position: "absolute", top: 12, left: 12, padding: "6px 12px", borderRadius: 999, background: i === 0 ? T.rose : T.ink, color: "#FFFFFF", fontSize: 13, fontWeight: 800 }}>#{i + 1}</span>
                  </span>
                  <span className="rc-top-body" style={{ display: "flex", flexDirection: "column", gap: 4, padding: 16 }}>
                    {i === 0 && <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1.2, textTransform: "uppercase", color: T.roseText }}>{v.title}</span>}
                    <span className="rc-top-views" style={{ fontFamily: SERIF, fontSize: 26, fontWeight: 600, lineHeight: 1.1 }}>
                      {v.views}
                    </span>
                    <span style={{ fontSize: 14, fontWeight: 600, color: T.muted }}>{v.likes}</span>
                    {i === 0 && (
                      <span className="m-only" style={{ marginTop: 6, display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13, fontWeight: 700, color: T.roseText }}>
                        Watch on TikTok <Ico.arrowUpRight />
                      </span>
                    )}
                  </span>
                </a>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── Let's work together ── */}
      <section id="contact" className="rc-section" style={{ padding: "0 24px 96px" }}>
        <div className="rc-contact" style={{ ...container, position: "relative", padding: "72px 48px", borderRadius: 40, background: T.ink, overflow: "hidden", display: "flex", flexDirection: "column", alignItems: "center", gap: 28, textAlign: "center" }}>
          <div className="rc-drift" aria-hidden="true" style={blob(T.rose, 420, { top: -180, left: -80 }, 0.45, 110)} />
          <div className="rc-drift" aria-hidden="true" style={{ ...blob("#8E5BC9", 360, { bottom: -160, right: -60 }, 0.35, 110), animationDelay: "-8s" }} />
          <span style={{ ...eyebrow, position: "relative", color: T.blush2 }}>Let&apos;s work together</span>
          <h2 className="rc-contact-h2" style={{ ...h2Base, position: "relative", maxWidth: 760, fontSize: 52, lineHeight: 1.08, color: "#FFFFFF", textWrap: "balance" } as CSSProperties}>
            Ready to make your brand <em style={{ fontStyle: "italic", color: T.blush2 }}>unforgettable?</em>
          </h2>
          <div style={{ position: "relative", display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 12 }}>
            <a className="rc-btn" href={waLink} target="_blank" rel="noopener noreferrer" style={{ ...primaryBtn, background: "#FFFFFF", color: T.ink, fontWeight: 800 }}>
              <Ico.chat /> WhatsApp
            </a>
            {[
              { key: "mail", el: "button" as const, icon: <Ico.mail />, label: copyLabel },
              { key: "ig", el: "a" as const, href: contact.instagramUrl, icon: <Ico.instagram />, label: "Instagram" },
              { key: "tt", el: "a" as const, href: profile.tiktokUrl, icon: <Ico.tiktok />, label: "TikTok" },
            ].map((b) => {
              const style: CSSProperties = { ...primaryBtn, padding: "0 24px", background: "rgba(255,255,255,.08)", border: "1.5px solid rgba(248,201,218,.5)", color: "#FFFFFF", font: "inherit", fontSize: 16, fontWeight: 700 };
              return b.el === "button" ? (
                <button key={b.key} className="rc-btn" type="button" onClick={copyEmail} style={style}>
                  {b.icon} {b.label}
                </button>
              ) : (
                <a key={b.key} className="rc-btn" href={b.href} target="_blank" rel="noopener noreferrer" style={style}>
                  {b.icon} {b.label}
                </a>
              );
            })}
          </div>
          <span style={{ position: "relative", fontSize: 14, lineHeight: 1.6, color: T.blush2 }}>
            {contact.email} · {contact.whatsapp}
          </span>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="rc-section" style={{ padding: "0 24px 48px" }}>
        <div style={{ ...container, display: "flex", flexDirection: "column", alignItems: "center", gap: 12, textAlign: "center" }}>
          <a href="https://lintasinovasiglobal.com" target="_blank" rel="noopener noreferrer" style={{ display: "flex", alignItems: "center", gap: 10, textDecoration: "none" }}>
            <span style={{ fontSize: 13, color: T.muted }}>Powered by</span>
            <img src="/logo-ligal.png" alt="PT. Lintas Inovasi Global" style={{ height: 26, width: "auto" }} />
          </a>
          <span style={{ fontSize: 12, color: T.muted }}>© 2025–2026 Andienads Management. All rights reserved.</span>
        </div>
      </footer>
    </>
  );
}

// ─── Page shell: header with Home / Analytics / Ratecard, current view, shared bottom ─

export default function RateCardPage() {
  const reduced = useReducedMotion();
  const [view, setView] = useState<View>("home");
  const [picked, setPicked] = useState<string>(DEFAULT_PKG);
  const [copied, setCopied] = useState(false);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setView(viewFromHash());
    const onHash = () => {
      setView(viewFromHash());
      window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });
    };
    window.addEventListener("hashchange", onHash);
    return () => {
      window.removeEventListener("hashchange", onHash);
      if (copyTimer.current) clearTimeout(copyTimer.current);
    };
  }, []);

  const copyEmail = () => {
    try {
      navigator.clipboard?.writeText(contact.email).catch(() => {});
    } catch {
      /* clipboard unavailable: still show feedback */
    }
    setCopied(true);
    if (copyTimer.current) clearTimeout(copyTimer.current);
    copyTimer.current = setTimeout(() => setCopied(false), 1800);
  };

  const pickedPkg = packages.find((p) => p.id === picked) ?? packages[0];
  const waText = isCustom(pickedPkg)
    ? `Hi ${profile.name}, I'd like to discuss a custom video package for my brand.`
    : `Hi ${profile.name}, I'm interested in the ${pickedPkg.name} (${pickedPkg.price}). Can we discuss a collaboration?`;
  const waLink = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(waText)}`;
  const shared: Shared = { reduced, copyEmail, copyLabel: copied ? "Email copied!" : "Copy email", waLink };

  const navLinks = () =>
    VIEWS.map((v) => {
      const active = v.key === view;
      const hint = v.key === "ratecard" && !active; // gentle "click me" cue on Ratecard
      return (
        <a
          key={v.key}
          className={hint ? "rc-navtab rc-navtab-hint" : "rc-navtab"}
          href={`#${v.key}`}
          aria-current={active ? "page" : undefined}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            position: "relative",
            minHeight: 44,
            padding: "0 18px",
            borderRadius: 999,
            fontSize: 15,
            fontWeight: 700,
            textDecoration: "none",
            color: active ? T.roseText : T.ink,
            background: active ? T.blush : "transparent",
          }}
        >
          {v.label}
          {hint && (
            <svg className="rc-scribble" aria-hidden="true" viewBox="0 0 100 10" preserveAspectRatio="none" style={{ position: "absolute", left: 14, right: 14, bottom: 5, width: "calc(100% - 28px)", height: 9, overflow: "visible", pointerEvents: "none" }}>
              <path d="M2 6.5 C 18 3.5, 34 8, 52 5.2 S 84 3.6, 98 5.4" pathLength={1} fill="none" stroke={T.rose} strokeWidth={2.4} strokeLinecap="round" vectorEffect="non-scaling-stroke" style={{ strokeDasharray: 1, strokeDashoffset: 0 }} />
            </svg>
          )}
        </a>
      );
    });

  return (
    <div className="rc" style={{ minHeight: "100vh", background: T.bg, color: T.ink, overflowX: "clip" }}>
      <style>{CSS}</style>

      {/* ── Header ── */}
      <header style={{ position: "sticky", top: 0, zIndex: 20, borderBottom: `1px solid ${T.line}`, background: "rgba(255,246,249,.88)", backdropFilter: "blur(12px)" }}>
        <div className="rc-header-inner" style={{ ...container, padding: "14px 24px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 24 }}>
          <a href="#home" style={{ display: "flex", alignItems: "center", gap: 8, textDecoration: "none", color: T.ink }}>
            <span className="rc-wordmark" style={{ fontFamily: SERIF, fontStyle: "italic", fontWeight: 600, fontSize: 26, letterSpacing: -0.5 }}>
              {profile.handle}
            </span>
            <Ico.verified size={18} />
          </a>
          <nav className="d-only" aria-label="Pages" style={{ display: "flex", gap: 6, padding: 4, borderRadius: 999 }}>
            {navLinks()}
          </nav>
          <a className="rc-btn rc-btn-primary d-only" href={waLink} target="_blank" rel="noopener noreferrer" style={{ ...primaryBtn, minHeight: 44, padding: "0 20px", fontSize: 15 }}>
            Book a collab
          </a>
        </div>
      </header>

      {/* ── Current view ── */}
      <main key={view} className="rc-view">
        {view === "home" && <HomeView {...shared} />}
        {view === "analytics" && <AnalyticsView {...shared} />}
        {view === "ratecard" && <RatecardView picked={picked} setPicked={setPicked} pickedPkg={pickedPkg} waLink={waLink} />}
      </main>

      <SharedBottom {...shared} />

      {/* ── Phone: bottom tab navigation (Home / Analytics / Ratecard / Book) ── */}
      <nav className="m-only rc-barup" aria-label="Pages" style={{ display: "block", position: "fixed", left: 0, right: 0, bottom: 0, zIndex: 30, padding: "0 12px calc(12px + env(safe-area-inset-bottom))" }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 4, padding: 6, borderRadius: 24, background: "rgba(255,255,255,.94)", backdropFilter: "blur(16px)", border: `1px solid ${T.border}`, boxShadow: "0 18px 40px -18px rgba(74,21,48,.5)" }}>
          {VIEWS.map((v) => {
            const active = v.key === view;
            const hint = v.key === "ratecard" && !active;
            const Icon = v.key === "home" ? Ico.home : v.key === "analytics" ? Ico.chart : Ico.tag;
            return (
              <a key={v.key} className="rc-tabitem" href={`#${v.key}`} aria-current={active ? "page" : undefined} style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 3, minHeight: 56, borderRadius: 18, textDecoration: "none", color: active ? T.roseText : T.muted, fontSize: 11, fontWeight: 700 }}>
                <span className={hint ? "rc-tabicon rc-hint" : "rc-tabicon"} style={{ position: "relative", display: "flex", alignItems: "center", justifyContent: "center", width: 44, height: 28, borderRadius: 999, background: active ? T.blush : "transparent", border: `1.5px solid ${hint ? T.blush2 : "transparent"}`, color: hint ? T.roseText : undefined }}>
                  <Icon size={20} />
                  {hint && <span className="rc-pulse" aria-hidden="true" style={{ position: "absolute", top: -3, right: 2, width: 7, height: 7, borderRadius: "50%", background: T.rose, border: "1.5px solid #FFFFFF", boxSizing: "content-box" }} />}
                </span>
                {v.label}
              </a>
            );
          })}
          <a className="rc-tabitem" href={waLink} target="_blank" rel="noopener noreferrer" aria-label={`Book ${pickedPkg.name} via WhatsApp`} style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 3, minHeight: 56, borderRadius: 18, textDecoration: "none", color: "#FFFFFF", background: T.rose, fontSize: 11, fontWeight: 700 }}>
            <span style={{ display: "flex", alignItems: "center", justifyContent: "center", height: 28 }}>
              <Ico.chat size={20} />
            </span>
            Book
          </a>
        </div>
      </nav>
      {copied && (
        <div className="m-only rc-pop" role="status" style={{ display: "flex", position: "fixed", top: 76, left: "50%", marginLeft: -110, width: 220, zIndex: 40, alignItems: "center", justifyContent: "center", gap: 8, padding: "12px 16px", borderRadius: 999, background: T.ink, color: "#FFFFFF", fontSize: 14, fontWeight: 700, boxShadow: "0 16px 32px -14px rgba(74,21,48,.6)" }}>
          <Ico.check size={16} color={T.blush2} /> Email copied
        </div>
      )}
    </div>
  );
}

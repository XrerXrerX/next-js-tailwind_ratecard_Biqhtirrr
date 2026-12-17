/** @format */

"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { SITE_CONTENT, T } from "@/lib/site-content";

// ─── Biolink home (/) ──────────────────────────────────────────────────────────
// "Soft blush" link-in-bio page. Content comes from SITE_CONTENT
// (lib/site-content.ts); colors from T.

const C = SITE_CONTENT;
const SERIF = "var(--font-fraunces), Georgia, 'Times New Roman', serif";
const WA_NUMBER = C.contact.whatsapp.replace(/\D/g, "");
const IG_HANDLE = "@" + (C.contact.instagramUrl.replace(/\/+$/, "").split("/").pop() || "");
const STARTING_PRICE = C.packages.find((p) => /\d/.test(p.price))?.price;

const CSS = `
.bl *{box-sizing:border-box}
.bl a:focus-visible,.bl button:focus-visible{outline:3px solid ${T.rose};outline-offset:3px}
@keyframes blRise{from{opacity:0;transform:translateY(22px) scale(.98)}}
@keyframes blSpin{to{transform:rotate(360deg)}}
@keyframes blDrift{0%,100%{transform:translate(0,0) scale(1)}50%{transform:translate(24px,-18px) scale(1.1)}}
@keyframes blToast{from{opacity:0;transform:translate(-50%,-16px) scale(.96)}}
.bl-rise{animation:blRise .9s cubic-bezier(.2,.9,.25,1.12) both}
.bl-spin{animation:blSpin 7s linear infinite}
.bl-drift{animation:blDrift 14s ease-in-out infinite}
.bl-toast{animation:blToast .45s cubic-bezier(.2,1.3,.4,1) both}
.bl-btn{transition:transform .4s cubic-bezier(.2,1.4,.4,1),box-shadow .35s ease,background-color .25s ease}
.bl-btn:hover{transform:translateY(-2px);box-shadow:0 14px 28px -16px rgba(74,21,48,.45)}
.bl-btn:active{transform:scale(.97);transition-duration:.08s}
@media (prefers-reduced-motion: reduce){.bl-rise,.bl-spin,.bl-drift,.bl-toast{animation:none !important}.bl-btn{transition:none !important}}
`;

// ─── Icons ──────────────────────────────────────────────────────────────────────

const strokeProps = (color: string, sw = 2) => ({
  width: 22,
  height: 22,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: color,
  strokeWidth: sw,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
});

const ChatIcon = ({ color = "currentColor" }: { color?: string }) => (
  <svg {...strokeProps(color)}>
    <path d="M20.5 11.6a8.5 8.5 0 0 1-12.6 7.4L3.5 20.5l1.6-4.2A8.5 8.5 0 1 1 20.5 11.6z" />
  </svg>
);
const TiktokIcon = () => (
  <svg {...strokeProps(T.rose)}>
    <path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5" />
    <path d="M14 3c.5 2.8 2.4 4.6 5 5" />
  </svg>
);
const IgIcon = () => (
  <svg {...strokeProps(T.rose)}>
    <rect x="3" y="3" width="18" height="18" rx="5" />
    <circle cx="12" cy="12" r="4" />
    <circle cx="17.5" cy="6.5" r="1" fill={T.rose} />
  </svg>
);
const MailIcon = () => (
  <svg {...strokeProps(T.rose)}>
    <rect x="3" y="5" width="18" height="14" rx="3" />
    <path d="M3.5 7l8.5 6 8.5-6" />
  </svg>
);
const ArrowRight = () => (
  <svg {...strokeProps("currentColor", 2.2)} width={18} height={18}>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);
const ArrowUpRight = () => (
  <svg {...strokeProps("currentColor", 2.4)} width={18} height={18}>
    <path d="M7 17L17 7M9 7h8v8" />
  </svg>
);
const CheckIcon = ({ color }: { color: string }) => (
  <svg {...strokeProps(color, 3)} width={16} height={16}>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
);

// ─── Pieces ─────────────────────────────────────────────────────────────────────

const rowBtn = (primary: boolean): CSSProperties => ({
  display: "flex",
  alignItems: "center",
  gap: 14,
  width: "100%",
  minHeight: 58,
  padding: "0 20px",
  borderRadius: 20,
  background: primary ? T.rose : T.surface,
  border: primary ? 0 : `1px solid ${T.border}`,
  color: primary ? "#FFFFFF" : T.ink,
  textDecoration: "none",
  font: "inherit",
  fontSize: 16,
  fontWeight: 700,
  textAlign: "left",
  cursor: "pointer",
});

function LinkRow({ href, icon, label, aside, primary, delay }: { href: string; icon: ReactNode; label: string; aside: ReactNode; primary?: boolean; delay: number }) {
  return (
    <a className="bl-btn bl-rise" href={href} target="_blank" rel="noopener noreferrer" style={{ ...rowBtn(!!primary), animationDelay: `${delay}s` }}>
      {icon}
      <span style={{ flex: 1 }}>{label}</span>
      {aside}
    </a>
  );
}

// ─── Page ───────────────────────────────────────────────────────────────────────

export default function Home() {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const copyEmail = () => {
    try {
      navigator.clipboard?.writeText(C.contact.email).catch(() => {});
    } catch {
      /* clipboard unavailable: still show feedback */
    }
    setCopied(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 2000);
  };

  const muted: CSSProperties = { fontSize: 13, fontWeight: 600, color: T.muted };

  return (
    <main className="bl" style={{ position: "relative", minHeight: "100dvh", background: T.bg, color: T.ink, overflow: "hidden", display: "flex", justifyContent: "center" }}>
      <style>{CSS}</style>
      <div className="bl-drift" aria-hidden="true" style={{ position: "absolute", width: 300, height: 300, borderRadius: "50%", background: T.glowPink, filter: "blur(70px)", opacity: 0.8, top: -90, right: -110 }} />
      <div className="bl-drift" aria-hidden="true" style={{ position: "absolute", width: 260, height: 260, borderRadius: "50%", background: T.glowLilac, filter: "blur(70px)", opacity: 0.8, bottom: 60, left: -120, animationDelay: "-6s" }} />

      <div style={{ position: "relative", width: "100%", maxWidth: 430, minHeight: "100dvh", padding: "52px 24px 28px", display: "flex", flexDirection: "column", alignItems: "center", gap: 22 }}>
        <div className="bl-rise" style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12, textAlign: "center" }}>
          <div style={{ position: "relative", width: 124, height: 124 }}>
            <div className="bl-spin" aria-hidden="true" style={{ position: "absolute", inset: 0, borderRadius: "50%", background: `conic-gradient(${T.rose}, ${T.blush2}, #B9A0E8, ${T.rose})` }} />
            <div style={{ position: "absolute", inset: 4, borderRadius: "50%", background: T.bg }} />
            <img src={C.profileImage} alt={C.profile.name} style={{ position: "absolute", inset: 8, width: 108, height: 108, borderRadius: "50%", objectFit: "cover", objectPosition: "50% 18%" }} />
            <span style={{ position: "absolute", right: 4, bottom: 6, display: "flex", width: 28, height: 28, borderRadius: "50%", background: T.surface, alignItems: "center", justifyContent: "center" }}>
              <svg width="22" height="22" viewBox="0 0 24 24" role="img" aria-label="Verified creator">
                <circle cx="12" cy="12" r="10" fill={T.rose} />
                <path d="M8 12.3l2.6 2.6 5-5.2" fill="none" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <h1 style={{ margin: 0, fontFamily: SERIF, fontStyle: "italic", fontWeight: 600, fontSize: 38, lineHeight: 1.05, letterSpacing: -0.5 }}>{C.profile.name}</h1>
            <span style={{ fontSize: 15, fontWeight: 700, color: T.roseText }}>{C.profile.handle}</span>
            <span style={{ fontSize: 14, fontWeight: 500, color: T.inkSoft }}>{C.profile.tagline}</span>
          </div>
        </div>

        <div className="bl-rise" style={{ width: "100%", display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", padding: "14px 6px", borderRadius: 22, background: "rgba(255,255,255,.8)", border: `1px solid ${T.border}`, animationDelay: ".08s" }}>
          {[
            [C.profile.followers, "Followers"],
            [C.profile.totalLikes, "Likes"],
            [C.analytics.monthlyViews, "Views / 28d"],
          ].map(([num, label], i) => (
            <div key={label} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 2, borderLeft: i === 0 ? undefined : `1px solid ${T.line2}` }}>
              <span style={{ fontFamily: SERIF, fontSize: 22, fontWeight: 600 }}>{num}</span>
              <span style={{ fontSize: 12, fontWeight: 600, color: T.muted }}>{label}</span>
            </div>
          ))}
        </div>

        <div style={{ width: "100%", display: "flex", flexDirection: "column", gap: 12 }}>
          <LinkRow href={`https://wa.me/${WA_NUMBER}`} primary delay={0.16} icon={<ChatIcon />} label="Collab via WhatsApp" aside={<ArrowRight />} />
          <LinkRow href={C.profile.tiktokUrl} delay={0.22} icon={<TiktokIcon />} label="TikTok" aside={<span style={muted}>{C.profile.followers}</span>} />
          <LinkRow href={C.contact.instagramUrl} delay={0.28} icon={<IgIcon />} label="Instagram" aside={<span style={muted}>{IG_HANDLE}</span>} />
          <button className="bl-btn bl-rise" type="button" onClick={copyEmail} style={{ ...rowBtn(false), animationDelay: ".34s" }}>
            <MailIcon />
            <span style={{ flex: 1 }}>Copy email</span>
            <span style={{ fontSize: 13, fontWeight: 700, color: T.roseText }}>{copied ? "Copied" : "Tap"}</span>
          </button>
        </div>

        <Link className="bl-btn bl-rise" href="/ratecard#ratecard" style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, minHeight: 64, padding: "0 12px 0 20px", borderRadius: 22, background: T.ink, color: "#FFFFFF", textDecoration: "none", animationDelay: ".42s" }}>
          <span style={{ display: "flex", flexDirection: "column", gap: 2 }}>
            <span style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: 19, fontWeight: 600 }}>View my rate card</span>
            {STARTING_PRICE && <span style={{ fontSize: 12, fontWeight: 600, color: T.blush2 }}>Packages from {STARTING_PRICE}</span>}
          </span>
          <span style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 42, height: 42, borderRadius: "50%", background: T.blush2, color: T.ink }}>
            <ArrowUpRight />
          </span>
        </Link>

        <a href="https://lintasinovasiglobal.com" target="_blank" rel="noopener noreferrer" style={{ marginTop: "auto", display: "flex", alignItems: "center", gap: 8, textDecoration: "none" }}>
          <span style={{ fontSize: 12, color: T.muted }}>Powered by</span>
          <img src="/logo-ligal.png" alt="PT. Lintas Inovasi Global" style={{ height: 20, width: "auto" }} />
        </a>
      </div>

      {copied && (
        <div className="bl-toast" role="status" style={{ position: "fixed", left: "50%", top: 20, transform: "translateX(-50%)", display: "flex", alignItems: "center", gap: 8, padding: "12px 18px", borderRadius: 999, background: T.ink, color: "#FFFFFF", fontSize: 14, fontWeight: 700, whiteSpace: "nowrap", boxShadow: "0 16px 32px -14px rgba(74,21,48,.6)", zIndex: 50 }}>
          <CheckIcon color={T.blush2} />
          Email copied to clipboard
        </div>
      )}
    </main>
  );
}

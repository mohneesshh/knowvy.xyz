"use client";

import dynamic from "next/dynamic";
import { motion } from "framer-motion";
import { ArrowUpRight, ChevronRight, Mic } from "lucide-react";
import { EVENT_INFO } from "../data-ignite/eventData";
import { MagneticWrap } from "./MagneticButton";

function HeroFallbackArtwork() {
  return (
    <div
      aria-hidden="true"
      className="relative h-full w-full overflow-hidden bg-gradient-to-b from-[#CEDBFC] via-[#E3EBFE] to-[#F7F9FF]"
    >
      <svg
        viewBox="0 0 1440 780"
        preserveAspectRatio="xMinYMax slice"
        className="absolute inset-0 h-full w-full"
      >
        <defs>
          <radialGradient id="halftoneSphereFallback" cx="35%" cy="32%" r="68%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="52%" stopColor="#5D84F8" />
            <stop offset="100%" stopColor="#2B52D9" />
          </radialGradient>
        </defs>

        <circle
          cx="420"
          cy="490"
          r="270"
          fill="url(#halftoneSphereFallback)"
          opacity="0.92"
        />

        <ellipse
          cx="420"
          cy="490"
          rx="360"
          ry="110"
          transform="rotate(-18 420 490)"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="2"
          strokeDasharray="4 10"
          opacity="0.7"
        />
      </svg>
    </div>
  );
}

const HeroAiArtwork3D = dynamic(() => import("./HeroAiArtwork3D"), {
  ssr: false,
  loading: () => <HeroFallbackArtwork />,
});

/* Event icons */

function CalendarEventIcon() {
  return (
    <svg viewBox="0 0 32 32" className="h-6 w-6 shrink-0" aria-hidden="true">
      <rect
        x="4"
        y="6"
        width="24"
        height="22"
        rx="5"
        fill="#FFFFFF"
        stroke="#111216"
        strokeWidth="1.5"
      />
      <path d="M4 11a5 5 0 0 1 5-5h14a5 5 0 0 1 5 5v2.5H4V11z" fill="#3B66F5" />
      <rect x="9.5" y="3" width="2.5" height="5" rx="1.25" fill="#111216" />
      <rect x="20" y="3" width="2.5" height="5" rx="1.25" fill="#111216" />
      <text
        x="16"
        y="24"
        textAnchor="middle"
        fontSize="10"
        fontWeight="800"
        fontFamily="Outfit, sans-serif"
        fill="#111216"
      >
        17
      </text>
    </svg>
  );
}

function ClockEventIcon() {
  return (
    <svg viewBox="0 0 32 32" className="h-6 w-6 shrink-0" aria-hidden="true">
      <circle
        cx="16"
        cy="16"
        r="11.5"
        fill="#FFFFFF"
        stroke="#111216"
        strokeWidth="1.5"
      />
      <path
        d="M16 10v6.2l4.2 2.4"
        fill="none"
        stroke="#111216"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="16" cy="16" r="1.7" fill="#3B66F5" />
    </svg>
  );
}

function LocationPinEventIcon() {
  return (
    <svg viewBox="0 0 32 32" className="h-6 w-6 shrink-0" aria-hidden="true">
      <path
        d="M16 3.5c-4.9 0-8.8 3.9-8.8 8.7 0 6 7.4 14 8.2 14.9a.8.8 0 0 0 1.2 0c.8-.9 8.2-8.9 8.2-14.9 0-4.8-3.9-8.7-8.8-8.7z"
        fill="#FFFFFF"
        stroke="#111216"
        strokeWidth="1.5"
      />
      <circle cx="16" cy="12.2" r="3.4" fill="#3B66F5" />
    </svg>
  );
}

function VenueEventIcon() {
  return (
    <svg viewBox="0 0 32 32" className="h-6 w-6 shrink-0" aria-hidden="true">
      <rect
        x="6"
        y="5"
        width="13"
        height="22"
        rx="2.5"
        fill="#FFFFFF"
        stroke="#111216"
        strokeWidth="1.5"
      />
      <rect
        x="17"
        y="12"
        width="9"
        height="15"
        rx="2"
        fill="#DCE5FE"
        stroke="#111216"
        strokeWidth="1.5"
      />
      <rect x="9.5" y="9" width="2.5" height="2.5" fill="#3B66F5" />
      <rect x="13.5" y="9" width="2.5" height="2.5" fill="#3B66F5" />
      <rect x="9.5" y="14" width="2.5" height="2.5" fill="#111216" />
      <rect x="13.5" y="14" width="2.5" height="2.5" fill="#111216" />
      <rect x="11" y="20.5" width="3" height="6.5" fill="#111216" />
    </svg>
  );
}

/* Main hero section */

export function HeroSection() {
  return (
    <section
      id="home"
      className="relative flex min-h-[calc(100vh-4rem)] flex-col justify-center overflow-hidden border-b border-[#111216]/8 bg-gradient-to-b from-[#CEDBFC] via-[#E3EBFE] to-[#EEF3FF]"
    >
      {/* Full-Bleed 3D Artwork */}
      <div
        data-testid="hero-3d-canvas"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0"
      >
        <HeroAiArtwork3D onContextLost={() => {}} />
      </div>

      {/* Mobile readability overlay */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-b from-[#DCE6FD]/88 via-[#E7EEFE]/70 to-transparent lg:hidden"
      />

      {/* Hero content */}
      <div className="relative z-10 mx-auto w-full max-w-7xl px-4 pb-16 pt-10 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          <div className="hidden lg:block lg:col-span-6" aria-hidden="true" />

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.45,
              ease: [0.16, 1, 0.3, 1],
            }}
            className="lg:col-span-6"
          >
            {/* Speaker CTA */}
            <a
              href={EVENT_INFO.urls.callForSpeakers}
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex min-h-[38px] items-center gap-2 whitespace-nowrap rounded-full bg-white/95 px-4 py-1.5 text-xs font-medium text-[#111216] shadow-[0_10px_28px_-10px_rgba(23,37,84,0.22)] transition-all hover:bg-white hover:text-[#3B66F5]"
            >
              <Mic className="h-3.5 w-3.5 text-[#3B66F5]" aria-hidden="true" />
              <span>Apply as a speaker</span>
              <ChevronRight
                className="h-3.5 w-3.5 text-[#111216]/60 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </a>

            {/* Heading */}
            <div className="mt-7">
              <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#111216]/70">
                Bhopal, India · Global AI Community · Partner: Microsoft
              </p>

              <h1 className="mt-2.5 font-display text-[clamp(2rem,3.8vw,3.7rem)] font-bold leading-[1.03] tracking-[-0.035em] text-[#111216]">
                <span className="block">IGNITE //localhost</span>

                <span className="mt-1 inline-flex items-center gap-3">
                  <span>Bhopal</span>
                  <span className="inline-flex shrink-0 items-center justify-center rounded-lg border-[1.75px] border-[#111216] px-2.5 py-0.5 font-mono text-[0.46em] font-semibold leading-none tracking-tight text-[#111216]">
                    27
                  </span>
                </span>
              </h1>

              <p
                className="mt-3.5 text-xl font-medium tracking-[-0.01em] text-[#111216]/85 sm:text-2xl"
                style={{ textWrap: "balance" }}
              >
                Where ideas meet intelligence.
              </p>
            </div>

            {/* Event information */}
            <div className="mt-8 grid max-w-lg grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2">
              <div className="flex items-center gap-3">
                <CalendarEventIcon />
                <span className="text-sm font-semibold tabular-nums text-[#111216]">
                  17 January 2027
                </span>
              </div>

              <div className="flex items-center gap-3">
                <ClockEventIcon />
                <span className="text-sm font-semibold tabular-nums text-[#111216]">
                  12:00 PM – 4:00 PM IST
                </span>
              </div>

              <div className="flex items-center gap-3">
                <LocationPinEventIcon />
                <span className="text-sm font-semibold text-[#111216]">
                  Sheryians HQ, Bhopal
                </span>
              </div>

              <div className="flex items-center gap-3">
                <VenueEventIcon />
                <span className="text-sm font-semibold text-[#111216]">
                  In-person · Knowvy Tech
                </span>
              </div>
            </div>

            {/* Action buttons */}
            <div className="mt-10 flex flex-wrap items-center gap-3">
              <MagneticWrap strength={0.14}>
                <a
                  href="#digital-card"
                  className="inline-flex min-h-[46px] items-center justify-center whitespace-nowrap rounded-full bg-white px-6 py-3 text-xs font-bold tracking-wide text-[#111216] shadow-[0_10px_24px_-10px_rgba(23,37,84,0.2)] transition-colors hover:bg-[#3B66F5] hover:text-white"
                >
                  Create ID Card
                </a>
              </MagneticWrap>

              <MagneticWrap strength={0.18}>
                <a
                  href={EVENT_INFO.urls.register}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[46px] items-center gap-2 whitespace-nowrap rounded-full bg-[#111216] px-7 py-3 text-xs font-bold tracking-wide text-white shadow-[0_14px_28px_-10px_rgba(17,18,22,0.4)] transition-colors hover:bg-[#3B66F5]"
                >
                  <span>Register now</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
              </MagneticWrap>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Mobile artwork spacing */}
      <div className="h-52 lg:hidden" aria-hidden="true" />
    </section>
  );
}

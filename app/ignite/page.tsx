"use client";
import "./ignite.css";

import { MotionConfig } from "framer-motion";
import { Navbar } from "@/components/ignite/Navbar";
import { HeroSection } from "@/components/ignite/HeroSection";
import { EventDetails } from "@/components/ignite/EventDetails";
import { PartnersSection } from "@/components/ignite/PartnersSection";
import { DigitalCardGenerator } from "@/components/ignite/DigitalCardGenerator";
import { ParticipationCards } from "@/components/ignite/ParticipationCards";
import { SocialAndContact } from "@/components/ignite/SocialAndContact";
import { Footer } from "@/components/ignite/Footer";

export default function IgnitePage() {
  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#EEF3FF] text-[#111216]">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-[#111216] focus:px-4 focus:py-2.5 focus:text-xs focus:font-bold focus:text-white"
        >
          Skip to main content
        </a>
        <Navbar />
        <main id="main-content" tabIndex={-1}>
          <HeroSection />
          <EventDetails />
          <PartnersSection />
          <DigitalCardGenerator />
          <ParticipationCards />
          <SocialAndContact />
        </main>
        <Footer />
      </div>
    </MotionConfig>
  );
}

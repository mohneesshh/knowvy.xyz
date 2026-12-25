import { Navbar } from "@/components/layout/Navbar";
import { HeroSection } from "@/components/sections/HeroSection";
import { PartnersSection } from "@/components/sections/PartnersSection";
import { AboutSection } from "@/components/sections/AboutSection";
import { WhatWeDo } from "@/components/sections/WhatWeDo";
import { PastEvents } from "@/components/sections/PastEvents";
import { GallerySection } from "@/components/sections/GallerySection";
import { Team } from "@/components/sections/Team";
import { Achievements } from "@/components/sections/Achievements";
import { JoinUsSection } from "@/components/sections/JoinUsSection";
import { CoreTeamCTA } from "@/components/sections/CoreTeamCTA";
import { Footer } from "@/components/layout/Footer";

export function HomePage() {
  return (
    <main className="flex min-h-screen flex-col bg-background text-foreground">
      <Navbar />
      <HeroSection />
      <PartnersSection />
      <AboutSection />
      <WhatWeDo />
      <PastEvents />
      <GallerySection />
      <Team />
      {/* Colour block — lime */}
      <Achievements />
      {/* Colour block — brand violet */}
      <JoinUsSection />
      <CoreTeamCTA />
      <Footer />
    </main>
  );
}

import type { ReactNode } from "react";
import { Navbar } from "./Navbar";
import { Footer } from "./Footer";

/** Navbar, a narrow readable column and the footer, for every page except the home page. */
export function PageShell({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <Navbar />
      <main className="mx-auto w-full max-w-2xl flex-1 px-6 pb-24 pt-32">
        <h1 className="u-display u-d3 mb-8">{title}</h1>
        {children}
      </main>
      <Footer />
    </div>
  );
}

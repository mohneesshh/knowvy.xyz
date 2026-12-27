import type { ReactNode } from "react";
import { Navbar } from "./Navbar";
import { Footer } from "./Footer";

/** Navbar, a readable column and the footer, for every page except the home page. */
export function PageShell({
  title,
  wide = false,
  children,
}: {
  title?: string;
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <Navbar />
      <main className={`mx-auto w-full flex-1 px-6 pb-24 pt-32 ${wide ? "max-w-4xl" : "max-w-2xl"}`}>
        {title && <h1 className="u-display u-d3 mb-8">{title}</h1>}
        {children}
      </main>
      <Footer />
    </div>
  );
}

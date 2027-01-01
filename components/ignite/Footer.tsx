import { useEffect, useRef } from 'react';
import { Camera as Instagram, BriefcaseBusiness as Linkedin, PlayCircle as Youtube } from 'lucide-react';
import {
  EVENT_INFO,
  GLOBAL_AI_SOCIALS,
  KNOWVY_SOCIALS,
  NAV_LINKS,
} from '../data-ignite/eventData';

function FooterHalftoneHorizon() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const draw = () => {
      const w = canvas.clientWidth || 1200;
      const h = canvas.clientHeight || 160;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const step = 12;
      for (let x = 6; x < w; x += step) {
        const nx = x / w;
        const ridge1 = Math.sin(nx * 5.2 + 0.4) * 28 + Math.cos(nx * 11.5) * 10;
        const ridge2 = Math.sin(nx * 3.6 + 2.1) * 34 + Math.cos(nx * 8.2) * 12;
        const crestY = h * 0.42 + Math.min(ridge1, ridge2);

        for (let y = 8; y < h; y += step) {
          if (y < crestY) continue;
          const depth = Math.min(1, (y - crestY) / (h - crestY + 1));
          const highlight = Math.sin(nx * 14 + y * 0.08) * 0.5 + 0.5;
          const radius = 1.0 + depth * 2.4;

          ctx.beginPath();
          ctx.arc(x, y, radius, 0, Math.PI * 2);
          ctx.fillStyle =
            highlight > 0.62
              ? `rgba(255, 255, 255, ${0.42 + depth * 0.42})`
              : `rgba(59, 102, 245, ${0.14 + depth * 0.28})`;
          ctx.fill();
        }
      }
    };

    draw();
    window.addEventListener('resize', draw);
    return () => window.removeEventListener('resize', draw);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none block h-32 w-full sm:h-40"
    />
  );
}

export function Footer() {
  return (
    <footer className="relative overflow-hidden bg-gradient-to-b from-[#EEF3FF] via-[#DFE8FE] to-[#CEDBFC] text-[#111216]">
      <div className="mx-auto max-w-7xl px-4 pb-6 pt-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          {/* Left Brand Lockup & Social Icons */}
          <div className="md:col-span-5">
            <a
              href="#home"
              className="inline-flex items-center font-display text-base font-extrabold tracking-tight text-[#111216] sm:text-lg"
            >
              IGNITE //localhost — BHOPAL
            </a>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-[#111216]/75">
              Organised locally by Knowvy Technologies in association with Global
              AI Community. Global Partner: Microsoft.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              <a
                href={GLOBAL_AI_SOCIALS[2].url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Global AI Community on X"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#111216]/12 bg-white font-mono text-xs font-bold text-[#111216] transition-colors hover:border-[#3B66F5] hover:text-[#3B66F5]"
              >
                X
              </a>
              <a
                href={GLOBAL_AI_SOCIALS[0].url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Global AI Community on Instagram"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#111216]/12 bg-white text-[#111216] transition-colors hover:border-[#3B66F5] hover:text-[#3B66F5]"
              >
                <Instagram className="h-4 w-4" aria-hidden="true" />
              </a>
              <a
                href={GLOBAL_AI_SOCIALS[1].url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Global AI Community on LinkedIn"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#111216]/12 bg-white text-[#111216] transition-colors hover:border-[#3B66F5] hover:text-[#3B66F5]"
              >
                <Linkedin className="h-4 w-4" aria-hidden="true" />
              </a>
              <a
                href={GLOBAL_AI_SOCIALS[3].url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Global AI Community on YouTube"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#111216]/12 bg-white text-[#111216] transition-colors hover:border-[#3B66F5] hover:text-[#3B66F5]"
              >
                <Youtube className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </div>

          {/* Right Multi-Column Links */}
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 md:col-span-7">
            <h2 className="sr-only">Site links and organizer channels</h2>
            <div>
              <h3 className="font-display text-sm font-bold text-[#111216]">
                Navigation
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm text-[#111216]/75">
                {NAV_LINKS.map((link) => (
                  <li key={link.href}>
                    <a
                      href={link.href}
                      className="transition-colors hover:text-[#3B66F5]"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="font-display text-sm font-bold text-[#111216]">
                Event Portals
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm text-[#111216]/75">
                <li>
                  <a
                    href={EVENT_INFO.urls.register}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="transition-colors hover:text-[#3B66F5]"
                  >
                    Registration
                  </a>
                </li>
                <li>
                  <a
                    href={EVENT_INFO.urls.callForSpeakers}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="transition-colors hover:text-[#3B66F5]"
                  >
                    Call for Speakers
                  </a>
                </li>
                <li>
                  <a
                    href={EVENT_INFO.urls.eventPage}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="transition-colors hover:text-[#3B66F5]"
                  >
                    Official Page
                  </a>
                </li>
                <li>
                  <a
                    href={EVENT_INFO.urls.googleMaps}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="transition-colors hover:text-[#3B66F5]"
                  >
                    Directions
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="font-display text-sm font-bold text-[#111216]">
                Knowvy Tech
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm text-[#111216]/75">
                {KNOWVY_SOCIALS.map((item) => (
                  <li key={item.url}>
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="transition-colors hover:text-[#3B66F5]"
                    >
                      {item.platform}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-3 border-t border-[#111216]/10 pt-6 text-xs text-[#111216]/70 sm:flex-row sm:items-center">
          <p>
            © 2027 Knowvy Technologies. Event microsite for IGNITE //localhost –
            Bhopal 2027.
          </p>
          <p className="font-mono text-[#111216]/80">
            Sunday, 17 January 2027 · Sheryians HQ, Bhopal
          </p>
        </div>
      </div>

      {/* Subtle Blue & White Halftone Horizon Closing Band */}
      <FooterHalftoneHorizon />
    </footer>
  );
}

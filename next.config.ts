import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

export default function config(phase: string): NextConfig {
  // Under `next dev` there is no Cloudflare Worker, so *.dev.ts routes stand in for it.
  if (phase === PHASE_DEVELOPMENT_SERVER) return { pageExtensions: ["tsx", "ts", "jsx", "js", "dev.ts"] };
  // Plain files in out/, no server. Cloudflare serves them.
  return { output: "export" };
}

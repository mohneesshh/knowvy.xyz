import type { Metadata } from "next";
import { AuthProvider } from "@/components/auth/AuthProvider";
import { PageShell } from "@/components/layout/PageShell";

export const metadata: Metadata = {
  title: "Your account | Knowvy",
  robots: { index: false },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <PageShell title="Your account">
      <AuthProvider>{children}</AuthProvider>
    </PageShell>
  );
}

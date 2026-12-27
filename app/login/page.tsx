import type { Metadata } from "next";
import Link from "next/link";
import { GoogleSignIn } from "@/components/auth/GoogleSignIn";
import { PageShell } from "@/components/layout/PageShell";

export const metadata: Metadata = {
  title: "Sign in | Knowvy",
  robots: { index: false },
};

export default function Page() {
  return (
    <PageShell title="Join Knowvy">
      {/* Shown only when the address ends in #under-18 */}
      <p id="under-18" className="u-card mb-6 hidden p-5 text-sm target:block">
        Accounts are for people aged 18 or older, so we deleted the account you just created. You can still read
        everything public on Knowvy.
      </p>
      <p className="mb-6 text-muted-foreground">
        One account for students, developers, founders and business owners. Signing up and logging in are the same
        button.
      </p>
      {process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ? <GoogleSignIn /> : <p>Sign-in is not set up yet.</p>}
      <p className="mt-6 text-xs text-muted-foreground">
        You must be 18 or older. By continuing you accept the{" "}
        <Link href="/terms" className="underline">terms</Link> and{" "}
        <Link href="/privacy" className="underline">privacy policy</Link>.
      </p>
    </PageShell>
  );
}

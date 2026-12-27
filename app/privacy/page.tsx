import type { Metadata } from "next";
import { PageShell } from "@/components/layout/PageShell";

export const metadata: Metadata = {
  title: "Privacy policy | Knowvy",
  description: "What Knowvy Technologies collects when you create an account, who can see it and how to delete it.",
};

export default function Page() {
  return (
    <PageShell title="Privacy policy">
      <div className="space-y-4 text-sm leading-relaxed [&_h2]:mt-8 [&_h2]:text-base [&_h2]:font-bold [&_ul]:list-disc [&_ul]:pl-5">
        <p>Knowvy Technologies runs this website. This policy covers what happens to your information.</p>

        <h2>What we collect</h2>
        <ul>
          <li>From Google when you sign in: your name, email address and profile photo.</li>
          <li>What you add yourself: username, city, skills, links, a short description and similar profile details.</li>
          <li>If you register a business or organisation: the details you give about it.</li>
        </ul>

        <h2>Who can see it</h2>
        <ul>
          <li>Your profile is private unless you choose to be listed. Listed profiles are visible to signed-in members.</li>
          <li>Your email address is never shown to other members.</li>
          <li>Approved business pages are public and can appear in search engines.</li>
          <li>Our administrators can see profiles and business requests in order to run and moderate the community.</li>
        </ul>

        <h2>Why we use it</h2>
        <p>To give you an account, show your profile as you chose, review business requests and keep the community safe. We do not sell your data.</p>

        <h2>Services we rely on</h2>
        <p>Google (sign-in), Supabase (accounts and database) and Cloudflare (hosting) process data for us. Your browser stores a sign-in token and your theme choice.</p>

        <h2>Age</h2>
        <p>Accounts are only for people aged 18 or older.</p>

        <h2>Deleting your data</h2>
        <p>
          Use “Delete my account” on your account page. It removes your profile and any business you alone run.
          Suspended accounts cannot delete themselves; contact us and we will handle the request.
        </p>

        <h2>Contact</h2>
        <p>
          For questions, corrections or complaints about your data, message us on{" "}
          <a href="https://linkedin.com/company/knowvy" className="underline">LinkedIn</a>.
        </p>
      </div>
    </PageShell>
  );
}

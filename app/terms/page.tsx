import type { Metadata } from "next";
import Link from "next/link";
import { PageShell } from "@/components/layout/PageShell";

export const metadata: Metadata = {
  title: "Terms of use | Knowvy",
  description: "The rules for using a Knowvy Technologies community account.",
};

export default function Page() {
  return (
    <PageShell title="Terms of use">
      <div className="space-y-4 text-sm leading-relaxed [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5">
        <p>By creating a Knowvy account you agree to these terms.</p>
        <ul>
          <li>You are 18 or older and have one account, in your own name.</li>
          <li>Your profile and any business you register are accurate, and you have the right to represent that business.</li>
          <li>You do not post unlawful, abusive or misleading content, spam members or collect their details in bulk.</li>
          <li>Business pages appear only after we approve them. We may reject, remove or suspend any page or account.</li>
          <li>Events and links to other websites are run by their organisers, not by us.</li>
          <li>The service is free and offered as it is, without a guarantee that it will always be available.</li>
          <li>You can delete your account at any time.</li>
        </ul>
        <p>
          See also the <Link href="/privacy" className="underline">privacy policy</Link>.
        </p>
      </div>
    </PageShell>
  );
}

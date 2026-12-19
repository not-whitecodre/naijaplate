import type { Metadata } from "next";
import { shareMeta } from "@/components/seo";
import Link from "next/link";
import { LegalPage } from "@/components/site/legal";
import { CONTACT_EMAIL, CONTACT_HREF } from "@/components/site/contact";


export const metadata: Metadata = shareMeta("/terms", {
  title: "Terms",
  description: "The plain-language terms for using NaijaPlate.",
});

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms"
      updated="18 December 2026"
      intro="By using NaijaPlate you agree to these terms. They are short on purpose."
    >
      <section>
        <h2>What NaijaPlate is</h2>
        <p>
          NaijaPlate is a free service, built at the Kwara AI Summit 2.0 AI Hackathon, that plans meals from food vendors in Ilorin, helps vendors keep
          their menus up to date, and lets ingredient suppliers show vendors their price lists. It is a new project and may change or stop.
        </p>
      </section>

      <section>
        <h2>Not medical advice</h2>
        <p>
          Plans and answers are general healthy-eating guidance based on Nigeria&apos;s national food guide. They are not medical or dietary advice for your
          situation. If you have a health condition, follow your doctor.
        </p>
        <p>
          <strong>Allergies:</strong> the app leaves out the foods you tell it you avoid, using what vendors told us about their dishes. Always check with the
          vendor before eating.
        </p>
      </section>

      <section>
        <h2>Prices and availability</h2>
        <p>
          Prices and availability come from vendors and can change. Always check with the vendor, especially for allergies. The price you pay is the one the
          vendor asks for. Walking times are rough estimates.
        </p>
      </section>

      <section>
        <h2>AI can be wrong</h2>
        <p>
          The meal and vendor agents use an AI model. Plain code checks prices, budgets, sold-out dishes and the foods you avoid, but the words the AI writes can
          still be wrong. If the AI can&apos;t be reached, the app says so and does not make up a plan.
        </p>
      </section>

      <section>
        <h2>If you sell food</h2>
        <ul>
          <li>Only list food you actually sell, at the prices you actually charge.</li>
          <li>Keep your menu true: switch a dish off when it sells out.</li>
          <li>You agree that your shop name, area, hours and menu are public.</li>
          <li>The sample vendors on the site are fictional.</li>
        </ul>
      </section>

      <section>
        <h2>If you supply ingredients</h2>
        <ul>
          <li>List only what you actually sell, at the prices you actually charge, and keep the In stock switches true.</li>
          <li>Suppliers and vendors see each other&apos;s business name and the short enquiry text, and nothing else.</li>
          <li>NaijaPlate doesn&apos;t take orders or payments. Any deal is between you and the vendor.</li>
          <li>The sample suppliers on the site and their prices are fictional.</li>
        </ul>
      </section>

      <section>
        <h2>Fair use</h2>
        <p>Don&apos;t misuse the service, try to break it, or use it to mislead people. We may remove listings or accounts that do.</p>
      </section>

      <section>
        <h2>Sample data</h2>
        <p>The sample vendors, menus, sample suppliers, prices and sample accounts are fictional. They are there so anyone can try NaijaPlate.</p>
      </section>

      <section>
        <h2>Contact</h2>
        <p>
          Questions about these terms or about your data: <a href={CONTACT_HREF}>contact us at {CONTACT_EMAIL}</a>. Read how we handle your data in the{" "}
          <Link href="/privacy">privacy notice</Link>.
        </p>
      </section>
    </LegalPage>
  );
}

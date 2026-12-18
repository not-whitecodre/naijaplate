import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/site/legal";

export const metadata: Metadata = {
  title: "Privacy",
  description: "What NaijaPlate collects, why, and what it never does with it.",
};

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy"
      updated="19 December 2026"
      intro="NaijaPlate plans meals from food vendors near you. This page says, in plain words, what we keep about you, why, and who else sees it."
    >
      <section>
        <h2>What we collect</h2>
        <ul>
          <li>
            <strong>From Google sign-in:</strong> your name and email address, so you can sign in again and see your own plans.
          </li>
          <li>
            <strong>If you plan meals:</strong> your area, an optional landmark, your daily budget, the meals you eat, whether you cook at home, and the foods you
            avoid. We also keep the plans made for you and the questions you ask about them.
          </li>
          <li>
            <strong>If you sell food:</strong> your business name, type, area, landmark, open days and hours, your menu and prices, and your answers to the
            vendor agent&apos;s questions.
          </li>
          <li>
            <strong>A sign-in cookie</strong> that keeps you signed in. We do not use advertising or tracking cookies.
          </li>
        </ul>
      </section>

      <section>
        <h2>How we use it</h2>
        <p>Only to run NaijaPlate: to plan your meals, to show vendors and their menus to people nearby, and to keep menus up to date.</p>
        <p>We do not sell your data and we do not show ads.</p>
      </section>

      <section>
        <h2>The AI model</h2>
        <p>
          To plan your day, the meal agent sends an AI model what it needs: your area, budget, meals, cooking and the foods you avoid, plus the menus of vendors
          near you. To read a menu, the vendor agent sends the menu text you typed.
        </p>
        <p>
          <strong>Your landmark is never sent to the AI model.</strong> It stays in our database and helps only you. Your name and email are not sent either.
        </p>
      </section>

      <section>
        <h2>Who can see what</h2>
        <ul>
          <li>A vendor&apos;s business name, area, landmark, hours, menu and prices are public. That is the point of a shop page.</li>
          <li>An eater&apos;s details and plans are private to that eater. Vendors see only a count of how many plans use their food today, never who.</li>
        </ul>
      </section>

      <section>
        <h2>Sample data</h2>
        <p>
          The sample vendors, menus, prices and sample accounts are fictional, made up for this demo. They are tagged Sample data wherever they show. Anyone
          can use a sample account, so don&apos;t type anything personal into one.
        </p>
      </section>

      <section>
        <h2>Where it is kept</h2>
        <p>Your data is stored with our database and hosting providers, who run the service for us.</p>
      </section>

      <section>
        <h2>Your choices</h2>
        <p>
          You can change your details any time in Settings. To have your account and data deleted, <Link href="/about#contact">contact us</Link> and we will
          delete them.
        </p>
      </section>

      <section>
        <h2>Health</h2>
        <p>NaijaPlate gives general healthy-eating guidance, not medical advice. See the <Link href="/terms">terms</Link>.</p>
      </section>
    </LegalPage>
  );
}

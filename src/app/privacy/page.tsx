import type { Metadata } from "next";
import { shareMeta } from "@/components/seo";
import Link from "next/link";
import { LegalPage } from "@/components/site/legal";
import { CONTACT_EMAIL, CONTACT_HREF } from "@/components/site/contact";


export const metadata: Metadata = shareMeta("/privacy", {
  title: "Privacy",
  description: "What NaijaPlate collects, why, and what it never does with it.",
});

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy"
      updated="18 December 2026"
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
            <strong>A sign-in cookie</strong> that keeps you signed in, for Google accounts and for sample accounts. We do not use analytics, advertising or
            tracking cookies.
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
          To plan your day, the meal agent sends an AI model what it needs: your area name, budget, the meals you eat, which ones you cook, the foods you avoid (including any words you add yourself) and
          your activity level, plus nearby vendors&apos; shop names, distances, dishes and prices. To read a menu, the menu reader sends only the menu text the
          vendor typed. Requests go to the AI model through OpenRouter, or to Google Gemini if that service is unavailable.
        </p>
        <p>
          <strong>Your name, email, landmark and location are never sent to the AI model.</strong> Your landmark is shown only to you.
        </p>
        <p>
          What you type into &ldquo;Ask about today&apos;s plan&rdquo; is sent to the model as written, so don&apos;t put your name or contact details in it.
        </p>
        <p>
          If a vendor uses &ldquo;Read from a photo&rdquo;, the menu photo is sent to the AI model to be read and is not stored. &ldquo;Write it for me&rdquo; sends
          only the dish name, ingredients and portion.
        </p>
      </section>

      <section>
        <h2>Who can see what</h2>
        <ul>
          <li>A vendor&apos;s business name, area, landmark, hours, menu and prices are public. That is the point of a shop page.</li>
          <li>An eater&apos;s details and plans are private to that eater. Vendors see only a count of how many plans use their food today, never who.</li>
          <li>Suppliers and vendors see each other&apos;s business name and the short enquiry text, and nothing else.</li>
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
        <h2>Who runs it for us</h2>
        <ul>
          <li>Google, for sign-in.</li>
          <li>Supabase, for the database and sign-in sessions.</li>
          <li>Vercel, which hosts the website.</li>
          <li>OpenRouter, which passes requests to the AI model provider.</li>
        </ul>
      </section>

      <section>
        <h2>Your choices</h2>
        <p>
          You can change your details any time in Settings. To remove your account, <a href={CONTACT_HREF}>contact us at {CONTACT_EMAIL}</a> and we will remove your
          account and data.
        </p>
      </section>

      <section>
        <h2>Health</h2>
        <p>NaijaPlate gives general healthy-eating guidance, not medical advice. See the <Link href="/terms">terms</Link>.</p>
      </section>
    </LegalPage>
  );
}

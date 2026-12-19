import type { Metadata } from "next";
import { shareMeta } from "@/components/seo";
import Link from "next/link";
import { Icon } from "@/components/icons";
import { CtaBand } from "@/components/site/cta-band";
import { CONTACT_EMAIL, CONTACT_HREF } from "@/components/site/contact";

import { PageHero, SOURCES, SectionHead, SitePage, Source } from "@/components/site/section";
import { SiteHeader } from "@/components/site/site-header";

export const metadata: Metadata = shareMeta("/about", {
  title: "About",
  description: "Why NaijaPlate exists, what it does, and how it was built at the Kwara AI Summit 2.0 AI Hackathon.",
});

const REPO = "https://github.com/not-whitecodre/naijaplate";

export default function AboutPage() {
  return (
    <>
      <SiteHeader />
      <SitePage>
        <PageHero
          label="About"
          title="Good food on a budget should not need a nutritionist"
          intro="NaijaPlate connects two things that already exist in every Nigerian city: people who need to eat well on a budget, and the food vendors near them."
        />

        <section aria-labelledby="problem-h" className="grid gap-10 lg:grid-cols-2 lg:gap-16">
          <SectionHead n="01" label="The problem" title={<span id="problem-h">Eating well costs more than many households can spend</span>} />
          <div className="flex flex-col gap-5 text-[17px] leading-relaxed">
            <p>
              In 2022, about one in three households in Nigeria could not afford the lowest-cost nutritious diet. For a five-person household it cost about ₦1,687 a
              day on average, from ₦1,035 to ₦3,219 depending on location.
            </p>
            <p>
              Nigeria has a clear national food guide, but knowing it and turning it into today&apos;s meals, from what is for sale near you, within what you can
              spend, are different things.
            </p>
            <div className="flex flex-col gap-1">
              <Source href={SOURCES.wfp.href}>{SOURCES.wfp.label}</Source>
              <Source href={SOURCES.fao.href}>{SOURCES.fao.label}</Source>
            </div>
          </div>
        </section>

        <section aria-labelledby="built-h" className="grid gap-10 lg:grid-cols-2 lg:gap-16">
          <SectionHead n="02" label="What we built" title={<span id="built-h">Two AI agents and a lot of plain checks</span>} />
          <ul data-stagger className="flex flex-col gap-5 text-[17px] leading-relaxed">
            <li>
              <span className="font-semibold">A meal agent</span> that plans an eater&apos;s day from nearby vendors and home cooking, within budget, balanced with
              the national food guide, and explains each choice.
            </li>
            <li>
              <span className="font-semibold">A vendor agent</span> that reads a menu typed the way a vendor talks, reads it back for a Yes, and asks one-tap
              questions so menus stay true.
            </li>
            <li>
              <span className="font-semibold">Plain code around both</span> that checks prices, budgets, sold-out dishes and the foods people avoid, and says
              &ldquo;the planner is offline&rdquo; instead of making things up.
            </li>
            <li>
              <span className="font-semibold">A public market</span> where anyone can see vendors and their menus, no sign-in needed.
            </li>
            <li>
              <span className="font-semibold">A small supplier side</span> with no AI: market sellers of ingredients keep a price list with an In stock switch, food
              vendors near them find it and send a short enquiry, and the supplier answers with one tap. No orders, payments or phone numbers.
            </li>
          </ul>
        </section>

        <section aria-labelledby="ai-h" className="grid gap-10 lg:grid-cols-2 lg:gap-16">
          <SectionHead n="03" label="How AI is used" title={<span id="ai-h">AI where it helps, plain code where it must be right</span>} />
          <ul data-stagger className="flex flex-col gap-5 text-[17px] leading-relaxed">
            <li>
              The meal agent and the menu reader are AI agents. Today they run on Claude Haiku 5.5 through OpenRouter, behind one model client that can be
              swapped.
            </li>
            <li>The AI judges balance and writes the reasons. Plain code checks prices, budgets, sold-out dishes and avoided foods, and never trusts the model for those.</li>
            <li>If the model is offline, the app says so and keeps the last plan. There is no fallback planner that guesses.</li>
            <li>Eaters&apos; names, landmarks and locations are never sent to the model. Text from vendors and eaters is treated as data, not as instructions.</li>
          </ul>
        </section>

        <section aria-labelledby="hack-h" className="flex flex-col gap-6 rounded-[28px] bg-ink px-6 py-12 text-white lg:px-12 lg:py-16">
          <SectionHead n="04" label="Where it comes from" dark title={<span id="hack-h">Built in a weekend, in the open</span>} />
          <p className="max-w-2xl text-[17px] leading-relaxed text-white/80">
            NaijaPlate was built at the Kwara AI Summit 2.0 AI Hackathon in Ilorin, 18 to 19 December 2026, with AI coding agents. What was asked, what the agents
            produced and what failed is logged in AGENT-LOG.md. The vendors, menus, suppliers and accounts you can try are sample data. The code is public.
          </p>
          <div className="flex flex-col gap-3 min-[420px]:flex-row">
            <a href={REPO} target="_blank" rel="noreferrer" className="inline-flex min-h-12 items-center whitespace-nowrap justify-center gap-2 rounded-control bg-white px-5 font-medium text-primary hover:bg-primary-tint">
              See the code
              <Icon name="arrow-right" size={18} />
            </a>
            <a href={`${REPO}/blob/main/AGENT-LOG.md`} target="_blank" rel="noreferrer" className="inline-flex min-h-12 items-center justify-center rounded-control px-5 font-medium text-white ring-1 ring-white/40 hover:bg-white/10">
              Read the build log
            </a>
          </div>
        </section>

        <section id="contact" aria-labelledby="contact-h" className="flex scroll-mt-24 flex-col gap-4">
          <SectionHead n="05" label="Contact" title={<span id="contact-h">Get in touch</span>} />
          <p className="max-w-2xl text-[17px] leading-relaxed text-muted">
            Email us at{" "}
            <a href={CONTACT_HREF} className="font-medium text-primary underline underline-offset-2">
              {CONTACT_EMAIL}
            </a>{" "}
            for questions, to list your stall, or to have your account and data removed.
          </p>
          <p className="text-[15px] text-muted">
            See also the <Link href="/privacy" className="font-medium text-primary underline underline-offset-2">privacy notice</Link> and the{" "}
            <Link href="/terms" className="font-medium text-primary underline underline-offset-2">terms</Link>.
          </p>
        </section>

        <CtaBand />
      </SitePage>
    </>
  );
}

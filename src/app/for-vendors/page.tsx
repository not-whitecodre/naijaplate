import type { Metadata } from "next";
import { shareMeta } from "@/components/seo";
import Link from "next/link";
import { Icon, type IconName } from "@/components/icons";
import { CtaBand } from "@/components/site/cta-band";
import { StallIllustration } from "@/components/site/illustrations";
import { PageHero, SectionHead, SitePage } from "@/components/site/section";
import { SiteHeader } from "@/components/site/site-header";
import { ReadBackDemo, SoldOutDemo } from "@/components/site/vendor-demo";
import { buttonClass } from "@/components/ui/button";

export const metadata: Metadata = shareMeta("/for-vendors", {
  title: "For vendors",
  description: "Type your menu the way you say it, answer one-tap questions, and get a shop page people nearby can see.",
}, { ownImage: true });

const STEPS: { icon: IconName; title: string; text: string }[] = [
  { icon: "store", title: "Tell us about your stall", text: "Your business name, your area, a landmark people know, the days you open and your hours. One question per screen." },
  { icon: "pencil", title: "Type your menu", text: "Each dish and its price, the way you would say it to a customer. English or Pidgin. Or photograph your menu board and the agent types it out." },
  { icon: "check", title: "Tap Yes when it reads it back", text: "Fix a name or a price, remove a line, then confirm. Nothing is saved before that." },
  { icon: "chat", title: "Answer quick questions", text: "During the day the agent asks things like “Do you still have jollof today?”. Yes or No." },
];

export default function ForVendorsPage() {
  return (
    <>
      <SiteHeader />
      <SitePage>
        <PageHero
          label="For vendors"
          title="Put your stall in front of people nearby"
          intro="NaijaPlate's meal agent plans people's days from what vendors near them have today. Add your menu once, keep it true with a tap, and your food shows up in their plans."
          actions={
            <>
              <Link href="/signup?as=vendor" className={buttonClass({ size: "lg" })}>
                List my stall
                <Icon name="arrow-right" />
              </Link>
              <Link href="/market" className={buttonClass({ size: "lg", variant: "secondary" })}>
                See the market
              </Link>
            </>
          }
          visual={
            <div className="rounded-[28px] bg-surface px-6 py-10 ring-1 ring-line">
              <StallIllustration className="mx-auto max-w-sm" />
            </div>
          }
        />

        <section aria-labelledby="steps-h" className="flex flex-col gap-10">
          <SectionHead n="01" label="Getting started" title={<span id="steps-h">From hello to live in a few minutes</span>} />
          <ol data-stagger className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s, i) => (
              <li key={s.title} className="flex flex-col gap-4 rounded-card border border-line bg-surface p-6">
                <div className="flex items-center justify-between">
                  <span className="grid size-11 place-items-center rounded-full bg-primary-tint text-primary">
                    <Icon name={s.icon} size={20} />
                  </span>
                  <span className="font-display text-sm font-semibold text-muted tabular-nums">0{i + 1}</span>
                </div>
                <h3 className="text-lg font-semibold">{s.title}</h3>
                <p className="text-[15px] leading-relaxed text-muted">{s.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="read-h" className="grid gap-10 lg:grid-cols-2 lg:items-center lg:gap-16">
          <SectionHead
            n="02"
            label="The menu reader"
            title={<span id="read-h">Type it the way you say it</span>}
            intro="The vendor agent turns a line of text into a clean menu with prices and food groups, then reads it back to you. Where a dish could hide a food some people avoid, it asks a Yes or No question."
          />
          <div data-reveal>
            <ReadBackDemo />
          </div>
        </section>

        <section aria-labelledby="sold-h" className="grid gap-10 lg:grid-cols-2 lg:items-center lg:gap-16">
          <div className="lg:order-2">
            <SectionHead
              n="03"
              label="Sold out"
              title={<span id="sold-h">One tap when something runs out</span>}
              intro="Switch a dish off and the plans that used it change by themselves, only for the meal that needed it. The switch resets at midnight."
            />
          </div>
          <div data-reveal className="lg:order-1">
            <SoldOutDemo />
          </div>
        </section>

        <section aria-labelledby="shop-h" data-stagger className="grid gap-6 rounded-[28px] bg-ink px-6 py-12 text-white md:grid-cols-2 lg:grid-cols-4 lg:px-12 lg:py-16">
          <div className="md:col-span-2 lg:col-span-4">
            <SectionHead n="04" label="Your dashboard" dark title={<span id="shop-h">Everything about your shop in one place</span>} />
          </div>
          {[
            { icon: "grid" as IconName, t: "Today at a glance", d: "A short daily summary from the agent: how many eaters' plans use your food, your top dish, and what to fix, like dishes with no photo." },
            { icon: "list" as IconName, t: "Your menu", d: "Change a price, add new dishes with the menu reader, or take one off. Tap “Write it for me” for a dish description you can edit." },
            { icon: "share" as IconName, t: "Your shop page", d: "A public page with your menu and prices. Share the link with customers." },
            { icon: "crate" as IconName, t: "Suppliers near you", d: "Ingredient sellers' price lists, nearest first. Send a short enquiry and see their answer." },
          ].map((x) => (
            <div key={x.t} className="flex flex-col gap-3">
              <span className="grid size-10 place-items-center rounded-full bg-white/10 text-[#9db4ff]">
                <Icon name={x.icon} size={20} />
              </span>
              <p className="font-medium">{x.t}</p>
              <p className="text-[15px] leading-relaxed text-white/70">{x.d}</p>
            </div>
          ))}
        </section>

        <p className="text-[15px] text-muted">
          The agent suggests; you confirm. Menu photos are read by the AI model and not stored. You need a phone with a web browser. NaijaPlate is free to use. Vendors on the site today are sample data, made up for this demo.
        </p>

        <CtaBand title="List your stall" text="Sign in with Google and the vendor agent walks you through it, one question at a time." />
        <p className="-mt-4 text-center text-sm text-muted">
          Sell ingredients?{" "}
          <Link href="/signup?as=supplier" className="font-medium text-primary underline-offset-4 hover:underline">
            Join as a supplier.
          </Link>
        </p>
      </SitePage>
    </>
  );
}

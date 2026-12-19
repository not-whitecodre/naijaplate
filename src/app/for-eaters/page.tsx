import type { Metadata } from "next";
import { shareMeta } from "@/components/seo";
import Link from "next/link";
import type { FoodGroup } from "@/lib/contract";
import { FoodGroupTags } from "@/components/food-groups";
import { Icon, type IconName } from "@/components/icons";
import { CtaBand } from "@/components/site/cta-band";
import { PhonePlanIllustration, SwapIllustration } from "@/components/site/illustrations";
import { PageHero, SectionHead, SitePage } from "@/components/site/section";
import { SiteHeader } from "@/components/site/site-header";
import { SampleDataTag } from "@/components/ui/badge";
import { buttonClass } from "@/components/ui/button";

export const metadata: Metadata = shareMeta("/for-eaters", {
  title: "For eaters",
  description: "A balanced day of meals within your budget, from food vendors near you, with every choice explained.",
}, { ownImage: true });

// Real dishes and prices from the sample vendors (₦4,000 budget, eater in Tanke).
const SAMPLE: { slot: string; dish: string; where: string; price: number; groups: FoodGroup[] }[] = [
  { slot: "Breakfast", dish: "Pap (ogi) and akara", where: "Sade's Pap and Akara Stop, Tanke", price: 700, groups: ["staple", "legume"] },
  { slot: "Lunch", dish: "Jollof rice and stewed beans", where: "Mama Tola's Kitchen, Tanke", price: 1700, groups: ["staple", "legume"] },
  { slot: "Snack", dish: "Banana, 2 pieces", where: "Sade's Pap and Akara Stop, Tanke", price: 300, groups: ["fruit"] },
  { slot: "Dinner", dish: "Eba with egusi soup", where: "Iya Basira Amala Spot, Fate", price: 1300, groups: ["staple", "vegetable"] },
];

const FEATURES: { icon: IconName; title: string; text: string }[] = [
  { icon: "wallet", title: "Your budget, every day", text: "Set a daily amount. Plans add up to it or less, using the prices vendors gave today." },
  { icon: "plate", title: "Balanced across the day", text: "Grains, vegetables, fruit, beans and protein spread across your meals, following Nigeria's food guide." },
  { icon: "x", title: "Leaves out what you avoid", text: "Fish, crayfish, egg, meat, pork, milk, groundnut, beans or wheat, plus your own words like okra. Plain code checks every dish against your list." },
  { icon: "home", title: "Home cooking counts", text: "Tell it which meals you could cook, and it suggests a simple dish for those." },
  { icon: "chat", title: "Ask about your plan", text: "“Swap the dinner” or “Why beans?” The agent answers in plain words." },
  { icon: "refresh", title: "Keeps up with the day", text: "When a vendor sells out, only that meal changes, and the plan says what it swapped." },
];

export default function ForEatersPage() {
  const total = SAMPLE.reduce((s, m) => s + m.price, 0);
  return (
    <>
      <SiteHeader />
      <SitePage>
        <PageHero
          label="For eaters"
          title="A balanced day you can afford, from the food around you"
          intro="Tell NaijaPlate where you are, what you can spend and what you avoid. In under half a minute the meal agent plans today's meals from vendors near you, and tells you why it chose each one."
          actions={
            <>
              <Link href="/signup?as=eater" className={buttonClass({ size: "lg" })}>
                Plan my day
                <Icon name="arrow-right" />
              </Link>
              <Link href="/signin?sample=1" className={buttonClass({ size: "lg", variant: "secondary" })}>
                Try a sample account
              </Link>
            </>
          }
          visual={
            <div className="rounded-[28px] bg-primary-tint px-6 py-10">
              <PhonePlanIllustration />
            </div>
          }
        />

        <section aria-labelledby="feat-h" className="flex flex-col gap-10">
          <SectionHead n="01" label="What you get" title={<span id="feat-h">Planning food, done for you</span>} />
          <ul data-stagger className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <li key={f.title} className="flex flex-col gap-3 rounded-card border border-line bg-surface p-6">
                <span className="grid size-11 place-items-center rounded-full bg-primary-tint text-primary">
                  <Icon name={f.icon} size={20} />
                </span>
                <h3 className="text-lg font-semibold">{f.title}</h3>
                <p className="text-[15px] leading-relaxed text-muted">{f.text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="sample-h" className="grid gap-10 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-start lg:gap-16">
          <SectionHead
            n="02"
            label="A sample day"
            title={<span id="sample-h">What a plan looks like</span>}
            intro="A day for someone in Tanke on ₦4,000, built from the sample vendors. In the app, each meal also comes with the agent's reason for choosing it."
          />
          <div className="flex flex-col gap-3 rounded-[28px] bg-surface p-5 ring-1 ring-line sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-display text-lg font-semibold">Today&apos;s plan</p>
              <SampleDataTag />
            </div>
            <ul data-stagger className="flex flex-col gap-3">
              {SAMPLE.map((m) => (
                <li key={m.slot} className="flex flex-col gap-2 rounded-card border border-line p-4">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="text-sm font-medium text-muted">{m.slot}</span>
                    <span className="font-medium tabular-nums">₦{m.price.toLocaleString("en-NG")}</span>
                  </div>
                  <p className="font-medium">{m.dish}</p>
                  <p className="flex items-center gap-1.5 text-sm text-muted">
                    <Icon name="store" size={15} />
                    {m.where}
                  </p>
                  <FoodGroupTags groups={m.groups} />
                </li>
              ))}
            </ul>
            <div className="flex justify-between border-t border-line pt-3 text-[15px]">
              <span className="text-muted">Day total</span>
              <span className="font-semibold tabular-nums">₦{total.toLocaleString("en-NG")} of ₦4,000</span>
            </div>
          </div>
        </section>

        <section aria-labelledby="swap-h" className="grid gap-10 lg:grid-cols-2 lg:items-center lg:gap-16">
          <SectionHead
            n="03"
            label="When things change"
            title={<span id="swap-h">A dish sells out. Only that meal changes.</span>}
            intro="Vendors switch a dish off when it runs out. The meal agent re-plans just that meal from another vendor nearby, keeps the rest of your day, and tells you what it changed."
          />
          <div data-reveal className="rounded-[28px] bg-agent-tint/60 px-6 py-10">
            <SwapIllustration />
          </div>
        </section>

        <p className="text-[15px] text-muted">
          General healthy-eating guidance, not medical advice. If you have an allergy, always check with the vendor.{" "}
          <Link href="/guide" className="font-medium text-primary underline underline-offset-2">
            What a balanced day looks like
          </Link>
        </p>

        <CtaBand title="Plan today in under half a minute" />
      </SitePage>
    </>
  );
}

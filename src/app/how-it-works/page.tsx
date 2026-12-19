import type { Metadata } from "next";
import { shareMeta } from "@/components/seo";
import { AndroidAppLink } from "@/components/android-link";
import type { ReactNode } from "react";
import Link from "next/link";
import { Icon, type IconName } from "@/components/icons";
import { CtaBand } from "@/components/site/cta-band";
import { MockScreen, PageHero, SectionHead, SitePage } from "@/components/site/section";
import { SiteHeader } from "@/components/site/site-header";

export const metadata: Metadata = shareMeta("/how-it-works", {
  title: "How it works",
  description: "The full journey for eaters and vendors: from sign-in to a balanced plan, and from a typed menu to a live shop page.",
});

/* Tiny building blocks for the drawn screens. */
const Title = ({ children }: { children: ReactNode }) => <p className="font-display text-[15px] leading-tight font-semibold">{children}</p>;
const Muted = ({ children }: { children: ReactNode }) => <p className="text-[10px] text-muted">{children}</p>;
const Btn = ({ children, ghost }: { children: ReactNode; ghost?: boolean }) => (
  <span className={ghost ? "rounded-xl border border-line-strong py-2 text-center text-[11px] font-medium text-primary" : "rounded-xl bg-primary py-2 text-center text-[11px] font-medium text-white"}>
    {children}
  </span>
);
const Choice = ({ children, on }: { children: ReactNode; on?: boolean }) => (
  <span className={on ? "rounded-xl border border-primary bg-primary-tint px-2.5 py-2 text-[11px] font-medium text-primary" : "rounded-xl border border-line bg-surface px-2.5 py-2 text-[11px]"}>{children}</span>
);
const Agent = ({ children }: { children: ReactNode }) => (
  <div className="rounded-xl border border-agent-line bg-agent-tint p-2.5">
    <p className="flex items-center gap-1 text-[9px] font-semibold text-agent">
      <Icon name="spark" size={10} />
      Agent
    </p>
    <p className="mt-0.5 text-[10.5px] leading-snug text-ink/80">{children}</p>
  </div>
);
const Row = ({ name, price, out }: { name: string; price: string; out?: boolean }) => (
  <div className="flex items-center justify-between rounded-xl border border-line bg-surface px-2.5 py-2 text-[11px]">
    <span className={out ? "text-muted line-through" : "font-medium"}>{name}</span>
    {out ? <span className="rounded-full bg-danger-tint px-1.5 py-0.5 text-[9px] font-semibold text-danger">Sold out</span> : <span className="tabular-nums">{price}</span>}
  </div>
);

const EATER = [
  {
    title: "Sign in, or try a sample",
    text: "Google sign-in takes a tap. Sample accounts let anyone look around first.",
    screen: (
      <>
        <Title>Sign in to NaijaPlate</Title>
        <Muted>Plan balanced meals from vendors near you.</Muted>
        <div className="mt-auto flex flex-col gap-2">
          <Btn>Continue with Google</Btn>
          <Btn ghost>Try a sample account</Btn>
        </div>
      </>
    ),
  },
  {
    title: "Set up once",
    text: "Your area, a daily budget, the meals you eat, whether you cook, and the foods you avoid. About a minute.",
    screen: (
      <>
        <Muted>Step 2 of 5</Muted>
        <Title>What can you spend a day?</Title>
        <div className="rounded-xl border border-line-strong bg-surface px-2.5 py-2 text-[13px] font-semibold">₦ 4,000</div>
        <div className="grid grid-cols-2 gap-1.5">
          <Choice>₦2,000</Choice>
          <Choice>₦3,000</Choice>
          <Choice on>₦4,000</Choice>
          <Choice>₦5,000</Choice>
        </div>
        <div className="mt-auto">
          <Btn>Next</Btn>
        </div>
      </>
    ),
  },
  {
    title: "Get today's plan",
    text: "In under half a minute, the meal agent picks food from vendors near you, within budget and balanced, and says why.",
    screen: (
      <>
        <Title>Today&apos;s plan</Title>
        <Agent>Three meals within your budget, from vendors near Tanke.</Agent>
        <Row name="Pap and akara" price="₦700" />
        <Row name="Jollof and beans" price="₦1,700" />
        <Row name="Eba and egusi" price="₦1,300" />
      </>
    ),
  },
  {
    title: "Ask, and it keeps up",
    text: "Ask to swap a meal. If a vendor sells out, only that meal is re-planned, and the plan says what changed.",
    screen: (
      <>
        <Title>Today&apos;s plan</Title>
        <Row name="Jollof rice" price="" out />
        <Agent>Lunch moved to Iya Basira in Fate. Same budget.</Agent>
        <div className="mt-auto rounded-xl border border-agent-line bg-surface px-2.5 py-2 text-[10.5px] text-muted">Swap the dinner…</div>
      </>
    ),
  },
];

const VENDOR = [
  {
    title: "Tell us about the stall",
    text: "Name, area, a landmark people know, days and hours. One question per screen, big buttons.",
    screen: (
      <>
        <Muted>Step 3 of 4</Muted>
        <Title>Which days are you open?</Title>
        <div className="grid grid-cols-4 gap-1.5">
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d, i) => (
            <Choice key={d} on={i < 6}>
              {d}
            </Choice>
          ))}
        </div>
        <div className="mt-auto">
          <Btn>Next</Btn>
        </div>
      </>
    ),
  },
  {
    title: "Type the menu",
    text: "Each dish and its price, the way you would say it. English or Pidgin is fine. Or photograph the menu board and the agent types it out for you to check.",
    screen: (
      <>
        <Title>Type your menu the way you&apos;d say it</Title>
        <div className="min-h-20 rounded-xl border border-line-strong bg-surface p-2.5 font-mono text-[10.5px]">jollof rice 1000, beans 700, dodo 400</div>
        <div className="mt-auto">
          <Btn>Read it back to me</Btn>
        </div>
      </>
    ),
  },
  {
    title: "Confirm the read-back",
    text: "Fix or remove any line, answer Yes or No where a dish could hide a food people avoid, then save.",
    screen: (
      <>
        <Title>Here is what I read</Title>
        <Row name="Jollof rice" price="₦1,000" />
        <Row name="Beans" price="₦700" />
        <Row name="Dodo" price="₦400" />
        <div className="mt-auto">
          <Btn>Yes, save my menu</Btn>
        </div>
      </>
    ),
  },
  {
    title: "Keep it true with a tap",
    text: "Quick questions during the day, a sold-out switch for each dish, a short daily summary of how many eaters' plans use your food, and a public shop page.",
    screen: (
      <>
        <Title>Do you still have jollof rice today?</Title>
        <div className="flex flex-col gap-1.5">
          <span className="rounded-xl border border-ok/30 bg-ok-tint px-2.5 py-2 text-[11px] font-medium text-ok">Yes, still available</span>
          <span className="rounded-xl border border-danger/30 bg-danger-tint px-2.5 py-2 text-[11px] font-medium text-danger">No, sold out</span>
        </div>
        <Muted>People near you see your answer straight away.</Muted>
      </>
    ),
  },
];

const SUPPLIER: { icon: IconName; title: string; text: string }[] = [
  { icon: "list", title: "Set up a price list", text: "Business name, area, and each item with its unit and price, on one page. An In stock switch per item." },
  { icon: "pin", title: "Vendors near you find it", text: "Food vendors see suppliers nearest first, search by ingredient, and send a short enquiry (2 to 140 characters)." },
  { icon: "chat", title: "Answer with one tap", text: "Seen, Can supply or Can't supply. The vendor sees your answer next to their enquiry." },
];

function Journey({ steps }: { steps: typeof EATER }) {
  return (
    <ol data-stagger className="-mx-5 flex snap-x snap-mandatory gap-5 overflow-x-auto px-5 pb-4 lg:mx-0 lg:grid lg:grid-cols-4 lg:overflow-visible lg:px-0">
      {steps.map((s, i) => (
        <li key={s.title} className="flex w-[260px] shrink-0 snap-start flex-col gap-5 lg:w-auto">
          <div className="flex justify-center rounded-[28px] bg-primary-tint/60 px-4 py-6">
            <MockScreen>{s.screen}</MockScreen>
          </div>
          <div className="flex flex-col gap-1.5">
            <p className="font-display text-sm font-semibold text-primary tabular-nums">Step {i + 1}</p>
            <h3 className="text-lg font-semibold">{s.title}</h3>
            <p className="text-[15px] leading-relaxed text-muted">{s.text}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

export default function HowItWorksPage() {
  return (
    <>
      <SiteHeader />
      <SitePage>
        <PageHero
          label="How it works"
          title="Two AI agents, two simple journeys"
          intro="The vendor agent keeps each vendor's menu true. The meal agent plans each eater's day from it. Plain code checks prices, budgets, sold-out dishes and the foods people avoid, and if the AI can't be reached the app says so instead of guessing. Ingredient sellers get a third, simpler path with no AI."
        />
        <section aria-labelledby="eater-h" className="flex flex-col gap-10">
          <SectionHead n="01" label="If you buy food" title={<span id="eater-h">From sign-in to a balanced day</span>} />
          <Journey steps={EATER} />
        </section>
        <section aria-labelledby="vendor-h" className="flex flex-col gap-10">
          <SectionHead n="02" label="If you sell food" title={<span id="vendor-h">From a typed menu to a live shop page</span>} />
          <Journey steps={VENDOR} />
        </section>
        <section aria-labelledby="supplier-h" className="flex flex-col gap-10">
          <SectionHead
            n="03"
            label="If you sell ingredients"
            title={<span id="supplier-h">From a price list to a one-tap answer</span>}
            intro="No agent here: plain screens. Nothing is ordered or paid in the app."
          />
          <ol data-stagger className="grid gap-4 md:grid-cols-3">
            {SUPPLIER.map((s, i) => (
              <li key={s.title} className="flex flex-col gap-3 rounded-card border border-line bg-surface p-6">
                <div className="flex items-center justify-between">
                  <span className="grid size-11 place-items-center rounded-full bg-ok-tint text-ok">
                    <Icon name={s.icon} size={20} />
                  </span>
                  <span className="font-display text-sm font-semibold text-ok tabular-nums">Step {i + 1}</span>
                </div>
                <h3 className="text-lg font-semibold">{s.title}</h3>
                <p className="text-[15px] leading-relaxed text-muted">{s.text}</p>
              </li>
            ))}
          </ol>
          <Link href="/for-suppliers" className="inline-flex min-h-11 items-center gap-1.5 self-start font-medium text-primary">
            More for suppliers
            <Icon name="arrow-right" size={18} />
          </Link>
        </section>
        <p className="text-[13px] text-muted">The screens above are drawings of the app. Vendors and suppliers shown are sample data.</p>
        <CtaBand />
        <div className="-mt-4 flex justify-center app:hidden">
          <AndroidAppLink />
        </div>
      </SitePage>
    </>
  );
}

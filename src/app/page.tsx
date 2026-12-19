import type { Metadata } from "next";
import { shareMeta } from "@/components/seo";
import { SupplierIllustration } from "@/components/site/supplier-illustration";
import { AppHome } from "@/components/app-home";
import { AndroidAppLink } from "@/components/android-link";
import Link from "next/link";
import type { ReactNode } from "react";
import { Icon, type IconName } from "@/components/icons";
import { Globe } from "@/components/site/globe";
import { IlorinNetwork } from "@/components/site/ilorin-network";
import { PhonePlanIllustration, StallIllustration } from "@/components/site/illustrations";
import { SOURCES, SectionHead, Source } from "@/components/site/section";
import { SiteHeader } from "@/components/site/site-header";
import { CtaBand } from "@/components/site/cta-band";
import { Reveals } from "@/components/site/reveals";
import { SiteFooter } from "@/components/site-footer";
import { CountUp } from "@/components/site/count-up";
import { buttonClass } from "@/components/ui/button";

export const metadata: Metadata = shareMeta("/", {
  title: { absolute: "NaijaPlate: a simple tool for food vendors, and balanced meals for their customers" },
  description:
    "Food vendors in Ilorin set up their menu by typing it or taking a photo, and keep it true with one tap. An AI agent plans each eater's day from the vendors open near them, within budget. Ingredient suppliers show vendors their price lists.",
}, { ownImage: true });

function Bullet({ icon, title, children }: { icon: IconName; title: string; children: ReactNode }) {
  return (
    <li className="flex gap-4">
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary-tint text-primary">
        <Icon name={icon} size={20} />
      </span>
      <div className="flex flex-col gap-1">
        <p className="font-medium">{title}</p>
        <p className="text-[15px] leading-relaxed text-muted">{children}</p>
      </div>
    </li>
  );
}

const FAQ: { q: string; a: ReactNode }[] = [
  { q: "Is NaijaPlate free?", a: "NaijaPlate is free to use, for eaters, vendors and suppliers." },
  { q: "Which areas does it cover?", a: "Ilorin for now: Adewole, Fate, GRA, Oja-Oba, Sango and Tanke." },
  {
    q: "What does “Sample data” mean?",
    a: "The sample vendors, menus, sample suppliers, their prices and the sample accounts were made up for this demo, and they carry a Sample data tag wherever they show. Vendors and suppliers who sign up for real show without it.",
  },
  {
    q: "Do I need to sign in?",
    a: (
      <>
        Not to look around. The <Link href="/market" className="font-medium text-primary underline underline-offset-2">market</Link> and every vendor&apos;s page are open to
        everyone, and you can try a sample account. To get your own plan, sign in with Google.
      </>
    ),
  },
  {
    q: "What do you do with my data?",
    a: (
      <>
        Google sign-in gives us your name and email. Your area, budget, meals and the foods you avoid are used to plan your day. The landmark you type stays
        private and is never sent to the AI model. Read the <Link href="/privacy" className="font-medium text-primary underline underline-offset-2">privacy notice</Link>.
      </>
    ),
  },
  {
    q: "Can vendors without a smartphone use it?",
    a: "Not yet. A vendor needs a phone with a web browser. The vendor screens are built for that: one question per screen, big buttons, and a menu typed the way you would say it.",
  },
  {
    q: "Can ingredient sellers join?",
    a: (
      <>
        Yes. Market sellers of rice, tomatoes, pepper, oil and other ingredients can join as suppliers and keep a price list. Food vendors nearby find it, and can
        send a short enquiry that you answer with one tap. There are no orders or payments in NaijaPlate.{" "}
        <Link href="/for-suppliers" className="font-medium text-primary underline underline-offset-2">
          More for suppliers
        </Link>
        .
      </>
    ),
  },
  {
    q: "Is it medical advice?",
    a: "No. NaijaPlate gives general healthy-eating guidance based on Nigeria's national food guide. If you have a health condition or an allergy, follow your doctor's advice.",
  },
  {
    q: "What happens if the AI is down?",
    a: "The app says the planner is offline and shows the last plan it made today, if there is one. It never makes up a plan.",
  },
];

// Structured data for search engines: what NaijaPlate is, that it's free, and where.
const JSON_LD = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "NaijaPlate",
  url: "https://naijaplate.vercel.app",
  description:
    "AI meal planning for Ilorin: balanced meals on your budget from food vendors near you. Vendors keep their menus true with one tap, and ingredient suppliers show vendors their price lists.",
  applicationCategory: "HealthApplication",
  operatingSystem: "Web, Android",
  inLanguage: "en-NG",
  offers: { "@type": "Offer", price: "0", priceCurrency: "NGN" },
  areaServed: { "@type": "City", name: "Ilorin", containedInPlace: { "@type": "Country", name: "Nigeria" } },
};

export default function HomePage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD).replace(/</g, "\\u003c") }} />
      {/* Hero */}
      <div className="relative isolate overflow-hidden bg-[#0a1430] text-white">
        <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(80%_60%_at_75%_40%,rgba(31,79,216,.45),transparent_70%)]" />
        <SiteHeader dark />
        <section className="mx-auto grid w-full max-w-6xl gap-10 px-5 pt-8 pb-16 lg:min-h-[calc(100svh-5rem)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:items-center lg:gap-8 lg:px-10 lg:pt-4 lg:pb-10">
          <div className="flex flex-col gap-8 lg:gap-[clamp(20px,3.4svh,32px)]">
            <div className="flex flex-col gap-5 lg:gap-[clamp(14px,2.4svh,20px)]">
              <p className="inline-flex items-center gap-2 self-start rounded-full bg-white/10 px-3 py-1.5 text-[13px] font-medium text-white/85 ring-1 ring-white/15">
                <Icon name="pin" size={15} />
                Food vendors in Ilorin, Kwara State
              </p>
              <h1 className="text-[36px] leading-[1.08] font-semibold min-[400px]:text-[42px] lg:text-[clamp(38px,min(4.2vw,6.6svh),56px)]">
                A simple tool for food vendors, and balanced meals for the people who eat from them.
              </h1>
              <p className="max-w-xl text-[17px] leading-relaxed text-white/75 lg:text-[clamp(16px,2.3svh,19px)]">
                Vendors set up their menu by typing it or taking a photo, and keep it true with one tap. An AI agent then plans each eater&apos;s day from
                the vendors open near them, within budget, and explains every choice.
              </p>
            </div>
            <div className="flex flex-col gap-3 min-[420px]:flex-row">
              <Link href="/signup?as=vendor" className="inline-flex min-h-14 items-center justify-center gap-2 rounded-control bg-white px-6 font-medium whitespace-nowrap text-primary hover:bg-primary-tint">
                I run a food business
                <Icon name="arrow-right" />
              </Link>
              <Link href="/signup?as=eater" className="inline-flex min-h-14 items-center justify-center gap-2 rounded-control px-6 font-medium whitespace-nowrap text-white ring-1 ring-white/40 hover:bg-white/10">
                I want meals planned
              </Link>
            </div>
            <p className="text-sm text-white/60">
              No sign-in needed to look around.{" "}
              <Link href="/signin?sample=1" className="font-medium text-white underline underline-offset-4 hover:text-[#c9d6ff]">
                Try a sample account
              </Link>{" "}
              or{" "}
              <Link href="/market" className="font-medium text-white underline underline-offset-4 hover:text-[#c9d6ff]">
                browse the market
              </Link>
            </p>
          </div>

          <div className="relative mx-auto w-full max-w-[560px] lg:max-w-[min(520px,62svh)]">
            <div className="relative aspect-square w-full">
              <Globe className="absolute inset-0 h-full w-full" />
            </div>
            <div className="relative -mt-[38%] ml-auto w-[88%] rounded-[22px] bg-[#0f1b33]/80 p-4 ring-1 ring-white/10 backdrop-blur-md sm:p-5 lg:-mt-[46%] lg:w-[80%]">
              <IlorinNetwork />
            </div>
          </div>
        </section>
      </div>

      <main className="mx-auto flex w-full max-w-6xl flex-col gap-24 px-5 py-20 lg:gap-32 lg:px-10 lg:py-28">
        {/* Facts */}
        <section aria-labelledby="facts-h" className="flex flex-col gap-10">
          <SectionHead
            n="01"
            label="The problem"
            title={<span id="facts-h">Eating well is a money problem for many households</span>}
            intro="Food is everywhere in Ilorin. Knowing what makes a balanced day, and fitting it into what you can spend today, is the hard part."
          />
          <div data-stagger className="grid gap-4 md:grid-cols-3">
            <div className="flex flex-col gap-4 rounded-card border border-line bg-surface p-6">
              <p className="font-display text-[44px] leading-none font-semibold text-primary lg:text-[52px]">
                1 in 3
              </p>
              <p className="text-[15px] leading-relaxed">households in Nigeria could not afford the lowest-cost nutritious diet in 2022.</p>
              <p className="mt-auto text-[13px] text-muted">It varied hugely by state: from 9% to 76% of households.</p>
            </div>
            <div className="flex flex-col gap-4 rounded-card border border-line bg-surface p-6">
              <p className="font-display text-[44px] leading-none font-semibold text-primary lg:text-[52px]">
                <CountUp to={1687} prefix="₦" grouped />
              </p>
              <p className="text-[15px] leading-relaxed">a day was the average cost of a nutritious diet for a five-person household in 2022.</p>
              <p className="mt-auto text-[13px] text-muted">From ₦1,035 to ₦3,219, depending on location.</p>
            </div>
            <div className="flex flex-col gap-4 rounded-card border border-line bg-surface p-6">
              <p className="font-display text-[44px] leading-none font-semibold text-primary lg:text-[52px]">
                <CountUp to={2001} from={1961} />
              </p>
              <p className="text-[15px] leading-relaxed">
                is when Nigeria published its food guide: a pyramid from grains, tubers and bread at the base to oils, fats and sweets at the top.
              </p>
              <p className="mt-auto text-[13px] text-muted">NaijaPlate uses it to balance each day.</p>
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <Source href={SOURCES.wfp.href}>{SOURCES.wfp.label}</Source>
            <Source href={SOURCES.fao.href}>{SOURCES.fao.label}</Source>
          </div>
        </section>

        {/* How it works */}
        <section aria-labelledby="how-h" className="flex flex-col gap-10">
          <SectionHead n="02" label="How it works" title={<span id="how-h">Two AI agents do the work. People just tap.</span>} />
          <div data-stagger className="grid gap-4 md:grid-cols-2">
            {[
              {
                icon: "plate" as IconName,
                who: "The meal agent",
                text: "Plans each eater's day from what nearby vendors have today, within budget, balanced with Nigeria's food guide, and explains every choice. When a dish sells out, it re-plans only that meal.",
              },
              {
                icon: "store" as IconName,
                who: "The vendor agent",
                text: "Reads a menu typed the way a vendor would say it, reads it back for a Yes, and asks one-tap questions during the day so what eaters see stays true.",
              },
            ].map((a) => (
              <div key={a.who} className="flex flex-col gap-4 rounded-card border border-agent-line bg-agent-tint p-6 lg:p-8">
                <span className="grid size-12 place-items-center rounded-full bg-agent text-white">
                  <Icon name={a.icon} size={22} />
                </span>
                <h3 className="text-xl font-semibold text-agent">{a.who}</h3>
                <p className="text-[15px] leading-relaxed text-ink/80">{a.text}</p>
              </div>
            ))}
          </div>
          <p className="flex items-start gap-3 text-[15px] leading-relaxed text-muted">
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-ok-tint text-ok">
              <Icon name="crate" size={16} />
            </span>
            <span>
              And for the market sellers who supply the vendors: a plain price list and one-tap answers to vendors&apos; enquiries. No AI on that part.
            </span>
          </p>
          <Link href="/how-it-works" className="inline-flex min-h-11 items-center gap-1.5 self-start font-medium text-primary">
            See the whole journey
            <Icon name="arrow-right" size={18} />
          </Link>
        </section>

        {/* For eaters */}
        <section aria-labelledby="eaters-h" className="grid gap-12 lg:grid-cols-2 lg:items-center lg:gap-20">
          <div className="flex flex-col gap-8">
            <SectionHead n="03" label="For eaters" title={<span id="eaters-h">Today&apos;s meals, planned in under half a minute</span>} />
            <ul data-stagger className="flex flex-col gap-6">
              <Bullet icon="wallet" title="Within your budget">
                Set a daily amount once. Every plan adds up to it or less, with the prices vendors gave today.
              </Bullet>
              <Bullet icon="pin" title="From vendors near you">
                Walking distance in words, a landmark you know, and who is open right now. No map needed.
              </Bullet>
              <Bullet icon="chat" title="Ask about it">
                &ldquo;Swap the dinner&rdquo; or &ldquo;Why beans?&rdquo; The agent answers in plain words and updates the plan.
              </Bullet>
            </ul>
            <Link href="/for-eaters" className={buttonClass({ variant: "secondary", className: "self-start" })}>
              More for eaters
              <Icon name="arrow-right" size={18} />
            </Link>
          </div>
          <div data-reveal className="rounded-[28px] bg-primary-tint px-6 py-10 lg:py-14">
            <PhonePlanIllustration />
          </div>
        </section>

        {/* For vendors */}
        <section aria-labelledby="vendors-h" className="grid gap-12 lg:grid-cols-2 lg:items-center lg:gap-20">
          <div data-reveal className="order-2 rounded-[28px] bg-surface px-6 py-10 ring-1 ring-line lg:order-1 lg:py-14">
            <StallIllustration className="mx-auto max-w-sm" />
          </div>
          <div className="order-1 flex flex-col gap-8 lg:order-2">
            <SectionHead n="04" label="For vendors" title={<span id="vendors-h">Put your stall in front of people nearby</span>} />
            <ul data-stagger className="flex flex-col gap-6">
              <Bullet icon="pencil" title="Type your menu the way you say it">
                &ldquo;Jollof 1000, beans 700, dodo 400.&rdquo; English or Pidgin, or a photo of your menu board. The agent reads it back and nothing is saved
                until you say Yes.
              </Bullet>
              <Bullet icon="check" title="One tap when something sells out">
                Switch a dish off and the plans that used it change by themselves. It comes back on tomorrow.
              </Bullet>
              <Bullet icon="share" title="Your own shop page">
                A public page with your menu and prices that you can send to customers.
              </Bullet>
            </ul>
            <Link href="/for-vendors" className={buttonClass({ variant: "secondary", className: "self-start" })}>
              More for vendors
              <Icon name="arrow-right" size={18} />
            </Link>
          </div>
        </section>

        {/* For suppliers */}
        <section aria-labelledby="suppliers-h" className="grid gap-12 lg:grid-cols-2 lg:items-center lg:gap-20">
          <div className="flex flex-col gap-8">
            <SectionHead n="05" label="For suppliers" title={<span id="suppliers-h">Reach the vendors who buy from you</span>} />
            <ul data-stagger className="flex flex-col gap-6">
              <Bullet icon="list" title="A price list you keep yourself">
                Rice by the bag, tomatoes by the basket, oil by the litre. Your prices, as you sell. Switch an item to Out of stock with one tap.
              </Bullet>
              <Bullet icon="pin" title="Food vendors near you find it">
                Vendors see suppliers nearest first, and can search for an ingredient.
              </Bullet>
              <Bullet icon="chat" title="Answer enquiries with one tap">
                A vendor sends a short note. You answer Seen, Can supply or Can&apos;t supply. No orders, payments or phone numbers in the app.
              </Bullet>
            </ul>
            <div className="flex flex-col gap-3 min-[420px]:flex-row">
              <Link href="/for-suppliers" className={buttonClass({ variant: "secondary" })}>
                More for suppliers
                <Icon name="arrow-right" size={18} />
              </Link>
              <Link href="/signup?as=supplier" className={buttonClass({ variant: "ghost" })}>
                Join as a supplier
              </Link>
            </div>
          </div>
          <div data-reveal className="rounded-[28px] bg-ok-tint px-6 py-10 lg:py-14">
            <SupplierIllustration />
          </div>
        </section>

        {/* Trust */}
        <section aria-labelledby="trust-h" className="flex flex-col gap-10 rounded-[28px] bg-ink px-6 py-12 text-white lg:px-12 lg:py-16">
          <SectionHead n="06" label="Trust" dark title={<span id="trust-h">Why you can trust the plan</span>} />
          <ul data-stagger className="grid gap-8 md:grid-cols-2">
            {[
              { icon: "plate" as IconName, t: "Balance from Nigeria's food guide", d: "The agent balances each day across the groups in Nigeria's national food-based dietary guidelines." },
              { icon: "check" as IconName, t: "Plain code checks the numbers", d: "Prices, your budget, sold-out dishes and the foods you avoid are checked by ordinary code, not left to the AI." },
              { icon: "offline" as IconName, t: "No made-up plans", d: "If the AI can't be reached, the app says so and keeps your last plan. It never guesses." },
              { icon: "landmark" as IconName, t: "Your landmark stays private", d: "The place you name near you helps you, and is never sent to the AI model." },
            ].map((x) => (
              <li key={x.t} className="flex gap-4">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white/10 text-[#9db4ff]">
                  <Icon name={x.icon} size={20} />
                </span>
                <div className="flex flex-col gap-1">
                  <p className="font-medium">{x.t}</p>
                  <p className="text-[15px] leading-relaxed text-white/70">{x.d}</p>
                </div>
              </li>
            ))}
          </ul>
          <p className="text-[13px] text-white/60">General healthy-eating guidance, not medical advice.</p>
        </section>

        {/* FAQ */}
        <section aria-labelledby="faq-h" className="grid gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-20">
          <SectionHead n="07" label="Questions" title={<span id="faq-h">Good to know</span>} />
          <div data-reveal className="flex flex-col divide-y divide-line rounded-card border border-line bg-surface">
            {FAQ.map((f) => (
              <details key={f.q} className="group">
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 font-medium [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <Icon name="plus" size={18} className="text-muted transition-transform group-open:rotate-45" />
                </summary>
                <p className="px-5 pb-5 text-[15px] leading-relaxed text-muted">{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        <CtaBand />
        <div className="-mt-4 flex justify-center app:hidden">
          <AndroidAppLink />
        </div>
        <Reveals />
      </main>
      <SiteFooter />
      <AppHome />
    </>
  );
}

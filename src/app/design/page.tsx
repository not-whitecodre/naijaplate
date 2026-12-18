import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Wordmark, BrandMark, AppHeader } from "@/components/brand";
import { Icon, iconNames } from "@/components/icons";
import { AgentNote } from "@/components/agent-note";
import { FoodGroupBar, FoodGroupTags } from "@/components/food-groups";
import { BudgetMeter, DaySummary, MealCard } from "@/components/plan";
import { VendorCard } from "@/components/vendor-card";
import { QuestionScreen, StepCount } from "@/components/vendor-flow";
import {
  ApproximateBadge,
  Badge,
  OpenBadge,
  RoleLabel,
  SoldOutBadge,
  StalePriceBadge,
} from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, Eyebrow } from "@/components/ui/card";
import { TextArea, TextField } from "@/components/ui/field";
import { AllergenNote, Disclaimer, ReplayBanner, StateNotice } from "@/components/ui/notice";
import { Price } from "@/components/ui/price";
import { LoadingCard } from "@/components/ui/skeleton";
import { aroundMe, ibrahimPlan, nudges, planResponses, tundePlan } from "@/mocks/fixtures";
import { AreaDemo, AskDemo, ReadBackDemo, SwitcherDemo, YesNoDemo } from "./demos";

export const metadata: Metadata = {
  title: "Design system",
  robots: { index: false },
};

const SECTIONS = [
  ["colour", "Colour"],
  ["type", "Type"],
  ["shape", "Shape"],
  ["icons", "Icons"],
  ["buttons", "Buttons"],
  ["status", "Status"],
  ["forms", "Forms"],
  ["agent", "Agent voice"],
  ["food-groups", "Food groups"],
  ["plan", "Today's plan"],
  ["plan-states", "Plan states"],
  ["around-me", "Around me"],
  ["accounts", "Accounts"],
  ["vendor", "Vendor screens"],
  ["chrome", "Header and footer"],
] as const;

const COLOURS: { group: string; items: { name: string; hex: string; job: string; dark?: boolean }[] }[] = [
  {
    group: "Base",
    items: [
      { name: "Canvas", hex: "#F5F7FB", job: "Page background" },
      { name: "Surface", hex: "#FFFFFF", job: "Cards" },
      { name: "Line", hex: "#E3E8F2", job: "Borders, dividers" },
      { name: "Ink", hex: "#0F1B33", job: "Text", dark: true },
      { name: "Muted", hex: "#55627A", job: "Secondary text", dark: true },
    ],
  },
  {
    group: "Primary",
    items: [
      { name: "Cobalt", hex: "#1F4FD8", job: "Buttons, links, brand, selected", dark: true },
      { name: "Cobalt pressed", hex: "#163BA6", job: "Hover and pressed", dark: true },
      { name: "Cobalt tint", hex: "#E8EEFD", job: "Selected backgrounds" },
    ],
  },
  {
    group: "Colours with a job",
    items: [
      { name: "Green", hex: "#135E3A", job: "Available, covered, confirmed", dark: true },
      { name: "Amber", hex: "#9A5B00", job: "Approximate, stale, unsure", dark: true },
      { name: "Red", hex: "#9B1C12", job: "Sold out, offline", dark: true },
    ],
  },
  {
    group: "Agent voice",
    items: [
      { name: "Violet", hex: "#5B3FC4", job: "Only when the AI is talking", dark: true },
      { name: "Violet tint", hex: "#F1EDFE", job: "Agent note background" },
      { name: "Violet line", hex: "#DDD3FB", job: "Agent note border" },
    ],
  },
  {
    group: "Food groups (always with a word)",
    items: [
      { name: "Staple", hex: "#C7962E", job: "Rice, yam, bread, pap", dark: true },
      { name: "Animal protein", hex: "#B9553A", job: "Egg, fish, meat, milk", dark: true },
      { name: "Legume", hex: "#7B5FB8", job: "Beans, moi moi, akara", dark: true },
      { name: "Vegetable", hex: "#2F8253", job: "Efo, ewedu, salad", dark: true },
      { name: "Fruit", hex: "#D0587E", job: "Banana, orange, pawpaw", dark: true },
    ],
  },
];

function Section({ id, title, intro, children }: { id: string; title: string; intro?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="scroll-mt-28 flex flex-col gap-5 border-t border-line pt-10">
      <div className="flex max-w-2xl flex-col gap-1.5">
        <h2 id={`${id}-h`} className="text-2xl font-semibold">
          {title}
        </h2>
        {intro && <p className="text-[15px] leading-relaxed text-muted">{intro}</p>}
      </div>
      {children}
    </section>
  );
}

function Specimen({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div className={className}>
      <Eyebrow className="mb-2">{label}</Eyebrow>
      {children}
    </div>
  );
}

/** A 320px phone column, so every screen-sized part is judged at the smallest width. */
function Phone({ label, children }: { label: string; children: ReactNode }) {
  return (
    <figure className="flex w-full max-w-[320px] flex-col gap-2">
      <figcaption className="text-xs font-semibold tracking-[0.08em] text-muted uppercase">{label}</figcaption>
      <div className="flex min-h-[520px] flex-col gap-5 rounded-[28px] border border-line-strong bg-canvas p-5 shadow-[0_1px_0_#E3E8F2,0_24px_48px_-28px_rgba(15,27,51,.35)]">
        {children}
      </div>
    </figure>
  );
}

export default function DesignSystemPage() {
  return (
    <>
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-5 pt-8 pb-6">
          <Wordmark />
          <div className="flex flex-col gap-2">
            <h1 className="text-[32px] leading-tight font-semibold sm:text-[40px]">Signal, the NaijaPlate design system</h1>
            <p className="max-w-2xl text-[15px] leading-relaxed text-muted">
              A calm network tool, not a recipe app. Cobalt for action, three colours with one job each, and violet kept
              for one thing only: the agent talking. Every part below is the real component the app uses, drawn with
              sample data.
            </p>
          </div>
        </div>
        <nav aria-label="Sections" className="sticky top-0 z-20 border-t border-line bg-surface/95 backdrop-blur">
          <ul className="mx-auto flex w-full max-w-6xl gap-1.5 overflow-x-auto px-5 py-2.5 [scrollbar-width:none]">
            {SECTIONS.map(([id, label]) => (
              <li key={id} className="shrink-0">
                <a
                  href={`#${id}`}
                  className="inline-flex min-h-10 items-center rounded-full border border-line px-3.5 text-sm font-medium text-ink hover:border-primary hover:text-primary"
                >
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-5 pt-8 pb-16">
        {/* ---------------- Colour ---------------- */}
        <Section id="colour" title="Colour" intro="A cool off-white base and near-navy ink. Colour always means the same thing on the eater side and the vendor side, and it is never the only signal: every status also has a word and an icon.">
          <div className="flex flex-col gap-6">
            {COLOURS.map((g) => (
              <div key={g.group}>
                <Eyebrow className="mb-3">{g.group}</Eyebrow>
                <ul className="grid grid-cols-1 gap-3 min-[400px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
                  {g.items.map((c) => (
                    <li key={c.name} className="overflow-hidden rounded-card border border-line bg-surface">
                      <div className="flex h-20 items-end p-3" style={{ background: c.hex }}>
                        <span className={c.dark ? "font-mono text-xs text-white" : "font-mono text-xs text-ink"}>{c.hex}</span>
                      </div>
                      <div className="p-3">
                        <p className="text-sm font-semibold">{c.name}</p>
                        <p className="text-xs text-muted">{c.job}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            <div className="grid gap-3 sm:grid-cols-3">
              <p className="rounded-control bg-ok-tint px-3 py-2.5 text-sm font-semibold text-ok">Green text on green tint</p>
              <p className="rounded-control bg-warn-tint px-3 py-2.5 text-sm font-semibold text-warn">Amber text on amber tint</p>
              <p className="rounded-control bg-danger-tint px-3 py-2.5 text-sm font-semibold text-danger">Red text on red tint</p>
            </div>
          </div>
        </Section>

        {/* ---------------- Type ---------------- */}
        <Section id="type" title="Type" intro="Space Grotesk for headings, Inter for everything you read. Prices always use tabular figures so columns line up. Both fonts are under the SIL Open Font License.">
          <Card className="flex flex-col divide-y divide-line" padded={false}>
            {[
              ["Display · Space Grotesk 600 · 40", "font-display text-[40px] leading-tight font-semibold", "Eat well around you"],
              ["Screen title · Space Grotesk 600 · 28", "font-display text-[28px] leading-tight font-semibold", "Is the jollof still available today?"],
              ["Section · Space Grotesk 600 · 20", "font-display text-xl font-semibold", "Today's plan"],
              ["Card title · Space Grotesk 600 · 18", "font-display text-lg font-semibold", "Mama Tola's Kitchen"],
              ["Body · Inter 400 · 16", "text-base", "Vendors near you, today's dishes and what they cost."],
              ["Small · Inter 400 · 14", "text-sm text-muted", "Next to a bank near the junction"],
              ["Label · Inter 600 · 12 caps", "text-xs font-semibold tracking-[0.08em] uppercase text-muted", "Food groups today"],
            ].map(([meta, cls, sample]) => (
              <div key={meta} className="flex flex-col gap-1 p-4 sm:p-5">
                <p className="font-mono text-[11px] text-muted">{meta}</p>
                <p className={cls}>{sample}</p>
              </div>
            ))}
            <div className="flex flex-col gap-1 p-4 sm:p-5">
              <p className="font-mono text-[11px] text-muted">Prices · Inter 600 · tabular figures</p>
              <div className="flex flex-col gap-1 text-lg">
                <Price amount={1000} />
                <Price amount={250} />
                <Price amount={14500} />
              </div>
            </div>
          </Card>
        </Section>

        {/* ---------------- Shape ---------------- */}
        <Section id="shape" title="Shape and spacing" intro="Clean cards with soft corners, generous padding, and tap targets that suit a busy vendor's thumb.">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Specimen label="Card · 18px corners">
              <div className="h-24 rounded-card border border-line bg-surface" />
            </Specimen>
            <Specimen label="Control · 14px corners">
              <div className="h-14 rounded-control border border-line-strong bg-surface" />
            </Specimen>
            <Specimen label="Tap targets">
              <div className="flex items-end gap-2">
                <div className="grid h-13 w-16 place-items-center rounded-control bg-primary-tint text-xs font-semibold text-primary">52</div>
                <div className="grid h-14 w-16 place-items-center rounded-control bg-primary text-xs font-semibold text-white">56</div>
                <div className="grid h-28 w-16 place-items-center rounded-card border-2 border-primary text-xs font-semibold text-primary">112</div>
              </div>
            </Specimen>
            <Specimen label="Page padding · 20px">
              <div className="h-24 rounded-card bg-primary-tint p-5">
                <div className="h-full rounded-lg border border-dashed border-primary/50" />
              </div>
            </Specimen>
          </div>
        </Section>

        {/* ---------------- Icons ---------------- */}
        <Section id="icons" title="Icons" intro="Thin line icons on a 24px grid with a 2px stroke. On vendor screens an icon always sits next to a word.">
          <ul className="grid grid-cols-3 gap-2 min-[400px]:grid-cols-4 sm:grid-cols-6 lg:grid-cols-9">
            {iconNames.map((n) => (
              <li key={n} className="flex flex-col items-center gap-2 rounded-control border border-line bg-surface px-2 py-3">
                <Icon name={n} size={24} />
                <span className="font-mono text-[11px] text-muted">{n}</span>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap items-center gap-6">
            <Specimen label="Mark">
              <div className="flex items-end gap-3">
                <BrandMark size={56} />
                <BrandMark size={32} />
                <BrandMark size={20} />
              </div>
            </Specimen>
            <Specimen label="Wordmark">
              <Wordmark />
            </Specimen>
          </div>
        </Section>

        {/* ---------------- Buttons ---------------- */}
        <Section id="buttons" title="Buttons" intro="52px tall for ordinary actions, 56px for the main action on a screen. Icon plus word wherever a vendor will tap.">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <Specimen label="Variants">
              <div className="flex flex-wrap gap-3">
                <Button>Primary</Button>
                <Button variant="secondary">Secondary</Button>
                <Button variant="ghost">Ghost</Button>
                <Button variant="danger">Danger</Button>
              </div>
            </Specimen>
            <Specimen label="With icons, large, disabled">
              <div className="flex flex-wrap gap-3">
                <Button size="lg" iconAfter="arrow-right">Continue</Button>
                <Button variant="secondary" icon="refresh">Plan again</Button>
                <Button disabled icon="check">Saving</Button>
              </div>
            </Specimen>
            <Specimen label="Full width (main action at 320px)" className="md:col-span-2">
              <div className="max-w-[320px]">
                <Button size="lg" block icon="check">Yes, that&apos;s right</Button>
              </div>
            </Specimen>
          </div>
        </Section>

        {/* ---------------- Status ---------------- */}
        <Section id="status" title="Status" intro="Green for available, amber for approximate or unsure, red for sold out or offline. Each badge has a word and an icon.">
          <div className="flex flex-wrap gap-2">
            <OpenBadge open />
            <OpenBadge open={false} />
            <SoldOutBadge />
            <ApproximateBadge />
            <StalePriceBadge />
            <Badge tone="warn" icon="alert">Confirm with the vendor</Badge>
            <Badge tone="danger" icon="offline">Planner offline</Badge>
            <Badge tone="agent" icon="spark">Tagged by the agent</Badge>
            <RoleLabel role="eater" />
            <RoleLabel role="vendor" />
          </div>
          <Specimen label="Prices">
            <div className="flex flex-wrap items-baseline gap-5 text-lg">
              <Price amount={1000} />
              <Price amount={900} strike />
              <span className="flex items-baseline gap-2">
                <Price amount={500} /> <StalePriceBadge />
              </span>
            </div>
          </Specimen>
        </Section>

        {/* ---------------- Forms ---------------- */}
        <Section id="forms" title="Forms" intro="Labels always visible, hints and errors tied to the field for screen readers. On vendor screens the label is the question, in big type.">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <Card className="flex flex-col gap-5">
              <TextField label="Daily budget" hint="Whole naira, for example 4000" inputMode="numeric" defaultValue="4000" />
              <TextField label="Business name" error="Please type the name people know you by." defaultValue="" />
              <TextArea label="Anything else?" rows={3} />
            </Card>
            <Card className="flex flex-col gap-5">
              <TextField big label="What is the nearest place people know?" hint="A bank, school, junction, mosque, church or market." placeholder="Next to a bank" />
            </Card>
          </div>
        </Section>

        {/* ---------------- Agent ---------------- */}
        <Section
          id="agent"
          title="Agent voice"
          intro="Violet means the agent is talking, nothing else uses it. The agent is a quiet layer of short notes on normal screens, not a chatbot. The app never writes nutrition text itself, so the notes below show placeholders where the agent's real words go."
        >
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="flex flex-col gap-4">
              <Specimen label="Compact note (under a meal)">
                <AgentNote compact>{tundePlan.meals[0].reason}</AgentNote>
              </Specimen>
              <Specimen label="Note with a title (day report)">
                <AgentNote title="How balanced is today">{tundePlan.balanceReport}</AgentNote>
              </Specimen>
            </div>
            <Specimen label="Ask the agent (try it, sample answer)">
              <Card>
                <AskDemo />
              </Card>
            </Specimen>
          </div>
        </Section>

        {/* ---------------- Food groups ---------------- */}
        <Section id="food-groups" title="Food groups" intro="Five groups from the FAO and WHO guidance the agent follows. Covered groups fill with colour, missing ones are hatched, and every one is named and marked Covered or Missing.">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <Card><FoodGroupBar covered={tundePlan.groupsCovered} /></Card>
            <Card><FoodGroupBar covered={ibrahimPlan.groupsCovered} /></Card>
            <Specimen label="Tags on a dish" className="md:col-span-2">
              <FoodGroupTags groups={["staple", "animal_protein", "legume", "vegetable", "fruit"]} />
            </Specimen>
          </div>
        </Section>

        {/* ---------------- Plan ---------------- */}
        <Section id="plan" title="Today's plan" intro="Facts are plain: vendor, items, prices from the database. The reason under each meal is the agent's. A swapped meal says what changed.">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <Card className="flex flex-col gap-6">
              <BudgetMeter total={3600} budget={4000} />
              <BudgetMeter total={1850} budget={1500} />
            </Card>
            <DaySummary plan={ibrahimPlan} />
          </div>
          <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2 lg:grid-cols-3">
            {tundePlan.meals.map((m) => (
              <MealCard key={m.slot} meal={m} />
            ))}
          </div>
          <div className="flex flex-col gap-2">
            <Disclaimer />
            <AllergenNote />
          </div>
        </Section>

        {/* ---------------- Plan states ---------------- */}
        <Section id="plan-states" title="Plan states" intro="When no model is reachable the app says so and makes no plan of its own. Nothing is invented to fill the gap.">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <StateNotice
              tone="danger"
              icon="offline"
              title="The planner is offline"
              action={<Button variant="secondary" icon="refresh">Try again</Button>}
            >
              {planResponses.offline.message} Vendors around you are still listed. No plan is made without the agent.
            </StateNotice>
            <StateNotice
              tone="primary"
              icon="user"
              title="Tell us a little about you first"
              action={<Button iconAfter="arrow-right">Set up my profile</Button>}
            >
              Your area, your daily budget and the meals you eat. It takes about a minute.
            </StateNotice>
            <StateNotice tone="neutral" icon="store" title="No vendors near you yet">
              As vendors in your area join, they will show up here.
            </StateNotice>
            <div className="flex flex-col gap-3">
              <ReplayBanner />
              <LoadingCard label="Planning your day" />
            </div>
          </div>
        </Section>

        {/* ---------------- Around me ---------------- */}
        <Section id="around-me" title="Around me" intro="A list, nearest first. A landmark in words, an approximate walk, open or closed, and a few of today's dishes. A vendor with only an area is marked Approximate.">
          <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2 lg:grid-cols-3">
            {aroundMe.map((v) => (
              <VendorCard key={v.vendorId} vendor={v} href={`/design#around-me`} />
            ))}
          </div>
        </Section>

        {/* ---------------- Accounts ---------------- */}
        <Section id="accounts" title="Accounts" intro="The demo switcher. Each card is one big button; the current account is marked.">
          <div className="max-w-md">
            <SwitcherDemo />
          </div>
        </Section>

        {/* ---------------- Vendor ---------------- */}
        <Section id="vendor" title="Vendor screens" intro="Shown at 320px. One question per screen, big buttons with an icon and a word, the step count in words. No map, no pin.">
          <div className="flex flex-wrap gap-8">
            <Phone label="One-tap question">
              <QuestionScreen headingAs="h3" eyebrow={<Eyebrow>Quick question</Eyebrow>} question={nudges[0].question} help="Tap one. Eaters see it straight away.">
                <YesNoDemo />
              </QuestionScreen>
            </Phone>
            <Phone label="Intake · area">
              <QuestionScreen headingAs="h3" step={2} total={5} question="Where is your shop?">
                <AreaDemo />
              </QuestionScreen>
            </Phone>
            <Phone label="Intake · landmark">
              <QuestionScreen headingAs="h3" step={3} total={5} question="What is the nearest place people know?" help="A bank, school, junction, mosque, church or market.">
                <TextField label="Nearest place" placeholder="Next to a bank" />
                <Button size="lg" block iconAfter="arrow-right">Next</Button>
              </QuestionScreen>
            </Phone>
            <Phone label="Intake · menu">
              <QuestionScreen headingAs="h3" step={4} total={5} question="What do you sell?" help="Type it the way you would say it. English or Pidgin is fine.">
                <TextArea label="Your menu" placeholder="jollof 500, fried plantain 200, moi moi 300" rows={4} />
                <Button size="lg" block iconAfter="arrow-right">Read it back to me</Button>
              </QuestionScreen>
            </Phone>
            <Phone label="Intake · read-back">
              <QuestionScreen headingAs="h3" step={5} total={5} question="Did I get this right?">
                <ReadBackDemo />
              </QuestionScreen>
            </Phone>
          </div>
          <Specimen label="Step count">
            <StepCount step={3} total={5} />
          </Specimen>
        </Section>

        {/* ---------------- Chrome ---------------- */}
        <Section id="chrome" title="Header and footer" intro="The role label shows which side you are on. The footer carries the Sample data label on every page.">
          <div className="overflow-hidden rounded-card border border-line">
            <AppHeader role="eater" />
            <div className="h-6 bg-canvas" />
          </div>
          <div className="overflow-hidden rounded-card border border-line">
            <AppHeader role="vendor" />
            <div className="h-6 bg-canvas" />
          </div>
        </Section>
      </main>
    </>
  );
}

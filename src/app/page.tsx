import Link from "next/link";
import type { ReactNode } from "react";
import { Wordmark } from "@/components/brand";
import { Icon, type IconName } from "@/components/icons";
import { NetworkIllustration } from "@/components/network-illustration";
import { buttonClass } from "@/components/ui/button";
import { Card, Eyebrow } from "@/components/ui/card";

// Static page. The only live data (demo accounts, who is signed in)
// is fetched in the browser by DemoSwitcher.

function Step({
  n,
  icon,
  title,
  children,
}: {
  n: number;
  icon: IconName;
  title: string;
  children: ReactNode;
}) {
  return (
    <li className="flex gap-4">
      <span className="relative grid size-10 shrink-0 place-items-center rounded-full bg-primary-tint text-primary">
        <Icon name={icon} size={20} />
        <span className="absolute -top-1 -right-1 grid size-5 place-items-center rounded-full bg-surface text-[11px] font-medium text-muted ring-1 ring-line">
          {n}
        </span>
      </span>
      <div className="flex flex-col gap-1 pt-1">
        <h4 className="font-medium">{title}</h4>
        <p className="text-[15px] leading-relaxed text-muted">{children}</p>
      </div>
    </li>
  );
}

export default function Home() {
  return (
    <>
      <header className="mx-auto flex h-16 w-full max-w-xl items-center justify-between px-5 lg:h-20 lg:max-w-6xl lg:px-10">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center rounded-lg"
          aria-label="NaijaPlate home"
        >
          <Wordmark />
        </Link>
        <nav aria-label="Main" className="flex items-center gap-1">
          <Link
            href="/market"
            className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-medium text-ink/80 hover:text-ink"
          >
            Market
          </Link>
          <Link
            href="/signin"
            className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-medium text-primary"
          >
            Sign in
          </Link>
        </nav>
      </header>

      <main className="mx-auto flex w-full max-w-xl flex-col gap-16 px-5 pt-6 pb-16 lg:max-w-6xl lg:gap-24 lg:px-10 lg:pt-12">
        {/* Hero */}
        <section className="flex flex-col gap-8 lg:grid lg:grid-cols-2 lg:items-center lg:gap-16">
          <div className="flex flex-col gap-8">
            <div className="flex flex-col gap-4">
              <Eyebrow>Food vendors around you</Eyebrow>
              <h1 className="text-[34px] leading-[1.1] font-semibold min-[400px]:text-[40px] lg:text-[52px]">
                Balanced meals on your budget, from the vendors near you.
              </h1>
              <p className="text-[17px] leading-relaxed text-muted">
                Tell NaijaPlate your area, your budget and what you avoid, once.
                An AI agent plans today&apos;s meals from nearby vendors and
                home cooking, and explains every choice in plain words.
              </p>
            </div>
            <div className="flex flex-col gap-3 min-[400px]:flex-row">
              <Link
                href="/signin"
                className={buttonClass({ size: "lg", block: true })}
              >
                Get started
                <Icon name="arrow-right" />
              </Link>
              <Link
                href="/signin?sample=1"
                className={buttonClass({
                  size: "lg",
                  variant: "secondary",
                  block: true,
                })}
              >
                Try a sample account
              </Link>
            </div>
          </div>
          <NetworkIllustration />
        </section>

        {/* How it works */}
        <section
          id="how"
          aria-labelledby="how-h"
          className="flex scroll-mt-6 flex-col gap-6"
        >
          <div className="flex flex-col gap-2">
            <Eyebrow>How it works</Eyebrow>
            <h2 id="how-h" className="text-[28px] leading-tight font-semibold">
              Two agents do the work, people just tap
            </h2>
          </div>

          <div className="flex flex-col gap-6 lg:grid lg:grid-cols-2">
            <Card className="flex flex-col gap-6">
              <h3 className="flex items-center gap-2 text-lg font-medium">
                <Icon name="user" className="text-primary" />
                If you buy food
              </h3>
              <ol className="flex flex-col gap-6">
                <Step n={1} icon="landmark" title="Say where you are, once">
                  Your area, your daily budget, the meals you eat and the foods
                  you avoid.
                </Step>
                <Step n={2} icon="spark" title="Today's plan is ready">
                  The meal agent picks food from vendors near you, or a dish to
                  cook at home, and says why.
                </Step>
                <Step n={3} icon="refresh" title="It keeps up with the day">
                  When a dish sells out, only that meal changes, and the agent
                  tells you what it swapped.
                </Step>
              </ol>
            </Card>

            <Card className="flex flex-col gap-6">
              <h3 className="flex items-center gap-2 text-lg font-medium">
                <Icon name="store" className="text-primary" />
                If you sell food
              </h3>
              <ol className="flex flex-col gap-6">
                <Step
                  n={1}
                  icon="pencil"
                  title="Type your menu the way you say it"
                >
                  &ldquo;Jollof 500, fried plantain 200, moi moi 300.&rdquo;
                  English or Pidgin is fine.
                </Step>
                <Step n={2} icon="check" title="Tap Yes when it reads it back">
                  Nothing is saved until you confirm. No forms, no map, one
                  question at a time.
                </Step>
                <Step n={3} icon="clock" title="Answer one-tap questions">
                  &ldquo;Is the jollof still available today?&rdquo; Yes or No,
                  and people near you see it straight away.
                </Step>
              </ol>
            </Card>
          </div>

          <div className="flex flex-col gap-3 rounded-card bg-surface p-5 ring-1 ring-line">
            <p className="flex items-start gap-3 text-[15px] leading-relaxed">
              <Icon name="offline" className="mt-0.5 text-muted" />
              <span>
                <span className="font-medium">No agent, no made-up plan.</span>{" "}
                <span className="text-muted">
                  If the agent can&apos;t be reached, the app says the planner
                  is offline. Vendors still show, but it never guesses a plan
                  for you.
                </span>
              </span>
            </p>
          </div>
        </section>

        {/* Market */}
        <section
          aria-labelledby="market-h"
          className="flex flex-col gap-5 rounded-card border border-line bg-surface p-6 lg:flex-row lg:items-center lg:justify-between lg:p-8"
        >
          <div className="flex flex-col gap-2">
            <Eyebrow>Market</Eyebrow>
            <h2
              id="market-h"
              className="text-[24px] leading-tight font-semibold"
            >
              See what vendors have today
            </h2>
            <p className="max-w-prose text-[15px] leading-relaxed text-muted">
              Every vendor&apos;s menu and prices, open to everyone. No sign-in
              needed.
            </p>
          </div>
          <Link
            href="/market"
            className={buttonClass({
              size: "lg",
              variant: "secondary",
              className: "lg:shrink-0",
            })}
          >
            Browse the market
            <Icon name="arrow-right" />
          </Link>
        </section>

        {/* Closing call to action */}
        <section
          aria-labelledby="start-h"
          className="flex flex-col gap-5 rounded-card bg-primary p-6 text-white lg:p-10"
        >
          <h2 id="start-h" className="text-[26px] leading-tight font-semibold">
            Ready when you are
          </h2>
          <p className="text-[15px] leading-relaxed text-white/85">
            Sign in with Google to set up in about a minute, or look around with
            a sample account first. Sample accounts use fictional people and
            vendors.
          </p>
          <div className="flex flex-col gap-3 min-[400px]:flex-row">
            <Link
              href="/signin"
              className="inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-control bg-white px-6 font-medium whitespace-nowrap text-primary transition-colors hover:bg-primary-tint"
            >
              Get started
            </Link>
            <Link
              href="/signin?sample=1"
              className="inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-control px-6 font-medium whitespace-nowrap text-white ring-1 ring-white/50 transition-colors hover:bg-white/10"
            >
              Try a sample account
            </Link>
          </div>
        </section>
      </main>
    </>
  );
}

import type { Metadata } from "next";
import { shareMeta } from "@/components/seo";
import Link from "next/link";
import { Icon, type IconName } from "@/components/icons";
import { CtaBand } from "@/components/site/cta-band";
import { PageHero, SectionHead, SitePage } from "@/components/site/section";
import { SiteHeader } from "@/components/site/site-header";
import { SupplierIllustration } from "@/components/site/supplier-illustration";
import { buttonClass } from "@/components/ui/button";

export const metadata: Metadata = shareMeta("/for-suppliers", {
  title: "For suppliers",
  description:
    "Sell rice, tomatoes, pepper or oil to food vendors? Keep a price list on NaijaPlate, let vendors near you find it, and answer their enquiries with one tap.",
}, { ownImage: true });

const STEPS: { icon: IconName; title: string; text: string }[] = [
  {
    icon: "list",
    title: "Set up your price list",
    text: "Your business name, your area, and what you sell: each item, its unit (a bag, a basket, a litre) and your price. One page.",
  },
  {
    icon: "pin",
    title: "Vendors near you find it",
    text: "Food vendors on NaijaPlate see suppliers nearest first, and can search for an ingredient, like rice or pepper.",
  },
  {
    icon: "chat",
    title: "Answer enquiries with one tap",
    text: "A vendor sends a short note, up to 140 characters. You tap Seen, Can supply or Can't supply, and they see your answer.",
  },
];

const NOT: { title: string; text: string }[] = [
  {
    title: "No orders or payments",
    text: "You agree and get paid the way you already do. NaijaPlate only shows your list and carries the short enquiry.",
  },
  {
    title: "No delivery and no chat",
    text: "There's no delivery booking and no messaging thread. One note, one answer.",
  },
  {
    title: "No phone numbers",
    text: "Vendors see your business name, area and price list. Nobody's number is shown.",
  },
  {
    title: "Your prices, unchanged",
    text: "We don't check, compare or rank prices. Vendors see them exactly as you set them.",
  },
];

export default function ForSuppliersPage() {
  return (
    <>
      <SiteHeader />
      <SitePage>
        <PageHero
          label="For suppliers"
          title="Reach the vendors who buy from you"
          intro="If you sell ingredients to food vendors in Ilorin, keep a simple price list on NaijaPlate. Vendors near you can see what you have in stock and ask about it. You answer with one tap."
          actions={
            <>
              <Link
                href="/signup?as=supplier"
                className={buttonClass({ size: "lg" })}
              >
                Join as a supplier
                <Icon name="arrow-right" />
              </Link>
              <Link
                href="/signin?sample=1"
                className={buttonClass({ size: "lg", variant: "secondary" })}
              >
                Try a sample supplier
              </Link>
            </>
          }
          visual={
            <div className="rounded-[28px] bg-ok-tint px-6 py-10">
              <SupplierIllustration />
            </div>
          }
        />

        <section aria-labelledby="steps-h" className="flex flex-col gap-10">
          <SectionHead
            n="01"
            label="How it works"
            title={<span id="steps-h">Three steps, no paperwork</span>}
          />
          <ol data-stagger className="grid gap-4 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <li
                key={s.title}
                className="flex flex-col gap-4 rounded-card border border-line bg-surface p-6"
              >
                <div className="flex items-center justify-between">
                  <span className="grid size-11 place-items-center rounded-full bg-ok-tint text-ok">
                    <Icon name={s.icon} size={20} />
                  </span>
                  <span className="font-display text-sm font-semibold text-muted tabular-nums">
                    0{i + 1}
                  </span>
                </div>
                <h3 className="text-lg font-semibold">{s.title}</h3>
                <p className="text-[15px] leading-relaxed text-muted">
                  {s.text}
                </p>
              </li>
            ))}
          </ol>
        </section>

        <section
          aria-labelledby="stock-h"
          className="grid gap-6 rounded-[28px] bg-ink px-6 py-12 text-white md:grid-cols-2 lg:px-12 lg:py-16"
        >
          <div className="md:col-span-2">
            <SectionHead
              n="02"
              label="Keep it true"
              dark
              title={<span id="stock-h">Out of stock? One tap.</span>}
            />
          </div>
          <p className="text-[16px] leading-relaxed text-white/80">
            Each item has an In stock switch. Flip it when you run out, and
            vendors see Out of stock straight away. Change a price or remove an
            item whenever you like.
          </p>
          <p className="text-[16px] leading-relaxed text-white/80">
            Enquiries collect on one screen, with the vendor&apos;s shop name,
            the item and their note. New ones are marked so you don&apos;t miss
            them.
          </p>
        </section>

        <section aria-labelledby="not-h" className="flex flex-col gap-10">
          <SectionHead
            n="03"
            label="What it is not"
            title={<span id="not-h">Small on purpose</span>}
          />
          <ul data-stagger className="grid gap-4 md:grid-cols-2">
            {NOT.map((n) => (
              <li
                key={n.title}
                className="flex flex-col gap-2 rounded-card border border-line bg-surface p-6"
              >
                <h3 className="text-lg font-semibold">{n.title}</h3>
                <p className="text-[15px] leading-relaxed text-muted">
                  {n.text}
                </p>
              </li>
            ))}
          </ul>
        </section>

        <p className="text-[15px] text-muted">
          You need a phone with a web browser. NaijaPlate is free to use. The
          suppliers on the site today are sample data: their names and prices
          are made up for this demo.
        </p>

        <CtaBand
          title="List your supplies"
          text="Sign up, pick Supplier, and fill in one page. Or look around with a sample supplier account first."
        />
      </SitePage>
    </>
  );
}

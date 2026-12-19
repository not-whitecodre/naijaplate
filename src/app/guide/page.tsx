import type { Metadata } from "next";
import { shareMeta } from "@/components/seo";
import { Icon } from "@/components/icons";
import { CtaBand } from "@/components/site/cta-band";
import { PageHero, SOURCES, SectionHead, SitePage, Source } from "@/components/site/section";
import { SiteHeader } from "@/components/site/site-header";
import { FOOD_GROUPS } from "@/components/food-groups";

export const metadata: Metadata = shareMeta("/guide", {
  title: "What a balanced day looks like",
  description: "Nigeria's national food guide in plain words, with Nigerian foods under each part. General guidance, not medical advice.",
});

// Tiers as Nigeria's food-based dietary guidelines describe them (FAO page), base first.
const TIERS = [
  {
    name: "Oils, fats and sweets",
    how: "A little",
    color: "#9a5b00",
    foods: ["Palm oil", "Groundnut oil", "Puff-puff and other fried snacks", "Sugar", "Soft drinks"],
  },
  {
    name: "Eggs, fish, meat and dairy",
    how: "In moderation",
    color: "#b9553a",
    foods: ["Eggs", "Grilled fish", "Chicken", "Suya", "Wara", "Fura da nono"],
  },
  {
    name: "Vegetables and fruit",
    how: "Plenty",
    color: "#2f8253",
    foods: ["Efo riro", "Ewedu", "Okra soup", "Ugwu", "Garden egg", "Orange", "Pawpaw", "Banana", "Watermelon"],
  },
  {
    name: "Grains, tubers and bread",
    how: "The base of most meals",
    color: "#c7962e",
    foods: ["Rice and jollof", "Eba", "Pounded yam", "Amala", "Tuwo", "Bread", "Pap (ogi)", "Corn"],
  },
];

function Pyramid() {
  const rows = TIERS.length;
  return (
    <svg viewBox="0 0 360 300" aria-hidden className="mx-auto h-auto w-full max-w-md">
      {TIERS.map((t, i) => {
        const top = 20 + i * 66;
        const bottom = top + 62;
        const half = (y: number) => 18 + (y - 20) * (162 / (rows * 66));
        return (
          <g key={t.name} className="np-rise" style={{ animationDelay: `${150 + (rows - 1 - i) * 140}ms` }}>
            <path
              d={`M${180 - half(top)} ${top} L${180 + half(top)} ${top} L${180 + half(bottom)} ${bottom} L${180 - half(bottom)} ${bottom} Z`}
              fill={t.color}
              opacity={0.92}
            />
            <text x="180" y={top + 36} textAnchor="middle" fontSize={i === 0 ? 10 : 12.5} fontWeight="700" fill="#fff">
              {i === 0 ? "Oils, sweets" : t.name.split(",")[0]}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export default function GuidePage() {
  return (
    <>
      <SiteHeader />
      <SitePage>
        <PageHero
          label="Balanced eating"
          title="What a balanced day looks like"
          intro="Nigeria has its own food guide. It is simple: most of your plate comes from grains and tubers, then plenty of vegetables and fruit, some eggs, fish, meat or dairy, and only a little oil, fat and sugar."
          visual={
            <div className="rounded-[28px] bg-surface p-6 ring-1 ring-line lg:p-10">
              <Pyramid />
            </div>
          }
        />

        <section aria-labelledby="tiers-h" className="flex flex-col gap-10">
          <SectionHead
            n="01"
            label="The guide"
            title={<span id="tiers-h">Nigerian foods, part by part</span>}
            intro="From the base of the pyramid to the top. The foods are our examples of what belongs where."
          />
          <ol data-stagger className="grid gap-4 md:grid-cols-2">
            {[...TIERS].reverse().map((t) => (
              <li key={t.name} className="flex flex-col gap-4 rounded-card border border-line bg-surface p-6">
                <div className="flex items-center gap-3">
                  <span className="size-4 rounded-full" style={{ background: t.color }} aria-hidden />
                  <h3 className="text-lg font-semibold">{t.name}</h3>
                </div>
                <p className="text-sm font-medium text-muted">{t.how}</p>
                <ul className="flex flex-wrap gap-2">
                  {t.foods.map((f) => (
                    <li key={f} className="rounded-full bg-canvas px-3 py-1.5 text-sm">
                      {f}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
          <div data-reveal className="flex flex-col gap-4 rounded-card border border-primary/20 bg-primary-tint p-6 md:flex-row md:items-center md:gap-6">
            <Icon name="info" size={24} className="text-primary" />
            <p className="text-[16px] leading-relaxed">
              <span className="font-semibold">Jollof is not a vegetable. Efo riro is.</span> Tomato and pepper give jollof its colour, but it is still a rice dish. A plate
              of jollof with efo riro and fish covers three parts of the guide.
            </p>
          </div>
        </section>

        <section aria-labelledby="msg-h" className="grid gap-10 lg:grid-cols-2 lg:gap-16">
          <SectionHead n="02" label="Key messages" title={<span id="msg-h">Two habits the guide asks for</span>} />
          <ul data-stagger className="flex flex-col gap-4">
            <li className="flex gap-4 rounded-card border border-line bg-surface p-6">
              <Icon name="plate" size={24} className="text-primary" />
              <div className="flex flex-col gap-1">
                <p className="font-semibold">Eat a variety of foods</p>
                <p className="text-[15px] leading-relaxed text-muted">Different foods across the day, not the same plate three times.</p>
              </div>
            </li>
            <li className="flex gap-4 rounded-card border border-line bg-surface p-6">
              <Icon name="x" size={24} className="text-danger" />
              <div className="flex flex-col gap-1">
                <p className="font-semibold">Cut down on salt, bouillon cubes and sugar</p>
                <p className="text-[15px] leading-relaxed text-muted">Season with less, and keep sweet drinks and snacks occasional.</p>
              </div>
            </li>
            <li className="text-[15px] leading-relaxed text-muted">The guidelines were published in 2001 and are available in Hausa, Yoruba, Igbo and English.</li>
          </ul>
        </section>

        <section aria-labelledby="tags-h" className="flex flex-col gap-8">
          <SectionHead
            n="03"
            label="In the app"
            title={<span id="tags-h">How NaijaPlate tags food</span>}
            intro="Inside the app, every dish carries simple tags so a day can be checked for balance. These are our own labels, built on the guide."
          />
          <ul data-stagger className="flex flex-wrap gap-3">
            {FOOD_GROUPS.map((g) => (
              <li key={g.id} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line bg-surface px-4 text-[15px] font-medium">
                <span className={`size-3 rounded-full ${g.swatch}`} aria-hidden />
                {g.label}
              </li>
            ))}
          </ul>
        </section>

        <div className="flex flex-col gap-2">
          <Source href={SOURCES.fao.href}>{SOURCES.fao.label}</Source>
          <p className="text-[13px] text-muted">General healthy-eating guidance, not medical advice. If you have a health condition, follow your doctor.</p>
        </div>

        <CtaBand title="Let the agent balance it for you" />
      </SitePage>
    </>
  );
}

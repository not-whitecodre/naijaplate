import { Icon } from "@/components/icons";

/*
  A drawn supplier price list and one enquiry, for the public pages.
  Made-up items and prices, labelled as an illustration.
*/
const ROWS = [
  { name: "Local rice", unit: "50 kg bag", price: "₦62,000", on: true },
  { name: "Tomatoes", unit: "Basket", price: "₦18,000", on: true },
  { name: "Palm oil", unit: "Litre", price: "₦2,200", on: false },
];

export function SupplierIllustration() {
  return (
    <figure
      className="mx-auto flex w-full max-w-sm flex-col gap-3"
      aria-label="Illustration: a supplier's price list and a vendor's enquiry"
    >
      <div className="overflow-hidden rounded-card border border-line bg-surface shadow-[0_18px_40px_-24px_rgba(15,27,51,.35)]">
        <div className="flex items-center gap-2.5 border-b border-line px-4 py-3">
          <span className="grid size-8 place-items-center rounded-full bg-ok-tint text-ok">
            <Icon name="crate" size={16} />
          </span>
          <span className="text-[15px] font-semibold">Price list</span>
        </div>
        <ul className="divide-y divide-line">
          {ROWS.map((r) => (
            <li key={r.name} className="flex items-center gap-3 px-4 py-2.5">
              <span className="min-w-0 flex-1">
                <span
                  className={
                    r.on
                      ? "block truncate text-[14px] font-medium"
                      : "block truncate text-[14px] font-medium text-muted"
                  }
                >
                  {r.name}
                </span>
                <span className="block truncate text-[12px] text-muted">
                  {r.price} · {r.unit}
                </span>
              </span>
              <span
                className={
                  r.on
                    ? "rounded-full bg-ok-tint px-2.5 py-1 text-[11px] font-semibold text-ok"
                    : "rounded-full bg-canvas px-2.5 py-1 text-[11px] font-semibold text-muted"
                }
              >
                {r.on ? "In stock" : "Out of stock"}
              </span>
            </li>
          ))}
        </ul>
      </div>
      <div className="ml-6 flex flex-col gap-2 rounded-card border border-line bg-surface p-3.5 shadow-[0_18px_40px_-24px_rgba(15,27,51,.35)]">
        <p className="text-[12px] text-muted">
          Mama Sade&apos;s Kitchen · Local rice
        </p>
        <p className="rounded-control bg-canvas px-3 py-2 text-[13px]">
          2 bags, pick up Friday?
        </p>
        <div className="flex gap-1.5 text-[11px] font-semibold">
          <span className="rounded-full bg-ok px-2.5 py-1 text-white">
            Can supply
          </span>
          <span className="rounded-full bg-canvas px-2.5 py-1 text-muted">
            Can&apos;t supply
          </span>
        </div>
      </div>
      <figcaption className="text-center text-[12px] text-muted">
        Illustration. Items and prices are made up.
      </figcaption>
    </figure>
  );
}

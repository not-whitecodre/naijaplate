"use client";

import { useState } from "react";
import type { IntakeItem } from "@/lib/contract";
import { FoodGroupTags } from "@/components/food-groups";
import { Icon } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/field";
import { Price } from "@/components/ui/price";

// Shared bits of the menu flows (vendor setup and Add dishes).

export function errorText(err: unknown) {
  return err instanceof Error ? err.message : "That didn't go through. Check your connection and try again.";
}

export function ErrorLine({ text }: { text: string | null }) {
  if (!text) return null;
  return (
    <p role="alert" className="flex items-start gap-2 rounded-control bg-danger-tint px-4 py-3 text-sm font-medium text-danger">
      <Icon name="alert" size={18} className="mt-px" />
      {text}
    </p>
  );
}

export function Reading() {
  return (
    <div role="status" className="flex flex-col items-center gap-5 rounded-card border border-agent-line bg-agent-tint px-6 py-10 text-center">
      <span className="flex gap-2" aria-hidden>
        {[0, 1, 2].map((i) => (
          <span key={i} className="size-2.5 animate-pulse rounded-full bg-agent motion-reduce:animate-none" style={{ animationDelay: `${i * 200}ms` }} />
        ))}
      </span>
      <div className="flex flex-col gap-2">
        <p className="font-display text-xl font-medium text-agent">Reading your menu…</p>
        <p className="text-[15px] text-ink/75">This takes a few seconds.</p>
      </div>
    </div>
  );
}

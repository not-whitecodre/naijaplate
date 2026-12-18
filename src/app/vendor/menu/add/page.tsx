import type { Metadata } from "next";
import { AppShell } from "@/components/app-shell";
import { AddDishes } from "./add-dishes";

export const metadata: Metadata = { title: "Add dishes" };

export default function AddDishesPage() {
  return (
    <AppShell role="vendor" width="narrow">
      <AddDishes />
    </AppShell>
  );
}

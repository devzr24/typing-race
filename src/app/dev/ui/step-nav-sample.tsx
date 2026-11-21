"use client";

import { useState } from "react";
import { StepNav } from "@/components/ui/step-nav";

// StepNav attend un gestionnaire de clic : on change l'étape active sans quitter le catalogue.
export function StepNavSample({ label, steps }: { label: string; steps: readonly string[] }) {
  const items = steps.map((step, index) => ({ value: String(index + 1), label: step, number: String(index + 1) }));
  const [active, setActive] = useState(items[0]?.value ?? "");

  return <StepNav label={label} items={items} active={active} onNavigate={(event) => {
    event.preventDefault();
    const value = new URL(event.currentTarget.href).searchParams.get("etape");
    if (value) setActive(value);
  }} />;
}

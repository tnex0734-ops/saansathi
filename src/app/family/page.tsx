"use client";

import { useRouter } from "next/navigation";
import { useSaansathi } from "@/components/providers/saansathi-provider";
import { SetupWizard } from "@/components/onboarding/setup-wizard";

export default function FamilyPage() {
  const router = useRouter();
  const { hydrated, strings } = useSaansathi();

  if (!hydrated) {
    return <div className="h-64 animate-pulse rounded-3xl bg-[var(--surface-soft)]" />;
  }

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-2xl font-bold text-[var(--ink)] sm:text-3xl">
          {strings.familyTitle}
        </h1>
        <p className="mt-1 text-sm text-[var(--ink-muted)]">{strings.familySubtitle}</p>
      </header>

      <SetupWizard mode="edit" onFinished={() => router.push("/")} />
    </div>
  );
}

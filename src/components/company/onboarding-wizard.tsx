"use client";

import { Check } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import type { CompanyBasicsInput, CompanyServicesInput } from "@/lib/validation/company";
import type { PriceListInput } from "@/lib/validation/price-list";
import { cn } from "@/lib/utils";

import { BasicsForm } from "./basics-form";
import { ONBOARDING_STEPS } from "./onboarding-steps";
import { PriceListForm } from "./price-list-form";
import { ServicesForm } from "./services-form";
import { SkipPriceList } from "./skip-price-list";
import { VehicleForm } from "./vehicle-form";

export function OnboardingWizard(props: {
  companyId: string;
  step: number;
  completed: number;
  hasVehicle: boolean;
  companyName: string;
  cityCenter: { lat: number; lng: number };
  catalog: {
    services: { id: string; name: string }[];
  };
  basics: CompanyBasicsInput;
  services: CompanyServicesInput;
  suggested: string[];
  priceList: PriceListInput;
}) {
  const router = useRouter();
  const go = (n: number) => {
    router.push(n > 4 ? "/panel" : `/panel/onboarding?korak=${n}`);
    router.refresh();
  };
  const { step } = props;

  return (
    <div className="grid gap-6">
      <div>
        <p className="text-muted-foreground text-sm">Korak {step} od 4</p>
        <h1 className="text-2xl font-semibold">{ONBOARDING_STEPS[step - 1].title}</h1>
      </div>

      <ol className="grid grid-cols-4 gap-2">
        {ONBOARDING_STEPS.map((s) => {
          const done = s.n <= props.completed;
          const reachable = s.n <= props.completed + 1;
          const inner = (
            <>
              <span
                className={cn(
                  "flex size-7 items-center justify-center rounded-full text-sm font-semibold",
                  s.n === step
                    ? "bg-brand text-white"
                    : done
                      ? "bg-brand-accent text-white"
                      : "bg-muted text-muted-foreground",
                )}
              >
                {done && s.n !== step ? <Check className="size-4" aria-hidden /> : s.n}
              </span>
              <span className="hidden text-xs sm:block">{s.title}</span>
            </>
          );
          return (
            <li key={s.n}>
              {reachable ? (
                <Link
                  href={`/panel/onboarding?korak=${s.n}`}
                  className="flex flex-col items-center gap-1 text-center"
                >
                  {inner}
                </Link>
              ) : (
                <span className="flex flex-col items-center gap-1 text-center opacity-60">
                  {inner}
                </span>
              )}
            </li>
          );
        })}
      </ol>

      <div className="bg-card rounded-xl border p-4 sm:p-6">
        {step === 1 ? (
          <BasicsForm
            companyId={props.companyId}
            initial={props.basics}
            onboarding
            onSaved={() => go(2)}
          />
        ) : step === 2 ? (
          <ServicesForm
            companyId={props.companyId}
            services={props.catalog.services}
            companyName={props.companyName}
            cityCenter={props.cityCenter}
            suggested={props.suggested}
            initial={props.services}
            onboarding
            onSaved={() => go(3)}
          />
        ) : step === 3 ? (
          props.hasVehicle ? (
            <div className="grid gap-4">
              <p>Već ste dodali vozilo. Ostala vozila možete dodati kasnije u meniju „Vozila“.</p>
              <div className="flex gap-2">
                <button type="button" className="text-brand underline" onClick={() => go(4)}>
                  Nastavi na cenovnik
                </button>
              </div>
            </div>
          ) : (
            <VehicleForm companyId={props.companyId} onboarding onSaved={() => go(4)} />
          )
        ) : (
          <div className="grid gap-4">
            <PriceListForm
              companyId={props.companyId}
              initial={props.priceList}
              onboarding
              onSaved={() => go(5)}
            />
            <SkipPriceList companyId={props.companyId} onDone={() => go(5)} />
          </div>
        )}
      </div>
    </div>
  );
}

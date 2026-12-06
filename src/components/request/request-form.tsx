"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ChevronLeft, Minus, Plus, Trash2, TriangleAlert } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Controller, type FieldPath, useFieldArray, useForm, useWatch } from "react-hook-form";

import { CheckCard, NativeSelect, ToggleRow } from "@/components/forms/controls";
import { FormError, FormField } from "@/components/forms/form-field";
import { applyServerErrors } from "@/components/forms/server-errors";
import { TimeSelect } from "@/components/forms/time-select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { CARGO_ATTRIBUTES, capabilityLabel, requiredCapabilities } from "@/lib/cargo";
import { formatRsd } from "@/lib/format";
import { allWithinRadius, estimateRouteKm, type LatLng } from "@/lib/geo";
import { autoAttributes, ITEMS, itemLabel, PROHIBITED_ITEMS } from "@/lib/items";
import {
  calculatePrice,
  isWeekendOrNight,
  kmOutsideCity,
  type PriceList,
  priceRange,
  type StairsFactors,
} from "@/lib/pricing";
import { cn } from "@/lib/utils";
import { type RequestInput, type RequestOutput, requestSchema } from "@/lib/validation/request";
import { submitRequest } from "@/server/actions/request";
import { suggestTrips } from "@/server/actions/trip-suggest";
import { clearSelection } from "@/components/search/selection";

import { AddressAutocomplete } from "./address-autocomplete";
import { type RequestPhoto, RequestPhotos } from "./request-photos";
import { Turnstile } from "./turnstile";

const RouteMap = dynamic(() => import("./route-map"), {
  ssr: false,
  loading: () => <div className="bg-muted h-56 animate-pulse rounded-lg sm:h-72" />,
});

export type FormCity = {
  id: string;
  name: string;
  lat: number;
  lng: number;
  radiusKm: number;
  priceList: PriceList;
};
export type FormService = { id: string; name: string; slug: string };
export type FormTarget = {
  slug: string;
  name: string;
  baseCityId: string;
  priceList: PriceList | null;
} | null;

const STEPS = [
  "Usluga i datum",
  "Adrese",
  "Šta se prevozi",
  "Dodatno i cena",
  "Kontakt",
  "Slanje",
] as const;

const STEP_FIELDS: FieldPath<RequestInput>[][] = [
  ["serviceTypeId", "cityId", "date", "timeFrom", "flexible"],
  ["addresses"],
  ["items", "description", "valuablesNote", "photos"],
  ["workers", "needsAssembly", "needsPacking"],
  ["customerName", "customerPhone", "customerEmail", "note", "consent"],
  ["targetCompanySlug", "selectedCompanySlugs", "returnTripId"],
];

export type FormTrip = {
  id: string;
  companyName: string;
  route: string;
  when: string;
  price: string;
};

const ADDRESS_LABEL = {
  PICKUP: "Preuzimanje",
  STOP: "Usputna adresa",
  DROPOFF: "Dostava",
} as const;

type PrefillAddress = { address: string; lat: number | null; lng: number | null };

const emptyAddress = (kind: "PICKUP" | "STOP" | "DROPOFF") => ({
  kind,
  address: "",
  lat: null,
  lng: null,
  floor: 0,
  hasElevator: false,
  handover: "DOOR" as const,
  stairsType: "STANDARD" as const,
  vanAccess: "YES" as const,
  parkingDistanceM: "",
  accessNote: "",
});

function newDraftId() {
  const bytes = crypto.getRandomValues(new Uint8Array(18));
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

export function RequestForm({
  cities,
  services,
  target,
  stairs,
  today,
  maxDate,
  initialServiceId,
  initialCityId,
  initialDate,
  initialPickup = null,
  initialDropoff = null,
  picked = [],
  trip = null,
  customer = null,
}: {
  cities: FormCity[];
  services: FormService[];
  target: FormTarget;
  stairs: StairsFactors;
  today: string;
  maxDate: string;
  initialServiceId?: string;
  initialCityId?: string;
  initialDate?: string;
  /** Adrese iz pretrage na početnoj (Odakle / Dokle). */
  initialPickup?: PrefillAddress | null;
  initialDropoff?: PrefillAddress | null;
  /** Firme izabrane u pretrazi („Dodaj u upit“). */
  picked?: { slug: string; name: string }[];
  /** Upit za praznu turu (`?tura=`), F14. */
  trip?: FormTrip | null;
  /** Prijavljen klijent: ime, telefon i email iz naloga. */
  customer?: { name: string; phone: string; email: string } | null;
}) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [formError, setFormError] = useState<string | null>(null);
  const [fetchedRoute, setFetchedRoute] = useState<{
    key: string;
    km: number;
    isEstimate: boolean;
  } | null>(null);
  const [draftId] = useState(newDraftId);
  const [openItem, setOpenItem] = useState<number | null>(null);
  const [photos, setPhotos] = useState<RequestPhoto[]>([]);

  const {
    register,
    control,
    handleSubmit,
    trigger,
    setValue,
    setError,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<RequestInput, unknown, RequestOutput>({
    resolver: zodResolver(requestSchema),
    mode: "onTouched",
    defaultValues: {
      serviceTypeId: initialServiceId ?? "",
      cityId:
        initialCityId ??
        (target && cities.some((c) => c.id === target.baseCityId) ? target.baseCityId : ""),
      date: initialDate ?? "",
      timeFrom: "",
      flexible: false,
      addresses: [
        { ...emptyAddress("PICKUP"), ...initialPickup },
        { ...emptyAddress("DROPOFF"), ...initialDropoff },
      ],
      description: "",
      items: [],
      valuablesNote: "",
      photos: [],
      workers: 2,
      needsAssembly: false,
      needsPacking: false,
      customerName: customer?.name ?? "",
      customerPhone: customer?.phone ?? "",
      customerEmail: customer?.email ?? "",
      note: "",
      consent: false as unknown as true,
      targetCompanySlug: target?.slug ?? null,
      selectedCompanySlugs: target ? [] : picked.map((p) => p.slug),
      returnTripId: trip?.id ?? null,
      draftId,
      turnstileToken: "",
    },
  });

  const addresses = useFieldArray({ control, name: "addresses" });
  const items = useFieldArray({ control, name: "items" });
  const values = useWatch({ control });

  // K5: predlog praznih tura kad su poznati preuzimanje, dostava i datum (korak „Slanje“).
  const [suggested, setSuggested] = useState<FormTrip[]>([]);
  const firstAddr = values.addresses?.[0];
  const lastAddr = values.addresses?.[(values.addresses?.length ?? 1) - 1];
  const suggestKey =
    step === STEPS.length - 1 &&
    !trip &&
    typeof firstAddr?.lat === "number" &&
    typeof lastAddr?.lat === "number" &&
    values.date
      ? `${firstAddr.lat},${firstAddr.lng};${lastAddr.lat},${lastAddr.lng};${values.date};${values.flexible}`
      : null;
  useEffect(() => {
    if (!suggestKey) return;
    let alive = true;
    const [a, b, date, flexible] = suggestKey.split(";");
    const [aLat, aLng] = a.split(",").map(Number);
    const [bLat, bLng] = b.split(",").map(Number);
    suggestTrips({
      pickup: { lat: aLat, lng: aLng },
      dropoff: { lat: bLat, lng: bLng },
      date,
      flexible: flexible === "true",
    })
      .then((list) => {
        if (alive) setSuggested(list);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [suggestKey]);
  const tripOptions = trip ? [trip] : suggested;
  const chosenTrip = tripOptions.find((t) => t.id === values.returnTripId) ?? null;

  const city = cities.find((c) => c.id === values.cityId);
  const center: LatLng | undefined = useMemo(
    () => (city ? { lat: city.lat, lng: city.lng } : undefined),
    [city],
  );

  // Tačke rute (adrese sa koordinatama) – za mapu i dužinu rute.
  const stops = useMemo(
    () =>
      (values.addresses ?? [])
        .filter((a) => typeof a?.lat === "number" && typeof a?.lng === "number")
        .map((a) => ({ kind: a!.kind!, lat: a!.lat as number, lng: a!.lng as number })),
    [values.addresses],
  );
  const stopsKey = stops.map((s) => `${s.lat},${s.lng}`).join(";");

  // Ruta: odmah procena (vazdušna linija × 1,3), pa tačna kilometraža sa servera kad stigne.
  const route = useMemo(() => {
    if (stops.length < 2) return null;
    if (fetchedRoute?.key === stopsKey)
      return { km: fetchedRoute.km, isEstimate: fetchedRoute.isEstimate };
    return { km: estimateRouteKm(stops.map(({ lat, lng }) => ({ lat, lng }))), isEstimate: true };
  }, [stops, stopsKey, fetchedRoute]);

  useEffect(() => {
    if (stops.length < 2) return;
    const ctrl = new AbortController();
    fetch("/api/geo/route", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ points: stops.map(({ lat, lng }) => ({ lat, lng })) }),
      signal: ctrl.signal,
    })
      .then((r) => (r.ok ? r.json() : null))
      .then(
        (j: { km: number; isEstimate: boolean } | null) =>
          j && setFetchedRoute({ key: stopsKey, ...j }),
      )
      .catch(() => undefined);
    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stopsKey]);

  // Okvirna cena uživo (K5): cenovnik izabrane firme ili prosek grada.
  const estimate = useMemo(() => {
    if (!city) return null;
    const pl = target?.priceList ?? city.priceList;
    const km = route?.km ?? 0;
    const pts = stops.map(({ lat, lng }) => ({ lat, lng }));
    const outside =
      pts.length && !allWithinRadius(pts, center!, city.radiusKm)
        ? kmOutsideCity(km, city.radiusKm)
        : 0;
    const addrs = (values.addresses ?? []).map((a) => ({
      floor: Number(a?.floor) || 0,
      hasElevator: Boolean(a?.hasElevator),
      handover: (a?.handover ?? "DOOR") as "CURB" | "DOOR",
      stairsType: a?.stairsType ?? null,
    }));
    const price = calculatePrice(
      pl,
      {
        totalKm: km,
        kmOutsideCity: outside,
        workers: Number(values.workers) || 0,
        addresses: addrs,
        assembly: Boolean(values.needsAssembly),
        weekendOrNight: values.date
          ? isWeekendOrNight(values.date, values.flexible ? null : values.timeFrom)
          : false,
      },
      stairs,
    );
    return {
      ...priceRange(price),
      floorsCounted: addrs.some((a) => !a.hasElevator && a.handover === "DOOR" && a.floor > 0),
    };
  }, [
    city,
    center,
    target,
    route,
    stops,
    values.addresses,
    values.workers,
    values.needsAssembly,
    values.date,
    values.timeFrom,
    values.flexible,
    stairs,
  ]);

  const needs = requiredCapabilities(
    (values.items ?? []).flatMap((i) => i?.attributes ?? []).filter(Boolean) as string[],
  );

  const onToken = useCallback(
    (t: string | null) => setValue("turnstileToken", t ?? ""),
    [setValue],
  );

  async function next() {
    setFormError(null);
    const ok = await trigger(STEP_FIELDS[step], { shouldFocus: true });
    if (!ok) {
      setFormError("Proverite označena polja.");
      return;
    }
    setStep((s) => Math.min(STEPS.length - 1, s + 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function back() {
    setFormError(null);
    setStep((s) => Math.max(0, s - 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function addItem(key: string) {
    const idx = (values.items ?? []).findIndex((i) => i?.key === key);
    if (idx >= 0 && key !== "ostalo") {
      setValue(`items.${idx}.qty`, (Number(values.items?.[idx]?.qty) || 0) + 1);
      return;
    }
    items.append({
      key: key as RequestInput["items"][number]["key"],
      qty: 1,
      attributes: autoAttributes(key),
      note: "",
    });
    if (key === "ostalo") setOpenItem((values.items ?? []).length);
  }

  async function onSubmit(data: RequestOutput) {
    setFormError(null);
    if (!data.turnstileToken) {
      setFormError("Sačekajte da se završi provera da niste robot, pa pokušajte ponovo.");
      return;
    }
    const result = await submitRequest({
      ...data,
      photos: photos.map(({ key, category, note }) => ({ key, category, note })),
    });
    const err = applyServerErrors(result, setError);
    if (err || !result.ok) {
      setFormError(err);
      return;
    }
    if (picked.length) clearSelection();
    router.push(`/upit/${result.data!.token}?poslato=1`);
  }

  // Slike se drže van RHF-a (pregled je lokalni URL), a u formu idu pri slanju.
  useEffect(() => {
    setValue(
      "photos",
      photos.map(({ key, category, note }) => ({ key, category, note })),
    );
  }, [photos, setValue]);

  const addrErrors = errors.addresses;

  return (
    <form
      onSubmit={(e) => {
        // Enter u polju ili klik pre poslednjeg koraka ide na sledeći korak, nikad ne šalje upit.
        if (step < STEPS.length - 1) {
          e.preventDefault();
          void next();
          return;
        }
        void handleSubmit(onSubmit, () => setFormError("Proverite označena polja."))(e);
      }}
      className="grid gap-6 pb-6"
      noValidate
    >
      <div>
        <p className="text-muted-foreground text-sm">
          Korak {step + 1} od {STEPS.length}
        </p>
        <h1 className="text-2xl font-bold">{STEPS[step]}</h1>
        <div className="mt-3 grid grid-cols-6 gap-1" aria-hidden>
          {STEPS.map((s, i) => (
            <span
              key={s}
              className={cn("h-1.5 rounded-full", i <= step ? "bg-brand-accent" : "bg-muted")}
            />
          ))}
        </div>
        {trip ? (
          <p className="bg-brand/5 mt-3 rounded-lg px-3 py-2 text-sm">
            Upit za praznu turu <b>{trip.route}</b> ({trip.when}), firma <b>{trip.companyName}</b>.
            Cena ture: <b>{trip.price}</b>. Adrese moraju biti na toj relaciji.
          </p>
        ) : target ? (
          <p className="bg-brand/5 mt-3 rounded-lg px-3 py-2 text-sm">
            Upit za firmu <b>{target.name}</b>. Okvirna cena se računa po njenom cenovniku.
          </p>
        ) : picked.length ? (
          <p className="bg-brand/5 mt-3 rounded-lg px-3 py-2 text-sm">
            Upit za izabrane firme: <b>{picked.map((p) => p.name).join(", ")}</b>.
          </p>
        ) : null}
      </div>

      {/* 1. Usluga i datum */}
      <section hidden={step !== 0} className="grid gap-5">
        <fieldset className="grid gap-2">
          <legend className="mb-2 text-sm font-medium">Šta Vam treba?</legend>
          <Controller
            control={control}
            name="serviceTypeId"
            render={({ field }) => (
              <div className="grid grid-cols-2 gap-2">
                {services.map((s) => (
                  <label
                    key={s.id}
                    className={cn(
                      "bg-card cursor-pointer rounded-lg border p-3 text-sm font-medium",
                      field.value === s.id && "border-brand bg-brand/5",
                    )}
                  >
                    <input
                      type="radio"
                      className="sr-only"
                      name={field.name}
                      value={s.id}
                      checked={field.value === s.id}
                      onChange={() => field.onChange(s.id)}
                    />
                    {s.name}
                  </label>
                ))}
              </div>
            )}
          />
          {errors.serviceTypeId ? (
            <p className="text-destructive text-sm">{errors.serviceTypeId.message}</p>
          ) : null}
        </fieldset>
        <FormField
          id="cityId"
          label="Grad preuzimanja"
          error={errors.cityId?.message}
          hint="Grad u kom se stvari preuzimaju. Dostava može biti bilo gde u Srbiji."
        >
          <NativeSelect id="cityId" {...register("cityId")}>
            <option value="">Izaberite grad</option>
            {cities.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <div className="grid grid-cols-2 gap-3 [&>*]:min-w-0">
          <FormField id="date" label="Datum" error={errors.date?.message}>
            <Input id="date" type="date" min={today} max={maxDate} {...register("date")} />
          </FormField>
          <FormField id="timeFrom" label="Vreme" error={errors.timeFrom?.message}>
            <TimeSelect
              id="timeFrom"
              from="06:00"
              to="22:00"
              placeholder="Izaberite"
              disabled={Boolean(values.flexible)}
              {...register("timeFrom")}
            />
          </FormField>
        </div>
        <ToggleRow
          label="Fleksibilno"
          hint="Firma predlaže vreme u ponudi"
          {...register("flexible")}
        />
      </section>

      {/* 2. Adrese */}
      <section hidden={step !== 1} className="grid gap-4">
        {addresses.fields.map((f, i) => {
          const a = values.addresses?.[i];
          const e = addrErrors?.[i];
          const kind = a?.kind ?? f.kind;
          const showStairs = !a?.hasElevator && a?.handover === "DOOR" && Number(a?.floor) > 0;
          return (
            <div key={f.id} className="bg-card grid gap-3 rounded-xl border p-4">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold">{ADDRESS_LABEL[kind]}</h2>
                {kind === "STOP" ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => addresses.remove(i)}
                  >
                    <Trash2 /> Ukloni
                  </Button>
                ) : null}
              </div>
              <Controller
                control={control}
                name={`addresses.${i}.address`}
                render={() => (
                  <AddressAutocomplete
                    id={`address-${i}`}
                    near={center}
                    cityName={city?.name}
                    invalid={Boolean(e?.address)}
                    value={{
                      address: a?.address ?? "",
                      lat: (a?.lat as number | null) ?? null,
                      lng: (a?.lng as number | null) ?? null,
                    }}
                    onChange={(v) => {
                      setValue(`addresses.${i}.address`, v.address, {
                        shouldValidate: Boolean(e?.address),
                      });
                      setValue(`addresses.${i}.lat`, v.lat);
                      setValue(`addresses.${i}.lng`, v.lng);
                    }}
                  />
                )}
              />
              {e?.address ? <p className="text-destructive text-sm">{e.address.message}</p> : null}

              <div className="grid grid-cols-2 gap-3">
                <FormField
                  id={`floor-${i}`}
                  label="Sprat"
                  error={e?.floor?.message}
                  hint="Prizemlje = 0"
                >
                  <Input
                    id={`floor-${i}`}
                    type="number"
                    inputMode="numeric"
                    {...register(`addresses.${i}.floor`, { valueAsNumber: true })}
                  />
                </FormField>
                {Number(a?.floor) !== 0 ? (
                  <div className="grid content-end pb-1">
                    <ToggleRow label="Ima lift" {...register(`addresses.${i}.hasElevator`)} />
                  </div>
                ) : null}
              </div>

              <fieldset className="grid gap-1">
                <legend className="text-sm font-medium">
                  {kind === "PICKUP" ? "Gde preuzimamo?" : "Gde ostavljamo?"}
                </legend>
                <Controller
                  control={control}
                  name={`addresses.${i}.handover`}
                  render={({ field }) => (
                    <div className="bg-muted grid grid-cols-2 gap-1 rounded-lg p-1">
                      {(["CURB", "DOOR"] as const).map((h) => (
                        <button
                          key={h}
                          type="button"
                          onClick={() => field.onChange(h)}
                          className={cn(
                            "rounded-md px-2 py-2 text-sm",
                            field.value === h
                              ? "bg-background text-brand font-semibold shadow-sm"
                              : "text-muted-foreground",
                          )}
                          aria-pressed={field.value === h}
                        >
                          {h === "CURB" ? "Ispred zgrade" : "U stanu / kući"}
                        </button>
                      ))}
                    </div>
                  )}
                />
              </fieldset>

              {showStairs ? (
                <FormField
                  id={`stairs-${i}`}
                  label="Kakvo je stepenište?"
                  error={e?.stairsType?.message}
                >
                  <NativeSelect id={`stairs-${i}`} {...register(`addresses.${i}.stairsType`)}>
                    <option value="STANDARD">Obično</option>
                    <option value="NARROW">Usko</option>
                    <option value="SPIRAL">Spiralno ili strmo</option>
                    <option value="OUTSIDE">Spoljno</option>
                  </NativeSelect>
                </FormField>
              ) : null}

              <div className="grid grid-cols-2 gap-3">
                <FormField id={`access-${i}`} label="Prilaz kombijem">
                  <NativeSelect id={`access-${i}`} {...register(`addresses.${i}.vanAccess`)}>
                    <option value="YES">Ima prilaz</option>
                    <option value="LIMITED">Ograničen</option>
                    <option value="NO">Nema prilaza</option>
                  </NativeSelect>
                </FormField>
                <FormField
                  id={`parking-${i}`}
                  label="Parking (m)"
                  error={e?.parkingDistanceM?.message}
                >
                  <Input
                    id={`parking-${i}`}
                    type="number"
                    inputMode="numeric"
                    placeholder="npr. 20"
                    {...register(`addresses.${i}.parkingDistanceM`, { valueAsNumber: true })}
                  />
                </FormField>
              </div>
              {a?.vanAccess && a.vanAccess !== "YES" ? (
                <Input
                  placeholder="Npr. pešačka zona, uska ulica, niska rampa"
                  maxLength={200}
                  {...register(`addresses.${i}.accessNote`)}
                />
              ) : null}
            </div>
          );
        })}
        {addresses.fields.length < 4 ? (
          <Button
            type="button"
            variant="outline"
            className="w-fit"
            onClick={() => addresses.insert(addresses.fields.length - 1, emptyAddress("STOP"))}
          >
            <Plus /> Dodaj usputnu adresu
          </Button>
        ) : null}
        {typeof addrErrors?.root?.message === "string" ||
        typeof addrErrors?.message === "string" ? (
          <p className="text-destructive text-sm">
            {addrErrors?.root?.message ?? addrErrors?.message}
          </p>
        ) : null}
        {center ? <RouteMap stops={stops} center={center} /> : null}
        {route ? (
          <p className="text-muted-foreground text-sm">
            Ruta: <b>{route.km.toLocaleString("sr-RS")} km</b>
            {route.isEstimate ? " (procena)" : ""}
          </p>
        ) : null}
      </section>

      {/* 3. Šta se prevozi */}
      <section hidden={step !== 2} className="grid gap-5">
        <div className="grid gap-2">
          <p className="text-sm font-medium">Dodajte stvari</p>
          <div className="flex flex-wrap gap-2">
            {ITEMS.map((it) => (
              <button
                key={it.key}
                type="button"
                onClick={() => addItem(it.key)}
                className="bg-card hover:border-brand rounded-full border px-3 py-1.5 text-sm"
              >
                + {it.label}
              </button>
            ))}
          </div>
        </div>

        {items.fields.length ? (
          <ul className="grid gap-2">
            {items.fields.map((f, i) => {
              const it = values.items?.[i];
              const open = openItem === i;
              const e = errors.items?.[i];
              return (
                <li key={f.id} className="bg-card rounded-lg border p-3">
                  <div className="flex items-center justify-between gap-2">
                    <b className="min-w-0 truncate">{itemLabel(it?.key ?? f.key)}</b>
                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        aria-label="Manje"
                        onClick={() =>
                          Number(it?.qty) > 1
                            ? setValue(`items.${i}.qty`, Number(it?.qty) - 1)
                            : items.remove(i)
                        }
                      >
                        <Minus />
                      </Button>
                      <span className="w-8 text-center tabular-nums">{String(it?.qty ?? "")}</span>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        aria-label="Više"
                        onClick={() => setValue(`items.${i}.qty`, Number(it?.qty) + 1)}
                      >
                        <Plus />
                      </Button>
                    </div>
                  </div>
                  {it?.attributes?.length ? (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {it.attributes.map((k) => (
                        <span
                          key={k}
                          className="rounded-md bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-900"
                        >
                          {CARGO_ATTRIBUTES.find((c) => c.key === k)?.label}
                        </span>
                      ))}
                    </div>
                  ) : null}
                  <button
                    type="button"
                    className="text-brand mt-2 text-sm underline"
                    onClick={() => setOpenItem(open ? null : i)}
                  >
                    {open ? "Zatvori" : "Posebno? (lomljivo, teško, tečnost…)"}
                  </button>
                  {open ? (
                    <div className="mt-2 grid gap-2">
                      <Controller
                        control={control}
                        name={`items.${i}.attributes`}
                        render={({ field }) => (
                          <div className="flex flex-wrap gap-1.5">
                            {CARGO_ATTRIBUTES.map((c) => {
                              const on = field.value?.includes(c.key);
                              return (
                                <button
                                  key={c.key}
                                  type="button"
                                  aria-pressed={on}
                                  onClick={() =>
                                    field.onChange(
                                      on
                                        ? field.value.filter((x: string) => x !== c.key)
                                        : [...(field.value ?? []), c.key],
                                    )
                                  }
                                  className={cn(
                                    "rounded-full border px-2.5 py-1 text-xs",
                                    on
                                      ? "border-amber-500 bg-amber-100 font-semibold text-amber-900"
                                      : "bg-background",
                                  )}
                                >
                                  {c.label}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      />
                      <Input
                        placeholder={
                          it?.attributes?.includes("other")
                            ? "Napomena (obavezno): šta je posebno?"
                            : "Napomena (opciono)"
                        }
                        aria-invalid={Boolean(e?.note)}
                        maxLength={200}
                        {...register(`items.${i}.note`)}
                      />
                    </div>
                  ) : it?.note ? (
                    <p className="text-muted-foreground mt-1 text-sm">„{it.note}“</p>
                  ) : null}
                  {e?.note ? (
                    <p className="text-destructive mt-1 text-sm">{e.note.message}</p>
                  ) : null}
                </li>
              );
            })}
          </ul>
        ) : null}
        {errors.items?.message || errors.items?.root?.message ? (
          <p className="text-destructive text-sm">
            {errors.items?.message ?? errors.items?.root?.message}
          </p>
        ) : null}

        {needs.length ? (
          <p className="flex gap-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
            <TriangleAlert className="size-4 shrink-0" aria-hidden />
            Upit ide samo firmama koje imaju: {needs.map(capabilityLabel).join(", ")}.
          </p>
        ) : null}

        <FormField
          id="description"
          label="Opis (opciono)"
          error={errors.description?.message}
          hint="Npr. selidba dvosobnog stana, ormar se rasklapa."
        >
          <Textarea id="description" rows={3} {...register("description")} />
        </FormField>
        <FormField
          id="valuablesNote"
          label="Dragocene ili posebne stvari (opciono)"
          hint="Klavir, umetnina, sef… Kombiko ne osigurava stvari – uslove dogovorite sa firmom."
        >
          <Input id="valuablesNote" maxLength={500} {...register("valuablesNote")} />
        </FormField>

        <div className="grid gap-2">
          <p className="text-sm font-medium">Slike (do 10)</p>
          <RequestPhotos draftId={draftId} value={photos} onChange={setPhotos} />
        </div>

        <p className="bg-muted text-muted-foreground rounded-lg p-3 text-sm">
          <b className="text-foreground">Ne prevozimo:</b> {PROHIBITED_ITEMS}.
        </p>
      </section>

      {/* 4. Dodatno i cena */}
      <section hidden={step !== 3} className="grid gap-4">
        <div className="bg-card flex items-center justify-between rounded-lg border p-3">
          <span className="font-medium">Radnici</span>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Manje radnika"
              onClick={() => setValue("workers", Math.max(0, Number(values.workers) - 1))}
            >
              <Minus />
            </Button>
            <span className="w-6 text-center text-lg font-semibold tabular-nums">
              {String(values.workers ?? 0)}
            </span>
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Više radnika"
              onClick={() => setValue("workers", Math.min(4, Number(values.workers) + 1))}
            >
              <Plus />
            </Button>
          </div>
        </div>
        <div className="bg-card grid divide-y rounded-lg border px-3">
          <ToggleRow label="Demontaža i montaža nameštaja" {...register("needsAssembly")} />
          <ToggleRow
            label="Pakovanje"
            hint="Firma donosi ambalažu i pakuje"
            {...register("needsPacking")}
          />
        </div>
      </section>

      {/* Okvirna cena je vidljiva od koraka 2 */}
      {step >= 1 && step <= 4 && estimate ? (
        <div className="bg-brand rounded-xl p-4 text-white" aria-live="polite">
          <p className="text-sm opacity-80">Okvirna cena</p>
          <p className="text-2xl font-bold tabular-nums">
            {formatRsd(estimate.min)} – {formatRsd(estimate.max)}
          </p>
          <p className="text-sm opacity-80">
            {estimate.floorsCounted ? "Uračunato nošenje stepeništem. " : ""}
            {route?.isEstimate ? "Kilometraža je procena. " : ""}Okvirno – tačnu cenu daje firma.
          </p>
        </div>
      ) : null}

      {/* 5. Kontakt */}
      <section hidden={step !== 4} className="grid gap-4">
        <FormField id="customerName" label="Ime" error={errors.customerName?.message}>
          <Input id="customerName" autoComplete="name" {...register("customerName")} />
        </FormField>
        <FormField
          id="customerPhone"
          label="Telefon"
          error={errors.customerPhone?.message}
          hint="Vide ga samo firme kojima šaljete upit."
        >
          <Input
            id="customerPhone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            {...register("customerPhone")}
          />
        </FormField>
        <FormField
          id="customerEmail"
          label="Email"
          error={errors.customerEmail?.message}
          hint="Na email stižu ponude i link za praćenje upita."
        >
          <Input
            id="customerEmail"
            type="email"
            inputMode="email"
            autoComplete="email"
            {...register("customerEmail")}
          />
        </FormField>
        <FormField id="note" label="Napomena (opciono)" error={errors.note?.message}>
          <Textarea id="note" rows={2} {...register("note")} />
        </FormField>
        <label className="flex items-start gap-2 text-sm">
          <input
            type="checkbox"
            className="mt-0.5 size-4 accent-[var(--brand)]"
            {...register("consent")}
          />
          <span>
            Slažem se sa{" "}
            <Link href="/uslovi" target="_blank" className="text-brand underline">
              uslovima korišćenja
            </Link>{" "}
            i{" "}
            <Link href="/privatnost" target="_blank" className="text-brand underline">
              politikom privatnosti
            </Link>
            . Moj upit, telefon i adrese vide firme kojima ga šaljem.
          </span>
        </label>
        {errors.consent ? (
          <p className="text-destructive text-sm">{errors.consent.message}</p>
        ) : null}
      </section>

      {/* 6. Slanje */}
      <section hidden={step !== 5} className="grid gap-4">
        {tripOptions.length ? (
          <div className="grid gap-2 rounded-lg border border-emerald-300 bg-emerald-50 p-3">
            <p className="text-sm font-medium text-emerald-900">
              {trip
                ? "Prazna tura"
                : "Postoji prazna tura na Vašoj relaciji – prevoz je jeftiniji:"}
            </p>
            {tripOptions.map((t) => (
              <CheckCard
                key={t.id}
                label={`Samo ovoj turi: ${t.route}`}
                hint={`${t.companyName} · ${t.when} · cena ${t.price}`}
                checked={values.returnTripId === t.id}
                onChange={(e) => setValue("returnTripId", e.target.checked ? t.id : null)}
              />
            ))}
            {chosenTrip ? (
              <button
                type="button"
                className="text-brand w-fit text-sm underline"
                onClick={() => setValue("returnTripId", null)}
              >
                Ne, pošalji običan upit
              </button>
            ) : null}
          </div>
        ) : null}
        {chosenTrip ? null : target ? (
          <div className="grid gap-2">
            <CheckCard
              label={`Samo firmi ${target.name}`}
              hint="Ponudu šalje samo ova firma."
              checked={values.targetCompanySlug === target.slug}
              onChange={(e) => setValue("targetCompanySlug", e.target.checked ? target.slug : null)}
            />
            <CheckCard
              label="Svim firmama u blizini"
              hint="Više ponuda za poređenje."
              checked={!values.targetCompanySlug}
              onChange={(e) => setValue("targetCompanySlug", e.target.checked ? null : target.slug)}
            />
          </div>
        ) : picked.length ? (
          <div className="grid gap-2">
            <CheckCard
              label={`Samo izabranim firmama (${picked.length})`}
              hint={picked.map((p) => p.name).join(", ")}
              checked={(values.selectedCompanySlugs?.length ?? 0) > 0}
              onChange={(e) =>
                setValue("selectedCompanySlugs", e.target.checked ? picked.map((p) => p.slug) : [])
              }
            />
            <CheckCard
              label="Svim firmama u blizini"
              hint="Više ponuda za poređenje."
              checked={(values.selectedCompanySlugs?.length ?? 0) === 0}
              onChange={(e) =>
                setValue("selectedCompanySlugs", e.target.checked ? [] : picked.map((p) => p.slug))
              }
            />
          </div>
        ) : (
          <div className="bg-card rounded-lg border p-4">
            <p className="font-medium">Upit šaljemo svim firmama u blizini koje rade ovaj prevoz</p>
            <p className="text-muted-foreground text-sm">
              Ponude stižu na Vaš email; izaberete onu koja Vam odgovara. Bez obaveza.
            </p>
          </div>
        )}
        <Turnstile onToken={onToken} />
        <p className="text-muted-foreground text-xs">
          Proverite podatke – posle slanja upit se ne menja, ali može da se otkaže.
        </p>
      </section>

      <FormError message={formError} />

      <div className="flex gap-2">
        {step > 0 ? (
          <Button type="button" variant="outline" size="lg" onClick={back}>
            <ChevronLeft /> Nazad
          </Button>
        ) : null}
        {step < STEPS.length - 1 ? (
          <Button key="next" type="button" size="lg" className="flex-1" onClick={next}>
            Dalje
          </Button>
        ) : (
          <Button key="submit" type="submit" size="lg" className="flex-1" disabled={isSubmitting}>
            {isSubmitting ? "Šaljem upit…" : "Pošalji upit"}
          </Button>
        )}
      </div>
      <input type="hidden" {...register("draftId")} value={getValues("draftId")} />
    </form>
  );
}

"use client";

import { useMemo, useState } from "react";

// ---- Types ----
type PackageType = "uk" | "destination";
type UkPackage = "lets_get_social" | "movie_night" | "movie_night_plus";
type DestPackage = "movie_night" | "movie_night_plus";

type FormState = {
  yourName: string;
  partnersName: string;
  email: string;
  phone?: string;
  weddingDate: string;
  venue: string;
  bridalPrep?: string;
  ceremonyLocation?: string;
  ceremonyTime?: string;
  pkgType: PackageType;
  ukPackage?: UkPackage;
  destPackage?: DestPackage;
  addons: {
    secondShooter: boolean;
    expressTurnaround: boolean;
    individualSpeech: boolean;
    additionalHours: number;
    photography: boolean;
  };
  acceptedTerms: boolean;
};

const PRICES = {
  uk: {
    lets_get_social: 2350,
    movie_night: 2850,
    movie_night_plus: 3850,
  },
  destination: {
    movie_night: 3350,
    movie_night_plus: 4550,
  },
  addons: {
    secondShooter: 600,
    expressTurnaround: 850,
    individualSpeech: 250,
    additionalHour: 250,
    photography: 1500,
  },
} as const;

const TERMS_URL =
  "https://acrobat.adobe.com/id/urn:aaid:sc:EU:8cd4d6e5-e333-4a8c-a057-b10f7c4d7f09";

export default function WeddingBookingPage() {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [state, setState] = useState<FormState>({
    yourName: "",
    partnersName: "",
    email: "",
    phone: "",
    weddingDate: "",
    venue: "",
    bridalPrep: "",
    ceremonyLocation: "",
    ceremonyTime: "",
    pkgType: "uk",
    ukPackage: "lets_get_social",
    destPackage: undefined,
    addons: {
      secondShooter: false,
      expressTurnaround: false,
      individualSpeech: false,
      additionalHours: 0,
      photography: false,
    },
    acceptedTerms: false,
  });

  // ---- Helpers ----
  const basePrice = useMemo(() => {
    if (state.pkgType === "uk" && state.ukPackage)
      return PRICES.uk[state.ukPackage];
    if (state.pkgType === "destination" && state.destPackage)
      return PRICES.destination[state.destPackage];
    return 0;
  }, [state.pkgType, state.ukPackage, state.destPackage]);

  const addOnsPrice = useMemo(() => {
    const a = state.addons;
    let sum = 0;
    if (a.secondShooter) sum += PRICES.addons.secondShooter;
    if (a.expressTurnaround) sum += PRICES.addons.expressTurnaround;
    if (a.photography) sum += PRICES.addons.photography;
    if (a.additionalHours > 0)
      sum += a.additionalHours * PRICES.addons.additionalHour;
    if (
      a.individualSpeech &&
      state.pkgType === "uk" &&
      state.ukPackage === "lets_get_social"
    ) {
      sum += PRICES.addons.individualSpeech;
    }
    return sum;
  }, [state.addons, state.pkgType, state.ukPackage]);

  const grandTotal = basePrice + addOnsPrice;
  const deposit = Math.round(grandTotal * 0.2 * 100) / 100;
  const currency = "GBP";

  function setField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setState((s) => ({ ...s, [key]: value }));
  }

  function setAddon<K extends keyof FormState["addons"]>(
    key: K,
    value: FormState["addons"][K]
  ) {
    setState((s) => ({ ...s, addons: { ...s.addons, [key]: value } }));
  }

  const disabledIndividualSpeech = !(
    state.pkgType === "uk" && state.ukPackage === "lets_get_social"
  );

  const canSubmit =
    !!state.yourName &&
    !!state.partnersName &&
    !!state.email &&
    !!state.weddingDate &&
    !!state.venue &&
    grandTotal > 0 &&
    state.acceptedTerms &&
    !submitting;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!canSubmit) return;

    try {
      setSubmitting(true);

      // 1️⃣ Create Monday item
      const mondayRes = await fetch("/api/monday", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          form: state,
          pricing: { basePrice, addOnsPrice, grandTotal, deposit, currency },
        }),
      });
      if (!mondayRes.ok) throw new Error(await mondayRes.text());
      const mondayJson = await mondayRes.json();
      const mondayItemId = mondayJson?.itemId || "";

      // 2️⃣ Create Stripe Checkout
      const checkoutRes = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amountDecimal: deposit,
          currency,
          customer: {
            name: state.yourName,
            email: state.email,
            phone: state.phone,
          },
          metadata: {
            mondayItemId,
            partnersName: state.partnersName,
            weddingDate: state.weddingDate,
            venue: state.venue,
            bridalPrep: state.bridalPrep || "",
            ceremonyLocation: state.ceremonyLocation || "",
            ceremonyTime: state.ceremonyTime || "",
            packageType: state.pkgType,
            ukPackage: state.ukPackage || "",
            destPackage: state.destPackage || "",
            basePrice: String(basePrice),
            addOnsPrice: String(addOnsPrice),
            grandTotal: String(grandTotal),
            deposit: String(deposit),
          },
          lineItemName: "Wedding Film Deposit (20%)",
        }),
      });

      if (!checkoutRes.ok) throw new Error(await checkoutRes.text());
      const { url } = await checkoutRes.json();
      window.location.href = url;
    } catch (err: any) {
      setError(err.message || "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-6 py-10">
      <div className="mb-8 text-center">
        <span className="inline-block rounded-full border border-gray-300 px-3 py-1 text-xs uppercase tracking-widest text-gray-600">
          Timeless • Romantic • Effortless
        </span>
      </div>

      <h1 className="mb-2 text-center font-serif text-4xl">Wedding Booking</h1>
      <p className="mb-10 text-center text-[15px] text-neutral-600">
        Pay a <strong>20% deposit</strong> to secure your date.
      </p>

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Contact */}
        <section className="rounded-2xl border border-gray-200 bg-gray-50 p-6">
          <h2 className="mb-4 font-serif text-2xl">Your Details</h2>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {[
              { label: "Your Name", key: "yourName", required: true },
              { label: "Partner’s Name", key: "partnersName", required: true },
              { label: "Email", key: "email", type: "email", required: true },
              { label: "Phone", key: "phone", type: "tel" },
            ].map((field) => (
              <label key={field.key} className="flex flex-col gap-2">
                <span className="text-xs uppercase tracking-widest text-gray-600">
                  {field.label}
                </span>
                <input
                  type={field.type || "text"}
                  required={field.required}
                  className="w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 outline-none focus:ring-2 focus:ring-black/10"
                  value={state[field.key as keyof FormState] as string}
                  onChange={(e) =>
                    setField(field.key as keyof FormState, e.target.value)
                  }
                />
              </label>
            ))}
          </div>
        </section>

        {/* Wedding */}
        <section className="rounded-2xl border border-gray-200 bg-gray-50 p-6">
          <h2 className="mb-4 font-serif text-2xl">Wedding Details</h2>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <label className="flex flex-col gap-2">
              <span className="text-xs uppercase tracking-widest text-gray-600">
                Date of Wedding
              </span>
              <input
                type="date"
                required
                className="w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 outline-none focus:ring-2 focus:ring-black/10"
                value={state.weddingDate}
                onChange={(e) => setField("weddingDate", e.target.value)}
              />
            </label>

            <label className="flex flex-col gap-2">
              <span className="text-xs uppercase tracking-widest text-gray-600">
                Venue
              </span>
              <input
                required
                className="w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 outline-none focus:ring-2 focus:ring-black/10"
                value={state.venue}
                onChange={(e) => setField("venue", e.target.value)}
              />
            </label>

            <label className="flex flex-col gap-2">
              <span className="text-xs uppercase tracking-widest text-gray-600">
                Bridal Prep Location
              </span>
              <input
                className="w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 outline-none focus:ring-2 focus:ring-black/10"
                value={state.bridalPrep}
                onChange={(e) => setField("bridalPrep", e.target.value)}
              />
            </label>

            <label className="flex flex-col gap-2">
              <span className="text-xs uppercase tracking-widest text-gray-600">
                Ceremony Location
              </span>
              <input
                className="w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 outline-none focus:ring-2 focus:ring-black/10"
                value={state.ceremonyLocation}
                onChange={(e) => setField("ceremonyLocation", e.target.value)}
              />
            </label>

            <label className="flex flex-col gap-2 md:col-span-2">
              <span className="text-xs uppercase tracking-widest text-gray-600">
                Ceremony Time
              </span>
              <input
                type="time"
                className="w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 outline-none focus:ring-2 focus:ring-black/10"
                value={state.ceremonyTime}
                onChange={(e) => setField("ceremonyTime", e.target.value)}
              />
            </label>
          </div>
        </section>

        {/* Packages */}
        <section className="rounded-2xl border border-gray-200 bg-gray-50 p-6">
          <h2 className="mb-4 font-serif text-2xl">Packages</h2>

          <div className="mb-5 flex gap-6">
            <label className="flex items-center gap-2">
              <input
                type="radio"
                name="pkgType"
                checked={state.pkgType === "uk"}
                onChange={() => setField("pkgType", "uk")}
              />
              <span className="text-xs uppercase tracking-widest text-gray-600">
                UK
              </span>
            </label>
            <label className="flex items-center gap-2">
              <input
                type="radio"
                name="pkgType"
                checked={state.pkgType === "destination"}
                onChange={() => setField("pkgType", "destination")}
              />
              <span className="text-xs uppercase tracking-widest text-gray-600">
                Destination
              </span>
            </label>
          </div>

          {state.pkgType === "uk" ? (
            <div className="grid gap-3 md:grid-cols-3">
              {[
                { key: "lets_get_social", title: "Let’s Get Social", price: PRICES.uk.lets_get_social },
                { key: "movie_night", title: "Movie Night", price: PRICES.uk.movie_night },
                { key: "movie_night_plus", title: "Movie Night +", price: PRICES.uk.movie_night_plus },
              ].map((opt) => (
                <label
                  key={opt.key}
                  className="flex cursor-pointer gap-3 rounded-2xl border border-gray-200 bg-white p-4 transition hover:shadow-sm"
                >
                  <input
                    type="radio"
                    name="ukPackage"
                    checked={state.ukPackage === (opt.key as UkPackage)}
                    onChange={() => setField("ukPackage", opt.key as UkPackage)}
                  />
                  <div>
                    <div className="font-serif text-lg">{opt.title}</div>
                    <div className="text-neutral-600">£{opt.price}</div>
                  </div>
                </label>
              ))}
            </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {[
                { key: "movie_night", title: "Movie Night", price: PRICES.destination.movie_night },
                { key: "movie_night_plus", title: "Movie Night +", price: PRICES.destination.movie_night_plus },
              ].map((opt) => (
                <label
                  key={opt.key}
                  className="flex cursor-pointer gap-3 rounded-2xl border border-gray-200 bg-white p-4 transition hover:shadow-sm"
                >
                  <input
                    type="radio"
                    name="destPackage"
                    checked={state.destPackage === (opt.key as DestPackage)}
                    onChange={() => setField("destPackage", opt.key as DestPackage)}
                  />
                  <div>
                    <div className="font-serif text-lg">{opt.title}</div>
                    <div className="text-neutral-600">£{opt.price}</div>
                  </div>
                </label>
              ))}
            </div>
          )}
        </section>

        {/* Add-ons */}
        <section className="rounded-2xl border border-gray-200 bg-gray-50 p-6">
          <h2 className="mb-4 font-serif text-2xl">Add-ons</h2>

          <div className="grid gap-4">
            <label className="flex items-center justify-between gap-3">
              <span>Second Shooter</span>
              <div className="flex items-center gap-3">
                <span className="text-neutral-600">£{PRICES.addons.secondShooter}</span>
                <input
                  type="checkbox"
                  checked={state.addons.secondShooter}
                  onChange={(e) => setAddon("secondShooter", e.target.checked)}
                />
              </div>
            </label>

            <label className="flex items-center justify-between gap-3">
              <span>Express Turnaround – 14 days</span>
              <div className="flex items-center gap-3">
                <span className="text-neutral-600">£{PRICES.addons.expressTurnaround}</span>
                <input
                  type="checkbox"
                  checked={state.addons.expressTurnaround}
                  onChange={(e) => setAddon("expressTurnaround", e.target.checked)}
                />
              </div>
            </label>

            <label
              className={`flex items-center justify-between gap-3 ${
                disabledIndividualSpeech ? "opacity-40" : ""
              }`}
              title={
                disabledIndividualSpeech
                  ? "Only available with the 'Let’s Get Social' package"
                  : undefined
              }
            >
              <span>Individual Speech (Let’s Get Social only)</span>
              <div className="flex items-center gap-3">
                <span className="text-neutral-600">£{PRICES.addons.individualSpeech}</span>
                <input
                  type="checkbox"
                  disabled={disabledIndividualSpeech}
                  checked={!disabledIndividualSpeech && state.addons.individualSpeech}
                  onChange={(e) => setAddon("individualSpeech", e.target.checked)}
                />
              </div>
            </label>

            <label className="flex items-center justify-between gap-3">
              <span>Additional hours</span>
              <div className="flex items-center gap-3">
                <span className="text-neutral-600">£{PRICES.addons.additionalHour}/hr (max 4)</span>
                <input
                  type="number"
                  min={0}
                  max={4}
                  value={state.addons.additionalHours}
                  onChange={(e) =>
                    setAddon(
                      "additionalHours",
                      Math.max(0, Math.min(4, Number(e.target.value)))
                    )
                  }
                  className="w-20 rounded-2xl border border-gray-200 bg-white px-3 py-2 outline-none focus:ring-2 focus:ring-black/10"
                />
              </div>
            </label>

            <label className="flex items-center justify-between gap-3">
              <span>Photography</span>
              <div className="flex items-center gap-3">
                <span className="text-neutral-600">£{PRICES.addons.photography}</span>
                <input
                  type="checkbox"
                  checked={state.addons.photography}
                  onChange={(e) => setAddon("photography", e.target.checked)}
                />
              </div>
            </label>
          </div>
        </section>

        {/* Summary */}
        <section className="rounded-2xl border border-gray-200 bg-gray-50 p-6">
          <h2 className="mb-4 font-serif text-2xl">Summary</h2>
          <div className="space-y-2 text-[15px]">
            <div className="flex justify-between">
              <span>Base package</span>
              <span>£{basePrice.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span>Add-ons</span>
              <span>£{addOnsPrice.toFixed(2)}</span>
            </div>
            <hr className="my-2 border-gray-200" />
            <div className="flex justify-between text-lg font-medium">
              <span>Total</span>
              <span>£{grandTotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span>Deposit (20%)</span>
              <span>£{deposit.toFixed(2)}</span>
            </div>
          </div>
        </section>

        {/* Terms + CTA */}
        <section className="flex items-start justify-between gap-4">
          <label className="flex items-start gap-3">
            <input
              type="checkbox"
              checked={state.acceptedTerms}
              onChange={(e) => setField("acceptedTerms", e.target.checked)}
            />
            <span className="text-sm text-neutral-700">
              I agree to the{" "}
              <a href={TERMS_URL} target="_blank" className="underline">
                Terms & Conditions
              </a>.
            </span>
          </label>
          <button
            type="submit"
            disabled={!canSubmit}
            className="inline-flex items-center justify-center rounded-2xl bg-black px-6 py-3 text-white transition hover:opacity-90 disabled:opacity-40"
          >
            {submitting ? "Processing…" : `Pay £${deposit.toFixed(2)} deposit`}
          </button>
        </section>

        {error && <p className="text-red-600">{error}</p>}
      </form>
    </div>
  );
}

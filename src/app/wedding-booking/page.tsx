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
    if (state.pkgType === "uk") {
      if (!state.ukPackage) return 0;
      return PRICES.uk[state.ukPackage];
    } else {
      if (!state.destPackage) return 0;
      return PRICES.destination[state.destPackage];
    }
  }, [state.pkgType, state.ukPackage, state.destPackage]);

  const addOnsPrice = useMemo(() => {
    const a = state.addons;
    let sum = 0;
    if (a.secondShooter) sum += PRICES.addons.secondShooter;
    if (a.expressTurnaround) sum += PRICES.addons.expressTurnaround;
    if (a.photography) sum += PRICES.addons.photography;
    if (a.additionalHours > 0) sum += a.additionalHours * PRICES.addons.additionalHour;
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
  const deposit = Math.round(grandTotal * 0.2 * 100) / 100; // 20%, 2dp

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
      const mondayRes = await fetch("/api/monday", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          form: state,
          pricing: { basePrice, addOnsPrice, grandTotal, deposit, currency },
        }),
      });
      if (!mondayRes.ok) {
        const msg = await mondayRes.text();
        throw new Error(`Monday.com error: ${msg}`);
      }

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

      if (!checkoutRes.ok) {
        const msg = await checkoutRes.text();
        throw new Error(`Stripe error: ${msg}`);
      }

      const { url } = await checkoutRes.json();
      window.location.href = url;
    } catch (err: any) {
      setError(err.message || "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-3xl mx-auto p-6">
      <h1 className="text-3xl font-semibold mb-2">Wedding Booking</h1>
      <p className="opacity-80 mb-6">
        Pay a 20% deposit via Stripe to secure your date.
      </p>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Contact */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1">
            <span>Your Name</span>
            <input
              className="border rounded-xl p-3"
              value={state.yourName}
              onChange={(e) => setField("yourName", e.target.value)}
              required
            />
          </label>
          <label className="flex flex-col gap-1">
            <span>Partner's Name</span>
            <input
              className="border rounded-xl p-3"
              value={state.partnersName}
              onChange={(e) => setField("partnersName", e.target.value)}
              required
            />
          </label>
          <label className="flex flex-col gap-1">
            <span>Email Address</span>
            <input
              type="email"
              className="border rounded-xl p-3"
              value={state.email}
              onChange={(e) => setField("email", e.target.value)}
              required
            />
          </label>
          <label className="flex flex-col gap-1">
            <span>Phone Number</span>
            <input
              className="border rounded-xl p-3"
              value={state.phone}
              onChange={(e) => setField("phone", e.target.value)}
            />
          </label>
        </section>

        {/* Wedding details */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1">
            <span>Date of Wedding</span>
            <input
              type="date"
              className="border rounded-xl p-3"
              value={state.weddingDate}
              onChange={(e) => setField("weddingDate", e.target.value)}
              required
            />
          </label>
          <label className="flex flex-col gap-1">
            <span>Venue of Wedding</span>
            <input
              className="border rounded-xl p-3"
              value={state.venue}
              onChange={(e) => setField("venue", e.target.value)}
              required
            />
          </label>
          <label className="flex flex-col gap-1">
            <span>Bridal prep location (if not the same as venue)</span>
            <input
              className="border rounded-xl p-3"
              value={state.bridalPrep}
              onChange={(e) => setField("bridalPrep", e.target.value)}
            />
          </label>
          <label className="flex flex-col gap-1">
            <span>Ceremony location (if not the same as venue)</span>
            <input
              className="border rounded-xl p-3"
              value={state.ceremonyLocation}
              onChange={(e) => setField("ceremonyLocation", e.target.value)}
            />
          </label>
          <label className="flex flex-col gap-1 md:col-span-2">
            <span>Ceremony time</span>
            <input
              type="time"
              className="border rounded-xl p-3"
              value={state.ceremonyTime}
              onChange={(e) => setField("ceremonyTime", e.target.value)}
            />
          </label>
        </section>

        {/* Packages */}
        <section className="space-y-3">
          <div className="flex gap-4">
            <label className="flex items-center gap-2">
              <input
                type="radio"
                name="pkgType"
                checked={state.pkgType === "uk"}
                onChange={() => setField("pkgType", "uk")}
              />
              UK
            </label>
            <label className="flex items-center gap-2">
              <input
                type="radio"
                name="pkgType"
                checked={state.pkgType === "destination"}
                onChange={() => setField("pkgType", "destination")}
              />
              Destination
            </label>
          </div>

          {state.pkgType === "uk" ? (
            <div className="grid gap-2 md:grid-cols-3">
              <label className="border rounded-xl p-3 flex gap-2">
                <input
                  type="radio"
                  name="ukPackage"
                  checked={state.ukPackage === "lets_get_social"}
                  onChange={() => setField("ukPackage", "lets_get_social")}
                />
                <div>
                  <div className="font-medium">Let’s Get Social</div>
                  <div>£{PRICES.uk.lets_get_social}</div>
                </div>
              </label>
              <label className="border rounded-xl p-3 flex gap-2">
                <input
                  type="radio"
                  name="ukPackage"
                  checked={state.ukPackage === "movie_night"}
                  onChange={() => setField("ukPackage", "movie_night")}
                />
                <div>
                  <div className="font-medium">Movie Night</div>
                  <div>£{PRICES.uk.movie_night}</div>
                </div>
              </label>
              <label className="border rounded-xl p-3 flex gap-2">
                <input
                  type="radio"
                  name="ukPackage"
                  checked={state.ukPackage === "movie_night_plus"}
                  onChange={() => setField("ukPackage", "movie_night_plus")}
                />
                <div>
                  <div className="font-medium">Movie Night +</div>
                  <div>£{PRICES.uk.movie_night_plus}</div>
                </div>
              </label>
            </div>
          ) : (
            <div className="grid gap-2 md:grid-cols-2">
              <label className="border rounded-xl p-3 flex gap-2">
                <input
                  type="radio"
                  name="destPackage"
                  checked={state.destPackage === "movie_night"}
                  onChange={() => setField("destPackage", "movie_night")}
                />
                <div>
                  <div className="font-medium">Movie Night</div>
                  <div>£{PRICES.destination.movie_night}</div>
                </div>
              </label>
              <label className="border rounded-xl p-3 flex gap-2">
                <input
                  type="radio"
                  name="destPackage"
                  checked={state.destPackage === "movie_night_plus"}
                  onChange={() => setField("destPackage", "movie_night_plus")}
                />
                <div>
                  <div className="font-medium">Movie Night +</div>
                  <div>£{PRICES.destination.movie_night_plus}</div>
                </div>
              </label>
            </div>
          )}
        </section>

        {/* Add-ons */}
        <section className="grid gap-3">
          <label className="flex items-center gap-3">
            <input
              type="checkbox"
              checked={state.addons.secondShooter}
              onChange={(e) => setAddon("secondShooter", e.target.checked)}
            />
            <span>Second Shooter (£{PRICES.addons.secondShooter})</span>
          </label>
          <label className="flex items-center gap-3">
            <input
              type="checkbox"
              checked={state.addons.expressTurnaround}
              onChange={(e) => setAddon("expressTurnaround", e.target.checked)}
            />
            <span>
              Express Turnaround – 14 days (£{PRICES.addons.expressTurnaround})
            </span>
          </label>
          <label
            className={`flex items-center gap-3 ${
              disabledIndividualSpeech ? "opacity-40" : ""
            }`}
          >
            <input
              type="checkbox"
              disabled={disabledIndividualSpeech}
              checked={!disabledIndividualSpeech && state.addons.individualSpeech}
              onChange={(e) => setAddon("individualSpeech", e.target.checked)}
            />
            <span>
              Individual Speech (if Let’s Get Social selected) (£
              {PRICES.addons.individualSpeech})
            </span>
          </label>
          <label className="flex items-center gap-3">
            <span className="w-60">
              Additional hours (£{PRICES.addons.additionalHour}/hr, up to 4)
            </span>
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
              className="border rounded-xl p-2 w-24"
            />
          </label>
          <label className="flex items-center gap-3">
            <input
              type="checkbox"
              checked={state.addons.photography}
              onChange={(e) => setAddon("photography", e.target.checked)}
            />
            <span>Photography (£{PRICES.addons.photography})</span>
          </label>
        </section>

        {/* Summary */}
        <section className="bg-gray-50 rounded-2xl p-4 grid gap-2">
          <div className="flex justify-between">
            <span>Base package</span>
            <span>£{basePrice.toFixed(2)}</span>
          </div>
          <div className="flex justify-between">
            <span>Add-ons</span>
            <span>£{addOnsPrice.toFixed(2)}</span>
          </div>
          <hr />
          <div className="flex justify-between font-semibold text-lg">
            <span>Total</span>
            <span>£{grandTotal.toFixed(2)}</span>
          </div>
          <div className="flex justify-between">
            <span>Deposit (20%)</span>
            <span>£{deposit.toFixed(2)}</span>
          </div>
        </section>

        {/* Terms */}
        <section className="flex items-start gap-3">
          <input
            type="checkbox"
            checked={state.acceptedTerms}
            onChange={(e) => setField("acceptedTerms", e.target.checked)}
          />
          <label>
            I agree to the{" "}
            <a href={TERMS_URL} target="_blank" className="underline">
              Terms & Conditions
            </a>
            .
          </label>
        </section>

        {error && <div className="text-red-600">{error}</div>}

        <button
          type="submit"
          disabled={!canSubmit}
          className="px-6 py-3 rounded-2xl bg-black text-white disabled:opacity-40"
        >
          {submitting ? "Processing…" : `Pay £${deposit.toFixed(2)} deposit`}
        </button>
      </form>
    </div>
  );
}

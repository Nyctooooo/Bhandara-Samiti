"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { istDay, listingSchema, type PrivateListing } from "@/lib/domain";
import { translator, type Locale } from "@/lib/messages";
import { DestinationPicker } from "./destination-map";
import { saveTarget, saved, type DraftSaveSession } from "@/lib/listing-save";
import { Fields, post, focusFormError, type FieldSpec } from "./forms";
const baseFields: FieldSpec[] = [
  {
    name: "title",
    label: "Bhandara name",
    maxLength: 120,
    wide: true,
  },
  {
    name: "description",
    label: "About this meal",
    type: "textarea",
    maxLength: 4000,
    wide: true,
  },
  { name: "organizer", label: "Public organizer name", maxLength: 160 },
  { name: "venue", label: "Venue", maxLength: 160 },
  {
    name: "address",
    label: "Address and landmark",
    maxLength: 300,
    wide: true,
  },
  { name: "city", label: "City", maxLength: 100, value: "New Delhi" },
  { name: "state", label: "State", maxLength: 100, value: "Delhi" },
  {
    name: "postal_code",
    label: "Postal code (optional)",
    minLength: 6,
    maxLength: 6,
    required: false,
  },
  {
    name: "category",
    label: "Meal category",
    value: "bhandara",
    options: [
      ["bhandara", "Bhandara"],
      ["langar", "Langar"],
      ["community-meal", "Community meal"],
    ],
  },
  { name: "food", label: "Food being served", maxLength: 500, wide: true },
  {
    name: "access_info",
    label: "Access and visitor information",
    type: "textarea",
    maxLength: 1000,
    value: "Free. Everyone is welcome.",
    wide: true,
  },
];
const OTHER = "__other";
const dateValue = (v: string) =>
  `${istDay(new Date(v))}T${new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(v))}`;
export function ListingEditor({
  item,
  regular = false,
  areas = [],
  locale = "en",
}: {
  item?: PrivateListing;
  regular?: boolean;
  areas?: string[];
  locale?: Locale;
}) {
  const t = translator(locale);
  const [recurring, setRecurring] = useState(item?.recurring ?? regular),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [errors, setErrors] = useState<Record<string, string>>({});
  const router = useRouter();
  const [step, setStep] = useState(0);
  const formRef = useRef<HTMLFormElement>(null);
  const saveSession = useRef<DraftSaveSession>({});
  const knownArea = Boolean(item?.locality && areas.includes(item.locality));
  const [locality, setLocality] = useState(
    item?.locality ? (knownArea ? item.locality : OTHER) : "",
  );
  const [otherLocality, setOtherLocality] = useState(
    item?.locality && !knownArea ? item.locality : "",
  );
  // Two steps only: everything about the meal and where it is, then when it runs.
  const typeNames = ["title", "description", "organizer", "category", "food", "access_info"];
  const locationNames = ["venue", "address", "locality", "locality_other", "city", "state", "postal_code"];
  const stepOf = (field: string) =>
    typeNames.includes(field) || locationNames.includes(field) || field === "latitude" || field === "longitude"
      ? 0
      : 1;
  function nextStep() {
    const panel = formRef.current?.querySelector(`[data-step="${step}"]`);
    const invalid = panel && Array.from(panel.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>("input,textarea,select")).find((field) => !field.checkValidity());
    if (invalid) { invalid.reportValidity(); return; }
    if (step === 0 && !new FormData(formRef.current!).get("latitude")) {
      setError(t("Place the pin so the address can be checked: search the address, use your location, or tap the map."));
      return;
    }
    setError(""); setStep(step + 1);
  }
  const scheduleFields: FieldSpec[] = recurring
    ? [
        { name: "serving_start_time", label: "Serving starts (IST)", type: "time" },
        { name: "serving_end_time", label: "Serving ends (IST)", type: "time" },
        { name: "recurrence_starts_on", label: "Starts from date", type: "date", required: false },
        { name: "recurrence_ends_on", label: "Ends on date", type: "date", required: false },
      ]
    : [
        { name: "starts_at", label: "Event starts (IST)", type: "datetime-local" },
        { name: "ends_at", label: "Event ends (IST)", type: "datetime-local" },
      ];
  const fields = [...baseFields, ...scheduleFields].map((f) => ({
    ...f,
    label: t(f.label),
    options: f.options?.map(([value, label]) => [value, t(label)] as [string, string]),
    value: item
      ? f.name === "starts_at" || f.name === "ends_at"
        ? item[f.name] ? dateValue(item[f.name]!) : ""
        : String(item[f.name as keyof PrivateListing] ?? "")
      : f.value,
  }));
  return (
    <form
      ref={formRef}
      className="stack listing-editor"
      noValidate
      onSubmit={async (e) => {
        e.preventDefault();
        if (step < 1) { nextStep(); return; }
        setBusy(true);
        setError("");
        setErrors({});
        const data = new FormData(e.currentTarget);
        const payload: Record<string, unknown> = {
          ...Object.fromEntries(data),
          campus: "other",
          locality: (data.get("locality") === OTHER
            ? String(data.get("locality_other") ?? "")
            : String(data.get("locality") ?? "")
          ).trim(),
          latitude: data.get("latitude") ? Number(data.get("latitude")) : NaN,
          longitude: data.get("longitude") ? Number(data.get("longitude")) : NaN,
          recurring,
          weekdays: data.getAll("weekdays").map(Number),
          starts_at: recurring ? null : `${data.get("starts_at")}:00+05:30`,
          ends_at: recurring ? null : `${data.get("ends_at")}:00+05:30`,
          serving_start_time: recurring ? String(data.get("serving_start_time") ?? "") : null,
          serving_end_time: recurring ? String(data.get("serving_end_time") ?? "") : null,
          recurrence_starts_on: recurring ? String(data.get("recurrence_starts_on") || "") || null : null,
          recurrence_ends_on: recurring ? String(data.get("recurrence_ends_on") || "") || null : null,
        };
        // Helpers for the two-step form, not part of the listing record.
        delete payload.locality_other;
        const parsed = listingSchema.safeParse(payload);
        if (!parsed.success) {
          setErrors(
            Object.fromEntries(
              parsed.error.issues.map((i) => [i.path.join("."), i.message]),
            ),
          );
          setStep(stepOf(String(parsed.error.issues[0].path[0])));
          focusFormError(e.currentTarget, Object.fromEntries(parsed.error.issues.map((issue) => [issue.path.join("."),issue.message])));
          setError(t("Please check the highlighted fields."));
          setBusy(false);
          return;
        }
        try {
          const r = await post("/api/command", {
            action: "save",
            payload: parsed.data,
            ...saveTarget(saveSession.current, item),
          });
          if (!r.id) throw new Error(t("The save response was incomplete. Please retry."));
          if (!item) saved(saveSession.current, r.id);
          router.push(`/contributor/listings/${r.id}?step=evidence#evidence`);
          router.refresh();
        } catch (err) {
          setError(err instanceof Error ? err.message : t("Please try again."));
        } finally {
          setBusy(false);
        }
      }}
    >
      <p className="mono" aria-label="Submission steps">{t("Details → Schedule → Evidence → Review")}</p>
      <p>{t("Step {step} of 2. Only staff can approve publication, so you can save a draft at any point and finish later.", { step: step + 1 })}</p>
      <fieldset data-step="0" hidden={step !== 0} className="stack">
        <legend>{t("Details — what is it, and where?")}</legend>
        <Fields fields={fields.filter((f) => f.name !== "locality" && typeNames.includes(f.name))} errors={errors} />
        <div className="field">
          <label htmlFor="locality">{t("Locality / area")}</label>
          <select
            id="locality"
            name="locality"
            required
            value={locality}
            onChange={(event) => setLocality(event.target.value)}
          >
            <option value="">{t("Choose the area")}</option>
            {areas.map((name) => (
              <option key={name} value={name}>{name}</option>
            ))}
            <option value={OTHER}>{t("Other area (type it)")}</option>
          </select>
          {errors.locality && <p className="field-error">{errors.locality}</p>}
        </div>
        {locality === OTHER && (
          <div className="field">
            <label htmlFor="locality_other">{t("Area name")}</label>
            <input
              id="locality_other"
              name="locality_other"
              required
              maxLength={100}
              value={otherLocality}
              onChange={(event) => setOtherLocality(event.target.value)}
            />
            <p className="muted text-sm">
              {t("Use the name people in Delhi would say — it becomes the area filter and the map label.")}
            </p>
          </div>
        )}
        <Fields fields={fields.filter((f) => locationNames.includes(f.name) && f.name !== "locality" && f.name !== "locality_other")} errors={errors} />
        <DestinationPicker
          locale={locale}
          initial={item ? { latitude: item.latitude, longitude: item.longitude } : undefined}
        />
        <label className="checkbox-row">
          <input
            type="checkbox"
            checked={recurring}
            onChange={(e) => setRecurring(e.target.checked)}
          />
          {t("This is a regular service (for example, a daily langar).")}
        </label>
      </fieldset>
      <fieldset data-step="1" hidden={step !== 1} className="stack">
        <legend>{t("Schedule — serving times in IST")}</legend>
        <Fields fields={fields.filter((f) => scheduleFields.some((schedule) => schedule.name === f.name))} errors={errors} />
      {recurring && (
        <fieldset className="stack-sm">
          <legend>{t("Serving days (IST)")}</legend>
          <div className="day-picker">
            {[["Sun","रवि"],["Mon","सोम"],["Tue","मंगल"],["Wed","बुध"],["Thu","गुरु"],["Fri","शुक्र"],["Sat","शनि"]].map(([day, hindi], i) => (
              <label key={day}>
                <input
                  type="checkbox"
                  name="weekdays"
                  value={i}
                  defaultChecked={item?.weekdays.includes(i)}
                />
                {locale === "hi" ? hindi : day}
              </label>
            ))}
          </div>
          <p className="muted text-sm">
            {t("These serving times repeat on selected days. Start and end dates are optional; overnight sessions are supported.")}
          </p>
          {errors.weekdays && <p className="field-error">{errors.weekdays}</p>}
        </fieldset>
      )}
      </fieldset>
      <p className={error ? "notice error" : ""} role="alert">
        {error}
      </p>
      <div className="row">
        {step > 0 && <button type="button" className="btn outline" disabled={busy} onClick={() => setStep(step - 1)}>{t("← Back")}</button>}
        {step < 1 ? <button type="button" className="btn" onClick={nextStep}>{t("Continue →")}</button> : <button className="btn" disabled={busy}>{busy ? t("Saving your draft…") : t("Save draft & continue →")}</button>}
      </div>
    </form>
  );
}

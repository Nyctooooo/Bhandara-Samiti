"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  campuses,
  istDay,
  listingSchema,
  type PrivateListing,
} from "@/lib/domain";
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
  { name: "locality", label: "Locality", maxLength: 100 },
  { name: "city", label: "City", maxLength: 100, value: "New Delhi" },
  { name: "state", label: "State", maxLength: 100, value: "Delhi" },
  { name: "postal_code", label: "Postal code", minLength: 6, maxLength: 6 },
  {
    name: "campus",
    label: "Nearest campus / area",
    options: Object.entries(campuses),
  },
  {
    name: "category",
    label: "Meal category",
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
const dateValue = (v: string) =>
  `${istDay(new Date(v))}T${new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(v))}`;
export function ListingEditor({
  item,
  regular = false,
}: {
  item?: PrivateListing;
  regular?: boolean;
}) {
  const [recurring, setRecurring] = useState(item?.recurring ?? regular),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [errors, setErrors] = useState<Record<string, string>>({});
  const router = useRouter();
  const [step, setStep] = useState(0);
  const formRef = useRef<HTMLFormElement>(null);
  const saveSession = useRef<DraftSaveSession>({});
  const typeNames = ["title", "description", "organizer", "category", "food", "access_info"];
  const locationNames = ["venue", "address", "locality", "city", "state", "postal_code", "campus"];
  function nextStep() {
    const panel = formRef.current?.querySelector(`[data-step="${step}"]`);
    const invalid = panel && Array.from(panel.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>("input,textarea,select")).find((field) => !field.checkValidity());
    if (invalid) { invalid.reportValidity(); return; }
    if (step === 1 && !new FormData(formRef.current!).get("latitude")) { setError("Choose the serving point using your location or the map."); return; }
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
        if (step < 2) { nextStep(); return; }
        setBusy(true);
        setError("");
        setErrors({});
        const data = new FormData(e.currentTarget);
        const payload = {
          ...Object.fromEntries(data),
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
        const parsed = listingSchema.safeParse(payload);
        if (!parsed.success) {
          setErrors(
            Object.fromEntries(
              parsed.error.issues.map((i) => [i.path.join("."), i.message]),
            ),
          );
          const first = String(parsed.error.issues[0].path[0]);
          setStep(typeNames.includes(first) ? 0 : [...locationNames,"latitude","longitude"].includes(first) ? 1 : 2);
          focusFormError(e.currentTarget, Object.fromEntries(parsed.error.issues.map((issue) => [issue.path.join("."),issue.message])));
          setError("Please check the highlighted fields.");
          setBusy(false);
          return;
        }
        try {
          const r = await post("/api/command", {
            action: "save",
            payload: parsed.data,
            ...saveTarget(saveSession.current, item),
          });
          if (!r.id) throw new Error("The save response was incomplete. Please retry.");
          if (!item) saved(saveSession.current, r.id);
          router.push(`/contributor/listings/${r.id}?step=evidence#evidence`);
          router.refresh();
        } catch (err) {
          setError(err instanceof Error ? err.message : "Please try again.");
        } finally {
          setBusy(false);
        }
      }}
    >
      <p className="mono" aria-label="Submission steps">Type → Location → Schedule → Evidence → Review</p>
      <p>Step {step + 1} of 5. Save your details, add private evidence, then review. Only staff can approve publication.</p>
      <fieldset data-step="0" hidden={step !== 0} className="stack">
        <legend>Type — tell us about the meal</legend>
        <Fields fields={fields.filter((f) => typeNames.includes(f.name))} errors={errors} />
      <label className="checkbox-row">
        <input
          type="checkbox"
          checked={recurring}
          onChange={(e) => setRecurring(e.target.checked)}
        />
        This is a regular service (for example, a daily langar).
      </label>
      </fieldset>
      <fieldset data-step="1" hidden={step !== 1} className="stack">
        <legend>Location — where should visitors go?</legend>
        <DestinationPicker initial={item ? { latitude: item.latitude, longitude: item.longitude } : undefined} />
        <Fields fields={fields.filter((f) => locationNames.includes(f.name))} errors={errors} />
      </fieldset>
      <fieldset data-step="2" hidden={step !== 2} className="stack">
        <legend>Schedule — serving times in IST</legend>
        <Fields fields={fields.filter((f) => scheduleFields.some((schedule) => schedule.name === f.name))} errors={errors} />
      {recurring && (
        <fieldset className="stack-sm">
          <legend>Serving days (IST)</legend>
          <div className="day-picker">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day, i) => (
              <label key={day}>
                <input
                  type="checkbox"
                  name="weekdays"
                  value={i}
                  defaultChecked={item?.weekdays.includes(i)}
                />
                {day}
              </label>
            ))}
          </div>
          <p className="muted text-sm">
            These serving times repeat on selected days. Start and end dates
            are optional; overnight sessions are supported.
          </p>
          {errors.weekdays && <p className="field-error">{errors.weekdays}</p>}
        </fieldset>
      )}
      </fieldset>
      <p className={error ? "notice error" : ""} role="alert">
        {error}
      </p>
      <div className="row">
        {step > 0 && <button type="button" className="btn outline" disabled={busy} onClick={() => setStep(step - 1)}>← Back</button>}
        {step < 2 ? <button type="button" className="btn" onClick={nextStep}>Continue →</button> : <button className="btn" disabled={busy}>{busy ? "Saving your draft…" : "Save draft & continue →"}</button>}
      </div>
    </form>
  );
}

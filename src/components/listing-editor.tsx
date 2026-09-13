"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  campuses,
  istDay,
  listingSchema,
  type PrivateListing,
} from "@/lib/domain";
import { Fields, post, type FieldSpec } from "./forms";
const baseFields: FieldSpec[] = [
  {
    name: "title",
    label: "Bhandara name",
    minLength: 5,
    maxLength: 120,
    wide: true,
  },
  {
    name: "description",
    label: "About this meal",
    type: "textarea",
    minLength: 20,
    maxLength: 4000,
    wide: true,
  },
  { name: "organizer", label: "Public organizer name", maxLength: 160 },
  { name: "venue", label: "Venue", maxLength: 160 },
  {
    name: "address",
    label: "Address and landmark",
    minLength: 5,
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
  {
    name: "latitude",
    label: "Latitude",
    help: "Exact serving point, between −90 and 90.",
  },
  { name: "longitude", label: "Longitude", help: "Between −180 and 180." },
  { name: "starts_at", label: "Starts (IST)", type: "datetime-local" },
  { name: "ends_at", label: "Ends (IST)", type: "datetime-local" },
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
  const fields = baseFields.map((f) => ({
    ...f,
    value: item
      ? f.name === "starts_at" || f.name === "ends_at"
        ? dateValue(item[f.name])
        : String(item[f.name as keyof PrivateListing] ?? "")
      : f.value,
  }));
  return (
    <form
      className="stack"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError("");
        setErrors({});
        const data = new FormData(e.currentTarget);
        const payload = {
          ...Object.fromEntries(data),
          latitude: Number(data.get("latitude")),
          longitude: Number(data.get("longitude")),
          recurring,
          weekdays: data.getAll("weekdays").map(Number),
          starts_at: String(data.get("starts_at")) + ":00+05:30",
          ends_at: String(data.get("ends_at")) + ":00+05:30",
        };
        const parsed = listingSchema.safeParse(payload);
        if (!parsed.success) {
          setErrors(
            Object.fromEntries(
              parsed.error.issues.map((i) => [i.path.join("."), i.message]),
            ),
          );
          setError("Please check the highlighted fields.");
          setBusy(false);
          return;
        }
        try {
          const r = await post("/api/command", {
            action: "save",
            payload: parsed.data,
            ...(item ? { id: item.id, version: item.version } : {}),
          });
          router.push(`/contributor/listings/${r.id}`);
          router.refresh();
        } catch (err) {
          setError(err instanceof Error ? err.message : "Please try again.");
        } finally {
          setBusy(false);
        }
      }}
    >
      <p className="notice info">
        Save your draft first, then add photos and submit for review. Only
        approved listings appear publicly.
      </p>
      <Fields fields={fields} errors={errors} />
      <label className="checkbox-row">
        <input
          type="checkbox"
          checked={recurring}
          onChange={(e) => setRecurring(e.target.checked)}
        />
        This is a regular service (for example, a daily langar).
      </label>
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
            Start/end define one representative session. Its time repeats on
            selected days; overnight sessions are supported.
          </p>
          {errors.weekdays && <p className="field-error">{errors.weekdays}</p>}
        </fieldset>
      )}
      <p className={error ? "notice error" : ""} role="alert">
        {error}
      </p>
      <button className="btn" disabled={busy}>
        {busy ? "Saving your draft…" : "Save draft →"}
      </button>
    </form>
  );
}

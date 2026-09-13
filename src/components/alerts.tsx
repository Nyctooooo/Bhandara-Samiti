"use client";
import { useState } from "react";
import { ApiForm, CommandButton, post } from "./forms";
import { campuses } from "@/lib/domain";
export function AlertControls({
  campus = "nsut-main",
  enabled = false,
}: {
  campus?: string;
  enabled?: boolean;
}) {
  const [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  return (
    <div className="stack">
      <ApiForm
        action="alerts"
        extra={{ enabled: true }}
        fields={[
          {
            name: "campus",
            label: "Follow an area",
            value: campus,
            options: Object.entries(campuses),
          },
        ]}
        label={enabled ? "Update followed area →" : "Join the area alerts →"}
        success="You’re following this area. New alerts will appear below."
      />
      {enabled && (
        <>
          <CommandButton body={{ action: "alerts", campus, enabled: false }}>
            Pause all area alerts
          </CommandButton>
          <button
            className="btn lime"
            disabled={busy || !publicKey}
            onClick={async () => {
              setBusy(true);
              try {
                if (
                  !("serviceWorker" in navigator) ||
                  !("PushManager" in window)
                )
                  throw new Error(
                    "This browser does not support device alerts. Use your in-app inbox below.",
                  );
                const permission = await Notification.requestPermission();
                if (permission !== "granted")
                  throw new Error(
                    "Notifications weren’t enabled. Change your browser settings to allow them, or use the inbox below.",
                  );
                await navigator.serviceWorker.register("/sw.js");
                const reg = await navigator.serviceWorker.ready;
                const key = Uint8Array.from(
                  atob(publicKey!.replace(/-/g, "+").replace(/_/g, "/")),
                  (c) => c.charCodeAt(0),
                );
                const sub =
                  (await reg.pushManager.getSubscription()) ||
                  (await reg.pushManager.subscribe({
                    userVisibleOnly: true,
                    applicationServerKey: key,
                  }));
                await post("/api/push", {
                  action: "subscribe",
                  subscription: sub.toJSON(),
                });
                setMessage("Device notifications are enabled.");
              } catch (e) {
                setMessage(
                  e instanceof Error
                    ? e.message
                    : "Could not enable notifications.",
                );
              } finally {
                setBusy(false);
              }
            }}
          >
            {busy
              ? "Connecting…"
              : publicKey
                ? "Enable device notifications"
                : "Device notifications coming soon"}
          </button>
          <button
            className="btn outline"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                const reg = await navigator.serviceWorker?.getRegistration();
                const sub = await reg?.pushManager.getSubscription();
                if (sub) {
                  await post("/api/push", {
                    action: "unsubscribe",
                    endpoint: sub.endpoint,
                  });
                  await sub.unsubscribe();
                }
                setMessage("Notifications removed from this device.");
              } catch (e) {
                setMessage(
                  e instanceof Error
                    ? e.message
                    : "Could not remove notifications.",
                );
              } finally {
                setBusy(false);
              }
            }}
          >
            Remove this device
          </button>
        </>
      )}
      <p role="status">{message}</p>
    </div>
  );
}

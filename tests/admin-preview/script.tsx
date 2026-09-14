import { useEffect } from "react";
export default function Script({ onReady }: { onReady?: () => void }) {
  useEffect(() => {
    // Synthetic verification for the isolated UI fixture. Never imported by the app.
    window.turnstile = {
      render: (_node, options) => {
        queueMicrotask(() =>
          (options.callback as (token: string) => void)("fixture-only"),
        );
        return "fixture";
      },
      remove: () => {},
    };
    onReady?.();
  }, [onReady]);
  return null;
}

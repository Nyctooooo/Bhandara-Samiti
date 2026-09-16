import { useSyncExternalStore } from "react";
const subscribe = (callback: () => void) => {
  window.addEventListener("popstate", callback);
  return () => window.removeEventListener("popstate", callback);
};
export function usePathname() {
  return useSyncExternalStore(
    subscribe,
    () => location.pathname,
    () => "/samiti-hq",
  );
}
function push(path: string) {
  history.pushState(null, "", path);
  window.dispatchEvent(new PopStateEvent("popstate"));
}
export function useRouter() {
  return { push, replace: push, refresh: () => {} };
}

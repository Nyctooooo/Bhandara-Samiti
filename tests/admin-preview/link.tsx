import type { ComponentProps } from "react";
import { useRouter } from "./navigation";
export default function Link({ href, onClick, ...props }: ComponentProps<"a">) {
  const router = useRouter();
  return (
    <a
      {...props}
      href={href}
      onClick={(e) => {
        onClick?.(e);
        if (!e.defaultPrevented && href?.startsWith("/")) {
          e.preventDefault();
          router.push(href);
        }
      }}
    />
  );
}

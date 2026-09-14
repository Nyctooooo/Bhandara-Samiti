/* Test fixture only; production uses Next/Image. */
import type { ComponentProps } from "react";
export default function Image({
  preload: _preload,
  ...props
}: ComponentProps<"img"> & { preload?: boolean }) {
  void _preload;
  // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
  return <img {...props} />;
}

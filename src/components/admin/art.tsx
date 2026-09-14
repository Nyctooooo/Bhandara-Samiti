import Image from "next/image";
import { adminConfig } from "@/lib/admin-config";
export type ArtKind = keyof typeof adminConfig.art;
export function AdminArt({
  kind,
  hero = false,
}: {
  kind: ArtKind;
  hero?: boolean;
}) {
  const src = adminConfig.art[kind];
  return (
    <div
      className={`admin-art art-${kind}`}
      data-medium={src?.endsWith(".webp") ? "render" : "vector"}
      aria-hidden="true"
    >
      {src ? (
        <Image
          src={src}
          alt=""
          width={720}
          height={900}
          sizes={
            hero
              ? "(max-width: 640px) 80vw, 38vw"
              : "(max-width: 640px) 40vw, 220px"
          }
          preload={hero}
          className="admin-character"
        />
      ) : (
        <div className="admin-sculpture">
          <div className="sculpture-orbit orbit-one" />
          <div className="sculpture-orbit orbit-two" />
          <div className="sculpture-core">
            <span />
            <span />
            <span />
          </div>
          <div className="sculpture-spark spark-one">✦</div>
          <div className="sculpture-spark spark-two">✦</div>
          <span className="sculpture-grid" />
        </div>
      )}
    </div>
  );
}

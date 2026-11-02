import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getListing, getPublicImages } from "@/lib/server/data";
import { ListingDetails, publicListingDescription } from "@/components/listing-details";
import {
  publicListingProse,
  publicListingSourceNote,
} from "@/lib/public-description";
import { PageTitle, Unavailable } from "@/components/shell";
import { AddressLookup } from "@/components/address-lookup";
import { ShareButton } from "@/components/tools";
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { item } = await getListing(slug);
  // Keep the public projection (schedule plus prose, no audit labels) in the
  // metadata so search results still describe when the meal is served.
  const description = item
    ? publicListingDescription(item.description).slice(0, 160)
    : "";
  return item
    ? {
        title: item.title,
        description,
        alternates: { canonical: `/bhandaras/${slug}` },
        openGraph: {
          title: item.title,
          description,
          url: `/bhandaras/${slug}`,
        },
      }
    : { title: "Listing unavailable", robots: { index: false } };
}
export default async function Detail({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { item, unavailable } = await getListing(slug);
  if (unavailable)
    return (
      <div className="section">
        <Unavailable />
      </div>
    );
  if (!item) notFound();
  const hoursKnown = item.recurring
    ? Boolean(item.serving_start_time && item.serving_end_time && item.weekdays.length)
    : Boolean(item.starts_at && item.ends_at);
  const images = await getPublicImages(item.id);
  return (
    <div className="section stack">
      <Link className="text-link" href="/bhandaras">
        ← Back to meal listings
      </Link>
      <PageTitle
        eyebrow="A PLACE AT THE TABLE"
        title={hoursKnown ? "PLAN YOUR VISIT." : "CHECK THE DETAILS."}
      />
      <div className="workspace-grid">
        <div className="form-panel">
          <ListingDetails
            item={item}
            description={publicListingProse(item.description)}
            sourceNote={publicListingSourceNote(item.description)}
          />
        </div>
        <aside className="aside-card">
          <Image src="/art/campus-pin.png" width={240} height={240} alt="" />
          <AddressLookup item={item} />
          <ShareButton title={item.title} />
          <Link className="text-link" href={`/report?listing=${item.id}`}>
            Report incorrect information
          </Link>
        </aside>
      </div>
      {images.length ? (
        <div className="media-grid">
          {images.map((img) => (
            <Image
              key={img.id}
              src={`/api/media/${img.id}`}
              width={800}
              height={600}
              alt={img.alt}
              unoptimized
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}

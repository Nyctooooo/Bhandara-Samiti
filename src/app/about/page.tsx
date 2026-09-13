import Image from "next/image";
import Link from "next/link";
import { PageTitle } from "@/components/shell";
export const metadata = { title: "About the Samiti" };
export default function About() {
  return (
    <div className="section stack">
      <PageTitle
        eyebrow="DELHI / EVERYONE IS WELCOME"
        title="ONE TABLE. MANY PLATES."
      >
        <p>
          Bhandara Samiti helps students and neighbours find free community
          meals around them.
        </p>
      </PageTitle>
      <div className="two">
        <div className="prose">
          <h2>COME AS YOU ARE.</h2>
          <p>
            Find one-off bhandaras and recurring langar, check when food is
            served, and open directions to the serving point. No account is
            needed to browse or eat.
          </p>
          <h2>KEEP IT CURRENT.</h2>
          <p>
            Verified contributors prepare listings, and the Samiti reviews them
            before publication. “Serving now” is reserved for a recent
            confirmation during the listed session. A timetable alone doesn’t
            mean food is being served.
          </p>
          <h2>DO A LITTLE GOOD.</h2>
          <p>
            Report a changed location, follow your area, or apply to contribute.
            Every accurate update helps someone find their next meal.
          </p>
          <Link className="btn" href="/join">
            Join the Samiti →
          </Link>
        </div>
        <div className="poster violet">
          <Image
            src="/art/hero-cutout.png"
            width={500}
            height={500}
            alt="A thali of rice, roti and curry"
            className="float-art"
          />
          <h2>
            FREE FOOD.
            <br />
            GOOD PEOPLE.
          </h2>
        </div>
      </div>
    </div>
  );
}

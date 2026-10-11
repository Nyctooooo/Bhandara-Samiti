import Image from "next/image";
import Link from "next/link";
import { PageTitle } from "@/components/shell";
export const metadata = { title: "About the Samiti" };
export default function About() {
  return (
    <div className="section stack about-page">
      <PageTitle
        eyebrow="DELHI / EVERYONE IS WELCOME"
        title="ONE TABLE. MANY PLATES."
      >
        <p>
          Bhandara Samiti helps students and neighbours find free and low-cost
          community meals around them.
        </p>
      </PageTitle>
      <div className="two about-editorial">
        <div className="prose">
          <span className="eyebrow">01 / THE OPEN TABLE</span>
          <h2>COME AS YOU ARE.</h2>
          <p>
            Find one-off bhandaras and recurring langar, check when food is
            served, and open directions to the serving point. No account is
            needed to browse or eat.
          </p>
          <span className="eyebrow">02 / GOOD INFORMATION</span>
          <h2>KEEP IT CURRENT.</h2>
          <p>
            Verified contributors prepare listings, and the Samiti reviews them
            before publication. “Scheduled now” follows the listed IST serving
            window; “Confirmed now” also has a recent on-site confirmation.
            A timetable alone doesn’t verify live serving.
          </p>
          <span className="eyebrow">03 / PASS IT ON</span>
          <h2>DO A LITTLE GOOD.</h2>
          <p>
            Report a changed location, follow your area, or apply to contribute.
            Every accurate update helps someone find their next meal.
          </p>
          <Link className="btn" href="/join">
            Join the Samiti →
          </Link>
        </div>
        <div className="poster violet about-note">
          <span className="mono">ONE TABLE / MANY PLATES</span>
          <h2>
            NO ACCOUNT
            <br />
            NEEDED TO EAT.
          </h2>
          <p>
            Students. Neighbours. Everyone.
            <br />
            Come as you are.
          </p>
          <Image
            src="/art/hero-cutout.png"
            width={500}
            height={500}
            alt="A thali of rice, roti and curry"
            className="about-art"
          />
          <span className="mono">DELHI / EVERYONE IS WELCOME</span>
        </div>
      </div>
    </div>
  );
}

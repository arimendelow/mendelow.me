// The family bar and footer: the same links, in the same order, on every Ouro family site (src/family.json is a
// byte-for-byte copy of ourostack/.github brand/family.json). Plain links, whole in the server HTML.
import { FamilyBar } from "@/components/ouro/family-bar/family-bar";
import { FamilyFooter } from "@/components/ouro/family-bar/family-footer";
import { Link } from "@/components/ouro/link/link";
import family from "@/family.json";
import { gutters } from "@/site";

const current = "ari";

export function SiteFamilyBar() {
  // Shown at every width: on a phone one row that scrolls sideways, then the sticky navbar. With no script it is the
  // whole strip; the page hydrates it (client:load) so FamilyBar can fade whichever edge has links cut off, the cue that
  // the row scrolls.
  return (
    <div className="family-bar-wrap">
      <FamilyBar links={family.links} current={current} label="Sites" className={gutters} />
    </div>
  );
}

export function SiteFooter() {
  return (
    <>
      <div className={`footer-band ${gutters}`}>
        <p className="footer-line">
          <span>You bring judgment.</span> <span>Your agents bring the rest.</span>
        </p>
      </div>
      <FamilyFooter links={family.links} current={current} label="All sites" className={gutters}>
        <span className="basis-full sm:basis-auto sm:me-4">&copy; 2026 Ari Mendelow</span>
        <Link href="https://github.com/arimendelow" tone="secondary">
          My GitHub
        </Link>
        <Link href="https://www.linkedin.com/in/arimendelow" tone="secondary">
          LinkedIn
        </Link>
      </FamilyFooter>
    </>
  );
}

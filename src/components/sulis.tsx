// The Sulis page (/sulis/): the startup's old website, kept here. Static HTML, like the home page's sections.
import { Item } from "@/components/ouro/item/item";
import { ItemGroup } from "@/components/ouro/item/item-group";
import { Link } from "@/components/ouro/link/link";
import { PageSection, PageShell } from "@/components/ouro/page-shell/page-shell";
import { SulisFigure } from "@/components/sections";

export function SulisHero() {
  return (
    <section className="hero" aria-labelledby="hero-heading">
      <PageShell className="earlier-item">
        <div className="earlier-copy hero-solo">
          <div className="hero-title">
            <p className="eyebrow">Sulis Water International</p>
            <h1 id="hero-heading">Cleaning water with sunlight</h1>
          </div>
          <p className="hero-sub">
            Sulis is the startup I cofounded at Rutgers to take on the global scarcity of clean water. Our device uses sunlight to break down organic contaminants and reduce the germs in a container of water. This was our website, and it lives here now.
          </p>
        </div>
        <figure className="card-figure earlier-figure">
          <div className="card-media media-natural">
            <img
              src="/assets/sulis-cover.webp"
              width="1200"
              height="630"
              fetchPriority="high"
              data-ouro-allow="dark-art"
              data-ouro-allow-why="The startup's own cover picture, with its logo and tagline in it, kept as it was. It's dark enough for both themes."
              alt="The Sulis logo, an orange sun over a blue wave, and the words Cleaning Water With Sunlight, over a photo of a boy drinking water poured from a metal bucket."
            />
          </div>
        </figure>
      </PageShell>
    </section>
  );
}

export function SulisTech() {
  return (
    <PageSection id="tech" aria-labelledby="tech-heading">
      <PageShell>
        <div className="earlier-item">
          <div className="earlier-copy">
            <h2 className="heading-section" id="tech-heading">
              Our tech
            </h2>
            <div className="prose">
              <p>
                The Sulis device is a clear container of water that sits in direct sunlight, with a reflector around it to send in more light. The sun's ultraviolet rays and heat disinfect the water. Inside, an insert coated with titanium dioxide reacts with oxygen in the water to break down organic contaminants and kill or inactivate germs.
              </p>
              <p>
                We set out to make a cost-effective and sustainable alternative to the water purification traditionally used in developing nations. Clean water isn't only for drinking. It's also for bathing, washing dishes, and washing clothes, so the design is modular and can scale up to clean more of it. Most importantly, we designed it with feedback from the people who'd use it, so it fits into their daily routines.
              </p>
            </div>
          </div>
          <SulisFigure />
        </div>
      </PageShell>
    </PageSection>
  );
}

const team = [
  { name: "Anurag Modak", role: "CEO and CFO", photo: "anurag-modak", href: "https://www.linkedin.com/in/anurag-modak-808030168/" },
  { name: "Yuki Osumi", role: "CTO", photo: "yuki-osumi", href: "https://www.linkedin.com/in/yuki-osumi-030221132/" },
  { name: "Sarah Pomeranz", role: "COO", photo: "sarah-pomeranz", href: "https://www.linkedin.com/in/sarah-pomeranz/" },
  { name: "Ari Mendelow", role: "Chief Design Officer", photo: "ari-mendelow", href: "https://www.linkedin.com/in/arimendelow" },
] as const;

export function SulisTeam() {
  return (
    <PageSection id="team" aria-labelledby="team-heading">
      <PageShell>
        <h2 className="heading-section" id="team-heading">
          Meet the team
        </h2>
        <ul className="sulis-team">
          {team.map((person) => (
            <li key={person.name}>
              <img
                src={`/assets/sulis-${person.photo}.webp`}
                width="600"
                height="600"
                loading="lazy"
                decoding="async"
                data-ouro-allow="dark-art"
                data-ouro-allow-why="A photo of a real person, which has no night version. It only counts as the opening picture on a very tall screen."
                alt={`Photo of ${person.name}`}
              />
              <h3>
                <Link href={person.href}>{person.name}</Link>
              </h3>
              <p>{person.role}</p>
            </li>
          ))}
        </ul>
      </PageShell>
    </PageSection>
  );
}

const news = [
  { title: "SULIS: Redefining Liquid Sunshine wins Hult Prize at Rutgers Competition", source: "Rutgers Business School", href: "https://www.business.rutgers.edu/news/sulis-redefining-liquid-sunshine-wins-hult-prize-rutgers-competition" },
  { title: "Rutgers, Princeton make Hult Prize regional competition", source: "ROI-NJ", href: "http://www.roi-nj.com/2018/03/16/education/rutgers-princeton-make-hult-prize-regional-competition-potential-to-win-1m-in-seed-cash/" },
  { title: "January BullPen pitch contest at Rutgers", source: "NJ Tech Weekly", href: "https://njtechweekly.com/new-jersey-startup-welnys-takes-january-bullpen-pitch-contest-at-rutgers/" },
  { title: "Rutgers becomes only school to have two winning Hult Prize teams", source: "The Tab, in an archived copy", href: "https://web.archive.org/web/20190719045448/https://thetab.com/us/rutgers/2018/04/06/rutgers-becomes-only-school-to-have-two-winning-hult-prize-teams-13683" },
  { title: "Rutgers Teams Advance in Hult Prize Competition After Regional Victories", source: "Rutgers Today", href: "https://www.rutgers.edu/news/rutgers-teams-advance-hult-prize-competition-after-regional-victories" },
  { title: "Two Rutgers groups win the Hult Prize regional competition", source: "The Daily Targum", href: "https://www.dailytargum.com/article/2018/03/2-student-groups-from-rutgers-win-hult-prize-regional-competition-with-new-technology-to-approach-water-scarcity" },
  { title: "Putting a business idea to the test", source: "Rutgers Business School, on our crowdfunding", href: "https://www.business.rutgers.edu/news/putting-business-idea-test" },
  { title: "Our device in the local news in Mehsana, India", source: "Divya Bhaskar, in Gujarati", href: "https://www.divyabhaskar.co.in/news/UGUJ-MEH-OMC-MAT-latest-mehsana-news-030543-2331359-NOR.html" },
  { title: "Scarlet Speakers: Redefining Liquid Sunshine", source: "Rutgers School of Arts and Sciences", href: "https://sas.rutgers.edu/news-a-events/events/2760-scarlet-speakers-redefining-liquid-sunshine" },
  { title: "Rutgers Clean Water Startup Takes Top Honors at TiE University New Jersey", source: "NJ Tech Weekly", href: "https://njtechweekly.com/at-tie-university-new-jersey-pitch-competition-rutgers-clean-water-startup-takes-top-honors/" },
] as const;

export function SulisNews() {
  return (
    <PageSection id="news" aria-labelledby="news-heading">
      <PageShell>
        <h2 className="heading-section" id="news-heading">
          Sulis in the news
        </h2>
        <ItemGroup className="sulis-news" columns={{ md: 2 }} aria-labelledby="news-heading">
          {news.map((story) => (
            <Item key={story.href} href={story.href} title={story.title} description={story.source} />
          ))}
        </ItemGroup>
      </PageShell>
    </PageSection>
  );
}

export function SulisContact() {
  return (
    <PageSection className="contact" id="contact" aria-labelledby="contact-heading">
      <PageShell>
        <h2 className="heading-section" id="contact-heading">
          Find Sulis
        </h2>
        <p className="contact-line">
          Our old address, suliswater.org, expired, and it now opens a site that has nothing to do with us. Our social pages may still list it, so please skip that link.
        </p>
        <div className="card-links">
          <Link href="https://www.facebook.com/suliswaterinternational">Facebook</Link>
          <Link href="https://www.instagram.com/suliswaterinternational/">Instagram</Link>
          <Link href="https://www.linkedin.com/company/suliswaterinternational">LinkedIn</Link>
        </div>
      </PageShell>
    </PageSection>
  );
}

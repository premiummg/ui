import { initials } from '../../lib/initials';

export interface TeamGridPerson {
  name: string;
  role: string;
  /** The portrait. Without it the card shows the person's initials on the brand texture. */
  photoUrl?: string;
}

export interface TeamGridGroup {
  title: string;
  people: TeamGridPerson[];
}

export interface TeamGridProps {
  groups: TeamGridGroup[];
  /** The level of each group's title, to fit the page's outline. Default 3 (under the section's h2). */
  headingLevel?: 2 | 3 | 4;
  className?: string;
}

export interface TeamMemberCardProps extends TeamGridPerson {
  className?: string;
}

// One person: a 4:5 portrait with the brand's red corner cut at 45 degrees, then a short red rule, the name and the
// role underneath. Without a photo the portrait is the brand's diagonal texture with the initials, light enough that
// a row of them reads as "photo to come" rather than as a wall of dark boxes. On hover the photo eases in and the red
// corner and rule grow; nothing moves for people who asked for less motion.
export function TeamMemberCard({ name, role, photoUrl, className = '' }: TeamMemberCardProps) {
  return (
    <div className={`group flex flex-col ${className}`}>
      <div className="relative aspect-4/5 overflow-hidden rounded-2xl bg-(--premium-light-grey) dark:bg-(--premium-steel-grey)">
        {photoUrl ? (
          <img
            src={photoUrl}
            alt=""
            loading="lazy"
            className="absolute inset-0 w-full h-full object-cover object-top motion-safe:transition-transform motion-safe:duration-700 group-hover:scale-105"
          />
        ) : (
          <>
            <span aria-hidden="true" className="pmg-texture absolute inset-0 text-black dark:text-white" />
            <span
              aria-hidden="true"
              className="absolute inset-0 grid place-items-center font-heading font-black text-6xl tracking-tight text-black/15 dark:text-white/25"
            >
              {initials(name)}
            </span>
          </>
        )}
        <span
          aria-hidden="true"
          className="absolute left-0 bottom-0 w-12 h-12 bg-(--premium-red) [clip-path:polygon(0_0,0_100%,100%_100%)] motion-safe:transition-[width,height] motion-safe:duration-300 group-hover:w-16 group-hover:h-16"
        />
      </div>
      <div className="flex flex-col gap-1.5 pt-4">
        <span
          aria-hidden="true"
          className="block h-0.5 w-8 rounded-full bg-(--premium-red) motion-safe:transition-[width] motion-safe:duration-300 group-hover:w-14"
        />
        <span className="font-heading font-extrabold text-[17px] leading-snug text-(--premium-black) dark:text-white">{name}</span>
        <span className="text-sm leading-snug text-gray-600 dark:text-gray-300">{role}</span>
      </div>
    </div>
  );
}

// A team page's people, by group: each group's title with the brand bracket and a rule across the width, then its
// people as TeamMemberCards, four across on a wide screen, three on a tablet, two on a phone. A group with nobody in
// it is left out.
export function TeamGrid({ groups, headingLevel = 3, className = '' }: TeamGridProps) {
  const Heading = `h${headingLevel}` as 'h2' | 'h3' | 'h4';
  const shown = groups.filter(g => g.people.length);
  if (!shown.length) return null;
  return (
    <div className={`flex flex-col gap-16 ${className}`}>
      {shown.map(group => (
        <section key={group.title} className="flex flex-col gap-7">
          <div className="flex items-center gap-5">
            <Heading className="pmg-bracket font-heading font-extrabold text-xl leading-snug text-(--premium-black) dark:text-white">
              {group.title}
            </Heading>
            <span aria-hidden="true" className="h-px flex-1 bg-gray-200 dark:bg-white/10" />
          </div>
          <ul className="grid gap-x-5 gap-y-9 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
            {group.people.map(person => (
              <li key={person.name}>
                <TeamMemberCard {...person} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

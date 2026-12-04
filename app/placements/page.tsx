import type { Metadata } from 'next';
import OmrSheet, { ROUND_ROWS } from '@/components/OmrSheet';
import PageHeader from '@/components/PageHeader';
import Shelf from '@/components/Shelf';
import { loadContent } from '@/lib/content';
import { plural, yearSpan } from '@/lib/rules';

function load() {
  const { catalog, placements } = loadContent();
  const all = (catalog.companies ?? [])
    .map((c) => {
      const mine = placements.filter((p) => p.company === c.slug);
      return {
        slug: c.slug,
        name: c.name,
        href: `/placements/${c.slug}`,
        summary: `${plural(mine.length, 'paper')}, ${yearSpan(mine)}`,
        extra: <OmrSheet name={c.name} rows={ROUND_ROWS} papers={mine} compact />,
        count: mine.length,
      };
    })
    .sort((x, y) => x.name.localeCompare(y.name));
  return { all, filled: all.filter((x) => x.count), blank: all.filter((x) => !x.count) };
}

export function generateMetadata(): Metadata {
  const { all, filled } = load();
  return {
    title: 'Placement papers',
    description: `Online assessments and interview questions from placement drives at NIT Patna: ${filled.length} of ${all.length} ${all.length === 1 ? 'company' : 'companies'} so far. Free, no sign-in.`,
  };
}

export default function PlacementsPage() {
  const { filled, blank } = load();
  return (
    <>
      <PageHeader
        trail={[['/placements', 'Placements']]}
        title="The test before the offer."
        meta="Online assessments, interview questions and practice sets from the drives your seniors sat. Free, no sign-in."
      />
      <Shelf
        filled={filled}
        blank={blank}
        noun="company"
        empty="No companies listed yet. They appear here as seniors hand their placement papers down."
        ask={{
          title: 'Just sat a drive? Hand the questions down.',
          text: "Write down what you remember from the test or the interview, while it's fresh. The next batch walks in knowing what's coming.",
          where: 'Placement papers',
        }}
      />
    </>
  );
}

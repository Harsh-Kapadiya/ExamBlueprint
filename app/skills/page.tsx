import type { Metadata } from 'next';
import PageHeader from '@/components/PageHeader';
import Shelf from '@/components/Shelf';
import { loadContent } from '@/lib/content';
import { plural } from '@/lib/rules';

function load() {
  const { catalog, skills } = loadContent();
  const all = (catalog.tracks ?? [])
    .map((t) => {
      const count = skills.filter((s) => s.track === t.slug).length;
      return { slug: t.slug, name: t.name, href: `/skills/${t.slug}`, summary: plural(count, 'file'), count };
    })
    .sort((x, y) => x.name.localeCompare(y.name));
  return { all, filled: all.filter((x) => x.count), blank: all.filter((x) => !x.count) };
}

export function generateMetadata(): Metadata {
  const { all } = load();
  return {
    title: 'Skills',
    description: `System design, databases, AI engineering and more: notes and roadmaps for ${plural(all.length, 'skill track')}, from NIT Patna seniors. Free, no sign-in.`,
  };
}

export default function SkillsPage() {
  const { filled, blank } = load();
  return (
    <>
      <PageHeader
        trail={[['/skills', 'Skills']]}
        title="The syllabus they don't teach."
        meta="System design, databases, AI engineering and more: the notes, roadmaps and cheat sheets your seniors used to get job-ready."
      />
      <Shelf
        filled={filled}
        blank={blank}
        noun="track"
        empty="No skill tracks listed yet. They appear here as seniors hand their notes down."
        ask={{
          title: 'Got job-ready? Hand your notes down.',
          text: 'The roadmap you followed, the cheat sheet you made before interviews, the notes that made it click. Someone a year behind you needs exactly that.',
          where: 'Skill notes',
        }}
      />
    </>
  );
}

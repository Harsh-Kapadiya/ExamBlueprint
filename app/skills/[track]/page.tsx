import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ArrowUpRight } from 'lucide-react';
import FileRow from '@/components/FileRow';
import PageHeader from '@/components/PageHeader';
import ShareButton from '@/components/ShareButton';
import { Button, buttonVariants } from '@/components/ui/button';
import { loadContent } from '@/lib/content';
import { anchor, downloadName, handDownUrl, plural } from '@/lib/rules';
import { cn } from '@/lib/utils';

type Params = { params: Promise<{ track: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => (loadContent().catalog.tracks ?? []).map((t) => ({ track: t.slug }));

async function find({ params }: Params) {
  const { track } = await params;
  const { catalog, skills } = loadContent();
  const t = catalog.tracks?.find((x) => x.slug === track);
  if (!t) notFound();
  return { t, mine: skills.filter((s) => s.track === t.slug) };
}

export async function generateMetadata(props: Params): Promise<Metadata> {
  const { t, mine } = await find(props);
  const description = mine.length
    ? `${plural(mine.length, 'file')} for ${t.name}: notes and roadmaps from NIT Patna seniors. Free, no sign-in.`
    : `No ${t.name} notes yet. Got some that helped? Hand them down.`;
  return { title: `${t.name} notes`, description, openGraph: { title: `${t.name}: notes from NIT Patna seniors`, description } };
}

export default async function TrackPage(props: Params) {
  const { t, mine } = await find(props);
  const path = `/skills/${t.slug}`;
  const where = `${t.name} skill notes`;

  return (
    <>
      <PageHeader trail={[['/skills', 'Skills'], [path, t.name]]} title={t.name} meta={`Skill track. ${mine.length ? `${plural(mine.length, 'file')}.` : 'Left blank so far.'}`}>
        {mine.length > 0 && (
          <ShareButton
            className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'mt-6 h-11 gap-1.5 rounded-full md:h-9 [&_svg]:size-4')}
            path={path}
            title={`${t.name} notes`}
            label="Share this track"
          />
        )}
      </PageHeader>

      <div className="mx-auto max-w-6xl space-y-8 px-4 py-12 md:px-6">
        {mine.length === 0 ? (
          <div className="max-w-2xl rounded-2xl border border-dashed p-6 md:p-8">
            <h2 className="text-gradient pb-1 text-3xl font-semibold tracking-tighter">Left blank.</h2>
            <p className="mt-2 text-muted-foreground">
              Nothing for {t.name} yet. If a roadmap or cheat sheet got you through the interviews, it could do the same for a junior.
            </p>
            <Button asChild className="mt-6 gap-2">
              <a href={handDownUrl(where)} target="_blank" rel="noopener">
                Hand one down
                <ArrowUpRight aria-hidden className="size-4" />
              </a>
            </Button>
          </div>
        ) : (
          <>
            <ul className="divide-y rounded-xl border bg-card">
              {mine.map((s) => (
                <FileRow
                  key={s.file}
                  id={anchor(s)}
                  path={s.path}
                  bytes={s.bytes}
                  label={s.title}
                  download={downloadName({ subject: t.slug, file: s.file })}
                  share={`${path}#${anchor(s)}`}
                  shareTitle={`${t.name}, ${s.title}`}
                />
              ))}
            </ul>
            <p className="text-sm text-muted-foreground">
              Have notes that should be here?{' '}
              <a href={handDownUrl(where)} target="_blank" rel="noopener" className="font-medium text-foreground underline decoration-ink underline-offset-4">
                Hand them down
              </a>
              .
            </p>
          </>
        )}
      </div>
    </>
  );
}

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ArrowUpRight } from 'lucide-react';
import FileRow from '@/components/FileRow';
import OmrSheet, { ROUND_ROWS } from '@/components/OmrSheet';
import PageHeader from '@/components/PageHeader';
import ShareButton from '@/components/ShareButton';
import { Button, buttonVariants } from '@/components/ui/button';
import { loadContent } from '@/lib/content';
import { anchor, downloadName, handDownUrl, plural, ROUNDS, yearSpan } from '@/lib/rules';
import { cn } from '@/lib/utils';

type Params = { params: Promise<{ company: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => (loadContent().catalog.companies ?? []).map((c) => ({ company: c.slug }));

async function find({ params }: Params) {
  const { company } = await params;
  const { catalog, placements } = loadContent();
  const c = catalog.companies?.find((x) => x.slug === company);
  if (!c) notFound();
  return { c, mine: placements.filter((p) => p.company === c.slug) };
}

export async function generateMetadata(props: Params): Promise<Metadata> {
  const { c, mine } = await find(props);
  const description = mine.length
    ? `${plural(mine.length, 'paper')}, ${yearSpan(mine)}: online assessments and interview questions from ${c.name} drives at NIT Patna. Free, no sign-in.`
    : `No ${c.name} papers yet. Sat their test? Hand yours down.`;
  return { title: `${c.name} placement papers`, description, openGraph: { title: `${c.name}: NIT Patna placement papers`, description } };
}

export default async function CompanyPage(props: Params) {
  const { c, mine } = await find(props);
  const path = `/placements/${c.slug}`;
  const where = `${c.name} placement`;
  const years = [...new Set(mine.map((p) => p.year))];

  return (
    <>
      <PageHeader
        trail={[['/placements', 'Placements'], [path, c.name]]}
        title={c.name}
        meta={`Placement papers. ${mine.length ? `${plural(mine.length, 'paper')}, ${yearSpan(mine)}.` : 'Left blank so far.'}`}
      >
        <OmrSheet name={c.name} where={where} rows={ROUND_ROWS} papers={mine} />
        {mine.length > 0 && (
          <ShareButton
            className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'mt-6 h-11 gap-1.5 rounded-full md:h-9 [&_svg]:size-4')}
            path={path}
            title={`${c.name} placement papers`}
            label="Share this company"
          />
        )}
      </PageHeader>

      <div className="mx-auto max-w-6xl space-y-6 px-4 py-12 md:px-6">
        {mine.length === 0 && (
          <div className="max-w-2xl rounded-2xl border border-dashed p-6 md:p-8">
            <h2 className="text-gradient pb-1 text-3xl font-semibold tracking-tighter">Left blank.</h2>
            <p className="mt-2 text-muted-foreground">
              Nothing from {c.name} yet, and we never fill pages with made-up questions. If you sat their test or interview, what you remember could get a junior the offer.
            </p>
            <Button asChild className="mt-6 gap-2">
              <a href={handDownUrl(where)} target="_blank" rel="noopener">
                Hand one down
                <ArrowUpRight aria-hidden className="size-4" />
              </a>
            </Button>
          </div>
        )}

        {years.map((y) => (
          <div key={y} className="grid gap-3 md:grid-cols-[8rem_1fr] md:gap-6">
            <h2 className="text-gradient pb-1 text-4xl leading-none font-semibold tracking-tighter tabular-nums md:pt-3 md:text-5xl">{y}</h2>
            <ul className="divide-y rounded-xl border bg-card">
              {mine
                .filter((p) => p.year === y)
                .map((p) => (
                  <FileRow
                    key={p.file}
                    id={anchor(p)}
                    path={p.path}
                    bytes={p.bytes}
                    label={`${ROUNDS[p.round]}${p.n > 1 ? `, set ${p.n}` : ''}`}
                    download={downloadName({ subject: c.slug, file: p.file })}
                    share={`${path}#${anchor(p)}`}
                    shareTitle={`${c.name}, ${p.title}`}
                  />
                ))}
            </ul>
          </div>
        ))}

        {mine.length > 0 && (
          <p className="pt-8 text-sm text-muted-foreground">
            Sat a round that's missing here?{' '}
            <a href={handDownUrl(where)} target="_blank" rel="noopener" className="font-medium text-foreground underline decoration-ink underline-offset-4">
              Hand it down
            </a>
            .
          </p>
        )}
      </div>
    </>
  );
}

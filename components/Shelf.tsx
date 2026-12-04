import Link from 'next/link';
import { ArrowUpRight, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { handDownUrl } from '@/lib/rules';

type Entry = { slug: string; name: string; href: string; summary: string; extra?: React.ReactNode };

/**
 * Index of a section (placements, skills): entries with files as cards, empty ones as hollow
 * chips, then the hand-down call. Same look as the semester page.
 */
export default function Shelf({ filled, blank, noun, empty, ask }: {
  filled: Entry[];
  blank: Entry[];
  noun: string;
  empty: string;
  ask: { title: string; text: string; where: string };
}) {
  return (
    <div className="mx-auto max-w-6xl space-y-12 px-4 py-12 md:px-6">
      {filled.length + blank.length === 0 && <p className="max-w-prose rounded-xl border border-dashed p-6 text-muted-foreground">{empty}</p>}

      {filled.length > 0 && (
        <ul className="grid gap-3 md:grid-cols-2">
          {filled.map((e) => (
            <li key={e.slug} className="lazy-row">
              <Link href={e.href} className="group flex h-full items-center justify-between gap-4 rounded-xl border bg-card p-5 transition-colors hover:border-foreground/30">
                <span className="min-w-0">
                  <span className="block text-lg font-semibold tracking-tight">{e.name}</span>
                  <span className="mt-1 block text-sm text-muted-foreground">{e.summary}</span>
                  {e.extra && <span className="mt-3 block">{e.extra}</span>}
                </span>
                <ChevronRight className="size-5 shrink-0 text-muted-foreground transition-transform duration-300 group-hover:translate-x-1 group-hover:text-foreground" />
              </Link>
            </li>
          ))}
        </ul>
      )}

      {blank.length > 0 && (
        <section aria-labelledby="blank-title">
          <h2 id="blank-title" className="text-xl font-semibold tracking-tighter">
            {filled.length ? 'Left blank so far' : `Every ${noun} is still blank`}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">Nothing uploaded for these yet. Open one to hand something down.</p>
          <ul className="mt-4 flex flex-wrap gap-2">
            {blank.map((e) => (
              <li key={e.slug}>
                <Link
                  href={e.href}
                  className="inline-flex min-h-11 items-center gap-2 rounded-full border border-dashed px-4 text-sm tracking-tight transition-colors hover:border-solid hover:border-foreground/40"
                >
                  <span aria-hidden className="size-3 rounded-full border-[1.5px] border-foreground/40" />
                  {e.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="flex flex-col gap-6 rounded-2xl border border-dashed p-6 md:flex-row md:items-center md:justify-between md:p-8">
        <div>
          <h2 className="text-2xl font-semibold tracking-tighter">{ask.title}</h2>
          <p className="mt-2 max-w-prose text-muted-foreground">{ask.text}</p>
        </div>
        <Button asChild size="lg" className="shrink-0 gap-2">
          <a href={handDownUrl(ask.where)} target="_blank" rel="noopener">
            Hand it down
            <ArrowUpRight aria-hidden className="size-4" />
          </a>
        </Button>
      </div>
    </div>
  );
}

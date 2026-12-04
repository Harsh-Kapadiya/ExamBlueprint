import { anchor, EXAMS, handDownUrl, ROUNDS, sheetYears } from '@/lib/rules';
import { cn } from '@/lib/utils';

// [kind, short label, full label, shown only once a paper of that kind exists]
type Row = [kind: string, short: string, long: string, optional?: boolean];
// ponytail: Supp row only once a supplementary paper exists; most subjects never have one
export const EXAM_ROWS: Row[] = [['midsem', 'Mid', EXAMS.midsem], ['endsem', 'End', EXAMS.endsem], ['supplementary', 'Supp', EXAMS.supplementary, true]];
export const ROUND_ROWS: Row[] = [['oa', 'OA', ROUNDS.oa], ['interview', 'Interview', ROUNDS.interview], ['practice', 'Practice', ROUNDS.practice, true]];
type Paper = { year?: number; exam?: string; round?: string; category?: string; file: string };

/**
 * The coverage sheet: years across, exams down, one OMR bubble per paper. Built only from files
 * that exist. A filled bubble opens the paper; a blank one asks for it ("hand it down").
 * `compact` is the small, non-interactive version for subject cards.
 */
export default function OmrSheet({ name, where = name, rows: all = EXAM_ROWS, papers, compact }: {
  name: string;
  /** Who a blank bubble asks for, as in "DBMS, semester 3" */
  where?: string;
  rows?: Row[];
  papers: Paper[];
  compact?: boolean;
}) {
  const years = sheetYears(papers);
  const at = (y: number, k: string) => papers.find((p) => p.year === y && (p.exam ?? p.round) === k);
  const rows = all.filter(([k, , , optional]) => !optional || papers.some((p) => (p.exam ?? p.round) === k));
  const filled = rows.reduce((n, [e]) => n + years.filter((y) => at(y, e)).length, 0);

  if (compact)
    return (
      <span role="img" aria-label={`${filled} of ${years.length * rows.length} papers since ${years[0]}`} className="inline-grid gap-1" style={{ gridTemplateColumns: `repeat(${years.length}, 0.5rem)` }}>
        {rows.flatMap(([e]) =>
          years.map((y) => <span key={`${e}${y}`} className={cn('size-2 rounded-full', at(y, e) ? 'bg-ink' : 'border border-foreground/30')} />),
        )}
      </span>
    );

  return (
    <figure className="mt-8">
      <div className="-mx-1 overflow-x-auto px-1 pb-1">
        <table className="border-separate border-spacing-0 text-sm">
          <caption className="sr-only">Papers for {name} by year. Filled bubbles are uploaded.</caption>
          <thead>
            <tr>
              <td />
              {years.map((y) => (
                <th key={y} scope="col" className="px-1 pb-1 text-center text-xs font-medium tabular-nums text-muted-foreground">
                  {y}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(([e, short, long]) => (
              <tr key={e}>
                <th scope="row" className="pr-3 text-left text-xs font-medium tracking-tight text-muted-foreground">
                  {short}
                </th>
                {years.map((y) => {
                  const p = at(y, e);
                  const paper = `${long} ${y}`;
                  return (
                    <td key={y} className="text-center">
                      <a
                        href={p ? `#${anchor(p)}` : handDownUrl(where, paper)}
                        {...(p ? {} : { target: '_blank', rel: 'noopener' })}
                        aria-label={p ? `${paper}: open` : `${paper}: not uploaded yet. Hand it down`}
                        title={p ? paper : `${paper}: not uploaded yet`}
                        className="group inline-flex size-11 items-center justify-center rounded-full"
                      >
                        <span
                          className={cn(
                            'size-7 rounded-full transition-colors',
                            p ? 'bg-ink shadow-[inset_0_-2px_0_rgb(0_0_0/0.25)] group-hover:opacity-85' : 'border-2 border-foreground/25 group-hover:border-ink',
                          )}
                        />
                      </a>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <figcaption className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-muted-foreground">
        <span className="flex items-center gap-2">
          <span aria-hidden className="size-3 rounded-full bg-ink" /> Uploaded, tap to open
        </span>
        <span className="flex items-center gap-2">
          <span aria-hidden className="size-3 rounded-full border-[1.5px] border-foreground/40" /> Not uploaded yet, tap to hand it down
        </span>
      </figcaption>
    </figure>
  );
}

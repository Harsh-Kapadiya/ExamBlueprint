import { Download, Eye, FileText } from 'lucide-react';
import Preview from '@/components/Preview';
import ShareButton from '@/components/ShareButton';
import { buttonVariants } from '@/components/ui/button';
import { fmtSize } from '@/lib/rules';
import { cn } from '@/lib/utils';

// Row actions: 44px tall on phones (NFR-UX-01), compact on desktop
const action = cn(buttonVariants({ variant: 'ghost', size: 'sm' }), 'h-11 gap-1.5 px-2.5 md:h-9 md:px-3 [&_svg]:size-4');

/** One file in a list: View, Download, Share and (wide screens) Preview. Nothing is fetched until a button is used. */
export default function FileRow({ id, path, bytes, label, download, share, shareTitle }: {
  id: string;
  path: string;
  bytes: number;
  label: string;
  download: string;
  share: string;
  shareTitle: string;
}) {
  const href = `/${path}`; // Content/ is published at /Content/ by the build
  return (
    <li id={id} className="lazy-row flex scroll-mt-24 flex-wrap items-center gap-x-1 px-3 py-2 md:px-4">
      <span className="mr-auto flex items-center gap-3 py-2 pr-2">
        <FileText aria-hidden className="size-4 shrink-0 text-muted-foreground" />
        <span>
          {label}
          <span className="ml-2 text-sm text-muted-foreground tabular-nums">{fmtSize(bytes)}</span>
        </span>
      </span>
      <span className="flex">
        <a className={action} href={href} target="_blank" rel="noopener">
          <Eye aria-hidden />
          View
        </a>
        <a className={action} href={href} download={download}>
          <Download aria-hidden />
          Download
        </a>
        <ShareButton className={action} path={share} title={shareTitle} />
      </span>
      <Preview src={href} title={shareTitle} className={action} />
    </li>
  );
}

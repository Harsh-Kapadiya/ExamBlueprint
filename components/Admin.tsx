'use client';
import { useCallback, useEffect, useState } from 'react';
import { CircleAlert, CircleCheck, LoaderCircle, Trash2, Upload as UploadIcon } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import { commit, readRepo, type Change } from '@/lib/github';
import { cn } from '@/lib/utils';
import {
  CATEGORIES,
  check,
  checkCatalog,
  EXAMS,
  fmtSize,
  MAX_FILES,
  plural,
  pyqFile,
  ROUNDS,
  SEMESTERS,
  slugify,
  subjectDir,
  type Catalog,
  type Category,
  type Subject,
} from '@/lib/rules';

type Repo = { files: Map<string, number>; catalog: Catalog };
type Entry = { slug: string; name: string };

// Sections stored as one folder per catalog entry: Content/<section>/<slug>/<file>.pdf
const SHELVES = {
  placements: { field: 'companies', noun: 'company', label: 'Company', title: 'Companies', placeholder: 'Amazon', kinds: ROUNDS },
  skills: { field: 'tracks', noun: 'skill track', label: 'Skill track', title: 'Skill tracks', placeholder: 'System Design', kinds: undefined },
} as const;
type Shelf = keyof typeof SHELVES;
type Run = (message: string, changes: Change[]) => Promise<boolean>;

// shadcn-style form controls in the site theme
const field =
  'h-11 rounded-md border border-input bg-background px-3 text-base text-foreground shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:h-10 md:text-sm';
const label = 'flex flex-col gap-1.5 text-sm font-medium tracking-tight';
const primary = cn(buttonVariants(), 'h-11 gap-2 px-5 md:h-10');
const quiet = cn(buttonVariants({ variant: 'ghost', size: 'sm' }), 'h-11 cursor-pointer gap-1.5 md:h-9 focus-within:ring-2 focus-within:ring-ring');
const empty = 'rounded-lg border border-dashed p-5 text-sm text-muted-foreground';

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="rounded-xl border bg-card p-5 md:p-6">
      <h2 id={id} className="mb-5 text-xl font-semibold tracking-tighter md:text-2xl">
        {title}
      </h2>
      {children}
    </section>
  );
}

export default function Admin({ token }: { token: string }) {
  const [repo, setRepo] = useState<Repo | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState<{ text: string; url: string } | null>(null);
  const [busy, setBusy] = useState('');
  const [branch, setBranch] = useState('');
  const [semester, setSemester] = useState(1);
  const [slug, setSlug] = useState('');
  const [mode, setMode] = useState<'subjects' | Shelf>('subjects');
  const [pick, setPick] = useState('');

  const reload = useCallback(
    () =>
      readRepo(token).then(
        (r) => {
          setRepo(r);
          setBranch((b) => b || r.catalog.branches[0]?.id || '');
        },
        (e: Error) => setError(e.message),
      ),
    [token],
  );
  useEffect(() => void reload(), [reload]);

  // Every write in the panel goes through here: one commit, progress shown, then a fresh read.
  const run: Run = async (message, changes) => {
    setError('');
    setNotice(null);
    try {
      const url = await commit(token, message, changes, (done) =>
        setBusy(changes.length > 1 ? `Uploading ${Math.min(done + 1, changes.length)} of ${changes.length}…` : 'Saving…'),
      );
      setNotice({ text: `Done: ${message.replace(/^content: /, '')}. The site updates in a few minutes.`, url });
      await reload();
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    } finally {
      setBusy('');
    }
  };

  const subjects = (repo?.catalog.subjects ?? [])
    .filter((s) => s.branch === branch && s.semester === semester)
    .sort((a, b) => a.name.localeCompare(b.name));
  const subject = subjects.find((s) => s.slug === slug);
  const shelf = mode === 'subjects' ? undefined : SHELVES[mode];
  const entries: Entry[] = shelf ? [...(repo?.catalog[shelf.field] ?? [])].sort((a, b) => a.name.localeCompare(b.name)) : [];
  const entry = entries.find((e) => e.slug === pick);
  const folder = entry && { dir: `Content/${mode}/${entry.slug}`, kinds: shelf?.kinds };

  const banner = 'flex items-start gap-3 rounded-lg border bg-card px-4 py-3 text-sm shadow-sm [&_svg]:mt-0.5 [&_svg]:size-4 [&_svg]:shrink-0';

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-10 md:px-6">
      {/* Progress and results stay in view while scrolling, just under the site header */}
      <div className="sticky top-16 z-30 space-y-2 empty:hidden" aria-live="polite">
        {busy && (
          <p className={banner}>
            <LoaderCircle aria-hidden className="animate-spin" />
            {busy}
          </p>
        )}
        {error && (
          <p role="alert" className={cn(banner, 'border-destructive/50 text-destructive')}>
            <CircleAlert aria-hidden />
            {error}
          </p>
        )}
        {notice && (
          <p className={banner}>
            <CircleCheck aria-hidden />
            <span>
              {notice.text}{' '}
              <a href={notice.url} target="_blank" rel="noopener" className="font-medium underline underline-offset-4">
                See the commit
              </a>
            </span>
          </p>
        )}
      </div>

      {!repo ? (
        !error && (
          <p className="flex items-center gap-2 text-muted-foreground">
            <LoaderCircle aria-hidden className="size-4 animate-spin" />
            Reading the repository…
          </p>
        )
      ) : (
        <>
          <fieldset className="flex flex-wrap gap-4 rounded-xl border bg-card p-5 md:p-6">
            <legend className="sr-only">Working on</legend>
            <label className={label}>
              Section
              <select className={field} value={mode} onChange={(e) => (setMode(e.target.value as typeof mode), setPick(''))}>
                <option value="subjects">Semester material</option>
                <option value="placements">Placement papers</option>
                <option value="skills">Skills</option>
              </select>
            </label>
            {shelf ? (
              <label className={`${label} min-w-60 flex-1`}>
                {shelf.label}
                <select className={field} value={pick} onChange={(e) => setPick(e.target.value)}>
                  <option value="">{entries.length ? `Choose a ${shelf.noun}` : `No ${shelf.noun}s yet, add one below`}</option>
                  {entries.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <>
                {repo.catalog.branches.length > 1 && (
                  <label className={label}>
                    Branch
                    <select className={field} value={branch} onChange={(e) => (setBranch(e.target.value), setSlug(''))}>
                      {repo.catalog.branches.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                <label className={label}>
                  Semester
                  <select className={field} value={semester} onChange={(e) => (setSemester(Number(e.target.value)), setSlug(''))}>
                    {SEMESTERS.map((n) => (
                      <option key={n} value={n}>
                        Semester {n}
                      </option>
                    ))}
                  </select>
                </label>
                <label className={`${label} min-w-60 flex-1`}>
                  Subject
                  <select className={field} value={slug} onChange={(e) => setSlug(e.target.value)}>
                    <option value="">{subjects.length ? 'Choose a subject' : 'No subjects yet, add one below'}</option>
                    {subjects.map((s) => (
                      <option key={s.slug} value={s.slug}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </label>
              </>
            )}
          </fieldset>

          {shelf && mode !== 'subjects' ? (
            <>
              <Section id="upload" title="Upload">
                {folder ? <Upload key={mode} folder={folder} repo={repo} busy={!!busy} run={run} /> : <p className={empty}>Choose a {shelf.noun} first.</p>}
              </Section>
              <Section id="materials" title="Uploaded files">
                {folder ? <Materials prefix={`${folder.dir}/`} name={entry.name} repo={repo} busy={!!busy} run={run} /> : <p className={empty}>Choose a {shelf.noun} first.</p>}
              </Section>
              <Section id="shelf" title={shelf.title}>
                <Shelves key={mode} mode={mode} entries={entries} repo={repo} busy={!!busy} run={run} />
              </Section>
            </>
          ) : (
            <>
              <Section id="upload" title="Upload">
                {subject ? <Upload key={mode} subject={subject} repo={repo} busy={!!busy} run={run} /> : <p className={empty}>Choose a subject first.</p>}
              </Section>
              <Section id="materials" title="Uploaded files">
                {subject ? <Materials prefix={`${subjectDir(subject)}/`} name={subject.name} repo={repo} busy={!!busy} run={run} /> : <p className={empty}>Choose a subject first.</p>}
              </Section>
              <Section id="subjects" title={`Subjects in semester ${semester}`}>
                <Subjects branch={branch} semester={semester} subjects={subjects} repo={repo} busy={!!busy} run={run} />
              </Section>
            </>
          )}
        </>
      )}
    </div>
  );
}

type Row = { file: File; head: Uint8Array; year: number; kind: string; n: number; title: string; replace: boolean };
type Props = { repo: Repo; busy: boolean; run: Run };

/**
 * Uploads to one subject (any category) or one folder of a shelf: dated names (<year>-<kind>.pdf)
 * when the folder has kinds (placement rounds), titled names otherwise (skill notes).
 */
function Upload({ subject, folder, repo, busy, run }: Props & { subject?: Subject; folder?: { dir: string; kinds?: Record<string, string> } }) {
  const [category, setCategory] = useState<Category>('pyq');
  const kinds: Record<string, string> | undefined = folder ? folder.kinds : category === 'pyq' ? EXAMS : undefined;
  const [rows, setRows] = useState<Row[]>([]);
  const [inputKey, setInputKey] = useState(0);
  const thisYear = new Date().getFullYear();

  const add = async (list: FileList | null) => {
    const added = await Promise.all(
      [...(list ?? [])].map(async (file): Promise<Row> => {
        const name = file.name.toLowerCase();
        return {
          file,
          head: new Uint8Array(await file.slice(0, 5).arrayBuffer()),
          year: Number(name.match(/20\d\d/)?.[0] ?? thisYear),
          // ponytail: a first guess from the file name ("mid", "supp", "int", "pra"); the admin can change it
          kind: Object.keys(kinds ?? EXAMS).slice(1).find((k) => name.includes(k.slice(0, 3))) ?? Object.keys(kinds ?? EXAMS)[0],
          n: 1,
          title: slugify(file.name),
          replace: false,
        };
      }),
    );
    setRows((r) => [...r, ...added]);
  };
  const update = (i: number, patch: Partial<Row>) => setRows((r) => r.map((x, j) => (j === i ? { ...x, ...patch } : x)));

  // FR-A-02, FR-A-03: the exact target path and every problem, shown before anything is sent.
  const dir = folder ? folder.dir : `${subjectDir(subject!)}/${category}`;
  const paths = rows.map((r) => `${dir}/${kinds ? pyqFile(r.year, r.kind, r.n) : `${slugify(r.title)}.pdf`}`);
  const problems = rows.map((r, i) => {
    const result = check(paths[i], r.file.size, r.head, repo.catalog);
    if (typeof result === 'string') return result;
    if (paths.indexOf(paths[i]) !== i) return 'Same name as another file in this upload';
    if (repo.files.has(paths[i]) && !r.replace) return 'A file with this name already exists. Tick Replace to overwrite it.';
    return '';
  });
  const ready = rows.length > 0 && rows.length <= MAX_FILES && problems.every((p) => !p) && !busy;

  const upload = async () => {
    const where = (folder ? folder.dir : subjectDir(subject!)).slice('Content/'.length); // FR-A-04 message
    if (await run(`content: add ${plural(rows.length, 'file')} to ${where}`, rows.map((r, i) => ({ path: paths[i], data: r.file })))) {
      setRows([]);
      setInputKey((k) => k + 1);
    }
  };

  return (
    <>
      <div className="flex flex-wrap items-end gap-4">
        {subject && (
          <label className={label}>
            Type
            <select className={field} value={category} onChange={(e) => setCategory(e.target.value as Category)}>
              {Object.entries(CATEGORIES).map(([id, text]) => (
                <option key={id} value={id}>
                  {text}
                </option>
              ))}
            </select>
          </label>
        )}
        <label className={label}>
          PDF files, up to 6 MB each
          <input key={inputKey} type="file" accept="application/pdf,.pdf" multiple className={cn(field, "py-2 file:mr-3 file:rounded file:border-0 file:bg-muted file:px-2 file:text-sm file:text-foreground")} onChange={(e) => add(e.target.files)} />
        </label>
      </div>

      {rows.length > 0 && (
        <ul className="mt-6 divide-y rounded-lg border">
          {rows.map((r, i) => (
            <li key={i} className="p-4">
              <div className="flex flex-wrap items-end gap-3">
                <p className="mr-auto basis-full font-medium sm:basis-auto">
                  {r.file.name} <span className="text-sm text-muted-foreground">{fmtSize(r.file.size)}</span>
                </p>
                {kinds ? (
                  <>
                    <label className={label}>
                      Year
                      <input type="number" min={2000} max={thisYear} value={r.year} onChange={(e) => update(i, { year: Number(e.target.value) })} className={`${field} w-24`} />
                    </label>
                    <label className={label}>
                      {folder ? 'Round' : 'Exam'}
                      <select className={field} value={r.kind} onChange={(e) => update(i, { kind: e.target.value })}>
                        {Object.entries(kinds).map(([id, text]) => (
                          <option key={id} value={id}>
                            {text}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className={label}>
                      {folder ? 'Set no.' : 'Paper no.'}
                      <input type="number" min={1} max={99} value={r.n} onChange={(e) => update(i, { n: Number(e.target.value) })} className={`${field} w-20`} />
                    </label>
                  </>
                ) : (
                  <label className={`${label} flex-1`}>
                    Title
                    <input value={r.title} onChange={(e) => update(i, { title: e.target.value })} className={field} />
                  </label>
                )}
                {repo.files.has(paths[i]) && (
                  <label className="flex min-h-11 items-center gap-2 text-sm">
                    <input type="checkbox" className="size-4 accent-current" checked={r.replace} onChange={(e) => update(i, { replace: e.target.checked })} /> Replace
                  </label>
                )}
                <button type="button" className={quiet} onClick={() => setRows(rows.filter((_, j) => j !== i))}>
                  Remove from list
                </button>
              </div>
              <p className="mt-2 text-sm break-all text-muted-foreground">Saves as {paths[i]}</p>
              {problems[i] && <p className="mt-1 flex items-center gap-1.5 text-sm text-destructive"><CircleAlert aria-hidden className="size-4" />{problems[i]}</p>}
            </li>
          ))}
        </ul>
      )}

      {rows.length > MAX_FILES && <p className="mt-4 text-destructive">Upload at most {MAX_FILES} files at a time.</p>}
      <button type="button" className={cn(primary, "mt-6")} disabled={!ready} onClick={upload}>
        <UploadIcon aria-hidden className="size-4" />
        Upload {rows.length ? plural(rows.length, 'file') : 'files'}
      </button>
    </>
  );
}

function Materials({ prefix, name: owner, repo, busy, run }: Props & { prefix: string; name: string }) {
  const list = [...repo.files].filter(([p]) => p.startsWith(prefix)).sort(([a], [b]) => a.localeCompare(b));

  const replace = async (path: string, file?: File) => {
    if (!file) return;
    const result = check(path, file.size, new Uint8Array(await file.slice(0, 5).arrayBuffer()), repo.catalog);
    if (typeof result === 'string') return alert(`${file.name}: ${result}`);
    if (confirm(`Replace ${path}\nwith ${file.name}?`)) await run(`content: replace ${path.slice(8)}`, [{ path, data: file }]);
  };

  // FR-A-08: typed confirmation, one file at a time, and the deletion is a revertible commit.
  const remove = async (path: string) => {
    const name = path.split('/').pop()!;
    const typed = prompt(`This deletes:\n${path}\n\nIt can be restored from Git history. Type the file name (${name}) to confirm.`);
    if (typed === null) return;
    if (typed.trim() !== name) return alert('The name did not match. Nothing was deleted.');
    await run(`content: delete ${path.slice(8)}`, [{ path, data: null }]);
  };

  if (!list.length) return <p className={empty}>Nothing uploaded for {owner} yet.</p>;
  return (
    <ul className="divide-y rounded-lg border">
      {list.map(([path, bytes]) => (
        <li key={path} className="flex flex-wrap items-center gap-x-1 px-4 py-1.5">
          <span className="mr-auto py-2 break-all text-sm">
            {path.slice(prefix.length)} <span className="ml-2 text-sm text-muted-foreground">{fmtSize(bytes)}</span>
          </span>
          <label className={cn(quiet, busy && 'pointer-events-none opacity-40')}>
            Replace
            <input
              type="file"
              accept="application/pdf,.pdf"
              className="sr-only"
              disabled={busy}
              onChange={(e) => (replace(path, e.target.files?.[0]), (e.target.value = ''))}
            />
          </label>
          <button type="button" className={quiet} disabled={busy} onClick={() => remove(path)}>
            <Trash2 aria-hidden className="size-4" />
            Delete
          </button>
        </li>
      ))}
    </ul>
  );
}

/** Every catalog change: validated with the build's own rules, then committed as one file. */
const saveCatalog = (run: Run, next: Catalog, message: string) => {
  const errors = checkCatalog(next);
  if (errors.length) return alert(errors.join('\n'));
  return run(message, [{ path: 'Content/catalog.json', data: `${JSON.stringify(next, null, 2)}\n` }]);
};

function Subjects({ branch, semester, subjects, repo, busy, run }: { branch: string; semester: number; subjects: Subject[]; repo: Repo; busy: boolean; run: Run }) {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const save = (subjectsNext: Subject[], message: string) => saveCatalog(run, { ...repo.catalog, subjects: subjectsNext }, message);

  const slug = slugify(name);
  const taken = subjects.some((s) => s.slug === slug);
  const add = async () => {
    const s = { branch, semester, slug, code: code.trim(), name: name.trim() };
    if (await save([...repo.catalog.subjects, s], `content: add subject ${s.name} to ${branch}/sem${semester}`)) {
      setName('');
      setCode('');
    }
  };

  return (
    <>
      {subjects.length > 0 && (
        <ul className="mb-6 divide-y rounded-lg border">
          {subjects.map((s) => (
            <CatalogRow
              key={s.slug}
              entry={s}
              busy={busy}
              onSave={(n, c) =>
                save(
                  repo.catalog.subjects.map((x) => (x.branch === s.branch && x.semester === s.semester && x.slug === s.slug ? { ...x, name: n, code: c } : x)),
                  `content: update subject ${s.branch}/sem${s.semester}/${s.slug}`,
                )
              }
            />
          ))}
        </ul>
      )}
      <div className="flex flex-wrap items-end gap-3">
        <label className={`${label} min-w-56 flex-1`}>
          New subject name
          <input value={name} onChange={(e) => setName(e.target.value)} className={field} placeholder="Data Structures" />
        </label>
        <label className={label}>
          Code (optional)
          <input value={code} onChange={(e) => setCode(e.target.value)} className={`${field} w-32`} />
        </label>
        <button type="button" className={primary} disabled={busy || !slug || taken} onClick={add}>
          Add subject
        </button>
      </div>
      {name && (
        <p className={cn('mt-2 text-sm', taken ? 'text-destructive' : 'text-muted-foreground')}>
          {taken ? 'This semester already has a subject with that name.' : `Its address will be /${branch}/sem${semester}/${slug}. This cannot be changed later.`}
        </p>
      )}
    </>
  );
}

/** Add or rename the entries of a shelf (companies, skill tracks). */
function Shelves({ mode, entries, repo, busy, run }: Props & { mode: Shelf; entries: Entry[] }) {
  const { field, noun, placeholder } = SHELVES[mode];
  const [name, setName] = useState('');
  const save = (next: Entry[], message: string) => saveCatalog(run, { ...repo.catalog, [field]: next }, message);
  const slug = slugify(name);
  const taken = entries.some((c) => c.slug === slug);
  const add = async () => {
    if (await save([...entries, { slug, name: name.trim() }], `content: add ${noun} ${name.trim()}`)) setName('');
  };

  return (
    <>
      {entries.length > 0 && (
        <ul className="mb-6 divide-y rounded-lg border">
          {entries.map((c) => (
            <CatalogRow
              key={c.slug}
              entry={c}
              busy={busy}
              onSave={(n) => save(entries.map((x) => (x.slug === c.slug ? { ...x, name: n } : x)), `content: update ${noun} ${c.slug}`)}
            />
          ))}
        </ul>
      )}
      <div className="flex flex-wrap items-end gap-3">
        <label className={`${label} min-w-56 flex-1`}>
          New {noun} name
          <input value={name} onChange={(e) => setName(e.target.value)} className={field} placeholder={placeholder} />
        </label>
        <button type="button" className={primary} disabled={busy || !slug || taken} onClick={add}>
          Add {noun}
        </button>
      </div>
      {name && (
        <p className={cn('mt-2 text-sm', taken ? 'text-destructive' : 'text-muted-foreground')}>
          {taken ? `A ${noun} with that name already exists.` : `Its address will be /${mode}/${slug}. This cannot be changed later.`}
        </p>
      )}
    </>
  );
}

/** Rename a subject, company or skill track; the Code field shows only for subjects. */
function CatalogRow({ entry, busy, onSave }: { entry: { name: string; code?: string }; busy: boolean; onSave: (name: string, code: string) => void }) {
  const [name, setName] = useState(entry.name);
  const [code, setCode] = useState(entry.code ?? '');
  const changed = name.trim() !== entry.name || code.trim() !== (entry.code ?? '');
  return (
    <li className="flex flex-wrap items-end gap-3 p-4">
      <label className={`${label} min-w-56 flex-1`}>
        Name
        <input value={name} onChange={(e) => setName(e.target.value)} className={field} />
      </label>
      {entry.code !== undefined && (
        <label className={label}>
          Code
          <input value={code} onChange={(e) => setCode(e.target.value)} className={`${field} w-32`} />
        </label>
      )}
      <button type="button" className={primary} disabled={busy || !changed || !name.trim()} onClick={() => onSave(name.trim(), code.trim())}>
        Save
      </button>
    </li>
  );
}

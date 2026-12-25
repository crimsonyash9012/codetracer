import { getProblems } from '../../data/problems';

const FEATURES = [
  { title: 'Coached', text: 'An AI mentor that asks the right question instead of handing you the solution.' },
  { title: 'Visual', text: 'Arrays, trees, graphs and linked lists, animated one step at a time.' },
  { title: 'Social', text: 'See what friends are solving, chat, and send each other problems.' },
  { title: 'Competitive', text: 'Private timed contests with a leaderboard that updates live.' },
];

export function FeatureGrid() {
  const problems = getProblems();
  const count = (difficulty: string) => problems.filter((p) => p.difficulty === difficulty).length;
  const stats = [
    { label: 'Problems', value: problems.length },
    { label: 'Categories', value: new Set(problems.map((p) => p.category)).size },
    { label: 'Easy', value: count('Easy') },
    { label: 'Medium', value: count('Medium') },
    { label: 'Hard', value: count('Hard') },
  ];

  return (
    <section aria-label="What you get">
      {/* The 1px gaps over a border-coloured backing draw the hairlines at every breakpoint */}
      <div className="grid gap-px border-b border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
        {FEATURES.map(({ title, text }, index) => (
          <div key={title} className="bg-background px-4 py-7 md:px-8">
            <div aria-hidden="true" className="flex">
              {Array.from({ length: index + 1 }, (_, dot) => (
                <span key={dot} className="-mr-px h-6 w-6 rounded-full bg-brand" />
              ))}
            </div>
            <h2 className="display mt-7 text-[2.2rem]">{title}</h2>
            <p className="mt-3 text-pretty font-type leading-snug text-muted-foreground">{text}</p>
          </div>
        ))}
      </div>

      <dl className="grid grid-cols-2 gap-px border-b border-border bg-border sm:grid-cols-5">
        {stats.map(({ label, value }) => (
          <div
            key={label}
            className="flex items-baseline justify-between bg-background px-4 py-5 sm:flex-col sm:gap-2 md:px-8 xl:flex-row first:col-span-2 sm:first:col-span-1"
          >
            <dt className="label-dot text-muted-foreground">{label}</dt>
            <dd className="display text-3xl">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

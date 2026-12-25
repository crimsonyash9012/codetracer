import { ShowcaseSection } from './ShowcaseSection';

const MOCK_FRIENDS: { name: string; initial: string; online: boolean; activity: string; color: string; unread?: boolean }[] = [
  { name: 'alice', initial: 'A', online: true, activity: 'Solving: Two Sum', color: 'bg-primary' },
  { name: 'bob_dev', initial: 'B', online: true, activity: 'Solving: Merge Sort', color: 'bg-foreground' },
  { name: 'charlie', initial: 'C', online: false, activity: 'Active 2h ago', color: 'bg-brand-deep' },
  { name: 'diana_42', initial: 'D', online: false, activity: 'Active 1d ago', color: 'bg-muted-foreground', unread: true },
];

export function FriendsShowcase() {
  return (
    <ShowcaseSection
      eyebrow="Friends & activity"
      title="Learn together, solve together"
      points={[
        'See what your friends are solving in real time',
        'Chat directly within the platform',
        "Track each other's progress and streaks",
      ]}
    >
      <div className="overflow-hidden rounded-md border border-border bg-card w-full max-w-lg mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-border">
          <span className="font-type text-xs font-semibold text-foreground">Friends</span>
          <span className="font-type text-[10px] text-muted-foreground">4 friends</span>
        </div>

        {/* Friend entries */}
        <div className="p-2 space-y-0.5">
          {MOCK_FRIENDS.map((f) => (
            <div
              key={f.name}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors hover:bg-muted/60 ${f.unread ? 'bg-muted/40' : ''}`}
            >
              {/* Avatar */}
              <div className="relative shrink-0">
                <div className={`h-9 w-9 rounded-full ${f.color} flex items-center justify-center text-sm font-bold text-white`}>
                  {f.initial}
                </div>
                {f.online && (
                  <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-card bg-emerald-500" />
                )}
              </div>

              {/* Info */}
              <div className="min-w-0 flex-1 text-left">
                <div className="flex items-center gap-1.5">
                  <span className={`truncate text-sm font-type ${f.unread ? 'font-bold text-foreground' : 'font-medium text-foreground'}`}>
                    {f.name}
                  </span>
                  {f.unread && <span className="h-2 w-2 rounded-full bg-primary shrink-0" />}
                </div>
                <p className="truncate text-xs font-type text-muted-foreground">
                  {f.activity.startsWith('Solving') ? (
                    <>
                      solving{' '}
                      <span className="text-emerald-400/80">{f.activity.replace('Solving: ', '')}</span>
                      ...
                    </>
                  ) : (
                    f.activity
                  )}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </ShowcaseSection>
  );
}

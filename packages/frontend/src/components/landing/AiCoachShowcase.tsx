import { ShowcaseSection } from './ShowcaseSection';

export function AiCoachShowcase() {
  return (
    <ShowcaseSection
      eyebrow="AI coach"
      title="A mentor that follows your thinking"
      points={[
        'Understands your approach through the code you write',
        'Guides with Socratic questions and never spoils the answer',
        'Trained on multiple solution strategies per problem',
      ]}
    >
      <div className="overflow-hidden rounded-md border border-border bg-card">
        {/* Chat header */}
        <div className="flex items-center gap-2 border-b border-border px-4 py-2.5">
          <span className="h-2 w-2 rounded-full bg-primary animate-pulse" />
          <span className="font-type text-xs font-semibold text-foreground">AI Coach</span>
        </div>

        {/* Messages */}
        <div className="px-4 py-4 space-y-3 min-h-[260px]">
          {/* User message */}
          <div className="flex justify-end">
            <div className="max-w-[85%] rounded-lg bg-primary/20 px-3 py-2">
              <p className="font-type text-xs text-foreground">
                My nested loop is O(n²). How can I optimize?
              </p>
            </div>
          </div>

          {/* Assistant message */}
          <div className="flex justify-start">
            <div className="max-w-[85%] rounded-lg bg-muted px-3 py-2">
              <p className="font-type text-xs text-muted-foreground">
                Good instinct to optimize! Think about this: when you check if a complement exists, what data structure gives you O(1) lookups?
              </p>
            </div>
          </div>

          {/* User message */}
          <div className="flex justify-end">
            <div className="max-w-[85%] rounded-lg bg-primary/20 px-3 py-2">
              <p className="font-type text-xs text-foreground">A hash map!</p>
            </div>
          </div>

          {/* Assistant typing indicator */}
          <div className="flex justify-start">
            <div className="max-w-[85%] rounded-lg bg-muted px-3 py-2">
              <div className="flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground animate-bounce" />
                <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground animate-bounce [animation-delay:150ms]" />
                <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground animate-bounce [animation-delay:300ms]" />
              </div>
            </div>
          </div>
        </div>

        {/* Mock input */}
        <div className="border-t border-border px-4 py-3">
          <div className="flex items-center gap-2 rounded-md border border-border bg-background px-3 py-2">
            <span className="font-type text-xs text-muted-foreground">Ask the AI coach...</span>
          </div>
        </div>
      </div>
    </ShowcaseSection>
  );
}

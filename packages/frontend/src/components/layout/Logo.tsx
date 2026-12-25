export function LogoMark({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 44 28" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M13 0h8L11 14l10 14h-8L3 14z" />
      <path d="M31 0h-8l10 14-10 14h8l10-14z" />
    </svg>
  );
}

export function Logo({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 ${className}`}>
      <LogoMark className="h-[0.72em] w-auto" />
      <span className="font-sans font-semibold leading-none tracking-[-0.05em]">codetracer</span>
    </span>
  );
}

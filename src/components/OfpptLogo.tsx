type Props = { className?: string; compact?: boolean };

export function OfpptLogo({ className = "", compact = false }: Props) {
  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <div className="relative grid h-9 w-9 place-items-center rounded-md bg-primary text-primary-foreground shadow-sm">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 9.5 12 4l9 5.5-9 5.5-9-5.5Z" />
          <path d="M7 12.2v4.3c0 .9 2.2 2.5 5 2.5s5-1.6 5-2.5v-4.3" />
        </svg>
      </div>
      {!compact && (
        <div className="leading-tight">
          <div className="text-[15px] font-semibold tracking-tight text-foreground">OFPPT</div>
          <div className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
            Espace Pédagogique IA
          </div>
        </div>
      )}
    </div>
  );
}

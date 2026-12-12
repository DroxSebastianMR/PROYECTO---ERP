export const ClientyMark = ({ className, relief = false }: { className?: string; relief?: boolean }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path d="M12 2.5L20.5 7.25V16.75L12 21.5L3.5 16.75V7.25L12 2.5Z" stroke="currentColor" strokeWidth={relief ? 0.9 : 1.75} strokeLinejoin="round" />
    {relief && <path d="M12 5.25L18.1 8.65V15.35L12 18.75L5.9 15.35V8.65L12 5.25Z" stroke="currentColor" strokeWidth="0.45" strokeLinejoin="round" />}
    <path d="M15.25 9.25C14.35 8.45 13.2 8 11.95 8C9.45 8 7.5 9.8 7.5 12C7.5 14.2 9.45 16 11.95 16C13.2 16 14.35 15.55 15.25 14.75" stroke="currentColor" strokeWidth={relief ? 1.4 : 2} strokeLinecap="round" />
  </svg>
);

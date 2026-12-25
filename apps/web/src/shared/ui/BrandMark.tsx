export const BrandMark = ({ moving = false }: { moving?: boolean }) => (
  <svg viewBox="24 30 60 48" aria-hidden className="w-24">
    <path className={moving ? 'marker-stroke' : ''} fill="rgb(var(--marker))" d="M26,59.5L82.5,54V69.5L26,75z" />
    <path fill="currentColor" d="M38,32H47.5V54L63,32H74.5L58.2,54.2L76,76H64L52,60.5L47.5,66.5V76H38z" />
  </svg>
);

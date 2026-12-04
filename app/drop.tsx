// The drop of Teardrop, drawn as a fine gold line with a spark of light inside.

export default function Drop({ className = "" }: { className?: string }) {
  return (
    <svg className={`drop ${className}`} viewBox="0 0 24 34" aria-hidden="true" focusable="false">
      <path className="body" d="M12 1.5C12 1.5 2.75 14.5 2.75 22.75a9.25 9.25 0 0 0 18.5 0C21.25 14.5 12 1.5 12 1.5Z" />
      <path className="light" d="M7.25 22.5a4.75 4.75 0 0 0 4.25 5" />
    </svg>
  );
}

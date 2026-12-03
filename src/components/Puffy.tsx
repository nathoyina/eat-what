import Image from "next/image";

/**
 * Placeholder mascot until Design sends extra face variants.
 * The artwork lives in one file, `public/puffy.svg` (happy). Swap that
 * file when Nat picks a revision — every screen renders this component.
 * Sad only repaints the eyes and mouth on top of the same base.
 */
export const PUFFY_ALT = "Puffy, a smiling curry puff";

type Mood = "happy" | "sad";

type Props = {
  mood?: Mood;
  className?: string;
};

export function Puffy({ mood = "happy", className = "h-40 w-40" }: Props) {
  if (mood === "sad") {
    return (
      <div className={`relative ${className}`} role="img" aria-label="Puffy, a sad curry puff">
        {/* The file stays the single body. This layer only replaces eyes and mouth. */}
        <Image
          src="/puffy.svg"
          alt=""
          fill
          unoptimized
          sizes="240px"
          className="object-contain"
        />
        <svg
          viewBox="0 0 240 240"
          className="absolute inset-0 h-full w-full"
          aria-hidden
        >
          <circle cx="94" cy="162" r="9" fill="#E7B25E" />
          <circle cx="146" cy="162" r="9" fill="#E7B25E" />
          <ellipse cx="120" cy="183" rx="16" ry="12" fill="#E7B25E" />
          <circle cx="94" cy="160" r="6.5" fill="#292524" />
          <circle cx="146" cy="160" r="6.5" fill="#292524" />
          <path
            d="M108 186 Q120 174 132 186"
            fill="none"
            stroke="#292524"
            strokeWidth="5"
            strokeLinecap="round"
          />
        </svg>
      </div>
    );
  }

  return (
    <span className={`relative inline-block ${className}`}>
      <Image
        src="/puffy.svg"
        alt={PUFFY_ALT}
        fill
        unoptimized
        sizes="240px"
        className="object-contain"
      />
    </span>
  );
}

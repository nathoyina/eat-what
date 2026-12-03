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
        {/* Same body and dot eyes. This layer only turns the smile into a frown. */}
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
          <ellipse cx="120" cy="183" rx="18" ry="14" fill="#E7B25E" />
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

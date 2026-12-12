import type { LucideProps } from "lucide-react";

/** Effects tab icon: rays bursting out of a small circle, like a firework. Drawn in lucide's style. */
export function FireworkIcon({ className, strokeWidth = 2, ...props }: LucideProps) {
  const rays = Array.from({ length: 8 }, (_, i) => {
    const a = (i * Math.PI) / 4;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    return <line key={i} x1={12 + 5 * c} y1={12 + 5 * s} x2={12 + 9.5 * c} y2={12 + 9.5 * s} />;
  });
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <circle cx="12" cy="12" r="2" />
      {rays}
    </svg>
  );
}

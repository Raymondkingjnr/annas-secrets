import Link from "next/link";
import { ChevronRight } from "lucide-react";

type SectionHeaderProps = {
  title: string;
  href?: string;
  linkLabel?: string;
};

const SectionHeader = ({
  title,
  href,
  linkLabel = "See all",
}: SectionHeaderProps) => (
  <div className="mb-5 flex items-center justify-between gap-4">
    <h2 className="text-lg font-semibold text-ink-dark md:text-xl">{title}</h2>
    {href && (
      <Link
        href={href}
        className="flex shrink-0 items-center text-xs font-semibold uppercase tracking-wide text-brand hover:underline md:text-sm"
      >
        {linkLabel}
        <ChevronRight className="h-4 w-4" aria-hidden />
      </Link>
    )}
  </div>
);

export default SectionHeader;

// Shared responsive grid for product and category cards.
export const cardGridClass =
  "grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 md:gap-5 lg:grid-cols-5";

// Shared page-width container, matching the header.
export const containerClass = "mx-auto w-full max-w-[1440px] px-4 md:px-6";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { imageUrl } from "@/lib/image-url";
import { cn } from "@/lib/utils";
import { Category } from "../../sanity.types";

/** A category or brand document, plus the product count the list queries project. */
export type CardCategory = Category & { productCount?: number | null };

// First letters of up to two words, shown when there is no image.
const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("") || "?";

type CollectionCardProps = {
  /** The category or brand to show. */
  item: CardCategory;
  /** Route prefix: "/products" for categories, "/brands" for brands. */
  basePath?: string;
  /** Small line under the name. */
  subtitle?: string;
  /** Load the image eagerly (first row of a grid). */
  priority?: boolean;
};

// One card for brands and categories: home sections, /brands and /service.
const CollectionCard = ({
  item,
  basePath = "/products",
  subtitle = "Shop the collection",
  priority = false,
}: CollectionCardProps) => {
  const name = item.name ?? "Untitled";
  const slug = item.slug?.current;
  const href = slug ? `${basePath}/${slug}` : basePath;
  const count = item.productCount ?? null;

  return (
    <article className="group relative flex h-full flex-col rounded-brand-lg border border-line bg-white p-2.5 transition-all duration-300 ease-brand hover:-translate-y-0.5 hover:border-brand/30 hover:shadow-brand-md focus-within:ring-2 focus-within:ring-brand/40 motion-reduce:hover:translate-y-0 md:p-3">
      {/* Whole card is the link; the title below is the accessible name. */}
      <Link
        href={href}
        aria-label={`Shop ${name}`}
        className="absolute inset-0 z-10 rounded-brand-lg focus:outline-none"
      />

      {/* Logo tile */}
      <div className="relative aspect-square overflow-hidden rounded-brand-md bg-cream-page">
        {item.image ?
          <Image
            src={imageUrl(item.image).url()}
            alt={name}
            fill
            priority={priority}
            sizes="(max-width: 640px) 45vw, (max-width: 1024px) 30vw, 240px"
            className="object-contain p-5 transition-transform duration-500 ease-brand group-hover:scale-105 motion-reduce:group-hover:scale-100 md:p-7"
          />
        : <div
            aria-hidden
            className="flex h-full w-full items-center justify-center bg-gradient-to-br from-cream-card to-cream-page"
          >
            <span className="text-3xl font-extrabold tracking-tight text-brand/80 md:text-5xl">
              {initials(name)}
            </span>
          </div>
        }

        {count !== null && (
          <span className="absolute left-2 top-2 rounded-brand-pill bg-white/90 px-2 py-1 text-[10px] font-semibold leading-none text-ink-dark shadow-brand-sm backdrop-blur">
            {count} {count === 1 ? "product" : "products"}
          </span>
        )}
      </div>

      {/* Name + action */}
      <div className="flex flex-1 items-center justify-between gap-2 px-1 pb-0.5 pt-3">
        <div className="min-w-0">
          <h3
            className="line-clamp-1 text-[13px] font-semibold capitalize text-ink-dark md:text-[15px]"
            title={name}
          >
            {name}
          </h3>
          <p className="mt-0.5 text-[11px] text-ink-light md:text-[12px]">
            {subtitle}
          </p>
        </div>

        <span
          aria-hidden
          className={cn(
            "flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-subtle text-brand transition-colors duration-300 md:h-9 md:w-9",
            "group-hover:bg-brand group-hover:text-white",
          )}
        >
          <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:rotate-45 motion-reduce:group-hover:rotate-0" />
        </span>
      </div>
    </article>
  );
};

export default CollectionCard;

/** Same shape as CollectionCard, for loading states. */
export const CollectionCardSkeleton = () => (
  <div className="flex flex-col rounded-brand-lg border border-line bg-white p-2.5 md:p-3">
    <div className="aspect-square animate-pulse rounded-brand-md bg-cream-card" />
    <div className="flex items-center justify-between gap-2 px-1 pt-3">
      <div className="flex-1 space-y-1.5">
        <div className="h-3.5 w-2/3 animate-pulse rounded bg-cream-card" />
        <div className="h-3 w-1/3 animate-pulse rounded bg-cream-card" />
      </div>
      <div className="h-8 w-8 animate-pulse rounded-full bg-cream-card md:h-9 md:w-9" />
    </div>
  </div>
);

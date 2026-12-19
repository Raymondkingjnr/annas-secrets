import { cache } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Banknote, ChevronRight, MapPin, Phone, Store } from "lucide-react";
import { getProductDetail, type ProductDetail } from "@/lib/api";
import { getEffectivePrice, hasValidDiscount } from "@/lib/product-pricing";
import { imageUrl } from "@/lib/image-url";
import { STORE } from "@/lib/store-info";
import { cn } from "@/lib/utils";
import { shortenDescription } from "@/utilis/descriptionShorten";
import { currencyFormatter } from "@/utilis/formatter";
import { naira_sign, type CardProduct } from "@/components/product-card";
import { containerClass } from "@/components/section-header";
import GetSimilarProducts from "@/components/get-similar-products";
import PurchasePanel from "@/components/product-detail/purchase-panel";
import ProductTabs from "@/components/product-detail/product-tabs";
import RatingStars from "@/components/product-detail/rating-stars";
import ReviewCta from "@/components/product-detail/review-cta";
import {
  ReviewList,
  ReviewSummary,
  summarizeReviews,
} from "@/components/product-detail/reviews";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { WhatsappIcon, WhatsappIconGreen } from "@/asset/icons/whatsapp";

type PageProps = { params: Promise<{ slug: string }> };

// One request per render, shared by generateMetadata and the page.
const loadProduct = cache((slug: string) => getProductDetail(slug));

const LOW_STOCK = 5;

const FAQS = [
  {
    q: "How do I pay for my order?",
    a: "We accept direct bank transfer. Place your order, transfer the total to the account shown at checkout, then tap “I have paid”. Orders that are not paid within 1 hour are cancelled.",
  },
  {
    q: "Where is your store?",
    a: `${STORE.addressFull}.`,
  },
  {
    q: "Can I ask questions before I buy?",
    a: `Yes. Chat with us on WhatsApp (${STORE.whatsapp.label}) or call ${STORE.phone.label} and we'll help you choose.`,
  },
  {
    q: "Where can I see my orders?",
    a: "Sign in and open “My orders” from the menu to see every order you've placed.",
  },
];

const VALUE_PROPS = [
  {
    icon: WhatsappIcon,
    title: "Order on WhatsApp",
    text: STORE.whatsapp.label,
  },
  { icon: MapPin, title: "Visit our store", text: STORE.address },
  {
    icon: Banknote,
    title: "Pay by bank transfer",
    text: "Confirmed by our team",
  },
];

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await loadProduct(slug);
  if (!product) return { title: "Product not found | Annas Secrets" };
  return {
    title: `Buy ${product.name ?? "product"} in Nigeria | Annas Secrets`,
    description: shortenDescription(product.description ?? "", 155),
  };
}

// The cart and favourites stores keep ProductCard-shaped items; they only read
// the fields mapped here, so the remaining Product fields are not needed.
const toCardProduct = (product: ProductDetail): CardProduct => ({
  _id: product._id,
  _type: "product",
  name: product.name ?? undefined,
  slug: product.slug ?? undefined,
  image: product.image ?? undefined,
  price: product.price ?? undefined,
  discountPrice: product.discountPrice,
  stock: product.stock ?? undefined,
  size: product.size ?? null,
  brandName: product.brand?.name ?? null,
});

const StockBadge = ({ stock }: { stock: number }) => {
  const label =
    stock <= 0 ? "Out of stock"
    : stock <= LOW_STOCK ? `Only ${stock} left`
    : "In stock";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-[12px] font-bold uppercase tracking-[0.66px]",
        stock <= 0 ? "bg-cream-card text-ink-light"
        : stock <= LOW_STOCK ? "bg-brand-subtle text-brand"
        : "bg-emerald-50 text-emerald-600",
      )}
    >
      <span
        className={cn(
          "h-2 w-2 rounded-full",
          stock <= 0 ? "bg-ink-light"
          : stock <= LOW_STOCK ? "bg-brand"
          : "bg-emerald-500",
        )}
        aria-hidden
      />
      {label}
    </span>
  );
};

const ValueProps = ({ className }: { className?: string }) => (
  <div className={cn("flex flex-wrap items-center gap-x-6 gap-y-3", className)}>
    {VALUE_PROPS.map(({ icon: Icon, title, text }) => (
      <div key={title} className="flex items-center gap-2.5">
        <span className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-full bg-brand-subtle text-brand">
          <Icon className="h-[18px] w-[18px]" aria-hidden />
        </span>
        <div>
          <p className="text-[14px] font-medium text-ink-dark">{title}</p>
          <p className="mt-0.5 text-[11px] text-ink-light">{text}</p>
        </div>
      </div>
    ))}
  </div>
);

async function ProductPage({ params }: PageProps) {
  const { slug } = await params;
  const product = await loadProduct(slug);
  if (!product) notFound();

  const name = product.name ?? "";
  const price = getEffectivePrice(product);
  const discounted = hasValidDiscount(product);
  const stock = product.stock ?? 0;
  const isOutOfStock = stock <= 0;
  const reviews = product.reviews ?? [];
  const { count: reviewCount, average } = summarizeReviews(reviews);
  const category = product.categories?.find((c) => c?.slug);
  const imageSrc =
    product.image ? imageUrl(product.image).width(1000).url() : null;
  const cardProduct = toCardProduct(product);

  const details = [
    { label: "Brand", value: product.brand?.name },
    {
      label: "Category",
      value: product.categories
        ?.map((c) => c?.name)
        .filter(Boolean)
        .join(", "),
    },
    { label: "Size", value: product.size },
    {
      label: "Availability",
      value: isOutOfStock ? "Out of stock" : `${stock} in stock`,
    },
    { label: "Price", value: `${naira_sign}${currencyFormatter(price)}` },
  ].filter((row) => row.value);

  return (
    <div className="bg-cream-page pb-28 md:pb-12">
      <section className={`${containerClass} py-5 md:py-8`}>
        {/* Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="mb-4 flex items-center gap-1 overflow-x-auto whitespace-nowrap text-[12px] text-ink-light"
        >
          <Link
            href="/"
            className="shrink-0 transition-colors hover:text-brand"
          >
            Home
          </Link>
          <ChevronRight className="h-3 w-3 shrink-0 text-line" aria-hidden />
          {category ?
            <Link
              href={`/products/${category.slug}`}
              className="shrink-0 capitalize transition-colors hover:text-brand"
            >
              {category.name}
            </Link>
          : <Link
              href="/products"
              className="shrink-0 transition-colors hover:text-brand"
            >
              Shop
            </Link>
          }
          <ChevronRight className="h-3 w-3 shrink-0 text-line" aria-hidden />
          <span
            className="truncate font-bold capitalize text-brand"
            aria-current="page"
          >
            {name}
          </span>
        </nav>

        <div className="flex flex-col gap-5 md:flex-row md:gap-6">
          {/* Gallery */}
          <div className="flex gap-3 rounded-brand-lg border border-line bg-white p-4 md:w-[48%] md:p-8">
            {imageSrc && (
              <div className="hidden shrink-0 flex-col gap-2.5 md:flex">
                <div className="flex h-[100px] w-[87px] items-center justify-center overflow-hidden rounded-xl border-[1.5px] border-brand bg-white shadow-[0_0_0_1px_rgb(var(--brand-primary))]">
                  <Image
                    src={imageSrc}
                    alt=""
                    width={78}
                    height={78}
                    className="max-h-[78px] w-auto object-contain"
                  />
                </div>
              </div>
            )}
            <div className="relative flex min-h-[320px] flex-1 items-center justify-center overflow-hidden rounded-2xl md:min-h-[540px]">
              {imageSrc ?
                <Image
                  src={imageSrc}
                  alt={name}
                  width={600}
                  height={600}
                  priority
                  sizes="(max-width: 768px) 90vw, 600px"
                  className={cn(
                    "max-h-[300px] w-auto max-w-full object-contain md:max-h-[480px]",
                    isOutOfStock && "opacity-50",
                  )}
                />
              : <div className="h-[300px] w-full rounded-2xl bg-cream-card" />}
              {isOutOfStock && (
                <span className="absolute left-3 top-3 rounded-full bg-ink-dark px-3 py-1.5 text-[11px] font-bold uppercase text-white">
                  Out of stock
                </span>
              )}
            </div>
          </div>

          {/* Info */}
          <div className="flex min-w-0 flex-1 flex-col gap-4 rounded-brand-lg border border-line bg-white px-4 py-5 md:gap-5 md:px-8 md:py-8">
            <div>
              {product.brand?.name &&
                (product.brand.slug ?
                  <Link
                    href={`/brands/${product.brand.slug}`}
                    className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.88px] text-ink-light transition-colors hover:text-brand"
                  >
                    {product.brand.name}
                  </Link>
                : <p className="mb-1.5 text-[11px] font-bold uppercase tracking-[0.88px] text-ink-light">
                    {product.brand.name}
                  </p>)}
              <h1 className="break-words font-bold capitalize leading-tight tracking-[-0.5px] text-ink-dark text-lg">
                {name}
              </h1>
            </div>

            <a href="#reviews" className="flex w-fit items-center gap-2">
              <RatingStars rating={average} />
              <span className="text-[14px] font-bold text-ink-dark">
                {average.toFixed(1)}
              </span>
              <span className="text-[13px] text-ink-light">
                ({reviewCount} {reviewCount === 1 ? "Review" : "Reviews"})
              </span>
            </a>

            <div className="flex flex-wrap items-center gap-2.5 border-t border-line-light pt-6">
              <StockBadge stock={stock} />
            </div>

            {product.description && (
              <p className="w-full border-b border-line-light pb-6 text-xs font-normal leading-[1.7] tracking-[-0.14px] text-ink lg:w-4/5">
                {shortenDescription(product.description, 220)}
              </p>
            )}

            {product.size && (
              <div>
                <p className="mb-2 text-[13px] font-semibold text-ink-dark">
                  Size
                </p>
                <span
                  aria-current="true"
                  className="inline-flex h-9 min-w-[64px] items-center justify-center rounded-lg border-2 border-brand bg-brand/[0.06] px-4 text-[13px] font-bold text-brand"
                >
                  {product.size}
                </span>
              </div>
            )}

            <div>
              <p className="text-[13px] font-semibold text-ink-dark">Price</p>
              <p className="mt-1 text-xl font-bold leading-none text-ink-dark">
                {naira_sign}
                {currencyFormatter(price)}
              </p>
              {discounted && (
                <p className="mt-1 text-sm text-ink-light line-through">
                  {naira_sign}
                  {currencyFormatter(product.price ?? 0)}
                </p>
              )}
            </div>

            <div className="space-y-2.5">
              <p className="text-[12px] font-semibold text-ink-dark">
                Available from our store
              </p>
              <div className="flex items-center justify-between gap-3 rounded-xl border-[1.5px] border-brand bg-brand-subtle/40 p-3.5">
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 truncate text-[13px] font-semibold text-ink-dark">
                    <Store
                      className="h-4 w-4 shrink-0 text-brand"
                      aria-hidden
                    />
                    {STORE.name}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1 truncate text-[11px] text-ink-light">
                    <MapPin className="h-3 w-3 shrink-0" aria-hidden />
                    {STORE.addressFull}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-[15px] font-bold text-brand">
                    {naira_sign}
                    {currencyFormatter(price)}
                  </p>
                  {discounted && (
                    <p className="text-[11px] text-ink-light line-through">
                      {naira_sign}
                      {currencyFormatter(product.price ?? 0)}
                    </p>
                  )}
                  <p className="text-[10px] text-ink-light">
                    {isOutOfStock ? "Out of stock" : `${stock} in stock`}
                  </p>
                </div>
              </div>
            </div>

            <PurchasePanel product={cardProduct} />

            <ValueProps className="border-t border-line-light pt-4" />
          </div>
        </div>

        {/* Tabs */}
        <div className="mt-6" id="about">
          <ProductTabs
            tabs={[
              {
                id: "about",
                label: "About",
                content: (
                  <p className="max-w-[720px] whitespace-pre-line text-[13px] leading-[1.8] tracking-[-0.3px] text-ink">
                    {product.description || "No description yet."}
                  </p>
                ),
              },
              {
                id: "details",
                label: "Details",
                content: (
                  <dl className="grid max-w-[640px] grid-cols-[140px_1fr] gap-x-6 text-[14px]">
                    {details.map((row) => (
                      <div key={row.label} className="contents">
                        <dt className="border-b border-line-light py-3 text-sm font-semibold text-ink-dark">
                          {row.label}
                        </dt>
                        <dd className="border-b text-xs font-medium leading-5 border-line-light py-3 capitalize text-ink">
                          {row.value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                ),
              },
              {
                id: "reviews",
                label: `Reviews (${reviewCount})`,
                content: <ReviewList reviews={reviews} />,
              },
            ]}
          />
        </div>

        {/* Similar products */}
        <div className="pt-9">
          <GetSimilarProducts
            categoryRefs={product.categoryRefs ?? []}
            currentProductId={product._id}
          />
        </div>

        {/* Help banner */}
        <div className="mt-9 flex flex-col items-start justify-between gap-5 rounded-brand-lg bg-brand-banner p-6 md:flex-row md:items-center md:p-10">
          <div>
            <p className="text-[20px] font-bold text-ink-dark md:text-[24px]">
              Need help choosing?
            </p>
            <p className="mt-1 text-[14px] text-ink">
              Let us help you find your starting point.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a
              href={STORE.whatsapp.href}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-brand-pill bg-whatsapp px-5 py-3 text-sm font-bold text-white shadow-brand-md transition-opacity hover:opacity-90"
            >
              <WhatsappIconGreen aria-hidden />
              WhatsApp ({STORE.whatsapp.label})
            </a>
            <a
              href={STORE.phone.href}
              className="inline-flex items-center gap-2 rounded-brand-pill border border-ink-dark/20 bg-white px-5 py-3 text-sm font-bold text-ink-dark transition-colors hover:border-brand hover:text-brand"
            >
              <Phone className="h-4 w-4" aria-hidden />
              Call: {STORE.phone.label}
            </a>
          </div>
        </div>

        {/* Reviews + FAQs */}
        <div
          id="reviews"
          className="mt-9 flex scroll-mt-40 flex-col gap-10 rounded-[20px] border border-line bg-white p-5 md:flex-row md:p-11"
        >
          <div className="md:flex-1">
            <h2 className="mb-5 text-[17px] font-semibold text-ink-dark">
              Customer Reviews
            </h2>
            <ReviewSummary reviews={reviews} />
            <div className="mt-6">
              <ReviewList reviews={reviews.slice(0, 3)} />
            </div>
            <div className="mt-6">
              <ReviewCta productId={product._id} productName={name} />
            </div>
          </div>

          <div className="md:flex-1">
            <h2 className="mb-2 text-[17px] font-semibold text-ink-dark">
              FAQs
            </h2>
            <Accordion type="single" collapsible>
              {FAQS.map((faq) => (
                <AccordionItem
                  key={faq.q}
                  value={faq.q}
                  className="border-b border-line-light last:border-0"
                >
                  <AccordionTrigger className="py-4 text-left text-[13px] font-medium text-ink-dark hover:text-brand hover:no-underline md:py-5 md:text-[14px]">
                    {faq.q}
                  </AccordionTrigger>
                  <AccordionContent className="text-[13px] leading-relaxed text-ink">
                    {faq.a}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </div>
      </section>
    </div>
  );
}

export default ProductPage;

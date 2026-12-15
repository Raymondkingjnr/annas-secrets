"use client";

import React from "react";
import Image from "next/image";
import type { SanityImageSource } from "@sanity/image-url/lib/types/types";
import toast from "react-hot-toast";
import {
  ImagePlus,
  Loader2,
  Package,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Tag,
  X,
} from "lucide-react";
import { imageUrl } from "@/lib/image-url";
import { formatNaira } from "@/lib/order-format";
import {
  type AdminProduct,
  type AdminTaxonomyItem,
  toSlug,
} from "@/lib/admin-types";
import { cn } from "@/lib/utils";
import ShopPagination from "@/components/shop-pagination";
import UiFilterSelect, {
  type UiFilterSelectOption,
} from "@/components/ui-filter-select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const PAGE_SIZE = 10;

const inputClass =
  "h-9 w-full rounded-[8px] border border-line bg-white px-3 text-[13px] text-ink-dark placeholder:text-ink-light focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20";

const labelClass = "mb-1 block text-[12px] font-semibold text-ink-dark";

/* ------------------------------------------------------------------ */
/* Shared thumbnail helper                                             */
/* ------------------------------------------------------------------ */

const AdminImageThumb = ({
  image,
  previewUrl,
  alt,
  size = "sm",
}: {
  image?: SanityImageSource | null;
  previewUrl?: string | null;
  alt: string;
  size?: "sm" | "md";
}) => {
  const box = size === "sm" ? "h-11 w-11" : "h-16 w-16";
  const src =
    previewUrl || (image ? imageUrl(image).width(160).height(160).url() : "");

  return (
    <div
      className={cn(
        "relative shrink-0 overflow-hidden rounded-brand-sm border border-line-light bg-cream-page",
        box,
      )}
    >
      {src ?
        <Image
          src={src}
          alt={alt}
          fill
          unoptimized={Boolean(previewUrl)}
          sizes={size === "sm" ? "44px" : "64px"}
          className="object-contain p-1"
        />
      : <div className="flex h-full w-full items-center justify-center text-ink-light">
          <Package className="h-4 w-4" aria-hidden />
        </div>
      }
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Products Panel                                                      */
/* ------------------------------------------------------------------ */

type StockFilter = "all" | "in" | "low" | "out";

const STOCK_FILTER_OPTIONS: UiFilterSelectOption<StockFilter>[] = [
  { value: "all", label: "All stock levels" },
  { value: "in", label: "In stock" },
  { value: "low", label: "Low stock (≤ 5)" },
  { value: "out", label: "Out of stock" },
];

type ProductDraft = {
  id?: string;
  name: string;
  slug: string;
  slugTouched: boolean;
  price: string;
  discountPrice: string;
  stock: string;
  size: string;
  description: string;
  brandId: string;
  categoryIds: string[];
  topSales: boolean;
  featuredProduct: boolean;
  newArrival: boolean;
  existingImage: SanityImageSource | null;
  previewImageUrl: string | null;
  imageFile: File | null;
};

const emptyProductDraft = (): ProductDraft => ({
  name: "",
  slug: "",
  slugTouched: false,
  price: "",
  discountPrice: "",
  stock: "1",
  size: "",
  description: "",
  brandId: "",
  categoryIds: [],
  topSales: false,
  featuredProduct: false,
  newArrival: false,
  existingImage: null,
  previewImageUrl: null,
  imageFile: null,
});

const productToDraft = (p: AdminProduct): ProductDraft => ({
  id: p._id,
  name: p.name ?? "",
  slug: p.slug ?? "",
  slugTouched: true,
  price: p.price !== null && p.price !== undefined ? String(p.price) : "",
  discountPrice:
    p.discountPrice !== null && p.discountPrice !== undefined ?
      String(p.discountPrice)
    : "",
  stock: p.stock !== null && p.stock !== undefined ? String(p.stock) : "0",
  size: p.size ?? "",
  description: p.description ?? "",
  brandId: p.brand?._id ?? "",
  categoryIds: (p.categories ?? []).map((c) => c._id),
  topSales: Boolean(p.topSales),
  featuredProduct: Boolean(p.featuredProduct),
  newArrival: Boolean(p.newArrival),
  existingImage: p.image,
  previewImageUrl: p.previewImageUrl ?? null,
  imageFile: null,
});

const StockBadge = ({ stock }: { stock: number | null }) => {
  const qty = stock ?? 0;
  if (qty <= 0) {
    return (
      <span className="inline-flex rounded-brand-pill bg-red-50 px-2.5 py-0.5 text-[11px] font-semibold text-red-700 ring-1 ring-inset ring-red-200">
        Out of stock
      </span>
    );
  }
  if (qty <= 5) {
    return (
      <span className="inline-flex rounded-brand-pill bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 ring-1 ring-inset ring-amber-200">
        Low · {qty} left
      </span>
    );
  }
  return (
    <span className="inline-flex rounded-brand-pill bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
      {qty} in stock
    </span>
  );
};

export function AdminProductsPanel({
  products,
  categories,
  brands,
  onProductsChange,
}: {
  products: AdminProduct[];
  categories: AdminTaxonomyItem[];
  brands: AdminTaxonomyItem[];
  onProductsChange: (next: AdminProduct[]) => void;
}) {
  const [search, setSearch] = React.useState("");
  const [stockFilter, setStockFilter] = React.useState<StockFilter>("all");
  const [page, setPage] = React.useState(1);
  const [modalOpen, setModalOpen] = React.useState(false);
  const [draft, setDraft] = React.useState<ProductDraft>(emptyProductDraft);
  const [formError, setFormError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  const stats = React.useMemo(() => {
    let low = 0;
    let out = 0;
    let featured = 0;
    for (const p of products) {
      const qty = p.stock ?? 0;
      if (qty <= 0) out += 1;
      else if (qty <= 5) low += 1;
      if (p.featuredProduct || p.topSales || p.newArrival) featured += 1;
    }
    return { total: products.length, low, out, featured };
  }, [products]);

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const qty = p.stock ?? 0;
      if (stockFilter === "in" && qty <= 0) return false;
      if (stockFilter === "low" && (qty <= 0 || qty > 5)) return false;
      if (stockFilter === "out" && qty > 0) return false;

      if (!q) return true;
      const haystack = [
        p.name,
        p.slug,
        p.size,
        p.brand?.name,
        ...(p.categories ?? []).map((c) => c.name),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [products, search, stockFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const visible = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  const openCreate = () => {
    setDraft(emptyProductDraft());
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (product: AdminProduct) => {
    setDraft(productToDraft(product));
    setFormError(null);
    setModalOpen(true);
  };

  const handleImageFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setFormError("Image must be 5 MB or smaller.");
      return;
    }
    setFormError(null);
    const url = URL.createObjectURL(file);
    setDraft((prev) => ({ ...prev, imageFile: file, previewImageUrl: url }));
  };

  const toggleCategory = (catId: string) => {
    setDraft((prev) => {
      const exists = prev.categoryIds.includes(catId);
      return {
        ...prev,
        categoryIds:
          exists ?
            prev.categoryIds.filter((id) => id !== catId)
          : [...prev.categoryIds, catId],
      };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = draft.name.trim();
    const slug = toSlug(draft.slug || name);
    const price = Number(draft.price);
    const discountPrice =
      draft.discountPrice.trim() ? Number(draft.discountPrice) : null;
    const stock = Number(draft.stock);

    if (!name) {
      setFormError("Product name is required.");
      return;
    }
    if (!slug) {
      setFormError("Slug is required.");
      return;
    }
    if (!Number.isFinite(price) || price < 0) {
      setFormError("Enter a valid price.");
      return;
    }
    if (
      discountPrice !== null &&
      (!Number.isFinite(discountPrice) ||
        discountPrice < 0 ||
        discountPrice >= price)
    ) {
      setFormError(
        "Discount price must be 0 or more and lower than the original price.",
      );
      return;
    }
    if (!Number.isInteger(stock) || stock < 0) {
      setFormError("Stock must be a whole number (0 or more).");
      return;
    }
    if (draft.size.trim().length > 20) {
      setFormError("Size must be 20 characters or less (e.g. 200ml).");
      return;
    }
    if (draft.categoryIds.length === 0) {
      setFormError("Select at least one category.");
      return;
    }
    if (!draft.id && !draft.imageFile) {
      setFormError("Please upload a product image.");
      return;
    }

    setSaving(true);
    setFormError(null);

    try {
      const formData = new FormData();
      if (draft.id) formData.set("id", draft.id);
      formData.set("name", name);
      formData.set("slug", slug);
      formData.set("price", String(price));
      formData.set(
        "discountPrice",
        discountPrice === null ? "" : String(discountPrice),
      );
      formData.set("stock", String(stock));
      formData.set("size", draft.size.trim());
      formData.set("description", draft.description.trim());
      formData.set("brandId", draft.brandId);
      formData.set("categoryIds", JSON.stringify(draft.categoryIds));
      formData.set("topSales", String(draft.topSales));
      formData.set("featuredProduct", String(draft.featuredProduct));
      formData.set("newArrival", String(draft.newArrival));
      if (draft.imageFile) {
        formData.set("image", draft.imageFile);
      }

      const res = await fetch("/api/admin/products", {
        method: draft.id ? "PATCH" : "POST",
        body: formData,
      });

      const payload = (await res.json()) as {
        success?: boolean;
        product?: AdminProduct;
        error?: string;
      };

      if (!res.ok || !payload.success || !payload.product) {
        throw new Error(payload.error || "Failed to save product");
      }

      const saved = payload.product;
      if (draft.id) {
        onProductsChange(products.map((p) => (p._id === draft.id ? saved : p)));
        toast.success(`Updated "${saved.name ?? name}"`);
      } else {
        onProductsChange([saved, ...products]);
        toast.success(`Added "${saved.name ?? name}"`);
      }
      setModalOpen(false);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to save product";
      setFormError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-ink-dark md:text-xl">
            Products
          </h2>
          <p className="text-[12px] text-ink-light">
            Manage product prices, stock, sizes, categories, brands, and
            homepage flags.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex h-9 items-center gap-1.5 rounded-[8px] bg-brand px-3.5 text-[12px] font-semibold text-white transition-colors hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
        >
          <Plus className="h-4 w-4" aria-hidden />
          Add product
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-brand-md border border-line bg-white p-3.5 shadow-brand-sm">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-light">
            Total products
          </p>
          <p className="mt-1 text-xl font-bold text-ink-dark">{stats.total}</p>
        </div>
        <div className="rounded-brand-md border border-line bg-white p-3.5 shadow-brand-sm">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-amber-700">
            Low stock (≤ 5)
          </p>
          <p className="mt-1 text-xl font-bold text-ink-dark">{stats.low}</p>
        </div>
        <div className="rounded-brand-md border border-line bg-white p-3.5 shadow-brand-sm">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-red-700">
            Out of stock
          </p>
          <p className="mt-1 text-xl font-bold text-ink-dark">{stats.out}</p>
        </div>
        <div className="rounded-brand-md border border-line bg-white p-3.5 shadow-brand-sm">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-brand">
            Promoted
          </p>
          <p className="mt-1 text-xl font-bold text-ink-dark">
            {stats.featured}
          </p>
        </div>
      </div>

      {/* Filter toolbar */}
      <div className="flex flex-col gap-2.5 rounded-brand-md border border-line bg-white p-3.5 sm:flex-row sm:items-center">
        <div className="relative min-w-0 flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-light"
            aria-hidden
          />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search products by name, brand, category, or size..."
            aria-label="Search products"
            className="h-9 w-full rounded-[8px] border border-line bg-cream-page/60 pl-9 pr-8 text-[13px] text-ink-dark placeholder:text-ink-light focus:border-brand focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand/20"
          />
          {search && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setPage(1);
              }}
              aria-label="Clear product search"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-ink-light hover:text-ink-dark"
            >
              <X className="h-3.5 w-3.5" aria-hidden />
            </button>
          )}
        </div>

        <UiFilterSelect
          value={stockFilter}
          onChange={(next) => {
            setStockFilter(next);
            setPage(1);
          }}
          options={STOCK_FILTER_OPTIONS}
          label="Filter by stock"
          align="end"
          className="text-[12px] font-semibold"
        />
      </div>

      {/* Empty state */}
      {filtered.length === 0 ?
        <div className="flex flex-col items-center rounded-brand-lg border border-line bg-white px-6 py-14 text-center">
          <Package className="h-8 w-8 text-ink-light" aria-hidden />
          <h3 className="mt-3 text-[15px] font-semibold text-ink-dark">
            {products.length === 0 ? "No products yet" : "No matching products"}
          </h3>
          <p className="mt-1 text-[13px] text-ink-light">
            {products.length === 0 ?
              "Add your first skincare product to start building the catalog."
            : "Try clearing your search or changing the stock filter."}
          </p>
        </div>
      : <>
          {/* Mobile cards (< lg) */}
          <div className="space-y-3 lg:hidden">
            {visible.map((product) => (
              <article
                key={product._id}
                className="rounded-brand-md border border-line bg-white p-4 shadow-brand-sm"
              >
                <div className="flex items-start gap-3">
                  <AdminImageThumb
                    image={product.image}
                    previewUrl={product.previewImageUrl}
                    alt={product.name ?? "Product"}
                    size="md"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="line-clamp-2 text-[14px] font-bold capitalize text-ink-dark">
                        {product.name ?? "Untitled"}
                      </h3>
                      <button
                        type="button"
                        onClick={() => openEdit(product)}
                        aria-label={`Edit ${product.name ?? "product"}`}
                        className="shrink-0 rounded-[6px] border border-line p-1.5 text-ink-light hover:border-brand hover:text-brand"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden />
                      </button>
                    </div>
                    <p className="mt-0.5 text-[12px] text-ink-light">
                      {[product.brand?.name, product.size]
                        .filter(Boolean)
                        .join(" · ") || "No brand / size"}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[14px] font-bold text-ink-dark">
                        {formatNaira(product.discountPrice ?? product.price)}
                      </span>
                      <StockBadge stock={product.stock} />
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>

          {/* Desktop table (lg+) */}
          <div className="hidden overflow-hidden rounded-brand-md border border-line bg-white shadow-brand-sm lg:block">
            <Table>
              <TableHeader className="bg-cream-page">
                <TableRow className="border-line hover:bg-cream-page">
                  <TableHead className="px-4 py-3 text-[11px] font-bold uppercase tracking-wide text-ink-light">
                    Product
                  </TableHead>
                  <TableHead className="px-4 py-3 text-[11px] font-bold uppercase tracking-wide text-ink-light">
                    Brand &amp; Categories
                  </TableHead>
                  <TableHead className="px-4 py-3 text-[11px] font-bold uppercase tracking-wide text-ink-light">
                    Price
                  </TableHead>
                  <TableHead className="px-4 py-3 text-[11px] font-bold uppercase tracking-wide text-ink-light">
                    Stock
                  </TableHead>
                  <TableHead className="px-4 py-3 text-[11px] font-bold uppercase tracking-wide text-ink-light">
                    Flags
                  </TableHead>
                  <TableHead className="px-4 py-3 text-right text-[11px] font-bold uppercase tracking-wide text-ink-light">
                    Action
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visible.map((product) => (
                  <TableRow
                    key={product._id}
                    className="border-line-light hover:bg-cream-page/40"
                  >
                    <TableCell className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <AdminImageThumb
                          image={product.image}
                          previewUrl={product.previewImageUrl}
                          alt={product.name ?? "Product"}
                        />
                        <div className="min-w-0">
                          <p className="max-w-[260px] truncate text-[13px] font-semibold capitalize text-ink-dark">
                            {product.name ?? "Untitled"}
                          </p>
                          <p className="text-[11px] text-ink-light">
                            {product.size ? product.size : "No size"} · /
                            {product.slug ?? ""}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="max-w-[220px] px-4 py-3">
                      <p className="truncate text-[12px] font-semibold text-ink-dark">
                        {product.brand?.name ?? "—"}
                      </p>
                      <p className="truncate text-[11px] text-ink-light">
                        {(product.categories ?? [])
                          .map((c) => c.name)
                          .filter(Boolean)
                          .join(", ") || "Uncategorised"}
                      </p>
                    </TableCell>
                    <TableCell className="whitespace-nowrap px-4 py-3 text-[13px] font-bold text-ink-dark">
                      {formatNaira(product.discountPrice ?? product.price)}
                    </TableCell>
                    <TableCell className="px-4 py-3">
                      <StockBadge stock={product.stock} />
                    </TableCell>
                    <TableCell className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {product.topSales && (
                          <span className="rounded bg-brand-subtle px-1.5 py-0.5 text-[10px] font-semibold text-brand-dark">
                            Top sales
                          </span>
                        )}
                        {product.featuredProduct && (
                          <span className="rounded bg-cream-card px-1.5 py-0.5 text-[10px] font-semibold text-ink-dark">
                            Featured
                          </span>
                        )}
                        {product.newArrival && (
                          <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                            New
                          </span>
                        )}
                        {!product.topSales &&
                          !product.featuredProduct &&
                          !product.newArrival && (
                            <span className="text-[11px] text-ink-light">
                              —
                            </span>
                          )}
                      </div>
                    </TableCell>
                    <TableCell className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => openEdit(product)}
                        className="inline-flex h-8 items-center gap-1 rounded-[8px] border border-line bg-white px-2.5 text-[12px] font-semibold text-ink-dark hover:border-brand hover:text-brand"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden />
                        Edit
                      </button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <ShopPagination
            page={currentPage}
            totalPages={totalPages}
            onChange={setPage}
            totalItems={filtered.length}
            pageSize={PAGE_SIZE}
            itemLabel="products"
          />
        </>
      }

      {/* Add / Edit Product Dialog */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto border-line bg-cream-page">
          <DialogHeader>
            <DialogTitle className="text-ink-dark">
              {draft.id ? "Edit product" : "Add product"}
            </DialogTitle>
            <DialogDescription className="text-ink-light">
              Matches the Sanity product schema (`name`, `slug`, original price,
              discount price, `stock`, `size`, `categories`, `brand`, flags).
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="prod-name" className={labelClass}>
                  Product name *
                </label>
                <input
                  id="prod-name"
                  type="text"
                  value={draft.name}
                  onChange={(e) => {
                    const name = e.target.value;
                    setDraft((prev) => ({
                      ...prev,
                      name,
                      slug: prev.slugTouched ? prev.slug : toSlug(name),
                    }));
                  }}
                  placeholder="e.g. CeraVe Hydrating Cleanser"
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="prod-slug" className={labelClass}>
                  Slug *
                </label>
                <input
                  id="prod-slug"
                  type="text"
                  value={draft.slug}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      slug: toSlug(e.target.value),
                      slugTouched: true,
                    }))
                  }
                  placeholder="cerave-hydrating-cleanser"
                  className={inputClass}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor="prod-price" className={labelClass}>
                  Original price (₦) *
                </label>
                <input
                  id="prod-price"
                  type="number"
                  min={0}
                  step="any"
                  value={draft.price}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, price: e.target.value }))
                  }
                  placeholder="15000"
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="prod-discount-price" className={labelClass}>
                  Discount price (₦)
                </label>
                <input
                  id="prod-discount-price"
                  type="number"
                  min={0}
                  max={draft.price || undefined}
                  step="any"
                  value={draft.discountPrice}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      discountPrice: e.target.value,
                    }))
                  }
                  placeholder="Leave blank for no discount"
                  className={inputClass}
                />
                <p className="mt-1 text-[11px] text-ink-light">
                  Must be lower than the original price. Leave blank to use the
                  original price.
                </p>
              </div>

              <div>
                <label htmlFor="prod-stock" className={labelClass}>
                  Stock *
                </label>
                <input
                  id="prod-stock"
                  type="number"
                  min={0}
                  step={1}
                  value={draft.stock}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, stock: e.target.value }))
                  }
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="prod-size" className={labelClass}>
                  Size (optional)
                </label>
                <input
                  id="prod-size"
                  type="text"
                  maxLength={20}
                  value={draft.size}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, size: e.target.value }))
                  }
                  placeholder="e.g. 200ml, 50g"
                  className={inputClass}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="prod-brand" className={labelClass}>
                  Brand
                </label>
                <UiFilterSelect
                  id="prod-brand"
                  portal={false}
                  value={draft.brandId}
                  onChange={(brandId) =>
                    setDraft((prev) => ({ ...prev, brandId }))
                  }
                  options={[
                    { value: "", label: "No brand" },
                    ...brands.map((brand) => ({
                      value: brand._id,
                      label: brand.name ?? "Unnamed brand",
                      meta: brand.productCount,
                    })),
                  ]}
                  label="Brand"
                  placeholder="No brand"
                  className="w-full"
                  menuClassName="max-h-[220px]"
                />
              </div>

              <div>
                <label htmlFor="prod-image" className={labelClass}>
                  Product image *
                </label>
                <div className="flex items-center gap-3">
                  <AdminImageThumb
                    image={draft.existingImage}
                    previewUrl={draft.previewImageUrl}
                    alt={draft.name || "Product preview"}
                  />
                  <label
                    htmlFor="prod-image"
                    className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-[8px] border border-line bg-white px-3 text-[12px] font-semibold text-ink-dark hover:border-brand hover:text-brand"
                  >
                    <ImagePlus className="h-4 w-4" aria-hidden />
                    Choose image
                  </label>
                  <input
                    id="prod-image"
                    type="file"
                    accept="image/*"
                    onChange={handleImageFile}
                    className="sr-only"
                  />
                </div>
              </div>
            </div>

            <div>
              <span className={labelClass}>Categories *</span>
              {categories.length === 0 ?
                <p className="text-[12px] text-ink-light">
                  Add a category first in the Categories tab.
                </p>
              : <div className="flex flex-wrap gap-1.5 rounded-[8px] border border-line bg-white p-2.5">
                  {categories.map((cat) => {
                    const selected = draft.categoryIds.includes(cat._id);
                    return (
                      <button
                        key={cat._id}
                        type="button"
                        onClick={() => toggleCategory(cat._id)}
                        aria-pressed={selected}
                        className={cn(
                          "rounded-brand-pill px-2.5 py-1 text-[12px] font-semibold transition-colors",
                          selected ?
                            "bg-brand text-white"
                          : "border border-line bg-cream-page text-ink hover:border-brand",
                        )}
                      >
                        {cat.name ?? "Unnamed"}
                      </button>
                    );
                  })}
                </div>
              }
            </div>

            <div>
              <label htmlFor="prod-desc" className={labelClass}>
                Description
              </label>
              <textarea
                id="prod-desc"
                rows={3}
                value={draft.description}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, description: e.target.value }))
                }
                placeholder="Key benefits, skin types, and usage instructions..."
                className="w-full rounded-[8px] border border-line bg-white p-3 text-[13px] text-ink-dark placeholder:text-ink-light focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
              />
            </div>

            <div className="flex flex-wrap gap-4 rounded-[8px] border border-line bg-white px-3.5 py-2.5 text-[12px] font-semibold text-ink-dark">
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={draft.topSales}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      topSales: e.target.checked,
                    }))
                  }
                  className="h-4 w-4 accent-brand"
                />
                Top sales
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={draft.featuredProduct}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      featuredProduct: e.target.checked,
                    }))
                  }
                  className="h-4 w-4 accent-brand"
                />
                Featured product
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={draft.newArrival}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      newArrival: e.target.checked,
                    }))
                  }
                  className="h-4 w-4 accent-brand"
                />
                New arrival
              </label>
            </div>

            {formError && (
              <p
                role="alert"
                className="text-[12px] font-semibold text-red-700"
              >
                {formError}
              </p>
            )}

            <DialogFooter className="gap-2 pt-2">
              <button
                type="button"
                disabled={saving}
                onClick={() => setModalOpen(false)}
                className="h-9 rounded-[8px] border border-line bg-white px-4 text-[12px] font-semibold text-ink-dark hover:border-brand disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex h-9 items-center gap-1.5 rounded-[8px] bg-brand px-4 text-[12px] font-semibold text-white hover:bg-brand-hover disabled:opacity-60"
              >
                {saving && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
                )}
                {saving ?
                  "Saving..."
                : draft.id ?
                  "Save product"
                : "Add product"}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Shared Categories & Brands Panel                                    */
/* ------------------------------------------------------------------ */

type TaxonomyDraft = {
  id?: string;
  name: string;
  slug: string;
  slugTouched: boolean;
  existingImage: SanityImageSource | null;
  previewImageUrl: string | null;
  imageFile: File | null;
  productCount: number;
};

const emptyTaxonomyDraft = (): TaxonomyDraft => ({
  name: "",
  slug: "",
  slugTouched: false,
  existingImage: null,
  previewImageUrl: null,
  imageFile: null,
  productCount: 0,
});

export function AdminTaxonomyPanel({
  kind,
  items,
  onItemsChange,
}: {
  kind: "category" | "brand";
  items: AdminTaxonomyItem[];
  onItemsChange: (next: AdminTaxonomyItem[]) => void;
}) {
  const isCategory = kind === "category";
  const singular = isCategory ? "category" : "brand";
  const plural = isCategory ? "Categories" : "Brands";

  const [search, setSearch] = React.useState("");
  const [modalOpen, setModalOpen] = React.useState(false);
  const [draft, setDraft] = React.useState<TaxonomyDraft>(emptyTaxonomyDraft);
  const [formError, setFormError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) =>
      `${item.name ?? ""} ${item.slug ?? ""}`.toLowerCase().includes(q),
    );
  }, [items, search]);

  const openCreate = () => {
    setDraft(emptyTaxonomyDraft());
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (item: AdminTaxonomyItem) => {
    setDraft({
      id: item._id,
      name: item.name ?? "",
      slug: item.slug ?? "",
      slugTouched: true,
      existingImage: item.image,
      previewImageUrl: item.previewImageUrl ?? null,
      imageFile: null,
      productCount: item.productCount,
    });
    setFormError(null);
    setModalOpen(true);
  };

  const handleImageFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setFormError("Image must be 5 MB or smaller.");
      return;
    }
    setFormError(null);
    const url = URL.createObjectURL(file);
    setDraft((prev) => ({ ...prev, imageFile: file, previewImageUrl: url }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = draft.name.trim();
    const slug = toSlug(draft.slug || name);

    if (!name) {
      setFormError(`Enter a ${singular} name.`);
      return;
    }
    if (!slug) {
      setFormError("Enter a valid slug.");
      return;
    }
    if (!draft.id && !draft.imageFile) {
      setFormError(`Please choose a ${singular} image.`);
      return;
    }

    setSaving(true);
    setFormError(null);

    try {
      const formData = new FormData();
      formData.set("kind", kind);
      if (draft.id) formData.set("id", draft.id);
      formData.set("name", name);
      formData.set("slug", slug);
      if (draft.imageFile) {
        formData.set("image", draft.imageFile);
      }

      const res = await fetch("/api/admin/taxonomy", {
        method: draft.id ? "PATCH" : "POST",
        body: formData,
      });

      const payload = (await res.json()) as {
        success?: boolean;
        item?: AdminTaxonomyItem;
        error?: string;
      };

      if (!res.ok || !payload.success || !payload.item) {
        throw new Error(payload.error || `Failed to save ${singular}`);
      }

      const saved = payload.item;
      if (draft.id) {
        onItemsChange(items.map((it) => (it._id === draft.id ? saved : it)));
        toast.success(`Updated "${saved.name ?? name}"`);
      } else {
        onItemsChange([saved, ...items]);
        toast.success(`Added "${saved.name ?? name}"`);
      }
      setModalOpen(false);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : `Failed to save ${singular}`;
      setFormError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-ink-dark md:text-xl">
            {plural}
          </h2>
          <p className="text-[12px] text-ink-light">
            {isCategory ?
              "Organise skincare products into browsable categories."
            : "Manage partner skincare brands displayed in the storefront."}
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex h-9 items-center gap-1.5 rounded-[8px] bg-brand px-3.5 text-[12px] font-semibold text-white transition-colors hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
        >
          <Plus className="h-4 w-4" aria-hidden />
          Add {singular}
        </button>
      </div>

      {/* Search */}
      <div className="relative rounded-brand-md border border-line bg-white p-3.5">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-light"
            aria-hidden
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Search ${plural.toLowerCase()}...`}
            aria-label={`Search ${plural.toLowerCase()}`}
            className="h-9 w-full rounded-[8px] border border-line bg-cream-page/60 pl-9 pr-8 text-[13px] text-ink-dark placeholder:text-ink-light focus:border-brand focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand/20"
          />
        </div>
      </div>

      {filtered.length === 0 ?
        <div className="flex flex-col items-center rounded-brand-lg border border-line bg-white px-6 py-14 text-center">
          {isCategory ?
            <Tag className="h-8 w-8 text-ink-light" aria-hidden />
          : <Sparkles className="h-8 w-8 text-ink-light" aria-hidden />}
          <h3 className="mt-3 text-[15px] font-semibold text-ink-dark">
            No {plural.toLowerCase()} found
          </h3>
          <p className="mt-1 text-[13px] text-ink-light">
            {items.length === 0 ?
              `Add your first ${singular} using the button above.`
            : "Try a different search term."}
          </p>
        </div>
      : <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => (
            <article
              key={item._id}
              className="flex items-center gap-3.5 rounded-brand-md border border-line bg-white p-4 shadow-brand-sm"
            >
              <AdminImageThumb
                image={item.image}
                previewUrl={item.previewImageUrl}
                alt={item.name ?? singular}
                size="md"
              />
              <div className="min-w-0 flex-1">
                <h3 className="truncate text-[14px] font-bold capitalize text-ink-dark">
                  {item.name ?? "Unnamed"}
                </h3>
                <p className="truncate text-[11px] text-ink-light">
                  /{item.slug ?? ""}
                </p>
                <p className="mt-1 text-[12px] font-medium text-ink">
                  {item.productCount}{" "}
                  {item.productCount === 1 ? "product" : "products"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => openEdit(item)}
                aria-label={`Edit ${item.name ?? singular}`}
                className="shrink-0 rounded-[8px] border border-line bg-white p-2 text-ink-light transition-colors hover:border-brand hover:text-brand"
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden />
              </button>
            </article>
          ))}
        </div>
      }

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-md border-line bg-cream-page">
          <DialogHeader>
            <DialogTitle className="text-ink-dark">
              {draft.id ? `Edit ${singular}` : `Add ${singular}`}
            </DialogTitle>
            <DialogDescription className="text-ink-light">
              Matches the Sanity {singular} schema (`name`, `slug`, `image`).
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor={`tax-name-${kind}`} className={labelClass}>
                {isCategory ? "Category name *" : "Brand name *"}
              </label>
              <input
                id={`tax-name-${kind}`}
                type="text"
                value={draft.name}
                onChange={(e) => {
                  const name = e.target.value;
                  setDraft((prev) => ({
                    ...prev,
                    name,
                    slug: prev.slugTouched ? prev.slug : toSlug(name),
                  }));
                }}
                placeholder={isCategory ? "e.g. Cleansers" : "e.g. CeraVe"}
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor={`tax-slug-${kind}`} className={labelClass}>
                Slug *
              </label>
              <input
                id={`tax-slug-${kind}`}
                type="text"
                value={draft.slug}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    slug: toSlug(e.target.value),
                    slugTouched: true,
                  }))
                }
                placeholder={isCategory ? "cleansers" : "cerave"}
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor={`tax-image-${kind}`} className={labelClass}>
                Image *
              </label>
              <div className="flex items-center gap-3">
                <AdminImageThumb
                  image={draft.existingImage}
                  previewUrl={draft.previewImageUrl}
                  alt={draft.name || singular}
                  size="md"
                />
                <label
                  htmlFor={`tax-image-${kind}`}
                  className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-[8px] border border-line bg-white px-3 text-[12px] font-semibold text-ink-dark hover:border-brand hover:text-brand"
                >
                  <ImagePlus className="h-4 w-4" aria-hidden />
                  Choose image
                </label>
                <input
                  id={`tax-image-${kind}`}
                  type="file"
                  accept="image/*"
                  onChange={handleImageFile}
                  className="sr-only"
                />
              </div>
            </div>

            {formError && (
              <p
                role="alert"
                className="text-[12px] font-semibold text-red-700"
              >
                {formError}
              </p>
            )}

            <DialogFooter className="gap-2 pt-2">
              <button
                type="button"
                disabled={saving}
                onClick={() => setModalOpen(false)}
                className="h-9 rounded-[8px] border border-line bg-white px-4 text-[12px] font-semibold text-ink-dark hover:border-brand disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex h-9 items-center gap-1.5 rounded-[8px] bg-brand px-4 text-[12px] font-semibold text-white hover:bg-brand-hover disabled:opacity-60"
              >
                {saving && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
                )}
                {saving ?
                  "Saving..."
                : draft.id ?
                  `Save ${singular}`
                : `Add ${singular}`}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

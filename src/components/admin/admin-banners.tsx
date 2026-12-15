"use client";

import React from "react";
import Image from "next/image";
import type { SanityImageSource } from "@sanity/image-url/lib/types/types";
import toast from "react-hot-toast";
import {
  Eye,
  EyeOff,
  ImagePlus,
  Images,
  Loader2,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { imageUrl } from "@/lib/image-url";
import type { AdminBanner } from "@/lib/admin-types";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const inputClass =
  "h-9 w-full rounded-[8px] border border-line bg-white px-3 text-[13px] text-ink-dark placeholder:text-ink-light focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20";

const labelClass = "mb-1 block text-[12px] font-semibold text-ink-dark";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const TITLE_MAX = 80;
const DESCRIPTION_MAX = 200;
const ALT_MAX = 120;

type BannerResponse = {
  success?: boolean;
  banner?: AdminBanner;
  error?: string;
};

type BannerDraft = {
  id?: string;
  title: string;
  description: string;
  alt: string;
  isActive: boolean;
  sortOrder: string;
  existingImage: SanityImageSource | null;
  previewImageUrl: string | null;
  imageFile: File | null;
};

const emptyBannerDraft = (nextOrder: number): BannerDraft => ({
  title: "",
  description: "",
  alt: "",
  isActive: true,
  sortOrder: String(nextOrder),
  existingImage: null,
  previewImageUrl: null,
  imageFile: null,
});

const bannerToDraft = (b: AdminBanner): BannerDraft => ({
  id: b._id,
  title: b.title ?? "",
  description: b.description ?? "",
  alt: b.alt ?? "",
  isActive: b.isActive !== false,
  sortOrder: String(b.sortOrder ?? 0),
  existingImage: b.image,
  previewImageUrl: null,
  imageFile: null,
});

const sortBanners = (list: AdminBanner[]) =>
  [...list].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));

const bannerFormData = (fields: {
  id?: string;
  title: string;
  description: string;
  alt: string;
  isActive: boolean;
  sortOrder: number;
  imageFile?: File | null;
}) => {
  const formData = new FormData();
  if (fields.id) formData.set("id", fields.id);
  formData.set("title", fields.title);
  formData.set("description", fields.description);
  formData.set("alt", fields.alt);
  formData.set("isActive", String(fields.isActive));
  formData.set("sortOrder", String(fields.sortOrder));
  if (fields.imageFile) formData.set("image", fields.imageFile);
  return formData;
};

/* Wide preview with the same text overlay as the home page hero. */
const BannerPreview = ({
  image,
  previewUrl,
  title,
  description,
  className,
}: {
  image: SanityImageSource | null;
  previewUrl: string | null;
  title?: string;
  description?: string;
  className?: string;
}) => {
  const src =
    previewUrl ||
    (image ? imageUrl(image).width(800).height(300).fit("crop").url() : "");

  return (
    <div
      className={cn(
        "relative aspect-[16/6] w-full overflow-hidden rounded-brand-md border border-line bg-ink-dark",
        className,
      )}
    >
      {src ?
        <Image
          src={src}
          alt=""
          fill
          unoptimized={Boolean(previewUrl)}
          sizes="(max-width: 640px) 100vw, 400px"
          className="object-cover"
        />
      : <div className="flex h-full w-full items-center justify-center text-white/60">
          <Images className="h-6 w-6" aria-hidden />
        </div>
      }
      {(title || description) && (
        <>
          <div className="absolute inset-0 bg-gradient-to-r from-ink-dark/75 via-ink-dark/35 to-transparent" />
          <div className="absolute inset-0 flex flex-col justify-center px-4">
            {title && (
              <p className="line-clamp-2 max-w-[75%] break-words text-[13px] font-bold leading-tight text-white">
                {title}
              </p>
            )}
            {description && (
              <p className="mt-1 line-clamp-2 max-w-[75%] break-words text-[10px] text-white/85">
                {description}
              </p>
            )}
            <span className="mt-2 inline-flex w-fit rounded-brand-pill bg-brand px-2.5 py-1 text-[9px] font-bold text-white">
              Shop now
            </span>
          </div>
        </>
      )}
    </div>
  );
};

export function AdminBannersPanel({
  banners,
  onBannersChange,
}: {
  banners: AdminBanner[];
  onBannersChange: (next: AdminBanner[]) => void;
}) {
  const [modalOpen, setModalOpen] = React.useState(false);
  const [draft, setDraft] = React.useState<BannerDraft>(() =>
    emptyBannerDraft(0),
  );
  const [formError, setFormError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [togglingId, setTogglingId] = React.useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<AdminBanner | null>(
    null,
  );
  const [deleting, setDeleting] = React.useState(false);

  const sorted = React.useMemo(() => sortBanners(banners), [banners]);
  const visibleCount = banners.filter((b) => b.isActive !== false).length;

  // Release blob preview URLs when they are replaced or the dialog closes.
  const previewUrl = draft.previewImageUrl;
  React.useEffect(() => {
    if (!previewUrl) return;
    return () => URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  const openCreate = () => {
    const nextOrder =
      banners.length ?
        Math.min(999, Math.max(...banners.map((b) => b.sortOrder ?? 0)) + 1)
      : 0;
    setDraft(emptyBannerDraft(nextOrder));
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (banner: AdminBanner) => {
    setDraft(bannerToDraft(banner));
    setFormError(null);
    setModalOpen(true);
  };

  const handleImageFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setFormError("Choose an image file.");
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setFormError("Image must be 5 MB or smaller.");
      return;
    }
    setFormError(null);
    setDraft((prev) => ({
      ...prev,
      imageFile: file,
      previewImageUrl: URL.createObjectURL(file),
    }));
  };

  const replaceBanner = (saved: AdminBanner) =>
    onBannersChange(banners.map((b) => (b._id === saved._id ? saved : b)));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = draft.title.trim();
    const sortOrder = Number(draft.sortOrder);

    if (!title) {
      setFormError("Enter a banner title.");
      return;
    }
    if (!Number.isInteger(sortOrder) || sortOrder < 0 || sortOrder > 999) {
      setFormError("Order must be a whole number from 0 to 999.");
      return;
    }
    if (!draft.id && !draft.imageFile) {
      setFormError("Please choose a banner image.");
      return;
    }

    setSaving(true);
    setFormError(null);

    try {
      const res = await fetch("/api/admin/banners", {
        method: draft.id ? "PATCH" : "POST",
        body: bannerFormData({
          id: draft.id,
          title,
          description: draft.description.trim(),
          alt: draft.alt.trim(),
          isActive: draft.isActive,
          sortOrder,
          imageFile: draft.imageFile,
        }),
      });
      const payload = (await res.json()) as BannerResponse;

      if (!res.ok || !payload.success || !payload.banner) {
        throw new Error(payload.error || "Failed to save banner");
      }

      const saved = payload.banner;
      if (draft.id) {
        replaceBanner(saved);
        toast.success(`Updated "${saved.title ?? title}"`);
      } else {
        onBannersChange([...banners, saved]);
        toast.success(`Added "${saved.title ?? title}"`);
      }
      setModalOpen(false);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to save banner";
      setFormError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  const toggleVisibility = async (banner: AdminBanner) => {
    const nextActive = banner.isActive === false;
    setTogglingId(banner._id);
    try {
      const res = await fetch("/api/admin/banners", {
        method: "PATCH",
        body: bannerFormData({
          id: banner._id,
          title: banner.title ?? "",
          description: banner.description ?? "",
          alt: banner.alt ?? "",
          isActive: nextActive,
          sortOrder: banner.sortOrder ?? 0,
        }),
      });
      const payload = (await res.json()) as BannerResponse;
      if (!res.ok || !payload.success || !payload.banner) {
        throw new Error(payload.error || "Failed to update banner");
      }
      replaceBanner(payload.banner);
      toast.success(nextActive ? "Banner is now live" : "Banner hidden");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to update banner",
      );
    } finally {
      setTogglingId(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch("/api/admin/banners", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: deleteTarget._id }),
      });
      const payload = (await res.json()) as {
        success?: boolean;
        error?: string;
      };
      if (!res.ok || !payload.success) {
        throw new Error(payload.error || "Failed to delete banner");
      }
      onBannersChange(banners.filter((b) => b._id !== deleteTarget._id));
      toast.success("Banner deleted");
      setDeleteTarget(null);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to delete banner",
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-ink-dark md:text-xl">
            Hero banners
          </h2>
          <p className="text-[12px] text-ink-light">
            Slides for the home page hero. Every banner&apos;s button links to
            the products page.{" "}
            <span className="font-semibold text-ink">
              {visibleCount} of {banners.length} live
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex h-9 items-center gap-1.5 rounded-[8px] bg-brand px-3.5 text-[12px] font-semibold text-white transition-colors hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
        >
          <Plus className="h-4 w-4" aria-hidden />
          Add banner
        </button>
      </div>

      {banners.length > 0 && visibleCount === 0 && (
        <p
          role="status"
          className="rounded-brand-md border border-amber-200 bg-amber-50/80 px-3 py-2 text-[12px] text-amber-900"
        >
          All banners are hidden, so the home page is showing the default
          slides.
        </p>
      )}

      {sorted.length === 0 ?
        <div className="flex flex-col items-center rounded-brand-lg border border-line bg-white px-6 py-14 text-center">
          <Images className="h-8 w-8 text-ink-light" aria-hidden />
          <h3 className="mt-3 text-[15px] font-semibold text-ink-dark">
            No banners yet
          </h3>
          <p className="mt-1 max-w-sm text-[13px] text-ink-light">
            The home page shows the default slides until you add one. Add your
            first banner using the button above.
          </p>
        </div>
      : <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {sorted.map((banner) => {
            const live = banner.isActive !== false;
            const busy = togglingId === banner._id;
            const name = banner.title ?? "Untitled banner";
            return (
              <article
                key={banner._id}
                className={cn(
                  "flex flex-col overflow-hidden rounded-brand-md border border-line bg-white shadow-brand-sm",
                  !live && "opacity-70",
                )}
              >
                <BannerPreview
                  image={banner.image}
                  previewUrl={null}
                  className="rounded-none border-0 border-b"
                />
                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="line-clamp-2 min-w-0 break-words text-[14px] font-bold text-ink-dark">
                      {name}
                    </h3>
                    <span
                      className={cn(
                        "shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold",
                        live ?
                          "bg-emerald-50 text-emerald-700"
                        : "bg-cream-card text-ink-light",
                      )}
                    >
                      {live ? "Live" : "Hidden"}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-2 break-words text-[12px] text-ink-light">
                    {banner.description || "No description"}
                  </p>
                  <p className="mt-2 text-[11px] font-medium text-ink">
                    Order: {banner.sortOrder ?? 0}
                  </p>

                  <div className="mt-3 flex gap-2 border-t border-line pt-3">
                    <button
                      type="button"
                      onClick={() => openEdit(banner)}
                      className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-line bg-white px-2.5 text-[12px] font-semibold text-ink-dark transition-colors hover:border-brand hover:text-brand"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void toggleVisibility(banner)}
                      disabled={busy}
                      aria-label={`${live ? "Hide" : "Show"} ${name}`}
                      className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-line bg-white px-2.5 text-[12px] font-semibold text-ink-dark transition-colors hover:border-brand hover:text-brand disabled:opacity-50"
                    >
                      {busy ?
                        <Loader2
                          className="h-3.5 w-3.5 animate-spin"
                          aria-hidden
                        />
                      : live ?
                        <EyeOff className="h-3.5 w-3.5" aria-hidden />
                      : <Eye className="h-3.5 w-3.5" aria-hidden />}
                      {live ? "Hide" : "Show"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(banner)}
                      aria-label={`Delete ${name}`}
                      className="ml-auto inline-flex h-8 items-center rounded-[8px] border border-line bg-white px-2.5 text-ink-light transition-colors hover:border-red-300 hover:text-red-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      }

      {/* Add / edit */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto border-line bg-cream-page">
          <DialogHeader>
            <DialogTitle className="text-ink-dark text-center text-lg font-medium">
              {draft.id ? "Edit banner" : "Add banner"}
            </DialogTitle>
            <DialogDescription className="text-ink-light text-xs px-8 text-center">
              The &quot;Shop now&quot; button always opens the products page.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <span className={labelClass}>Preview</span>
              <BannerPreview
                image={draft.existingImage}
                previewUrl={draft.previewImageUrl}
                title={draft.title.trim() || "Banner title"}
                description={draft.description.trim()}
              />
              <label
                htmlFor="banner-image"
                className="mt-2 inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-[8px] border border-line bg-white px-3 text-[12px] font-semibold text-ink-dark hover:border-brand hover:text-brand focus-within:ring-2 focus-within:ring-brand/40"
              >
                <ImagePlus className="h-4 w-4" aria-hidden />
                {draft.existingImage || draft.imageFile ?
                  "Replace image"
                : "Choose image *"}
                <input
                  id="banner-image"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                  onChange={handleImageFile}
                  className="sr-only"
                />
              </label>
              <p className="mt-1 text-[11px] text-ink-light">
                Wide image, around 1600×600. JPEG, PNG, WebP, GIF or AVIF, up to
                5 MB.
              </p>
            </div>

            <div>
              <label htmlFor="banner-title" className={labelClass}>
                Title *
              </label>
              <input
                id="banner-title"
                type="text"
                value={draft.title}
                maxLength={TITLE_MAX}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, title: e.target.value }))
                }
                placeholder="e.g. Your Glow. Your Secret."
                className={inputClass}
              />
              <p className="mt-1 text-right text-[11px] text-ink-light">
                {draft.title.length}/{TITLE_MAX}
              </p>
            </div>

            <div>
              <label htmlFor="banner-description" className={labelClass}>
                Description
              </label>
              <textarea
                id="banner-description"
                rows={3}
                value={draft.description}
                maxLength={DESCRIPTION_MAX}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    description: e.target.value,
                  }))
                }
                placeholder="Short supporting line shown under the title"
                className={cn(inputClass, "h-auto resize-none py-2")}
              />
              <p className="mt-1 text-right text-[11px] text-ink-light">
                {draft.description.length}/{DESCRIPTION_MAX}
              </p>
            </div>

            <div>
              <label htmlFor="banner-alt" className={labelClass}>
                Image alt text
              </label>
              <input
                id="banner-alt"
                type="text"
                value={draft.alt}
                maxLength={ALT_MAX}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, alt: e.target.value }))
                }
                placeholder="e.g. Woman applying face serum"
                className={inputClass}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="banner-order" className={labelClass}>
                  Order
                </label>
                <input
                  id="banner-order"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={999}
                  step={1}
                  value={draft.sortOrder}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      sortOrder: e.target.value,
                    }))
                  }
                  className={inputClass}
                />
                <p className="mt-1 text-[11px] text-ink-light">
                  Lower shows first.
                </p>
              </div>
              <div className="flex items-start pt-6">
                <label
                  htmlFor="banner-active"
                  className="inline-flex cursor-pointer items-center gap-2 text-[13px] font-semibold text-ink-dark"
                >
                  <input
                    id="banner-active"
                    type="checkbox"
                    checked={draft.isActive}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        isActive: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 rounded border-line accent-brand"
                  />
                  Show on home page
                </label>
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
                  "Save banner"
                : "Add banner"}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation */}
      <Dialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open && !deleting) setDeleteTarget(null);
        }}
      >
        <DialogContent className="max-w-sm border-line bg-cream-page">
          <DialogHeader>
            <DialogTitle className="text-ink-dark">Delete banner?</DialogTitle>
            <DialogDescription className="break-words text-ink-light">
              &quot;{deleteTarget?.title ?? "Untitled banner"}&quot; will be
              removed from the home page. This can&apos;t be undone. To take it
              down for now, hide it instead.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 pt-2">
            <button
              type="button"
              disabled={deleting}
              onClick={() => setDeleteTarget(null)}
              className="h-9 rounded-[8px] border border-line bg-white px-4 text-[12px] font-semibold text-ink-dark hover:border-brand disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={() => void confirmDelete()}
              className="inline-flex h-9 items-center gap-1.5 rounded-[8px] bg-red-600 px-4 text-[12px] font-semibold text-white hover:bg-red-700 disabled:opacity-60"
            >
              {deleting && (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
              )}
              {deleting ? "Deleting..." : "Delete"}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

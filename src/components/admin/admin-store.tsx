"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import toast from "react-hot-toast";
import {
  CreditCard,
  Eye,
  EyeOff,
  Loader2,
  MessageSquare,
  Pencil,
  Plus,
  Star,
  Truck,
} from "lucide-react";
import { formatNaira, formatOrderDate } from "@/lib/order-format";
import type { AdminBankAccount, AdminReview } from "@/lib/admin-types";
import { cn } from "@/lib/utils";
import { ProductThumb } from "@/components/order-shared";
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

const inputClass =
  "h-9 w-full rounded-[8px] border border-line bg-white px-3 text-[13px] text-ink-dark placeholder:text-ink-light focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20";

const labelClass = "mb-1 block text-[12px] font-semibold text-ink-dark";

/* ------------------------------------------------------------------ */
/* Store Settings + Bank Accounts Panel                                */
/* ------------------------------------------------------------------ */

type BankDraft = {
  id?: string;
  accountName: string;
  bankName: string;
  accountNumber: string;
  isActive: boolean;
  sortOrder: string;
};

const emptyBankDraft = (): BankDraft => ({
  accountName: "",
  bankName: "",
  accountNumber: "",
  isActive: true,
  sortOrder: "0",
});

export function AdminStorePanel({
  doorstepDeliveryFee,
  bankAccounts,
  onFeeChange,
  onBankAccountsChange,
}: {
  doorstepDeliveryFee: number;
  bankAccounts: AdminBankAccount[];
  onFeeChange: (nextFee: number) => void;
  onBankAccountsChange: (next: AdminBankAccount[]) => void;
}) {
  const [feeInput, setFeeInput] = React.useState(String(doorstepDeliveryFee));
  const [feeError, setFeeError] = React.useState<string | null>(null);
  const [savingFee, setSavingFee] = React.useState(false);

  const [modalOpen, setModalOpen] = React.useState(false);
  const [bankDraft, setBankDraft] = React.useState<BankDraft>(emptyBankDraft);
  const [bankError, setBankError] = React.useState<string | null>(null);
  const [savingBank, setSavingBank] = React.useState(false);
  const [togglingBankIds, setTogglingBankIds] = React.useState<
    Record<string, boolean>
  >({});

  const handleSaveFee = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number(feeInput);
    if (!Number.isFinite(parsed) || parsed < 0 || parsed > 1_000_000) {
      setFeeError("Enter a delivery fee between ₦0 and ₦1,000,000.");
      return;
    }
    setFeeError(null);
    setSavingFee(true);

    try {
      const res = await fetch("/api/admin/store", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "updateFee",
          doorstepDeliveryFee: parsed,
        }),
      });
      const data = (await res.json()) as {
        success?: boolean;
        doorstepDeliveryFee?: number;
        error?: string;
      };
      if (!res.ok || !data.success || data.doorstepDeliveryFee === undefined) {
        throw new Error(data.error || "Unable to save delivery fee");
      }

      onFeeChange(data.doorstepDeliveryFee);
      toast.success(
        `Doorstep delivery fee saved (${formatNaira(data.doorstepDeliveryFee)})`,
      );
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unable to save delivery fee";
      setFeeError(message);
      toast.error(message);
    } finally {
      setSavingFee(false);
    }
  };

  const openCreateBank = () => {
    setBankDraft(emptyBankDraft());
    setBankError(null);
    setModalOpen(true);
  };

  const openEditBank = (acct: AdminBankAccount) => {
    setBankDraft({
      id: acct._id,
      accountName: acct.accountName ?? "",
      bankName: acct.bankName ?? "",
      accountNumber: acct.accountNumber ?? "",
      isActive: acct.isActive !== false,
      sortOrder: String(acct.sortOrder ?? 0),
    });
    setBankError(null);
    setModalOpen(true);
  };

  const toggleActive = async (acct: AdminBankAccount) => {
    const nextActive = acct.isActive === false;
    setTogglingBankIds((prev) => ({ ...prev, [acct._id]: true }));

    try {
      const res = await fetch("/api/admin/store", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "toggleBank",
          id: acct._id,
          isActive: nextActive,
        }),
      });
      const data = (await res.json()) as {
        success?: boolean;
        bankAccount?: AdminBankAccount;
        error?: string;
      };
      if (!res.ok || !data.success || !data.bankAccount) {
        throw new Error(data.error || "Unable to update bank account");
      }

      onBankAccountsChange(
        bankAccounts.map((row) =>
          row._id === acct._id ? data.bankAccount! : row,
        ),
      );
      toast.success(
        `${acct.bankName ?? "Account"} ${nextActive ? "shown" : "hidden"} at checkout`,
      );
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unable to update bank account";
      toast.error(message);
    } finally {
      setTogglingBankIds((prev) => {
        const next = { ...prev };
        delete next[acct._id];
        return next;
      });
    }
  };

  const handleBankSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const accountName = bankDraft.accountName.trim();
    const bankName = bankDraft.bankName.trim();
    const accountNumber = bankDraft.accountNumber.trim();
    const sortOrder = Number(bankDraft.sortOrder || "0");

    if (!accountName || accountName.length > 80) {
      setBankError("Account name is required (max 80 characters).");
      return;
    }
    if (!bankName || bankName.length > 60) {
      setBankError("Bank name is required (max 60 characters).");
      return;
    }
    if (!/^\d{10}$/.test(accountNumber)) {
      setBankError("Account number must be a 10-digit NUBAN number.");
      return;
    }
    if (!Number.isFinite(sortOrder)) {
      setBankError("Display order must be a valid number.");
      return;
    }

    setSavingBank(true);
    setBankError(null);

    try {
      const res = await fetch("/api/admin/store", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "saveBank",
          ...(bankDraft.id ? { id: bankDraft.id } : {}),
          accountName,
          bankName,
          accountNumber,
          isActive: bankDraft.isActive,
          sortOrder,
        }),
      });
      const data = (await res.json()) as {
        success?: boolean;
        bankAccount?: AdminBankAccount;
        error?: string;
      };
      if (!res.ok || !data.success || !data.bankAccount) {
        throw new Error(data.error || "Unable to save bank account");
      }

      const saved = data.bankAccount;
      const updated =
        bankDraft.id ?
          bankAccounts.map((a) => (a._id === bankDraft.id ? saved : a))
        : [...bankAccounts, saved];

      updated.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
      onBankAccountsChange(updated);
      toast.success(
        `${bankDraft.id ? "Updated" : "Added"} ${bankName} account`,
      );
      setModalOpen(false);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unable to save bank account";
      setBankError(message);
      toast.error(message);
    } finally {
      setSavingBank(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Delivery fee card */}
      <section className="rounded-brand-lg border border-line bg-white p-5 shadow-brand-sm">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-brand-sm bg-brand-subtle text-brand">
            <Truck className="h-5 w-5" aria-hidden />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-[16px] font-bold text-ink-dark">
              Store settings · Delivery fee
            </h2>
            <p className="mt-0.5 text-[12px] text-ink-light">
              Applied to doorstep delivery orders at checkout. Self pickup is
              always free.
            </p>

            <form
              onSubmit={handleSaveFee}
              className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end"
            >
              <div className="w-full sm:max-w-[240px]">
                <label htmlFor="doorstep-fee" className={labelClass}>
                  Doorstep delivery fee (₦)
                </label>
                <input
                  id="doorstep-fee"
                  type="number"
                  min={0}
                  max={1000000}
                  value={feeInput}
                  onChange={(e) => setFeeInput(e.target.value)}
                  className={inputClass}
                />
              </div>

              <button
                type="submit"
                disabled={savingFee}
                className="inline-flex h-9 items-center gap-1.5 rounded-[8px] bg-brand px-4 text-[12px] font-semibold text-white transition-colors hover:bg-brand-hover disabled:opacity-60"
              >
                {savingFee && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
                )}
                {savingFee ? "Saving..." : "Save fee"}
              </button>
            </form>

            {feeError && (
              <p
                role="alert"
                className="mt-2 text-[12px] font-semibold text-red-700"
              >
                {feeError}
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Bank accounts section */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-ink-dark md:text-xl">
              Checkout bank accounts
            </h2>
            <p className="text-[12px] text-ink-light">
              Active accounts are shown to customers on the bank transfer
              checkout step.
            </p>
          </div>

          <button
            type="button"
            onClick={openCreateBank}
            className="inline-flex h-9 items-center gap-1.5 rounded-[8px] bg-brand px-3.5 text-[12px] font-semibold text-white transition-colors hover:bg-brand-hover"
          >
            <Plus className="h-4 w-4" aria-hidden />
            Add bank account
          </button>
        </div>

        {bankAccounts.length === 0 ?
          <div className="flex flex-col items-center rounded-brand-lg border border-line bg-white px-6 py-12 text-center">
            <CreditCard className="h-8 w-8 text-ink-light" aria-hidden />
            <h3 className="mt-3 text-[15px] font-semibold text-ink-dark">
              No bank accounts added
            </h3>
            <p className="mt-1 text-[13px] text-ink-light">
              Customers cannot complete bank transfer checkout until at least
              one active bank account is added.
            </p>
          </div>
        : <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {bankAccounts.map((acct) => {
              const active = acct.isActive !== false;
              return (
                <article
                  key={acct._id}
                  className={cn(
                    "rounded-brand-md border bg-white p-4 shadow-brand-sm transition-opacity",
                    active ? "border-line" : "border-line-light opacity-75",
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-[14px] font-bold text-ink-dark">
                          {acct.bankName ?? "Bank"}
                        </h3>
                        <span
                          className={cn(
                            "inline-flex rounded-brand-pill px-2 py-0.5 text-[10px] font-semibold",
                            active ?
                              "bg-emerald-50 text-emerald-700"
                            : "bg-cream-card text-ink-light",
                          )}
                        >
                          {active ? "Shown at checkout" : "Hidden"}
                        </span>
                      </div>
                      <p className="mt-1 font-mono text-[15px] font-bold tracking-wider text-ink-dark">
                        {acct.accountNumber ?? "—"}
                      </p>
                      <p className="mt-0.5 truncate text-[12px] text-ink-light">
                        {acct.accountName ?? "—"} · Order #{acct.sortOrder ?? 0}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        disabled={Boolean(togglingBankIds[acct._id])}
                        onClick={() => toggleActive(acct)}
                        aria-label={
                          active ?
                            `Hide ${acct.bankName ?? "account"} at checkout`
                          : `Show ${acct.bankName ?? "account"} at checkout`
                        }
                        className="rounded-[8px] border border-line bg-white p-2 text-ink-light hover:border-brand hover:text-brand disabled:opacity-50"
                      >
                        {togglingBankIds[acct._id] ?
                          <Loader2
                            className="h-3.5 w-3.5 animate-spin"
                            aria-hidden
                          />
                        : active ?
                          <Eye className="h-3.5 w-3.5" aria-hidden />
                        : <EyeOff className="h-3.5 w-3.5" aria-hidden />}
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditBank(acct)}
                        aria-label={`Edit ${acct.bankName ?? "account"}`}
                        className="rounded-[8px] border border-line bg-white p-2 text-ink-light hover:border-brand hover:text-brand"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        }
      </section>

      {/* Bank Account Dialog */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-md border-line bg-cream-page">
          <DialogHeader>
            <DialogTitle className="text-ink-dark">
              {bankDraft.id ? "Edit bank account" : "Add bank account"}
            </DialogTitle>
            <DialogDescription className="text-ink-light">
              Matches the Sanity `bankAccount` schema (10-digit NUBAN).
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleBankSubmit} className="space-y-4">
            <div>
              <label htmlFor="bank-name" className={labelClass}>
                Bank *
              </label>
              <input
                id="bank-name"
                type="text"
                maxLength={60}
                value={bankDraft.bankName}
                onChange={(e) =>
                  setBankDraft((prev) => ({
                    ...prev,
                    bankName: e.target.value,
                  }))
                }
                placeholder="e.g. Moniepoint, GTBank, Access Bank"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="acct-name" className={labelClass}>
                Account name *
              </label>
              <input
                id="acct-name"
                type="text"
                maxLength={80}
                value={bankDraft.accountName}
                onChange={(e) =>
                  setBankDraft((prev) => ({
                    ...prev,
                    accountName: e.target.value,
                  }))
                }
                placeholder="e.g. Annas Secrets Ltd"
                className={inputClass}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="acct-num" className={labelClass}>
                  10-digit account number *
                </label>
                <input
                  id="acct-num"
                  type="text"
                  inputMode="numeric"
                  maxLength={10}
                  value={bankDraft.accountNumber}
                  onChange={(e) =>
                    setBankDraft((prev) => ({
                      ...prev,
                      accountNumber: e.target.value.replace(/\D/g, ""),
                    }))
                  }
                  placeholder="0123456789"
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="acct-sort" className={labelClass}>
                  Display order
                </label>
                <input
                  id="acct-sort"
                  type="number"
                  value={bankDraft.sortOrder}
                  onChange={(e) =>
                    setBankDraft((prev) => ({
                      ...prev,
                      sortOrder: e.target.value,
                    }))
                  }
                  className={inputClass}
                />
              </div>
            </div>

            <label className="inline-flex cursor-pointer items-center gap-2 text-[12px] font-semibold text-ink-dark">
              <input
                type="checkbox"
                checked={bankDraft.isActive}
                onChange={(e) =>
                  setBankDraft((prev) => ({
                    ...prev,
                    isActive: e.target.checked,
                  }))
                }
                className="h-4 w-4 accent-brand"
              />
              Show at checkout
            </label>

            {bankError && (
              <p
                role="alert"
                className="text-[12px] font-semibold text-red-700"
              >
                {bankError}
              </p>
            )}

            <DialogFooter className="gap-2 pt-2">
              <button
                type="button"
                disabled={savingBank}
                onClick={() => setModalOpen(false)}
                className="h-9 rounded-[8px] border border-line bg-white px-4 text-[12px] font-semibold text-ink-dark hover:border-brand disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingBank}
                className="inline-flex h-9 items-center gap-1.5 rounded-[8px] bg-brand px-4 text-[12px] font-semibold text-white hover:bg-brand-hover disabled:opacity-60"
              >
                {savingBank && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
                )}
                {savingBank ?
                  "Saving..."
                : bankDraft.id ?
                  "Save account"
                : "Add account"}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Customer Reviews Panel                                              */
/* ------------------------------------------------------------------ */

export function AdminReviewsPanel({ reviews }: { reviews: AdminReview[] }) {
  const [ratingFilter, setRatingFilter] = React.useState<string>("all");

  const filtered = React.useMemo(() => {
    if (ratingFilter === "all") return reviews;
    const target = Number(ratingFilter);
    return reviews.filter((r) => r.rating === target);
  }, [reviews, ratingFilter]);

  const ratingOptions: UiFilterSelectOption[] = [
    { value: "all", label: "All ratings", meta: reviews.length },
    ...[5, 4, 3, 2, 1].map((stars) => ({
      value: String(stars),
      label: `${stars} ${stars === 1 ? "star" : "stars"}`,
    })),
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-ink-dark md:text-xl">
            Customer reviews
          </h2>
          <p className="text-[12px] text-ink-light">
            Verified product feedback submitted by signed-in shoppers. To remove
            a photo, open the review in Sanity Studio.
          </p>
        </div>

        <UiFilterSelect
          value={ratingFilter}
          onChange={setRatingFilter}
          options={ratingOptions}
          label="Filter reviews by rating"
          align="end"
          className="text-[12px] font-semibold"
        />
      </div>

      {filtered.length === 0 ?
        <div className="flex flex-col items-center rounded-brand-lg border border-line bg-white px-6 py-14 text-center">
          <MessageSquare className="h-8 w-8 text-ink-light" aria-hidden />
          <h3 className="mt-3 text-[15px] font-semibold text-ink-dark">
            No reviews found
          </h3>
          <p className="mt-1 text-[13px] text-ink-light">
            {reviews.length === 0 ?
              "Customer product reviews will appear here."
            : "No reviews match this star rating."}
          </p>
        </div>
      : <div className="space-y-3">
          {filtered.map((review) => (
            <article
              key={review._id}
              className="rounded-brand-md border border-line bg-white p-4 shadow-brand-sm"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex min-w-0 items-start gap-3">
                  <ProductThumb item={{ product: review.product }} size="sm" />
                  <div className="min-w-0">
                    {review.product?.slug ?
                      <Link
                        href={`/product/${review.product.slug}`}
                        className="line-clamp-1 text-[13px] font-bold capitalize text-ink-dark hover:text-brand"
                      >
                        {review.product.name ?? "Product"}
                      </Link>
                    : <p className="text-[13px] font-bold text-ink-dark">
                        {review.product?.name ?? "Product"}
                      </p>
                    }
                    <p className="mt-0.5 text-[12px] text-ink-light">
                      By{" "}
                      <span className="font-semibold text-ink">
                        {review.userName ?? "Customer"}
                      </span>{" "}
                      · {formatOrderDate(review.createdAt)}
                    </p>
                  </div>
                </div>

                <div
                  className="flex shrink-0 items-center gap-0.5"
                  aria-label={`${review.rating ?? 0} out of 5 stars`}
                >
                  {Array.from({ length: 5 }).map((_, idx) => (
                    <Star
                      key={idx}
                      className={cn(
                        "h-4 w-4",
                        idx < (review.rating ?? 0) ?
                          "fill-amber-400 text-amber-400"
                        : "text-line",
                      )}
                      aria-hidden
                    />
                  ))}
                </div>
              </div>

              {review.comment && (
                <p className="mt-3 break-words rounded-[8px] bg-cream-page px-3 py-2 text-[13px] text-ink">
                  {review.comment}
                </p>
              )}

              {review.images && review.images.length > 0 && (
                <ul
                  className="mt-3 flex flex-wrap gap-2"
                  aria-label={`${review.images.length} review photos`}
                >
                  {review.images.map((image, idx) => (
                    <li key={image._key}>
                      <a
                        href={image.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Open photo ${idx + 1} in a new tab`}
                        className="relative block h-14 w-14 overflow-hidden rounded-[8px] border border-line bg-cream-page transition-opacity hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
                      >
                        <Image
                          src={image.url}
                          alt=""
                          fill
                          sizes="56px"
                          className="object-cover"
                        />
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </article>
          ))}
        </div>
      }
    </div>
  );
}

/** Returns the active selling price, ignoring invalid/expired discount values. */
export function getEffectivePrice(product: {
  price?: number | null;
  discountPrice?: number | null;
}): number {
  const originalPrice = product.price ?? 0;
  const discountPrice = product.discountPrice;
  return (
      typeof discountPrice === "number" &&
        Number.isFinite(discountPrice) &&
        discountPrice >= 0 &&
        discountPrice < originalPrice
    ) ?
      discountPrice
    : originalPrice;
}

export function hasValidDiscount(product: {
  price?: number | null;
  discountPrice?: number | null;
}): boolean {
  return getEffectivePrice(product) !== (product.price ?? 0);
}

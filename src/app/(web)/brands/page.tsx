import CollectionListing from "@/components/collection-listing";

export default function BrandsPage() {
  return (
    <CollectionListing
      source="brands"
      label="Brands"
      singular="brand"
      plural="brands"
      eyebrow="Trusted names"
      title="Our Brands."
      description="Every brand we stock, in one place. Pick one to see all of its products."
      basePath="/brands"
      cardSubtitle="Shop the brand"
    />
  );
}

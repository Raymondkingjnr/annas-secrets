import CollectionListing from "@/components/collection-listing";

// Categories ("Categories"). Each card opens /products/[slug].
export default function CategoriesPage() {
  return (
    <CollectionListing
      source="categories"
      label="Categories"
      singular="category"
      plural="categories"
      eyebrow="Shop by concern"
      title="Our Categories."
      description="Find the right routine for your skin. Pick a category to see every product in it."
      basePath="/products"
      cardSubtitle="Shop the collection"
    />
  );
}

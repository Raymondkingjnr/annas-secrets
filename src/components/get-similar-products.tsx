import { getSimilarProducts } from "@/lib/api";
import ProductCard from "./product-card";
import SectionHeader, { cardGridClass } from "./section-header";

interface Props {
  categoryRefs: string[];
  currentProductId: string;
}

// "You may also like": up to 5 products from the same categories.
const GetSimilarProducts = async ({
  categoryRefs,
  currentProductId,
}: Props) => {
  if (categoryRefs.length === 0) return null;
  const products = await getSimilarProducts(categoryRefs, currentProductId);
  if (!products.length) return null;

  return (
    <section>
      <SectionHeader title="You may also like" href="/products" />
      <div className={cardGridClass}>
        {products.map((item) => (
          <ProductCard key={item._id} product={item} />
        ))}
      </div>
    </section>
  );
};

export default GetSimilarProducts;

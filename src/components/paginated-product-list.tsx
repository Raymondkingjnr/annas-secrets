"use client";

import React from "react";
import ProductCard from "@/components/product-card";
import ShopPagination from "@/components/shop-pagination";
import { cardGridClass } from "@/components/section-header";
import { Product } from "../../sanity.types";

const ITEMS_PER_PAGE = 10;

// Client-side paging for a list that is already loaded
// (single brand page, single category page).
const PaginatedProductList = ({ products }: { products: Product[] }) => {
  const [page, setPage] = React.useState(1);
  const topRef = React.useRef<HTMLDivElement>(null);

  const totalPages = Math.max(1, Math.ceil(products.length / ITEMS_PER_PAGE));
  const currentPage = Math.min(page, totalPages);

  const visible = products.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE,
  );

  const changePage = (next: number) => {
    setPage(Math.min(Math.max(next, 1), totalPages));
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div ref={topRef} className="scroll-mt-40">
      <div className={cardGridClass}>
        {visible.map((product) => (
          <ProductCard key={product._id} product={product} />
        ))}
      </div>

      <ShopPagination
        page={currentPage}
        totalPages={totalPages}
        onChange={changePage}
        totalItems={products.length}
        pageSize={ITEMS_PER_PAGE}
        itemLabel="products"
      />
    </div>
  );
};

export default PaginatedProductList;

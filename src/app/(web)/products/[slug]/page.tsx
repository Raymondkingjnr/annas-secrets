import { getSingleCategory, getProductsByCategory } from "@/lib/api";
import { imageUrl } from "@/lib/image-url";
import { notFound } from "next/navigation";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import Link from "next/link";
import PaginatedProductList from "@/components/paginated-product-list";

async function Category({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  if (!slug) notFound();

  const [category, products] = await Promise.all([
    getSingleCategory(slug),
    getProductsByCategory(slug),
  ]);

  if (!category) notFound();

  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 md:px-6 mt-7">
      <div className="  pb-5 max-w-[1550px] mx-auto pl-5">
        <Breadcrumb className=" ">
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link href="/" className=" font-bold text-sm">
                  Home
                </Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link href="/service" className=" font-bold text-sm">
                  Categories
                </Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link href="#" className=" font-bold text-sm">
                  {category.name ?? ""}
                </Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </div>
      <div
        className="  mb-10 border  rounded-xl bg-contain bg-no-repeat bg-center px-5 py-28 flex items-center justify-center"
        style={{
          backgroundImage:
            category.image ?
              `linear-gradient(rgba(0,0,0,0.4), rgba(0,0,0,0.4)), url(${imageUrl(
                category.image,
              ).url()})`
            : undefined,
        }}
      >
        <h3 className="text-[#f6f5f2] text-center capitalize text-2xl md:text-5xl md:leading-[4rem] font-extrabold tracking-wide">
          {category.name}
        </h3>
      </div>

      <div className="container py-8 mx-auto px-4">
        {products.length === 0 ?
          <p className="text-center text-gray-500 text-2xl md:text-5xl md:leading-[4rem] font-extrabold tracking-wide">
            No products found in this category.
          </p>
        : <PaginatedProductList products={products} />}
      </div>
    </div>
  );
}

export default Category;

import { TrolleyIcon } from "@sanity/icons";
import { defineField, defineType } from "sanity";

export default defineType({
  name: "product",
  title: "product",
  type: "document",
  icon: TrolleyIcon,
  fields: [
    defineField({
      name: "name",
      title: "name",
      type: "string",
      validation: (Rule) => Rule.required().error("Required"),
    }),
    defineField({
      name: "slug",
      title: "Slug",
      type: "slug",
      options: {
        source: "name",
        maxLength: 96,
      },
      validation: (Rule) => Rule.required().error("Required"),
    }),
    defineField({
      name: "topSales",
      title: "top sales",
      type: "boolean",
      initialValue: false,
    }),
    defineField({
      name: "featuredProduct",
      title: "featured Product",
      type: "boolean",
      initialValue: false,
    }),
    defineField({
      name: "newArrival",
      title: "new Arrival",
      type: "boolean",
      initialValue: false,
    }),
    defineField({
      title: "Image",
      name: "image",
      type: "image",
      options: {
        hotspot: true, // <-- Defaults to false
      },
      validation: (Rule) => Rule.required().error("Required"),
    }),
    defineField({
      title: "description",
      name: "description",
      type: "text",
    }),
    defineField({
      title: "Price",
      name: "price",
      type: "number",
      description: "Regular/original price in Nigerian naira.",
      validation: (Rule) => Rule.required().error("Required"),
    }),
    defineField({
      title: "Discount price",
      name: "discountPrice",
      type: "number",
      description:
        "Optional sale price in Nigerian naira. Must be lower than the regular price.",
      validation: (Rule) =>
        Rule.min(0).custom((discountPrice, context) => {
          if (discountPrice === undefined || discountPrice === null) {
            return true;
          }
          const regularPrice = (
            context.document as { price?: number } | undefined
          )?.price;
          return (
              typeof regularPrice === "number" && discountPrice < regularPrice
            ) ?
              true
            : "Discount price must be lower than the regular price.";
        }),
    }),
    defineField({
      title: "Size",
      name: "size",
      type: "string",
      description:
        "Pack size shown on the product card next to the favourite button, e.g. 200ml, 50g, 30 capsules.",
      validation: (Rule) => Rule.max(20).warning("Keep it short, e.g. 200ml"),
    }),
    defineField({
      title: "Stock",
      name: "stock",
      type: "number",
      validation: (Rule) => Rule.required().error("Required"),
    }),

    defineField({
      name: "categories",
      title: "Categories",
      type: "array",
      of: [{ type: "reference", to: { type: "category" } }],
      validation: (Rule) => Rule.required().error("Required"),
    }),
    defineField({
      name: "brand",
      title: "Brand",
      type: "reference",
      to: { type: "brands" },
      // validation: (Rule) => Rule.required().error("Required"),
    }),
  ],
});

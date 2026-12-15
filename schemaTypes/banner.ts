import { ImageIcon } from "@sanity/icons";
import { defineField, defineType } from "sanity";

// Home page hero slides. The CTA button always links to /products.
export default defineType({
  name: "banner",
  title: "Banners",
  type: "document",
  icon: ImageIcon,
  fields: [
    defineField({
      name: "image",
      title: "Image",
      type: "image",
      description: "Banner background image. Use a wide image (e.g. 1600×600).",
      options: {
        hotspot: true,
      },
      fields: [
        defineField({
          name: "alt",
          title: "Alt text",
          type: "string",
          description: "Short description of the image for screen readers.",
          validation: (Rule) =>
            Rule.max(120).warning("Keep it under 120 characters"),
        }),
      ],
      validation: (Rule) => Rule.required().error("Required"),
    }),
    defineField({
      name: "title",
      title: "Title",
      type: "string",
      description: "Main heading shown on the banner.",
      validation: (Rule) =>
        Rule.required()
          .error("Required")
          .max(80)
          .warning("Keep the title short"),
    }),
    defineField({
      name: "description",
      title: "Description",
      type: "text",
      rows: 3,
      description: "Supporting text shown under the title.",
      validation: (Rule) =>
        Rule.max(200).warning("Keep it under 200 characters"),
    }),
    defineField({
      name: "isActive",
      title: "Show on home page",
      type: "boolean",
      description: "Turn off to hide this banner without deleting it.",
      initialValue: true,
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: "sortOrder",
      title: "Order",
      type: "number",
      description: "Lower numbers show first in the hero slider.",
      initialValue: 0,
      validation: (Rule) => Rule.required().integer().min(0).max(999),
    }),
  ],
  orderings: [
    {
      title: "Slider order",
      name: "sortOrderAsc",
      by: [
        { field: "sortOrder", direction: "asc" },
        { field: "_createdAt", direction: "desc" },
      ],
    },
  ],
  preview: {
    select: {
      title: "title",
      description: "description",
      isActive: "isActive",
      media: "image",
    },
    prepare: ({ title, description, isActive, media }) => ({
      title: title ?? "Untitled banner",
      subtitle: `${isActive === false ? "Hidden · " : ""}${description ?? ""}`,
      media,
    }),
  },
});

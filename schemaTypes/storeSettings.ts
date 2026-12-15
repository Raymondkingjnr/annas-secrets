import { CogIcon } from "@sanity/icons";
import { defineField, defineType } from "sanity";

// Single "Store settings" document (fixed id "storeSettings", see sanity.config.ts).
export default defineType({
  name: "storeSettings",
  title: "Store settings",
  type: "document",
  icon: CogIcon,
  fields: [
    defineField({
      name: "doorstepDeliveryFee",
      title: "Doorstep delivery fee (₦)",
      type: "number",
      description:
        "Added to every doorstep delivery order at checkout. Self pickup is always free.",
      initialValue: 3500,
      validation: (Rule) => Rule.required().min(0).max(1_000_000),
    }),
  ],
  preview: {
    prepare: () => ({ title: "Store settings" }),
  },
});

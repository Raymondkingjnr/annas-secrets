import { CreditCardIcon } from "@sanity/icons";
import { defineField, defineType } from "sanity";

// Bank accounts customers can pay into by transfer. Every active account is
// listed on the checkout payment step, sorted by "Display order".
export default defineType({
  name: "bankAccount",
  title: "Bank accounts",
  type: "document",
  icon: CreditCardIcon,
  fields: [
    defineField({
      name: "accountName",
      title: "Account name",
      type: "string",
      description:
        "Exactly as it appears on the account, e.g. Annas Secrets Ltd",
      validation: (Rule) => Rule.required().max(80),
    }),
    defineField({
      name: "bankName",
      title: "Bank",
      type: "string",
      description: "e.g. Moniepoint, GTBank, Access Bank",
      validation: (Rule) => Rule.required().max(60),
    }),
    defineField({
      name: "accountNumber",
      title: "Account number",
      type: "string",
      description: "10-digit NUBAN account number",
      validation: (Rule) =>
        Rule.required().regex(/^\d{10}$/, { name: "10-digit account number" }),
    }),
    defineField({
      name: "isActive",
      title: "Show at checkout",
      type: "boolean",
      description: "Turn off to hide this account without deleting it.",
      initialValue: true,
    }),
    defineField({
      name: "sortOrder",
      title: "Display order",
      type: "number",
      description: "Lower numbers are shown first.",
      initialValue: 0,
    }),
  ],
  orderings: [
    {
      title: "Display order",
      name: "sortOrderAsc",
      by: [{ field: "sortOrder", direction: "asc" }],
    },
  ],
  preview: {
    select: {
      title: "bankName",
      accountNumber: "accountNumber",
      accountName: "accountName",
      isActive: "isActive",
    },
    prepare({ title, accountNumber, accountName, isActive }) {
      return {
        title: `${title ?? "Bank"} · ${accountNumber ?? ""}`,
        subtitle: `${accountName ?? ""}${isActive === false ? " (hidden)" : ""}`,
      };
    },
  },
});

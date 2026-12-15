import { redirect } from "next/navigation";

// Payment is now step 2 of /checkout. Kept so old links and bookmarks still work.
export default function PaymentPage() {
  redirect("/checkout");
}

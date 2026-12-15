import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { getClientOrder } from "@/lib/api";
import { cn } from "@/lib/utils";
import { containerClass } from "@/components/section-header";
import OrderHistory from "@/components/order-details";
import OrderEmptyState from "@/components/order-empty-state";

async function OrderPage() {
  const { userId } = await auth();
  if (!userId) redirect("/");

  let orders: IOrderHistory[] = [];
  let failed = false;
  try {
    orders = (await getClientOrder(userId)) ?? [];
  } catch (error) {
    console.error("Failed to load orders", error);
    failed = true;
  }

  const hasOrders = !failed && orders.length > 0;

  return (
    // At least one full screen tall; the empty state grows to fill it.
    <div className="flex min-h-screen flex-col bg-white pb-16">
      <div
        className={cn(
          containerClass,
          "flex w-full max-w-[1100px] flex-1 flex-col pt-6 md:pt-10",
        )}
      >
        <div className="flex items-baseline justify-between gap-4 border-b border-line-light pb-4">
          <h1 className="text-lg font-bold tracking-tight text-ink-dark">
            My Orders
          </h1>
          {hasOrders && (
            <p className="text-[12px] text-ink-light">
              {orders.length} {orders.length === 1 ? "order" : "orders"}
            </p>
          )}
        </div>

        {hasOrders ?
          <div className="mt-6">
            <OrderHistory orders={orders} />
          </div>
        : <OrderEmptyState variant={failed ? "error" : "empty"} />}
      </div>
    </div>
  );
}

export default OrderPage;

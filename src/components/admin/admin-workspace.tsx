"use client";

import React from "react";
import {
  Bot,
  X,
  CreditCard,
  Images,
  MessageSquare,
  Package,
  Menu,
  ShieldAlert,
  ShoppingBag,
  Sparkles,
  Tag,
} from "lucide-react";
import type { AdminOrder } from "@/lib/admin-orders";
import type {
  AdminBankAccount,
  AdminBanner,
  AdminProduct,
  AdminStudioData,
  AdminTaxonomyItem,
} from "@/lib/admin-types";
import { cn } from "@/lib/utils";
import AdminOrders from "@/components/admin/admin-orders";
import {
  AdminProductsPanel,
  AdminTaxonomyPanel,
} from "@/components/admin/admin-catalog";
import {
  AdminReviewsPanel,
  AdminStorePanel,
} from "@/components/admin/admin-store";
import { AdminBannersPanel } from "@/components/admin/admin-banners";
import AdminAgentChat from "@/components/admin/agent/admin-agent-chat";

type TabId =
  | "assistant"
  | "orders"
  | "products"
  | "categories"
  | "brands"
  | "banners"
  | "store"
  | "reviews";

export default function AdminWorkspace({
  initialData,
}: {
  initialData: AdminStudioData;
}) {
  const [activeTab, setActiveTab] = React.useState<TabId>("orders");
  const [sidebarOpen, setSidebarOpen] = React.useState(false);
  // Keep the assistant mounted after first open so switching tabs keeps the chat.
  const [assistantOpened, setAssistantOpened] = React.useState(false);
  const [orders, setOrders] = React.useState<AdminOrder[]>(initialData.orders);
  const [products, setProducts] = React.useState<AdminProduct[]>(
    initialData.products,
  );
  const [categories, setCategories] = React.useState<AdminTaxonomyItem[]>(
    initialData.categories,
  );
  const [brands, setBrands] = React.useState<AdminTaxonomyItem[]>(
    initialData.brands,
  );
  const [bankAccounts, setBankAccounts] = React.useState<AdminBankAccount[]>(
    initialData.bankAccounts,
  );
  const [banners, setBanners] = React.useState<AdminBanner[]>(
    initialData.banners,
  );
  const [deliveryFee, setDeliveryFee] = React.useState<number>(
    initialData.doorstepDeliveryFee,
  );

  const tabs: {
    id: TabId;
    label: string;
    count?: number;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    {
      id: "assistant",
      label: "Assistant",
      icon: Bot,
    },
    {
      id: "orders",
      label: "Orders",
      count: orders.length,
      icon: ShoppingBag,
    },
    {
      id: "products",
      label: "Products",
      count: products.length,
      icon: Package,
    },
    {
      id: "categories",
      label: "Categories",
      count: categories.length,
      icon: Tag,
    },
    {
      id: "brands",
      label: "Brands",
      count: brands.length,
      icon: Sparkles,
    },
    {
      id: "banners",
      label: "Banners",
      count: banners.length,
      icon: Images,
    },
    {
      id: "store",
      label: "Store & Bank",
      count: bankAccounts.length,
      icon: CreditCard,
    },
    {
      id: "reviews",
      label: "Reviews",
      count: initialData.reviews.length,
      icon: MessageSquare,
    },
  ];

  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 py-6 md:px-6 md:py-8">
      {/* Workspace intro + notices */}
      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-3">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open admin navigation"
            aria-expanded={sidebarOpen}
            aria-controls="admin-section-sidebar"
            className="mt-1 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-brand-sm border border-line bg-white text-ink-dark shadow-brand-sm transition-colors hover:border-brand hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 lg:hidden"
          >
            <Menu className="h-5 w-5" aria-hidden />
          </button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-ink-dark md:text-[28px]">
              Store Management
            </h1>
            <p className="mt-0.5 text-[13px] text-ink-light">
              Manage orders, products, categories, brands, home page banners,
              delivery settings, and reviews.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-2 rounded-brand-md border border-amber-200 bg-amber-50/80 px-3 py-2 text-[12px] text-amber-900 lg:max-w-md">
          <ShieldAlert
            className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
            aria-hidden
          />
          <p>
            <span className="font-semibold">Temporary access mode:</span> any
            signed-in Clerk user can view and save changes directly to Sanity.
            Restrict this route to admin roles before production.
          </p>
        </div>
      </div>

      <div className="flex items-start gap-5 lg:gap-7">
        {sidebarOpen && (
          <button
            type="button"
            aria-label="Close admin navigation"
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 z-40 bg-ink-dark/40 lg:hidden"
          />
        )}

        <aside
          id="admin-section-sidebar"
          aria-label="Admin sections"
          className={cn(
            "fixed inset-y-0 left-0 z-50 w-[min(84vw,300px)] overflow-y-auto border-r border-line bg-cream-page p-5 shadow-brand-lg transition-transform duration-300 ease-out lg:sticky lg:top-20 lg:z-10 lg:my-2 lg:block lg:w-64 lg:shrink-0 lg:translate-x-0 lg:rounded-brand-lg lg:border lg:p-4 lg:shadow-brand-sm",
            sidebarOpen ? "translate-x-0" : (
              "-translate-x-full lg:translate-x-0"
            ),
          )}
        >
          <div className="mb-4 flex items-center justify-between lg:hidden">
            <p className="text-sm font-bold text-ink-dark">Admin sections</p>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close admin navigation"
              className="flex h-9 w-9 items-center justify-center rounded-brand-sm border border-line bg-white text-ink-dark"
            >
              <X className="h-4 w-4" aria-hidden />
            </button>
          </div>
          <nav className="flex flex-col gap-1.5">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id);
                    if (tab.id === "assistant") setAssistantOpened(true);
                    setSidebarOpen(false);
                  }}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-brand-sm px-3 py-2.5 text-left text-[13px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
                    active ?
                      "bg-brand text-white shadow-brand-sm"
                    : "text-ink hover:bg-white hover:text-brand",
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden />
                  <span className="min-w-0 flex-1 truncate">{tab.label}</span>
                  {tab.count !== undefined && (
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-[10px] font-bold leading-none",
                        active ?
                          "bg-white/20 text-white"
                        : "bg-cream-card text-ink-dark",
                      )}
                    >
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        <section className="min-w-0 flex-1">
          {assistantOpened && (
            <div hidden={activeTab !== "assistant"}>
              <AdminAgentChat />
            </div>
          )}

          {activeTab === "orders" && (
            <AdminOrders
              initialOrders={orders}
              embedded
              onOrdersChange={setOrders}
            />
          )}

          {activeTab === "products" && (
            <AdminProductsPanel
              products={products}
              categories={categories}
              brands={brands}
              onProductsChange={setProducts}
            />
          )}

          {activeTab === "categories" && (
            <AdminTaxonomyPanel
              kind="category"
              items={categories}
              onItemsChange={setCategories}
            />
          )}

          {activeTab === "brands" && (
            <AdminTaxonomyPanel
              kind="brand"
              items={brands}
              onItemsChange={setBrands}
            />
          )}

          {activeTab === "banners" && (
            <AdminBannersPanel banners={banners} onBannersChange={setBanners} />
          )}

          {activeTab === "store" && (
            <AdminStorePanel
              doorstepDeliveryFee={deliveryFee}
              bankAccounts={bankAccounts}
              onFeeChange={setDeliveryFee}
              onBankAccountsChange={setBankAccounts}
            />
          )}

          {activeTab === "reviews" && (
            <AdminReviewsPanel reviews={initialData.reviews} />
          )}
        </section>
      </div>
    </div>
  );
}

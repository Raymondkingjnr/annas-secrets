"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import useSWR from "swr";
import {
  ChevronDown,
  Heart,
  LayoutDashboard,
  LayoutGrid,
  MapPin,
  Menu,
  MessageCircle,
  Phone,
  ShoppingCart,
  UserRound,
  X,
} from "lucide-react";
import {
  ClerkLoaded,
  SignedIn,
  SignInButton,
  UserButton,
  useUser,
} from "@clerk/nextjs";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { brandImage } from "@/asset";
import { getCategory } from "@/lib/api";
import { imageUrl } from "@/lib/image-url";
import { useHydrated } from "@/lib/use-hydrated";
import { getEffectivePrice } from "@/lib/product-pricing";
import { STORE } from "@/lib/store-info";
import { currencyFormatter } from "@/utilis/formatter";
import useBasketStore from "@/store/store";
import useFavoritesStore from "@/store/favorites";
import SearchInput from "./Search-input";
import { naira_sign } from "./product-card";
import type { CardCategory } from "./collection-card";
import { containerClass } from "./section-header";

// Store management screen; any signed-in user can open it.
const ADMIN_HREF = "/admin-studio-annesecret";

const WHATSAPP = STORE.whatsapp;
const PHONE = STORE.phone;
const ADDRESS = STORE.address;

const navLinks = [
  { title: "Shop all", href: "/products" },
  { title: "Categories", href: "/service" },
  { title: "Brands", href: "/brands" },
  { title: "Favourites", href: "/favorites" },
  { title: "My orders", href: "/order", auth: true },
];

const iconLink =
  "flex items-center gap-1.5 text-ink transition-colors hover:text-brand";

const Badge = ({ value }: { value: number }) =>
  value > 0 ?
    <span className="absolute -right-2 -top-2 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-brand px-1 text-[10px] font-bold leading-none text-white">
      {value > 99 ? "99+" : value}
    </span>
  : null;

const Header = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const { user } = useUser();
  const hydrated = useHydrated();

  const { data: categories } = useSWR("get/categories", getCategory);

  const itemCount = useBasketStore((s) =>
    s.items.reduce((acc, item) => acc + item.quantity, 0),
  );
  const cartTotal = useBasketStore((s) =>
    s.items.reduce(
      (acc, item) => acc + getEffectivePrice(item.product) * item.quantity,
      0,
    ),
  );
  const favoritesCount = useFavoritesStore((s) => s.items.length);

  // Close the drawer with Escape and stop the page scrolling behind it.
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) =>
      e.key === "Escape" && setMenuOpen(false);
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [menuOpen]);

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="sticky top-0 z-50 w-full bg-white">
      {/* Top info strip */}
      <div className="border-b border-line bg-cream-nav">
        <div
          className={`${containerClass} flex h-10 items-center justify-between gap-4 text-[12px] font-medium text-ink md:h-12`}
        >
          <p className="hidden truncate text-ink-dark md:block">
            Your body. Your confidence.
          </p>
          <div className="hidden items-center gap-6 md:flex">
            <span className="flex items-center gap-1.5">
              <MapPin className="h-4 w-4 shrink-0 text-brand" aria-hidden />
              {ADDRESS}
            </span>
            <a
              href={WHATSAPP.href}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 transition-colors hover:text-brand"
            >
              <MessageCircle
                className="h-4 w-4 shrink-0 text-brand"
                aria-hidden
              />
              WhatsApp: {WHATSAPP.label}
            </a>
          </div>
          <a
            href={PHONE.href}
            className="flex shrink-0 items-center gap-1.5 text-ink-dark transition-colors hover:text-brand"
          >
            <Phone className="h-3.5 w-3.5 shrink-0" aria-hidden />
            Call us: {PHONE.label}
          </a>
          <a
            href={WHATSAPP.href}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 text-brand md:hidden"
          >
            <MessageCircle className="h-3.5 w-3.5" aria-hidden />
            WhatsApp
          </a>
        </div>
      </div>

      {/* Main bar */}
      <div className="border-b border-line-light bg-white">
        <div
          className={`${containerClass} flex h-16 items-center gap-3 md:h-[72px] md:gap-4`}
        >
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Open menu"
            aria-expanded={menuOpen}
            className="shrink-0 rounded-lg p-1.5 text-ink transition-colors hover:bg-brand-subtle hover:text-brand md:hidden"
          >
            <Menu className="h-[22px] w-[22px]" aria-hidden />
          </button>

          <Link
            href="/"
            aria-label="Annas Secrets home"
            className="flex shrink-0 items-center gap-2"
          >
            <Image
              src={brandImage}
              width={44}
              height={44}
              alt=""
              className="h-10 w-10 rounded-full md:h-11 md:w-11"
              priority
            />
            <span className="hidden text-lg font-bold text-ink-dark sm:block">
              Annas Secrets
            </span>
          </Link>

          {/* Categories */}
          <div className="hidden shrink-0 md:block">
            <DropdownMenu>
              <DropdownMenuTrigger className="group flex h-10 items-center gap-1.5 rounded-lg border border-line px-3.5 text-[13px] font-medium text-ink outline-none transition-all duration-200 hover:border-brand hover:bg-brand-subtle hover:text-brand data-[state=open]:border-brand data-[state=open]:text-brand">
                <LayoutGrid className="h-4 w-4" aria-hidden />
                Categories
                <ChevronDown
                  className="h-4 w-4 transition-transform duration-300 group-data-[state=open]:rotate-180"
                  aria-hidden
                />
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="start"
                sideOffset={8}
                className="w-[min(520px,90vw)] overflow-hidden rounded-xl border-line p-0 shadow-brand-lg"
              >
                <div className="border-b border-line-light px-4 py-3">
                  <p className="text-[15px] font-semibold text-ink-dark">
                    Categories
                  </p>
                </div>
                <div className="grid max-h-[min(62vh,480px)] grid-cols-2 gap-2 overflow-y-auto p-3">
                  {((categories ?? []) as CardCategory[]).map((category) => (
                    <Link
                      key={category._id}
                      href={`/products/${category.slug?.current ?? ""}`}
                      className="group/item flex items-center gap-3 rounded-xl border border-line bg-white p-2.5 transition-all hover:border-brand hover:bg-brand-subtle active:scale-[0.99]"
                    >
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-cream-card">
                        {category.image ?
                          <Image
                            src={imageUrl(category.image).url()}
                            alt=""
                            width={44}
                            height={44}
                            className="h-11 w-11 object-cover"
                          />
                        : <LayoutGrid
                            className="h-5 w-5 text-brand"
                            aria-hidden
                          />
                        }
                      </span>
                      <span className="min-w-0 flex-1 truncate text-[13px] font-bold capitalize text-ink-dark group-hover/item:text-brand">
                        {category.name}
                      </span>
                    </Link>
                  ))}
                  {!categories && (
                    <p className="col-span-2 px-1 py-2 text-sm text-ink-light">
                      Loading categories…
                    </p>
                  )}
                </div>
                <div className="flex items-center justify-between border-t border-line-light px-4 py-2.5 text-[13px] font-semibold">
                  <Link href="/products" className="text-brand hover:underline">
                    Shop all products →
                  </Link>
                  <Link href="/brands" className="text-ink hover:text-brand">
                    Browse brands →
                  </Link>
                </div>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          {/* Search */}
          <div className="hidden flex-1 md:flex">
            <SearchInput />
          </div>

          {/* Actions */}
          <div className="ml-auto flex shrink-0 items-center gap-4 md:ml-0 lg:gap-5">
            <ClerkLoaded>
              {user ?
                <SignedIn>
                  <div className="flex items-center gap-2">
                    <UserButton>
                      <UserButton.MenuItems>
                        <UserButton.Link
                          label="Admin Studio"
                          labelIcon={
                            <LayoutDashboard className="h-4 w-4" aria-hidden />
                          }
                          href={ADMIN_HREF}
                        />
                      </UserButton.MenuItems>
                    </UserButton>
                    <Link
                      href="/order"
                      className="hidden text-[13px] font-medium text-ink transition-colors hover:text-brand lg:block"
                    >
                      My orders
                    </Link>
                  </div>
                </SignedIn>
              : <SignInButton>
                  <button type="button" className={iconLink}>
                    <UserRound className="h-5 w-5 shrink-0" aria-hidden />
                    <span className="hidden text-[13px] font-medium lg:block">
                      Sign in
                    </span>
                  </button>
                </SignInButton>
              }
            </ClerkLoaded>

            <Link
              href="/products"
              className="hidden items-center rounded-full bg-brand px-3 py-1.5 text-[12px] font-bold uppercase tracking-wide text-white transition-colors hover:bg-brand-hover lg:inline-flex"
            >
              Shop all
            </Link>

            <Link
              href="/favorites"
              aria-label={`Favourites${hydrated && favoritesCount ? `, ${favoritesCount} items` : ""}`}
              className={`${iconLink} hidden md:flex`}
            >
              <span className="relative">
                <Heart className="h-5 w-5 shrink-0" aria-hidden />
                <Badge value={hydrated ? favoritesCount : 0} />
              </span>
            </Link>

            <Link
              href="/cart-page"
              aria-label={`Cart${hydrated && itemCount ? `, ${itemCount} items` : ""}`}
              className={iconLink}
            >
              <span className="relative">
                <ShoppingCart className="h-5 w-5 shrink-0" aria-hidden />
                <Badge value={hydrated ? itemCount : 0} />
              </span>
              <span className="ml-1 hidden text-left lg:block">
                <span className="mb-0.5 block text-[10px] leading-none text-ink-light">
                  Cart
                </span>
                <span className="block text-[13px] font-semibold leading-tight text-ink-dark">
                  {naira_sign} {currencyFormatter(hydrated ? cartTotal : 0)}
                </span>
              </span>
            </Link>
          </div>
        </div>

        {/* Mobile search */}
        <div className={`${containerClass} pb-3 md:hidden`}>
          <SearchInput />
        </div>
      </div>

      {/* Mobile drawer */}
      {menuOpen && (
        <div
          className="fixed inset-0 z-[60] md:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
        >
          <button
            type="button"
            aria-label="Close menu"
            onClick={closeMenu}
            className="absolute inset-0 bg-ink-dark/40"
          />
          <nav className="absolute inset-y-0 left-0 flex w-[85%] max-w-sm flex-col overflow-y-auto bg-white shadow-brand-lg">
            <div className="flex items-center justify-between border-b border-line-light px-4 py-4">
              <span className="text-lg font-bold text-ink-dark">Menu</span>
              <button
                type="button"
                onClick={closeMenu}
                aria-label="Close menu"
                className="rounded-lg p-1.5 text-ink hover:bg-brand-subtle hover:text-brand"
              >
                <X className="h-5 w-5" aria-hidden />
              </button>
            </div>

            <ul className="px-2 py-3">
              {navLinks
                .filter((link) => !link.auth || user)
                .map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      onClick={closeMenu}
                      className="block rounded-lg px-3 py-2.5 text-[15px] font-semibold text-ink-dark hover:bg-brand-subtle hover:text-brand"
                    >
                      {link.title}
                    </Link>
                  </li>
                ))}
            </ul>

            {categories && categories.length > 0 && (
              <div className="border-t border-line-light px-4 py-3">
                <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-ink-light">
                  Categories
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {(categories as CardCategory[]).map((category) => (
                    <Link
                      key={category._id}
                      href={`/products/${category.slug?.current ?? ""}`}
                      onClick={closeMenu}
                      className="truncate rounded-lg border border-line px-3 py-2 text-[13px] font-semibold capitalize text-ink-dark hover:border-brand hover:text-brand"
                    >
                      {category.name}
                    </Link>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-auto space-y-2 border-t border-line-light bg-cream-nav px-4 py-4 text-[13px] text-ink">
              <a
                href={WHATSAPP.href}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 hover:text-brand"
              >
                <MessageCircle className="h-4 w-4 text-brand" aria-hidden />
                WhatsApp: {WHATSAPP.label}
              </a>
              <a
                href={PHONE.href}
                className="flex items-center gap-2 hover:text-brand"
              >
                <Phone className="h-4 w-4 text-brand" aria-hidden />
                Call: {PHONE.label}
              </a>
              <p className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-brand" aria-hidden />
                {ADDRESS}
              </p>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
};

export default Header;

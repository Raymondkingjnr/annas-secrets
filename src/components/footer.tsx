import { MapPin, MessageCircle, Phone } from "lucide-react";
import { STORE } from "@/lib/store-info";
import { containerClass } from "@/components/section-header";
import NewsletterForm from "@/components/newsletter-form";

const Footer = () => {
  const year = new Date().getFullYear();

  return (
    <footer className="mt-10 bg-ink-dark text-white">
      <div
        className={`${containerClass} grid gap-12 py-14 md:grid-cols-2 md:gap-16`}
      >
        {/* Brand */}
        <div className="max-w-[440px]">
          <p className="text-2xl font-extrabold tracking-tight md:text-3xl">
            {STORE.name}
          </p>
          <p className="mt-4 text-[13px] leading-relaxed text-white/65">
            Skincare that fixes real skin problems instead of hiding them.
            Trusted products for clear, healthy, confident skin.
          </p>

          <ul className="mt-6 space-y-3 text-[13px] text-white/80">
            <li className="flex gap-3">
              <MapPin
                className="mt-0.5 h-4 w-4 shrink-0 text-brand-light"
                aria-hidden
              />
              <span>{STORE.addressFull}</span>
            </li>
            <li>
              <a
                href={STORE.phone.href}
                className="flex items-center gap-3 transition-colors hover:text-white"
              >
                <Phone
                  className="h-4 w-4 shrink-0 text-brand-light"
                  aria-hidden
                />
                {STORE.phone.label}
              </a>
            </li>
            <li>
              <a
                href={STORE.whatsapp.href}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 transition-colors hover:text-white"
              >
                <MessageCircle
                  className="h-4 w-4 shrink-0 text-brand-light"
                  aria-hidden
                />
                WhatsApp: {STORE.whatsapp.label}
              </a>
            </li>
          </ul>
        </div>

        {/* Newsletter */}
        <div className="md:justify-self-end md:max-w-[460px] md:w-full">
          <h2 className="text-lg font-bold md:text-xl">Join our newsletter</h2>
          <p className="mt-2 text-[13px] leading-relaxed text-white/65">
            Skincare tips, new arrivals and members-only offers. No spam,
            unsubscribe any time.
          </p>
          <div className="mt-5">
            <NewsletterForm />
          </div>
        </div>
      </div>

      <div className="border-t border-white/10">
        <p
          className={`${containerClass} py-5 text-center text-[12px] text-white/45 md:text-left`}
        >
          © {year} {STORE.name}. All rights reserved.
        </p>
      </div>
    </footer>
  );
};

export default Footer;

import type { Config } from "tailwindcss";
import tailwindcssAnimate from "tailwindcss-animate";

export default {
  darkMode: ["class"],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        base_color: "#d09e80",
        secondary_color: "#FFB23F",
        text_color: "#AFADB5",
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        // Annas Secrets brand theme — values live in :root in src/app/(web)/globals.css
        brand: {
          DEFAULT: "rgb(var(--brand-primary) / <alpha-value>)",
          hover: "rgb(var(--brand-primary-hover) / <alpha-value>)",
          dark: "rgb(var(--brand-primary-dark) / <alpha-value>)",
          light: "rgb(var(--brand-primary-light) / <alpha-value>)",
          subtle: "rgb(var(--brand-primary-subtle) / <alpha-value>)",
        },
        cream: {
          page: "rgb(var(--brand-bg-page) / <alpha-value>)",
          nav: "rgb(var(--brand-bg-navbar) / <alpha-value>)",
          card: "rgb(var(--brand-bg-card) / <alpha-value>)",
          "card-header": "rgb(var(--brand-bg-card-header) / <alpha-value>)",
          "card-footer": "rgb(var(--brand-bg-card-footer) / <alpha-value>)",
        },
        ink: {
          DEFAULT: "rgb(var(--brand-text-mid) / <alpha-value>)",
          dark: "rgb(var(--brand-text-dark) / <alpha-value>)",
          light: "rgb(var(--brand-text-light) / <alpha-value>)",
        },
        line: {
          DEFAULT: "rgb(var(--brand-border) / <alpha-value>)",
          light: "rgb(var(--brand-border-light) / <alpha-value>)",
        },
        whatsapp: "rgb(var(--brand-whatsapp) / <alpha-value>)",
        chart: {
          "1": "hsl(var(--chart-1))",
          "2": "hsl(var(--chart-2))",
          "3": "hsl(var(--chart-3))",
          "4": "hsl(var(--chart-4))",
          "5": "hsl(var(--chart-5))",
        },
      },
      backgroundImage: {
        "brand-hero": "var(--brand-gradient-hero)",
        "brand-banner": "var(--brand-gradient-banner)",
      },
      boxShadow: {
        "brand-sm": "var(--brand-shadow-sm)",
        "brand-md": "var(--brand-shadow-md)",
        "brand-lg": "var(--brand-shadow-lg)",
      },
      transitionTimingFunction: {
        brand: "var(--brand-ease)",
      },
      animation: {
        scroll: "scrollAnimation 20s linear infinite",
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
      },
      keyframes: {
        scrollAnimation: {
          to: {
            transform: "translateX(calc(-50% - 22.5px))",
          },
        },
        "accordion-down": {
          from: {
            height: "0",
          },
          to: {
            height: "var(--radix-accordion-content-height)",
          },
        },
        "accordion-up": {
          from: {
            height: "var(--radix-accordion-content-height)",
          },
          to: {
            height: "0",
          },
        },
      },
      fontFamily: {
        mulish: ["var(--font-mulish)", "sans-serif"],
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
        "brand-sm": "var(--brand-radius-sm)",
        "brand-md": "var(--brand-radius-md)",
        "brand-lg": "var(--brand-radius-lg)",
        "brand-pill": "var(--brand-radius-pill)",
      },
    },
  },
  plugins: [tailwindcssAnimate],
} satisfies Config;

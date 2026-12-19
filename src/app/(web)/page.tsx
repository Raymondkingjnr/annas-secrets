import BestSelling from "@/components/best-selling";
import Hero from "@/components/hero";
import ShopGoal from "@/components/shop";
// import Choose from "../../components/choose";
// import LearnMore from "../../components/learn-more";
import BackToTopButton from "@/components/bact-to-top";
import Testimonials from "@/components/testimonials";
import Collection from "@/components/collection";
import NewArrival from "@/components/new-arrivals";
// import BrandsCom from "@/components/brands";
import { getBanners, type HeroBanner } from "@/lib/api";

// If Sanity is unreachable, the hero falls back to its default slides
// instead of taking the whole home page down.
async function loadBanners(): Promise<HeroBanner[]> {
  try {
    return await getBanners();
  } catch (error) {
    console.error("Failed to load hero banners:", error);
    return [];
  }
}

export default async function Home() {
  const banners = await loadBanners();

  return (
    <div className="bg-cream-page text-ink">
      <Hero banners={banners} />
      <Collection />
      {/* <BrandsCom /> */}
      <ShopGoal />
      <BestSelling />
      <NewArrival />
      {/* <Choose /> */}
      <BackToTopButton />
      <Testimonials />
      {/* <LearnMore /> */}
    </div>
  );
}

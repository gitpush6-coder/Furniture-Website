import React, { useEffect } from 'react';
import { Hero } from '../components/home/Hero';
import { CategoryGrid } from '../components/home/CategoryGrid';
import { FeaturedProducts } from '../components/home/FeaturedProducts';
import { BestSellers } from '../components/home/BestSellers';
import { PromoBanner } from '../components/home/PromoBanner';
import { NewArrivals } from '../components/home/NewArrivals';
import { HomeInspiration } from '../components/home/HomeInspiration';
import { WhyChooseUs } from '../components/home/WhyChooseUs';
import { Newsletter } from '../components/home/Newsletter';

export const HomePage = () => {
  useEffect(() => {
    document.title = 'AP Furniture | Make Every Space Feel Like Home';
  }, []);

  return (
    <main className="min-h-screen">
      {/* 8. Premium Hero Section with headings & CTAs */}
      <Hero />

      {/* 12. Shop by Category Section */}
      <CategoryGrid />

      {/* 13. Featured Products Section */}
      <FeaturedProducts />

      {/* 14. Best Sellers Section */}
      <BestSellers />

      {/* 15. Promotional Banner */}
      <PromoBanner />

      {/* 16. New Arrivals Section */}
      <NewArrivals />

      {/* 17. Home Inspiration Section */}
      <HomeInspiration />

      {/* 18. Why Choose AP Furniture Section */}
      <WhyChooseUs />

      {/* 19. Newsletter Section */}
      <Newsletter />
    </main>
  );
};

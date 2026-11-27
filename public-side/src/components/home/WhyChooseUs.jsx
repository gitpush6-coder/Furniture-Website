import React from 'react';
import { Hammer, ShieldCheck, Leaf, Truck, Award, Sparkles } from 'lucide-react';
import { WHY_CHOOSE_US } from '../../services/productService';

export const WhyChooseUs = () => {
  const iconMap = {
    Hammer: Hammer,
    ShieldCheck: ShieldCheck,
    Leaf: Leaf,
    Truck: Truck,
  };

  return (
    <section className="section-padding bg-[#FAF9F6] border-t border-gray-200/40">
      <div className="container-custom">
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto mb-14">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-accent">
            <Award className="w-4 h-4" />
            <span>The AP Standard</span>
          </div>
          <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold text-primary mt-3">
            Why Choose AP Furniture
          </h2>
          <p className="text-brandText-muted text-sm sm:text-base mt-3 leading-relaxed">
            We reject throwaway culture. Every dining table, armchair, and bed is built to become an enduring heirloom in your household.
          </p>
        </div>

        {/* 4 Pillars Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {WHY_CHOOSE_US.map((pillar, idx) => {
            const Icon = iconMap[pillar.icon] || Sparkles;
            return (
              <div
                key={idx}
                className="bg-white rounded-3xl p-8 border border-gray-100 shadow-soft hover:shadow-card transition-all duration-300 flex flex-col justify-between group hover:-translate-y-1"
              >
                <div>
                  <div className="w-14 h-14 rounded-2xl bg-secondary flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-secondary-light transition-all duration-300 mb-6">
                    <Icon className="w-7 h-7" />
                  </div>

                  <h3 className="font-serif text-xl font-bold text-brandText group-hover:text-primary transition-colors">
                    {pillar.title}
                  </h3>

                  <p className="text-xs sm:text-sm text-brandText-muted mt-3 leading-relaxed">
                    {pillar.description}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-gray-100 flex items-center text-[11px] font-semibold tracking-wider text-accent uppercase">
                  <span>Pillar 0{idx + 1}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

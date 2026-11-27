import React from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  Truck,
  Leaf,
  RotateCcw,
  Phone,
  Mail,
  MapPin,
  Instagram,
  Facebook,
  Linkedin,
  ArrowRight,
  Download,
} from 'lucide-react';
import { Logo } from '../common/Logo';
import { usePwa } from '../../context/PwaContext';

export const Footer = () => {
  const { showPersistentInstallAction, promptInstall } = usePwa();
  return (
    <footer className="bg-primary text-secondary-light pt-16 sm:pt-20 border-t border-primary-dark">
      <div className="container-custom">
        {/* Top Trust Badges */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 pb-14 border-b border-white/10 text-center sm:text-left">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-white/5 border border-accent/20 flex items-center justify-center text-accent flex-shrink-0">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h4 className="font-semibold text-sm text-secondary-light">
                10-Year Warranty
              </h4>
              <p className="text-xs text-secondary/70 mt-1">
                Structural integrity backed by our master craftsman pledge.
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-white/5 border border-accent/20 flex items-center justify-center text-accent flex-shrink-0">
              <Truck className="w-6 h-6" />
            </div>
            <div>
              <h4 className="font-semibold text-sm text-secondary-light">
                White Glove Delivery
              </h4>
              <p className="text-xs text-secondary/70 mt-1">
                Room-of-choice placement and assembly by certified pros.
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-white/5 border border-accent/20 flex items-center justify-center text-accent flex-shrink-0">
              <Leaf className="w-6 h-6" />
            </div>
            <div>
              <h4 className="font-semibold text-sm text-secondary-light">
                FSC-Certified Timber
              </h4>
              <p className="text-xs text-secondary/70 mt-1">
                100% sustainably harvested oak, walnut, and teak woods.
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-white/5 border border-accent/20 flex items-center justify-center text-accent flex-shrink-0">
              <RotateCcw className="w-6 h-6" />
            </div>
            <div>
              <h4 className="font-semibold text-sm text-secondary-light">
                30-Day In-Home Trial
              </h4>
              <p className="text-xs text-secondary/70 mt-1">
                Experience comfort in your sanctuary with effortless returns.
              </p>
            </div>
          </div>
        </div>

        {/* Main Footer Links & Information */}
        <div className="py-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10">
          {/* Brand Col */}
          <div className="lg:col-span-2 space-y-4">
            <Logo variant="light" />
            <p className="text-sm text-secondary/80 max-w-sm leading-relaxed mt-4">
              AP Furniture creates architectural, enduring pieces that marry
              Scandinavian simplicity with heritage Indian timber craftsmanship.
              Transforming living spaces across the nation.
            </p>

            <div className="pt-2 flex items-center gap-3">
              <a
                href="#instagram"
                className="w-9 h-9 rounded-full bg-white/5 hover:bg-accent/20 border border-white/10 flex items-center justify-center text-secondary hover:text-accent transition-colors"
                aria-label="Instagram"
              >
                <Instagram className="w-4 h-4" />
              </a>
              <a
                href="#facebook"
                className="w-9 h-9 rounded-full bg-white/5 hover:bg-accent/20 border border-white/10 flex items-center justify-center text-secondary hover:text-accent transition-colors"
                aria-label="Facebook"
              >
                <Facebook className="w-4 h-4" />
              </a>
              <a
                href="#linkedin"
                className="w-9 h-9 rounded-full bg-white/5 hover:bg-accent/20 border border-white/10 flex items-center justify-center text-secondary hover:text-accent transition-colors"
                aria-label="LinkedIn"
              >
                <Linkedin className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Categories Col */}
          <div>
            <h4 className="font-serif text-base font-bold text-secondary-light tracking-wide mb-4">
              Collections
            </h4>
            <ul className="space-y-2.5 text-sm text-secondary/80">
              <li>
                <Link to="/shop?category=living-room" className="hover:text-accent transition-colors">
                  Living Room Sofas
                </Link>
              </li>
              <li>
                <Link to="/shop?category=dining-room" className="hover:text-accent transition-colors">
                  Solid Hardwood Dining
                </Link>
              </li>
              <li>
                <Link to="/shop?category=bedroom" className="hover:text-accent transition-colors">
                  Minimalist Beds & Nightstands
                </Link>
              </li>
              <li>
                <Link to="/shop?category=home-office" className="hover:text-accent transition-colors">
                  Executive Ergonomic Desks
                </Link>
              </li>
              <li>
                <Link to="/shop?category=lighting-decor" className="hover:text-accent transition-colors">
                  Brushed Brass & Textiles
                </Link>
              </li>
              <li>
                <Link to="/shop?category=storage-organization" className="hover:text-accent transition-colors">
                  Storage & Organization
                </Link>
              </li>
            </ul>
          </div>

          {/* Quick Links Col */}
          <div>
            <h4 className="font-serif text-base font-bold text-secondary-light tracking-wide mb-4">
              Explore & Support
            </h4>
            <ul className="space-y-2.5 text-sm text-secondary/80">
              <li>
                <Link to="/my-orders" className="hover:text-accent transition-colors">
                  Track Order & History
                </Link>
              </li>
              <li>
                <Link to="/my-messages" className="hover:text-accent transition-colors">
                  My Messages
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-accent transition-colors">
                  Our Story & Craft
                </Link>
              </li>
              <li>
                <Link to="/categories" className="hover:text-accent transition-colors">
                  Room Lookbooks
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-accent transition-colors">
                  Experience Studios
                </Link>
              </li>
              <li>
                <Link to="/shop" className="hover:text-accent transition-colors">
                  Custom Wood Swatches
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-accent transition-colors">
                  Book Interior Designer
                </Link>
              </li>
              {showPersistentInstallAction && (
                <li>
                  <button
                    type="button"
                    onClick={promptInstall}
                    className="inline-flex items-center gap-1.5 text-accent hover:text-white transition-colors font-medium text-left"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Install AP Furniture App</span>
                  </button>
                </li>
              )}
            </ul>
          </div>

          {/* Studios & Concierge */}
          <div>
            <h4 className="font-serif text-base font-bold text-secondary-light tracking-wide mb-4">
              Studio Concierge
            </h4>
            <div className="space-y-3 text-sm text-secondary/80">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-accent flex-shrink-0 mt-0.5" />
                <span className="text-xs leading-relaxed">
                  Flagship: 100 Ft Road, Indiranagar, Bengaluru 560038
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-accent flex-shrink-0" />
                <span className="text-xs">+91 (080) 4123-8890</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-accent flex-shrink-0" />
                <span className="text-xs">concierge@apfurniture.com</span>
              </div>
              <div className="pt-2 text-xs text-accent-light">
                Hours: 10:00 AM – 8:30 PM (Mon – Sun)
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Copyright & Legal */}
        <div className="py-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-secondary/60">
          <p>© 2026 AP Furniture Private Limited. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <Link to="/about" className="hover:text-secondary-light transition-colors">
              Privacy Policy
            </Link>
            <Link to="/about" className="hover:text-secondary-light transition-colors">
              Terms of Service
            </Link>
            <Link to="/about" className="hover:text-secondary-light transition-colors">
              Sustainability Report
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
};

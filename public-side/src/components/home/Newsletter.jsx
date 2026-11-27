import React, { useState } from 'react';
import { Mail, CheckCircle2, ArrowRight, ShieldCheck, Sparkles } from 'lucide-react';

export const Newsletter = () => {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (email && email.includes('@')) {
      setSubscribed(true);
      setEmail('');
    }
  };

  return (
    <section className="py-16 sm:py-20 bg-secondary-light/60 border-t border-secondary-dark/30">
      <div className="container-custom">
        <div className="max-w-4xl mx-auto rounded-3xl bg-white p-8 sm:p-12 md:p-16 border border-secondary-dark/30 shadow-card text-center relative overflow-hidden">
          {/* Subtle Accent Glow */}
          <div className="absolute top-0 right-1/2 translate-x-1/2 w-96 h-96 bg-accent/10 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 max-w-2xl mx-auto">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-secondary border border-accent/30 text-xs font-semibold text-primary mb-4">
              <Sparkles className="w-3.5 h-3.5 text-accent" />
              <span>THE AP LIVING JOURNAL & PRIVATE SALON</span>
            </div>

            <h2 className="font-serif text-3xl sm:text-4xl md:text-5xl font-bold text-primary tracking-tight">
              Join the AP Private Circle
            </h2>

            <p className="text-brandText-muted text-sm sm:text-base mt-3 leading-relaxed">
              Subscribe to receive our seasonal architectural Lookbook, early access to limited edition pieces, and a{' '}
              <strong className="text-primary font-semibold">10% welcome privilege</strong> on your first bespoke order.
            </p>

            {subscribed ? (
              <div className="mt-8 p-6 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center justify-center gap-3 text-emerald-800 animate-in fade-in">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
                <span className="text-sm font-semibold">
                  Welcome to AP Furniture Circle! Your 10% privilege code has been sent.
                </span>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-8">
                <div className="flex flex-col sm:flex-row items-center gap-3 max-w-lg mx-auto">
                  <div className="relative w-full">
                    <Mail className="w-5 h-5 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Enter your email address..."
                      className="w-full pl-12 pr-4 py-4 rounded-full border border-gray-200 bg-brandBg text-sm text-brandText placeholder-gray-400 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full sm:w-auto btn-primary py-4 px-8 text-sm whitespace-nowrap shadow-soft flex items-center justify-center gap-2"
                  >
                    <span>Subscribe</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

                <div className="mt-4 flex items-center justify-center gap-4 text-xs text-brandText-muted">
                  <span className="flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-accent" /> No spam, unsubscribe anytime
                  </span>
                  <span>•</span>
                  <span>Instant 10% Voucher</span>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

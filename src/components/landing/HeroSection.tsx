import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Droplets, Loader2, Play, Sprout, TrendingUp } from 'lucide-react';
import { useAgri } from '../../context/AgriContext.tsx';

interface HeroSectionProps {
  onExploreDemo: () => void;
  demoLoading: boolean;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  onExploreDemo,
  demoLoading,
}) => {
  const { language } = useAgri();
  const [parallaxY, setParallaxY] = useState(0);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const handleScroll = () => {
      if (window.innerWidth < 1024) return;
      const offset = Math.min(48, window.scrollY * 0.14);
      setParallaxY(offset);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <section
      id="top"
      className="relative overflow-hidden bg-[#0B1710] text-[#F1F5F2] min-h-[610px] lg:min-h-[660px] flex items-center"
    >
      {/* Full-width Farmland Photography with Desktop Parallax */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{ transform: `translate3d(0, ${parallaxY}px, 0) scale(1.06)` }}
      >
        <img
          src="/src/assets/images/hero_sunrise_farmland_1797610559748.jpg"
          alt="Rolling green terraced Indian farmlands illuminated by golden hour sunrise"
          referrerPolicy="no-referrer"
          loading="eager"
          className="w-full h-full object-cover object-center"
        />
      </div>

      {/* Measured Contrast Scrim */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-r from-[#07110C]/92 via-[#0D1E15]/80 to-[#0B1710]/45"
      />

      <div className="relative z-10 max-w-[1280px] mx-auto w-full px-4 sm:px-8 py-14 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Hero Copy */}
          <div className="lg:col-span-7 animate-agri-enter space-y-5">
            <p className="text-xs sm:text-sm font-medium text-[#D9A441] tracking-wide">
              {language === 'hi'
                ? 'मृदा विज्ञान · लाइव मौसम पूर्वानुमान · मौसमी लाभ योजना'
                : 'Soil Agronomy · Live Open-Meteo Weather · Seasonal Profit Planning'}
            </p>

            <h1
              className="font-display font-extrabold text-[#F1F5F2] leading-[1.08] tracking-tight"
              style={{
                fontSize: 'clamp(2.35rem, 4.3vw, 3.85rem)',
                textWrap: 'balance',
              }}
            >
              {language === 'hi' ? 'स्मार्ट खेती की शुरुआत यहीं से।' : 'Smarter Farming Starts Here.'}
            </h1>

            <p
              className="font-display text-lg sm:text-xl font-semibold text-[#75E69A] leading-snug max-w-2xl"
              style={{ textWrap: 'balance' }}
            >
              {language === 'hi'
                ? 'सही फसल चुनें। सही मौसम में उगाएं। संभावित लाभ को बेहतर बनाएं।'
                : 'Find the Right Crop. Grow in the Right Season. Maximize Your Potential Returns.'}
            </p>

            <p className="text-sm sm:text-base text-[#F1F5F2]/85 leading-relaxed max-w-xl">
              {language === 'hi'
                ? 'आपका AI-आधारित कृषि साथी आपकी मिट्टी, मौसम, पानी की उपलब्धता और वित्तीय लक्ष्यों का विश्लेषण करके आपके खेत के लिए उपयुक्त फसलें सुझाता है।'
                : 'Your AI-powered farming companion analyzes your soil, weather, water availability, and financial goals to recommend crops tailored to your farm.'}
            </p>

            <div className="pt-3 flex flex-wrap items-center gap-3.5">
              <Link
                to="/advisor"
                className="agri-btn-press px-6 py-3.5 text-sm font-semibold rounded-xl bg-[var(--primary)] text-[var(--primary-contrast)] hover:opacity-95 transition-colors inline-flex items-center gap-2 shadow-sm whitespace-nowrap"
              >
                <span>
                  {language === 'hi'
                    ? 'निःशुल्क खेत मूल्यांकन शुरू करें'
                    : 'Start Free Farm Assessment'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </Link>

              <button
                type="button"
                onClick={onExploreDemo}
                disabled={demoLoading}
                className="agri-btn-press px-5 py-3.5 text-sm font-semibold rounded-xl bg-white/12 backdrop-blur-sm text-white border border-white/30 hover:bg-white/20 transition-colors inline-flex items-center gap-2 cursor-pointer disabled:opacity-60 whitespace-nowrap"
              >
                {demoLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Play className="w-4 h-4 text-[#D9A441]" />
                )}
                <span>{language === 'hi' ? 'डेमो देखें' : 'Explore Demo'}</span>
              </button>
            </div>
          </div>

          {/* Right Floating Sample Recommendation Card */}
          <div className="lg:col-span-5 flex lg:justify-end">
            <div className="animate-agri-float w-full max-w-md bg-[var(--surface)] text-[var(--text-primary)] rounded-2xl border border-[var(--border)] shadow-2xl overflow-hidden">
              <div className="relative h-40 overflow-hidden bg-[var(--surface-raised)]">
                <img
                  src="/src/assets/images/crop_rice_paddy_1797604819287.jpg"
                  alt="Sample rice paddy field preview"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#08150E]/85 via-transparent to-transparent"
                />
                <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-2 text-[#F1F5F2]">
                  <div>
                    <p className="text-[11px] font-medium text-[#D9A441]">
                      Sample Recommendation Preview
                    </p>
                    <h2 className="font-display text-xl font-bold leading-tight">
                      Rice (Paddy)
                    </h2>
                  </div>
                  <span className="font-mono-data text-sm font-bold text-[#75E69A]">
                    91 / 100
                  </span>
                </div>
              </div>

              <div className="p-5 space-y-4">
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="bg-[var(--surface-raised)] rounded-xl p-3 border border-[var(--border)]/60">
                    <span className="text-[var(--text-secondary)] block">Growing Season</span>
                    <span className="font-semibold text-[var(--text-primary)] mt-0.5 block">
                      Kharif · Monsoon
                    </span>
                  </div>
                  <div className="bg-[var(--surface-raised)] rounded-xl p-3 border border-[var(--border)]/60">
                    <span className="text-[var(--text-secondary)] block">Suitability Score</span>
                    <span className="font-semibold text-[var(--primary)] font-mono-data mt-0.5 block">
                      91 / 100 Optimal
                    </span>
                  </div>
                  <div className="bg-[var(--surface-raised)] rounded-xl p-3 border border-[var(--border)]/60">
                    <span className="text-[var(--text-secondary)] block flex items-center gap-1">
                      <TrendingUp className="w-3 h-3 text-[var(--primary)]" />
                      <span>Est. Profit / Acre</span>
                    </span>
                    <span className="font-bold text-[var(--text-primary)] font-mono-data mt-0.5 block">
                      ₹28,000 / acre
                    </span>
                  </div>
                  <div className="bg-[var(--surface-raised)] rounded-xl p-3 border border-[var(--border)]/60">
                    <span className="text-[var(--text-secondary)] block flex items-center gap-1">
                      <Droplets className="w-3 h-3 text-[var(--primary)]" />
                      <span>Water Requirement</span>
                    </span>
                    <span className="font-semibold text-[var(--gold)] mt-0.5 block">
                      High (Canal / Rain)
                    </span>
                  </div>
                </div>

                <div className="pt-3 border-t border-[var(--border)] flex items-center justify-between gap-3 text-xs">
                  <span className="text-[var(--text-secondary)] inline-flex items-center gap-1.5">
                    <Sprout className="w-3.5 h-3.5 text-[var(--primary)]" />
                    <span>Illustrative sample · Not a guarantee</span>
                  </span>
                  <Link
                    to="/advisor"
                    className="font-semibold text-[var(--primary)] hover:underline whitespace-nowrap"
                  >
                    Try Yours →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

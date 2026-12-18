import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  CalendarRange,
  CloudSun,
  Compass,
  Droplets,
  FlaskConical,
  GitCompare,
  MessageSquare,
  MessageSquareText,
  Mic,
  Play,
  Sprout,
  TrendingUp,
} from 'lucide-react';
import { DashboardPreview } from '../components/landing/DashboardPreview.tsx';
import { FeatureCard } from '../components/landing/FeatureCard.tsx';
import { Footer } from '../components/landing/Footer.tsx';
import { HeroSection } from '../components/landing/HeroSection.tsx';
import { LandingNavbar } from '../components/landing/LandingNavbar.tsx';
import { SeasonalCard } from '../components/landing/SeasonalCard.tsx';
import { useAgri } from '../context/AgriContext.tsx';
import { useChat } from '../context/ChatContext.tsx';

export const LandingPage: React.FC = () => {
  const { language, runDemoScenario } = useAgri();
  const { openChat } = useChat();
  const navigate = useNavigate();
  const [demoLoading, setDemoLoading] = useState(false);

  const handleExploreDemo = async () => {
    setDemoLoading(true);
    try {
      await runDemoScenario('high-rainfall');
      navigate('/advisor?demo=demo-high-rain-fertile');
    } catch {
      navigate('/advisor?demo=demo-high-rain-fertile');
    } finally {
      setDemoLoading(false);
    }
  };

  const howItWorksSteps = [
    {
      num: '01',
      icon: MessageSquare,
      title: language === 'hi' ? 'अपने खेत के बारे में बताएं' : 'Tell Us About Your Farm',
      desc:
        language === 'hi'
          ? 'अपनी जमीन, सिंचाई और खेती के लक्ष्यों के बारे में आसान सवालों के जवाब दें।'
          : 'Answer simple questions about your land and farming goals.',
    },
    {
      num: '02',
      icon: CloudSun,
      title: language === 'hi' ? 'परिस्थितियों का विश्लेषण करें' : 'Analyze Growing Conditions',
      desc:
        language === 'hi'
          ? 'मिट्टी, मौसम, बुवाई समय और पानी की उपलब्धता का मूल्यांकन करें।'
          : 'Evaluate soil, weather, season, and water availability.',
    },
    {
      num: '03',
      icon: Compass,
      title: language === 'hi' ? 'उपयुक्त फसलें खोजें' : 'Discover Suitable Crops',
      desc:
        language === 'hi'
          ? 'फसल अनुशंसाओं और अनुमानित लाभ की तुलना करें।'
          : 'Compare crop recommendations and estimated returns.',
    },
    {
      num: '04',
      icon: CalendarRange,
      title: language === 'hi' ? 'अपने मौसम की योजना बनाएं' : 'Plan Your Season',
      desc:
        language === 'hi'
          ? 'बुवाई अवधि देखें और वार्षिक खेती कैलेंडर तैयार करें।'
          : 'View planting windows and create an annual farming plan.',
    },
  ];

  const smartFeatures = [
    {
      title: language === 'hi' ? 'AI फसल सलाहकार' : 'AI Crop Advisor',
      description:
        'Guided conversational interview tailored to your farm location, water access, and preferred goals.',
      to: '/advisor',
      icon: MessageSquare,
      actionLabel: 'Start interview',
    },
    {
      title: language === 'hi' ? 'मृदा विश्लेषण' : 'Soil Analysis',
      description:
        'Evaluate Nitrogen, Phosphorus, Potassium, and pH ranges or continue transparently when soil tests are unavailable.',
      to: '/recommend',
      icon: FlaskConical,
      actionLabel: 'Analyze soil',
    },
    {
      title: language === 'hi' ? 'मौसम अंतर्दृष्टि' : 'Weather Insights',
      description:
        '7-day live Open-Meteo forecasts with temperature, humidity, and heavy-rain or heat advisories.',
      to: '/weather',
      icon: CloudSun,
      actionLabel: 'Check weather',
    },
    {
      title: language === 'hi' ? 'मौसमी फसल योजनाकार' : 'Seasonal Crop Planner',
      description:
        'Compare Kharif, Rabi, and Zaid windows across regional calendars and find the best crop to sow now.',
      to: '/seasonal-planner',
      icon: Calendar,
      actionLabel: 'Open planner',
    },
    {
      title: language === 'hi' ? 'लाभ अनुमानक' : 'Profit Estimator',
      description:
        'Calculate expected revenue, input cost, net return, and break-even price with customizable market rates.',
      to: '/profitability',
      icon: TrendingUp,
      actionLabel: 'Estimate profit',
    },
    {
      title: language === 'hi' ? 'वार्षिक खेती कैलेंडर' : 'Annual Farming Calendar',
      description:
        'Build non-overlapping multi-season crop rotations verified for turnaround gaps and water balance.',
      to: '/seasonal-planner?view=annual',
      icon: CalendarRange,
      actionLabel: 'View calendar',
    },
    {
      title: language === 'hi' ? 'फसल तुलना' : 'Crop Comparison',
      description:
        'Compare 2 to 4 crops side by side across suitability, water requirement, duration, and expected yield.',
      to: '/compare',
      icon: GitCompare,
      actionLabel: 'Compare crops',
    },
    {
      title: language === 'hi' ? 'वॉइस सहायक' : 'Voice Assistant',
      description:
        'Speak answers and hear recommendations read aloud in English, Hindi, or Marathi where supported.',
      to: '/advisor?voice=1',
      icon: Mic,
      actionLabel: 'Launch voice guide',
    },
  ];

  const seasonalCards = [
    {
      season: 'Kharif' as const,
      title: 'Kharif — Monsoon',
      imageUrl: '/src/assets/images/season_kharif_monsoon_1797610560367.jpg',
      plantingPeriod: 'June – July (Harvest Sept – Nov)',
      exampleCrops: 'Rice, Maize, Soybean, Cotton, Groundnut, Millet',
      waterNote:
        'Relies on monsoon rainfall; canal or borewell backup helps protect paddy and cotton during dry spells.',
    },
    {
      season: 'Rabi' as const,
      title: 'Rabi — Winter',
      imageUrl: '/src/assets/images/season_rabi_winter_1797610561111.jpg',
      plantingPeriod: 'October – December (Harvest Feb – Apr)',
      exampleCrops: 'Wheat, Chickpea, Lentil, Rabi Maize',
      waterNote:
        'Lower winter evaporation; pulses thrive on residual soil moisture while wheat needs 4–6 timely irrigations.',
    },
    {
      season: 'Zaid' as const,
      title: 'Zaid — Summer',
      imageUrl: '/src/assets/images/season_zaid_summer_1797610561406.jpg',
      plantingPeriod: 'March – April (Harvest May – June)',
      exampleCrops: 'Short-duration Maize, Groundnut, Summer Pulses',
      waterNote:
        'High summer evapotranspiration; drip or assured borewell irrigation is essential for reliable yields.',
    },
  ];

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--text-primary)] transition-colors duration-200">
      <LandingNavbar />

      <HeroSection onExploreDemo={handleExploreDemo} demoLoading={demoLoading} />

      {/* Section A — How It Works */}
      <section id="how-it-works" className="max-w-[1280px] mx-auto px-4 sm:px-8 py-16 lg:py-20">
        <div className="max-w-2xl mb-12">
          <p className="text-xs font-semibold text-[var(--primary)] uppercase tracking-wider">
            Guided Workflow
          </p>
          <h2
            className="font-display font-bold text-[var(--text-primary)] mt-1.5"
            style={{ fontSize: 'clamp(1.75rem, 3vw, 2.35rem)', textWrap: 'balance' }}
          >
            {language === 'hi' ? 'AgriSmart AI कैसे काम करता है' : 'How It Works'}
          </h2>
          <p className="text-sm sm:text-base text-[var(--text-secondary)] mt-2">
            Four clear steps from your farm conversation to an actionable seasonal and annual crop plan.
          </p>
        </div>

        <div className="relative grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Desktop horizontal connector line */}
          <div
            aria-hidden="true"
            className="hidden lg:block absolute top-11 left-[12%] right-[12%] h-[1px] bg-[var(--border)]"
          />

          {howItWorksSteps.map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.num}
                className="agri-card relative p-6 flex flex-col gap-4 z-10"
              >
                <div className="flex items-center justify-between">
                  <div className="w-11 h-11 rounded-2xl bg-[var(--primary)] text-[var(--primary-contrast)] flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="font-mono-data text-xs font-semibold text-[var(--gold)]">
                    Step {step.num}
                  </span>
                </div>
                <div>
                  <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
                    {step.title}
                  </h3>
                  <p className="text-sm text-[var(--text-secondary)] mt-1.5 leading-relaxed">
                    {step.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Section B — Smart Features */}
      <section
        id="features"
        className="bg-[var(--background-secondary)] border-y border-[var(--border)] py-16 lg:py-20"
      >
        <div className="max-w-[1280px] mx-auto px-4 sm:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold text-[var(--primary)] uppercase tracking-wider">
                Platform Capabilities
              </p>
              <h2
                className="font-display font-bold text-[var(--text-primary)] mt-1.5"
                style={{ fontSize: 'clamp(1.75rem, 3vw, 2.35rem)', textWrap: 'balance' }}
              >
                Smart Features Built for Practical Farm Decisions
              </h2>
            </div>
            <Link
              to="/dashboard"
              className="text-sm font-semibold text-[var(--primary)] hover:underline inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <span>Open Farmer Dashboard</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {smartFeatures.map((feat) => (
              <FeatureCard key={feat.title} {...feat} />
            ))}
          </div>
        </div>
      </section>

      {/* Section C — Meet Your AI Farming Assistant */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-8 pt-16 lg:pt-20">
        <div className="agri-card p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--primary)] uppercase tracking-wider">
              <MessageSquareText className="w-4 h-4" />
              <span>AgriSmart Assistant · Interactive Chat</span>
            </div>
            <h2
              className="font-display font-bold text-[var(--text-primary)]"
              style={{ fontSize: 'clamp(1.65rem, 2.8vw, 2.2rem)', textWrap: 'balance' }}
            >
              Meet Your AI Farming Assistant
            </h2>
            <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed max-w-xl">
              Ask questions about crops, seasons, weather, and farm profitability. Get guidance tailored to your farm.
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => openChat()}
                className="agri-btn-press px-6 py-3 rounded-xl bg-[var(--primary)] text-[var(--primary-contrast)] text-sm font-semibold hover:opacity-90 transition inline-flex items-center gap-2 cursor-pointer"
              >
                <MessageSquareText className="w-4 h-4" />
                <span>Chat with AgriSmart</span>
              </button>
              <button
                type="button"
                onClick={() => openChat('Which crop should I grow this season?')}
                className="px-4 py-3 rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] text-[var(--text-primary)] text-sm font-medium hover:border-[var(--primary)] transition cursor-pointer"
              >
                Ask &ldquo;Which crop should I grow?&rdquo;
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-2xl border border-[var(--border)] bg-[var(--surface-raised)] p-5 space-y-3 text-sm">
            <div className="flex items-center gap-2.5 pb-2 border-b border-[var(--border)]">
              <span className="w-8 h-8 rounded-lg bg-[var(--primary)] text-[var(--primary-contrast)] flex items-center justify-center">
                <Sprout className="w-4 h-4" />
              </span>
              <div>
                <p className="text-xs font-bold text-[var(--text-primary)]">AgriSmart Assistant</p>
                <p className="text-[11px] text-[var(--text-secondary)]">English &amp; हिन्दी · Voice Ready</p>
              </div>
            </div>
            <div className="rounded-xl bg-[var(--surface)] border border-[var(--border)] p-3 text-xs text-[var(--text-primary)] leading-relaxed">
              &ldquo;Namaste! Ask me about crops for black soil, what to grow this month, 7-day weather risks, or wheat vs chickpea profitability.&rdquo;
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[
                'What can I grow this month?',
                'Which crops require less water?',
                'Compare wheat and chickpea profit',
              ].map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => openChat(q)}
                  className="px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--primary)] hover:border-[var(--primary)] transition cursor-pointer"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Section D — Seasonal Crop Explorer */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-8 py-16 lg:py-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold text-[var(--gold)] uppercase tracking-wider">
              Indian Agricultural Seasons
            </p>
            <h2
              className="font-display font-bold text-[var(--text-primary)] mt-1.5"
              style={{ fontSize: 'clamp(1.75rem, 3vw, 2.35rem)', textWrap: 'balance' }}
            >
              Seasonal Crop Explorer
            </h2>
            <p className="text-sm sm:text-base text-[var(--text-secondary)] mt-2">
              Compare monsoon, winter, and summer planting windows with region-adjusted recommendations and clearly labeled example crops.
            </p>
          </div>
          <Link
            to="/seasonal-planner"
            className="text-sm font-semibold text-[var(--primary)] hover:underline inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Droplets className="w-4 h-4" />
            <span>Compare All Seasons</span>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {seasonalCards.map((card) => (
            <SeasonalCard key={card.season} {...card} />
          ))}
        </div>
      </section>

      {/* Section E — Interactive Dashboard Preview */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-8 pb-16 lg:pb-20">
        <DashboardPreview />
      </section>

      {/* Section F — Final Call to Action */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-8 pb-16 lg:pb-20">
        <div className="relative overflow-hidden rounded-3xl bg-[#0D1E15] text-[#F1F5F2] border border-[var(--border)] p-8 sm:p-12 lg:p-16">
          <img
            src="/src/assets/images/hero_farmland_landscape_1797604818519.jpg"
            alt="Cultivated green agricultural fields"
            referrerPolicy="no-referrer"
            loading="lazy"
            className="absolute inset-0 w-full h-full object-cover opacity-25 pointer-events-none"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#08150E]/95 via-[#0F2419]/88 to-[#168653]/65"
          />

          <div className="relative z-10 max-w-2xl space-y-5">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#D9A441]">
              <Sprout className="w-4 h-4" />
              <span>Guided AI Crop & Profit Planning</span>
            </div>

            <h2
              className="font-display font-extrabold text-[#F1F5F2] leading-tight"
              style={{ fontSize: 'clamp(1.85rem, 3.5vw, 2.75rem)', textWrap: 'balance' }}
            >
              Ready to Plan Your Next Growing Season?
            </h2>

            <p className="text-sm sm:text-base text-[#F1F5F2]/85 leading-relaxed">
              Answer a few simple questions and discover crop options suited to your farm.
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-3.5">
              <Link
                to="/advisor"
                className="agri-btn-press px-6 py-3.5 rounded-xl bg-[#D9A441] text-[#0B0F0D] hover:bg-[#E4B356] text-sm font-bold transition-colors inline-flex items-center gap-2 whitespace-nowrap"
              >
                <span>Start Farm Assessment</span>
                <ArrowRight className="w-4 h-4" />
              </Link>

              <Link
                to="/advisor?demo=demo-dry-limited-water"
                className="agri-btn-press px-5 py-3.5 rounded-xl bg-white/12 border border-white/30 text-white hover:bg-white/20 text-sm font-semibold transition-colors inline-flex items-center gap-2 whitespace-nowrap"
              >
                <Play className="w-4 h-4 text-[#D9A441]" />
                <span>Try Demo</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

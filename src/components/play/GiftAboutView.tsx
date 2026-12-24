import React from 'react';
import { ChevronLeft } from 'lucide-react';
import aboutGiftHero from '../../assets/images/about_gift_hero_1798085386031.jpg';

interface GiftAboutViewProps {
  onBack: () => void;
}

interface RuleCardProps {
  index: string;
  title: string;
  children: React.ReactNode;
}

const RuleCard: React.FC<RuleCardProps> = ({ index, title, children }) => (
  <div className="relative rounded-2xl bg-white/95 border border-white shadow-[0_6px_24px_rgba(56,142,210,0.08)] px-4 pt-5 pb-4 overflow-hidden">
    <span
      aria-hidden="true"
      className="pointer-events-none select-none absolute top-1.5 left-3.5 text-[42px] font-black leading-none text-sky-100/90 tabular-nums"
    >
      {index}
    </span>
    <div className="relative z-10 flex items-center justify-center gap-2 mb-3 pt-1">
      <span className="flex-1 max-w-[44px] border-t border-dotted border-slate-300" />
      <span className="text-[11px] text-amber-400 leading-none">✦</span>
      <h3 className="text-[14.5px] font-extrabold text-slate-900 text-center whitespace-nowrap">
        {title}
      </h3>
      <span className="text-[11px] text-amber-400 leading-none">✦</span>
      <span className="flex-1 max-w-[44px] border-t border-dotted border-slate-300" />
    </div>
    <div className="relative z-10 text-[12.5px] leading-relaxed text-slate-600 space-y-2.5">
      {children}
    </div>
  </div>
);

export const GiftAboutView: React.FC<GiftAboutViewProps> = ({ onBack }) => {
  return (
    <div className="flex flex-col h-full bg-gradient-to-b from-[#9ee2ff] via-[#dcf3ff] to-[#ebf6fc] text-slate-900 overflow-hidden">
      {/* Sticky Sky Header */}
      <div className="relative z-20 px-3 py-2.5 flex items-center justify-between bg-[#8ad8ff]/70 backdrop-blur-md border-b border-white/30 shrink-0">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to Gift Wall"
          className="w-10 h-10 rounded-full hover:bg-white/25 flex items-center justify-center text-white transition cursor-pointer"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <h2 className="text-[16px] font-extrabold text-white tracking-tight">About Gift</h2>
        <div className="w-10 h-10" aria-hidden="true" />
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto overscroll-contain">
        {/* Hero Artwork Banner */}
        <div className="relative w-full aspect-[16/9] max-h-56 overflow-hidden bg-[#9ee2ff]">
          <img
            src={aboutGiftHero}
            alt="About Gift illustration"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center"
          />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-[#dcf3ff] to-transparent" />
        </div>

        {/* 7 Numbered Rule Cards */}
        <div className="px-3.5 pb-6 -mt-4 relative z-10 space-y-3">
          <RuleCard index="01" title="Gifts & Charm">
            <p>
              The player who receives gifts earns Charm based on the gift&apos;s Gold value, boosting their
              Charm level progress and Gift Wall ranking.
            </p>
          </RuleCard>

          <RuleCard index="02" title="Gifts & Gold Reward">
            <p>
              When you send a gift to another player, the recipient earns a Gold bonus along with Charm
              directly inside their wallet balance.
            </p>
          </RuleCard>

          <RuleCard index="03" title="Collect Stars to Get Outfits">
            <p>
              For each gift, you can earn up to 3 stars based on the number of gifts received!
            </p>
            <p className="text-amber-600 font-semibold">
              Special and VIP gifts play premium animated full-stage effects in real time when sent.
            </p>

            {/* Star Quantity Table */}
            <div className="rounded-xl overflow-hidden border border-slate-200/80 bg-white">
              <div className="grid grid-cols-2 bg-slate-50 px-3 py-2 text-[11.5px] font-bold text-slate-600 border-b border-slate-200/80">
                <span>Single Gift Collection Quantity</span>
                <span>Effect</span>
              </div>
              <div className="divide-y divide-slate-100 text-[12px]">
                <div className="grid grid-cols-2 px-3 py-2">
                  <span className="font-semibold text-slate-800 tabular-nums">1-9</span>
                  <span className="text-slate-600">Light up gift, upgrade to 1 Star</span>
                </div>
                <div className="grid grid-cols-2 px-3 py-2">
                  <span className="font-semibold text-slate-800 tabular-nums">10-29</span>
                  <span className="text-slate-600">Upgrade to 2 stars</span>
                </div>
                <div className="grid grid-cols-2 px-3 py-2">
                  <span className="font-semibold text-slate-800 tabular-nums">30-∞</span>
                  <span className="text-slate-600">Upgrade to 3 stars</span>
                </div>
              </div>
            </div>

            <p className="pt-1">
              Collect a certain number of gift stars to unlock exclusive milestones and titles for your
              Gift Wall!
            </p>

            {/* Total Stars Table */}
            <div className="rounded-xl overflow-hidden border border-slate-200/80 bg-white">
              <div className="grid grid-cols-[88px_1fr] bg-slate-50 px-3 py-2 text-[11.5px] font-bold text-slate-600 border-b border-slate-200/80">
                <span>Total Stars</span>
                <span>Reward</span>
              </div>
              <div className="divide-y divide-slate-100 text-[12px]">
                <div className="grid grid-cols-[88px_1fr] px-3 py-2">
                  <span className="font-semibold text-slate-800 tabular-nums">30</span>
                  <span className="text-slate-600">Unlock Galaxy Collector Badge</span>
                </div>
                <div className="grid grid-cols-[88px_1fr] px-3 py-2">
                  <span className="font-semibold text-slate-800 tabular-nums">100</span>
                  <span className="text-slate-600">30-day title Star Catcher</span>
                </div>
                <div className="grid grid-cols-[88px_1fr] px-3 py-2">
                  <span className="font-semibold text-slate-800 tabular-nums">180+</span>
                  <span className="text-slate-600">
                    Gift Wall Glow &amp; permanent title &quot;Dream Weaver&quot;
                  </span>
                </div>
              </div>
            </div>
          </RuleCard>

          <RuleCard index="04" title="Surprising Gifts">
            <p>
              Epic and Luxury gifts trigger sweeping spotlights, radiant shockwaves, particle bursts,
              and live combo badges across the screen in real time.
            </p>
          </RuleCard>

          <RuleCard index="05" title="Send it privately">
            <p>
              Turn on the Private (Anonymous) option before sending to appear as Mystery Admirer. The
              recipient still receives Charm and Gift Wall star progress.
            </p>
          </RuleCard>

          <RuleCard index="06" title="Gift Badge">
            <p>
              When you light up all gifts inside a themed collection under the Gift Badge tab, you
              unlock its collectible badge progress for your profile.
            </p>
          </RuleCard>

          <RuleCard index="07" title="How to light up the Gift Wall?">
            <p>
              Send someone gifts they have never received to light up their monochrome tiles into full
              vibrant color on their Gift Wall.
            </p>
            <p>
              The player who has sent a gift the most times is displayed in the upper-right corner of
              that gift tile.
            </p>
          </RuleCard>

          <p className="px-2 pt-2 text-[10.5px] leading-relaxed text-slate-500 text-center">
            Virtual gifts are strictly for in-app entertainment and social appreciation. Please use
            your Gold balance responsibly and enjoy playing together!
          </p>
        </div>
      </div>
    </div>
  );
};

import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  calculateLiveVedicPanchang,
  getDetailedRashiHoroscope,
  getUpcomingFestivals,
  DayFestivalInfo,
  LivePanchangDetails,
} from '../services/festivalPanchangService';
import { DailyFestivalWelcomeModal } from './DailyFestivalWelcomeModal';
import { DailyRashifalModal } from './DailyRashifalModal';
import { DailyRashiForecast } from '../services/vedicAstrologyEngine';
import {
  Clock,
  Sun,
  Moon,
  Sparkles,
  Calendar,
  Star,
  Maximize2,
  Compass,
} from 'lucide-react';

function getIstDateKey(date: Date = new Date()): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

export const PanchangRashifalPage: React.FC = () => {
  const [time, setTime] = useState<Date>(new Date());
  const [panchang, setPanchang] = useState<LivePanchangDetails>(() => calculateLiveVedicPanchang());
  const [selectedRashiId, setSelectedRashiId] = useState<string>('all');
  const [rashifalList, setRashifalList] = useState<DailyRashiForecast[]>(() => getDetailedRashiHoroscope());
  const [istDateKey, setIstDateKey] = useState<string>(() => getIstDateKey());
  const lastIstDayRef = useRef<string>(istDateKey);

  // Modals state
  const [isFestivalModalOpen, setIsFestivalModalOpen] = useState<boolean>(false);
  const [modalFestival, setModalFestival] = useState<DayFestivalInfo | undefined>(undefined);
  const [isRashifalModalOpen, setIsRashifalModalOpen] = useState<boolean>(false);
  const [modalRashiId, setModalRashiId] = useState<string>('mesh');

  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      setTime(now);
      const nextIstDay = getIstDateKey(now);
      if (nextIstDay !== lastIstDayRef.current) {
        lastIstDayRef.current = nextIstDay;
        setIstDateKey(nextIstDay);
        setPanchang(calculateLiveVedicPanchang(now));
        setRashifalList(getDetailedRashiHoroscope(undefined, now));
      }
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const upcomingFestivals = useMemo(
    () => getUpcomingFestivals(new Date(), 4, 65),
    [istDateKey]
  );

  const hours = time.getHours();
  const minutes = time.getMinutes();
  const seconds = time.getSeconds();

  const secDeg = seconds * 6;
  const minDeg = minutes * 6 + seconds * 0.1;
  const hourDeg = (hours % 12) * 30 + minutes * 0.5;

  const digitalTimeStr = time.toLocaleTimeString('en-US', {
    hour12: true,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  const selectedRashi = rashifalList.find((r) => r.id === selectedRashiId);

  const openFestivalPopup = (fest?: DayFestivalInfo) => {
    setModalFestival(fest || panchang.festivalsToday);
    setIsFestivalModalOpen(true);
  };

  return (
    <div className="space-y-8 sm:space-y-10 max-w-6xl mx-auto">
      {/* 1. Page Header & Quick Launch Bar */}
      <div className="bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 border-2 border-amber-500/50 rounded-3xl p-5 sm:p-8 backdrop-blur-xl shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-amber-400 text-xs font-black uppercase tracking-wider">
              <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
              <span>दृक् वैदिक पंचांग · पावन पर्व व 12 राशि भविष्य</span>
              <span className="text-slate-500">·</span>
              <span className="text-emerald-300 normal-case">{panchang.hinduMonth} · {panchang.tithi}</span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
              लाइव दैनिक पंचांग व शुभ मुहूर्त
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed tabular-nums">
              {panchang.panchangSummaryLine}
            </p>
          </div>

          {/* Quick Action Pop-up Buttons */}
          <div className="flex flex-wrap items-center gap-2.5 pt-2 md:pt-0">
            <button
              type="button"
              onClick={() => openFestivalPopup(panchang.festivalsToday)}
              className="min-h-[44px] btn-gold-gradient px-4 py-2.5 rounded-xl font-black text-xs text-slate-950 flex items-center gap-1.5 shadow-xl cursor-pointer active:scale-95 transition"
            >
              <Sparkles className="w-4 h-4 text-slate-950 shrink-0" />
              <span>आज का पंचांग व पर्व पॉपअप</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setModalRashiId('mesh');
                setIsRashifalModalOpen(true);
              }}
              className="min-h-[44px] btn-3d-rainbow-special px-4 py-2.5 rounded-xl font-black text-xs text-black flex items-center gap-1.5 shadow-xl cursor-pointer active:scale-95 transition"
            >
              <span>दैनिक राशिफल पॉपअप</span>
            </button>
          </div>
        </div>
      </div>

      {/* 2. Today's Festival / Divas Featured Banner Card */}
      <div className="relative rounded-3xl overflow-hidden border-2 border-amber-500/70 shadow-2xl bg-slate-950 p-4 sm:p-7 space-y-5">
        <div className="flex flex-col lg:flex-row items-center gap-6">
          {/* Festival Image Frame (100% Uncropped 16:9 View) */}
          <div
            onClick={() => openFestivalPopup(panchang.festivalsToday)}
            className="w-full lg:w-96 aspect-video rounded-2xl overflow-hidden border-2 border-amber-400/60 shadow-xl bg-black shrink-0 relative cursor-pointer group"
            title="विस्तृत विवरण के लिए क्लिक करें"
          >
            {panchang?.festivalsToday?.imageUrl ? (
              <img
                src={panchang.festivalsToday.imageUrl}
                alt={panchang?.festivalsToday?.nameHindi || 'पावन दिवस'}
                className="w-full h-full object-contain group-hover:scale-102 transition-transform select-none"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-slate-900 via-amber-950/40 to-slate-950 text-amber-300 font-black text-sm">
                {panchang?.festivalsToday?.nameHindi || 'IOIS FESTIVAL'}
              </div>
            )}
            <div className="absolute top-2 right-2 bg-slate-950/90 text-amber-300 border border-amber-400/50 px-2.5 py-1 rounded-lg text-[10px] font-black flex items-center gap-1 shadow-md">
              <Maximize2 className="w-3 h-3 text-amber-400" />
              <span>पॉपअप खोलें</span>
            </div>
            <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between text-[10px] font-bold text-white bg-slate-950/85 px-2.5 py-1 rounded-lg border border-slate-800">
              <span className="text-amber-300">{panchang.festivalsToday.badge}</span>
              <span className="tabular-nums">{panchang.tithi}</span>
            </div>
          </div>

          {/* Festival Narrative Details */}
          <div className="space-y-3 flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap text-xs">
              <span className="font-black text-amber-400 uppercase tracking-wider">
                {panchang.festivalsToday.badge}
              </span>
              <span className="text-slate-600">·</span>
              <span className="font-semibold text-slate-300 tabular-nums">
                {panchang.festivalsToday.dateStr}
              </span>
              <span className="text-slate-600">·</span>
              <span className="font-bold text-emerald-300">
                {panchang.hinduMonth} · {panchang.tithi}
              </span>
            </div>

            <h2 className="text-xl sm:text-3xl font-black text-white leading-tight">
              {panchang.festivalsToday.nameHindi}
            </h2>

            <p className="text-xs sm:text-sm font-bold text-amber-200">
              {panchang.festivalsToday.tagline}
            </p>

            <p className="text-xs text-slate-300 leading-relaxed bg-slate-900/70 p-3.5 rounded-2xl border border-slate-800">
              {panchang.festivalsToday.significance}
            </p>

            {/* Shubh Muhurat Callout */}
            <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div>
                <span className="text-[10.5px] font-bold text-emerald-400 uppercase tracking-wider block">
                  आज का पावन शुभ मुहूर्त:
                </span>
                <strong className="text-xs sm:text-sm text-white tabular-nums">
                  {panchang.festivalsToday.shubhMuhurat}
                </strong>
              </div>

              <button
                type="button"
                onClick={() => openFestivalPopup(panchang.festivalsToday)}
                className="min-h-[44px] btn-gold-gradient px-4 py-2 rounded-xl text-xs font-black text-slate-950 flex items-center gap-1.5 shadow-md cursor-pointer shrink-0"
              >
                <span>पूजा विधि व पंचांग पॉपअप देखें ➔</span>
              </button>
            </div>
          </div>
        </div>

        {/* Upcoming Festivals Calendar Strip (Clearly separated with exact dates) */}
        {upcomingFestivals.length > 0 && (
          <div className="pt-4 border-t border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h3 className="text-xs sm:text-sm font-black text-sky-300 flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-sky-400" />
                <span>आगामी पावन पर्व एवं व्रत कैलेंडर</span>
              </h3>
              <span className="text-[11px] text-slate-400">
                किसी भी आगामी पर्व पर क्लिक कर उसकी तिथि व मुहूर्त देखें
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {upcomingFestivals.map((fest) => (
                <button
                  key={fest.id}
                  type="button"
                  onClick={() => openFestivalPopup(fest)}
                  className="text-left p-3 rounded-2xl bg-slate-900/90 hover:bg-slate-800/90 border border-slate-800 hover:border-amber-400/60 transition cursor-pointer flex flex-col justify-between gap-1.5 min-h-[76px]"
                >
                  <div className="flex items-center justify-between gap-2 text-[10.5px] tabular-nums">
                    <span className="text-sky-300 font-bold">{fest.dateStr}</span>
                    <span className="text-amber-300 font-black">
                      {fest.daysRemaining} दिन शेष
                    </span>
                  </div>
                  <div className="text-xs font-black text-white leading-snug line-clamp-2">
                    {fest.nameHindi}
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 3. Live System Clock & Hindu Vedic Panchang Detailed Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Realistic Live Analog & Digital Clock */}
        <div className="lg:col-span-5 bg-gradient-to-br from-slate-900 via-slate-950 to-slate-900 border-2 border-amber-500/40 rounded-3xl p-6 sm:p-8 flex flex-col items-center justify-between text-center space-y-5 shadow-2xl">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-amber-400" />
            <h3 className="gold-metallic-text font-black uppercase text-sm sm:text-base tracking-wider">
              लाइव वैदिक मानक समय (IST)
            </h3>
          </div>

          {/* Smooth Analog Dial */}
          <div className="clock-container my-1">
            <div className="clock-numbers">
              <span className="n1">1</span>
              <span className="n2">2</span>
              <span className="n3">3</span>
              <span className="n4">4</span>
              <span className="n5">5</span>
              <span className="n6">6</span>
              <span className="n7">7</span>
              <span className="n8">8</span>
              <span className="n9">9</span>
              <span className="n10">10</span>
              <span className="n11">11</span>
              <span className="n12">12</span>
            </div>
            <div className="center-dot" />
            <div
              className="clock-hand hour-hand"
              style={{ transform: `rotate(${hourDeg}deg)` }}
            />
            <div
              className="clock-hand min-hand"
              style={{ transform: `rotate(${minDeg}deg)` }}
            />
            <div
              className="clock-hand sec-hand"
              style={{ transform: `rotate(${secDeg}deg)` }}
            />
          </div>

          {/* Digital Time & Date */}
          <div className="w-full space-y-1.5">
            <div className="text-3xl sm:text-4xl font-mono tabular-nums font-black text-white tracking-wider drop-shadow-md">
              {digitalTimeStr}
            </div>
            <div className="text-xs text-amber-300 font-bold tracking-wide flex items-center justify-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>{panchang.dateHindi}</span>
            </div>
            <p className="text-[11px] text-slate-400 font-bold">
              {panchang.hinduMonth} · {panchang.tithi} · {panchang.ritu}
            </p>
          </div>
        </div>

        {/* Right: Detailed Live Panchang Card */}
        <div className="lg:col-span-7 bg-slate-900/90 border border-slate-800 rounded-3xl p-5 sm:p-7 shadow-2xl space-y-4 flex flex-col justify-between tabular-nums">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3 flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <Compass className="w-5 h-5 text-amber-400 shrink-0" />
              <h3 className="text-base sm:text-lg font-black text-white">
                आज का सम्पूर्ण वैदिक पंचांग (5 अंग)
              </h3>
            </div>
            <span className="text-[11px] font-bold text-amber-300">
              {panchang.samvat} · {panchang.locationLabel}
            </span>
          </div>

          {/* Panchang 5-Anga Highlights Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
            <div className="p-3 bg-slate-950/80 rounded-2xl border border-slate-800 space-y-0.5">
              <span className="text-slate-400 block text-[10.5px] font-bold">तिथि व चंद्रमास:</span>
              <strong className="text-white font-black block">
                {panchang.hinduMonth} · {panchang.tithi}
              </strong>
              <span className="text-[10.5px] text-amber-400 block">{panchang.tithiEndTime}</span>
              <span className="text-[10px] text-slate-400 block">आगामी: {panchang.nextTithi}</span>
            </div>

            <div className="p-3 bg-slate-950/80 rounded-2xl border border-slate-800 space-y-0.5">
              <span className="text-slate-400 block text-[10.5px] font-bold">नक्षत्र (Nakshatra):</span>
              <strong className="text-amber-300 font-black block">{panchang.nakshatra}</strong>
              <span className="text-[10.5px] text-emerald-400 block">{panchang.nakshatraEndTime}</span>
              <span className="text-[10px] text-sky-300 block">{panchang.chandraRashi}</span>
            </div>

            <div className="p-3 bg-slate-950/80 rounded-2xl border border-slate-800 space-y-0.5">
              <span className="text-slate-400 block text-[10.5px] font-bold">योग व करण:</span>
              <strong className="text-sky-300 font-black block">{panchang.yoga}</strong>
              <span className="text-[10px] text-slate-400 block">{panchang.yogaEndTime}</span>
              <span className="text-[10.5px] text-amber-200 block">
                {panchang.karana} ({panchang.karanaEndTime})
              </span>
            </div>

            <div className="p-3 bg-slate-950/80 rounded-2xl border border-slate-800 space-y-0.5">
              <span className="text-slate-400 block text-[10.5px] font-bold">वार, पक्ष व ऋतु:</span>
              <strong className="text-emerald-400 font-bold block">{panchang.vaara}</strong>
              <span className="text-[10.5px] text-slate-300 block">
                {panchang.paksha} · {panchang.ritu}
              </span>
            </div>

            <div className="p-3 bg-slate-950/80 rounded-2xl border border-slate-800 space-y-0.5">
              <span className="text-slate-400 flex items-center gap-1 text-[10.5px] font-bold">
                <Sun className="w-3 h-3 text-amber-400" /> सूर्योदय व सूर्यास्त:
              </span>
              <strong className="text-amber-200 block">{panchang.sunrise}</strong>
              <span className="text-[10.5px] text-slate-400 block">अस्त: {panchang.sunset}</span>
            </div>

            <div className="p-3 bg-slate-950/80 rounded-2xl border border-slate-800 space-y-0.5">
              <span className="text-slate-400 flex items-center gap-1 text-[10.5px] font-bold">
                <Moon className="w-3 h-3 text-sky-300" /> चंद्रोदय व सूर्य राशि:
              </span>
              <strong className="text-yellow-300 font-bold block">{panchang.moonrise}</strong>
              <span className="text-[10px] text-slate-400 block">{panchang.suryaRashi}</span>
            </div>
          </div>

          {/* Shubh & Ashubh Muhurat Timings */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-xs">
            <div className="flex justify-between items-center p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 gap-2">
              <span className="text-emerald-300 font-bold">अभिजित मुहूर्त:</span>
              <strong className="text-white">{panchang.abhijitMuhurat}</strong>
            </div>

            <div className="flex justify-between items-center p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 gap-2">
              <span className="text-amber-300 font-bold">ब्रह्म मुहूर्त:</span>
              <strong className="text-amber-100">{panchang.brahmaMuhurat}</strong>
            </div>

            <div className="flex justify-between items-center p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 gap-2">
              <span className="text-rose-300 font-bold">राहु काल (वर्ज्य):</span>
              <strong className="text-rose-200">{panchang.rahuKaal}</strong>
            </div>

            <div className="flex justify-between items-center p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 gap-2">
              <span className="text-slate-300 font-bold">यमगंड / गुलिक:</span>
              <strong className="text-slate-200 text-[11px]">
                {panchang.yamaganda}
              </strong>
            </div>
          </div>
        </div>
      </div>

      {/* 4. Complete Choghadiya (Day Muhurat Matrix) */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-5 sm:p-7 shadow-2xl space-y-4 tabular-nums">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3 flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-amber-400" />
            <h3 className="text-base sm:text-lg font-black text-white">
              दैनिक चौघड़िया मुहूर्त चक्र ({panchang.vaara.split(' (')[0]})
            </h3>
          </div>
          <span className="text-xs text-slate-400 font-bold">
            शुभ व अमृत समय में शुरू किए गए कार्य फलदायी होते हैं
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 space-y-1">
            <span className="text-emerald-400 font-bold block text-[11px]">अमृत (सर्वोत्तम):</span>
            <strong className="text-white text-xs block">{panchang.choghadiya.amrit}</strong>
          </div>
          <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 space-y-1">
            <span className="text-amber-400 font-bold block text-[11px]">शुभ (मांगलिक):</span>
            <strong className="text-white text-xs block">{panchang.choghadiya.shubh}</strong>
          </div>
          <div className="p-3.5 rounded-2xl bg-sky-500/10 border border-sky-500/30 space-y-1">
            <span className="text-sky-400 font-bold block text-[11px]">लाभ (व्यापार व ज्ञान):</span>
            <strong className="text-white text-xs block">{panchang.choghadiya.labh}</strong>
          </div>
          <div className="p-3.5 rounded-2xl bg-purple-500/10 border border-purple-500/30 space-y-1">
            <span className="text-purple-400 font-bold block text-[11px]">चल (यात्रा व सामान्य):</span>
            <strong className="text-white text-xs block">{panchang.choghadiya.chal}</strong>
          </div>
        </div>
      </div>

      {/* 5. 12 RASHI DAINIK RASHIFAL SECTION */}
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <h3 className="text-xl sm:text-2xl font-black text-white flex items-center gap-2 flex-wrap">
              <Sparkles className="w-5 h-5 text-amber-400" />
              <span>दैनिक 12 राशि भविष्य</span>
              <span className="text-xs font-bold text-amber-300">
                · {rashifalList[0]?.forecastDateHi || panchang.englishDate}
              </span>
            </h3>
            <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
              अपनी राशि चुनें और जानें आज का लकी कलर, लकी नंबर, शुभ समय व कैरियर मार्गदर्शन।
            </p>
          </div>

          {/* Quick Rashi Selector */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedRashiId('all')}
              className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                selectedRashiId === 'all'
                  ? 'bg-amber-400 text-slate-950 font-black shadow-md'
                  : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800'
              }`}
            >
              सभी 12 राशियां
            </button>
            {rashifalList.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setSelectedRashiId(r.id)}
                className={`min-h-[40px] px-2.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1 ${
                  selectedRashiId === r.id
                    ? 'bg-amber-400 text-slate-950 font-black shadow-md'
                    : 'bg-slate-900 hover:bg-slate-800 text-slate-400 border border-slate-800'
                }`}
              >
                <span>{r.symbol}</span>
                <span>{r.nameHindi.split(' ')[0]}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Rashi Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {(selectedRashiId === 'all' ? rashifalList : [selectedRashi!]).map((rashi) => (
            <div
              key={rashi.id}
              className="p-5 sm:p-6 rounded-3xl bg-slate-900/90 border border-slate-800 hover:border-amber-400/60 transition shadow-xl space-y-4 flex flex-col justify-between"
            >
              <div className="space-y-3.5">
                {/* Rashi Header */}
                <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                  <div className="flex items-center gap-3">
                    <div className="text-3xl p-2 rounded-2xl bg-amber-500/10 border border-amber-500/30">
                      {rashi.symbol}
                    </div>
                    <div>
                      <h4 className="text-lg font-black text-white">{rashi.nameHindi}</h4>
                      <span className="text-xs text-slate-400">
                        {rashi.nameEnglish} ({rashi.dateRange})
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-0.5 text-amber-400 tabular-nums">
                    <Star className="w-3.5 h-3.5 fill-amber-400" />
                    <span className="text-xs font-bold">{rashi.rating}</span>
                  </div>
                </div>

                {/* Lucky Indicators Row */}
                <div className="grid grid-cols-3 gap-2 text-center text-xs tabular-nums">
                  <div className="p-2 rounded-xl bg-slate-950 border border-slate-800">
                    <span className="text-[10px] text-slate-400 block font-bold">शुभ रंग:</span>
                    <strong className="text-amber-400 font-bold block truncate">{rashi.luckyColor}</strong>
                  </div>

                  <div className="p-2 rounded-xl bg-slate-950 border border-slate-800">
                    <span className="text-[10px] text-slate-400 block font-bold">लकी नंबर:</span>
                    <strong className="text-emerald-400 font-bold block">{rashi.luckyNumber}</strong>
                  </div>

                  <div className="p-2 rounded-xl bg-slate-950 border border-slate-800">
                    <span className="text-[10px] text-slate-400 block font-bold">शुभ समय:</span>
                    <strong className="text-sky-300 font-bold block text-[10px] truncate">
                      {rashi.luckyTime.split(' - ')[0]}
                    </strong>
                  </div>
                </div>

                {/* Horoscope Description */}
                <div className="space-y-2 text-xs text-slate-300 leading-relaxed pt-1">
                  <p>
                    <strong className="text-amber-400">दैनिक फल: </strong>
                    {rashi.overview}
                  </p>

                  <p>
                    <strong className="text-emerald-400">कैरियर व धन: </strong>
                    {rashi.careerFinance}
                  </p>

                  <p>
                    <strong className="text-sky-400">स्वास्थ्य व परिवार: </strong>
                    {rashi.healthWellness}
                  </p>
                </div>
              </div>

              {/* Astrological Remedy & Popup button */}
              <div className="space-y-2 pt-2 border-t border-slate-800/80">
                <div className="p-2.5 bg-amber-500/10 rounded-xl border border-amber-500/20 text-[11px] text-amber-300 leading-relaxed">
                  <strong className="text-white block mb-0.5">आज का शुभ उपाय:</strong>
                  {rashi.remedy}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setModalRashiId(rashi.id);
                    setIsRashifalModalOpen(true);
                  }}
                  className="min-h-[44px] w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span>विस्तृत पॉपअप विंडो में देखें ➔</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Daily Festival & Panchang Welcome Modal */}
      <DailyFestivalWelcomeModal
        festival={modalFestival || panchang.festivalsToday}
        isOpen={isFestivalModalOpen}
        onClose={() => setIsFestivalModalOpen(false)}
        onOpenRashifal={() => setIsRashifalModalOpen(true)}
      />

      {/* Daily Rashifal Modal */}
      <DailyRashifalModal
        isOpen={isRashifalModalOpen}
        onClose={() => setIsRashifalModalOpen(false)}
        defaultRashiId={modalRashiId}
      />
    </div>
  );
};

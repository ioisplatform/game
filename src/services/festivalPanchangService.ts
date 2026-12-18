import { RashiForecast } from '../types';
import { HomeSliderItem, toLocalIsoDateKey } from '../data/homeSliderData';
import { HomePopupPhoto } from '../data/homePopupData';
import { computeDailyRashifalForDate, DailyRashiForecast } from './vedicAstrologyEngine';

// Verified festival artworks (all existing + newly generated high-resolution banners)
import smartSavingsImg from '../assets/images/smart_savings_growth_1794240843133.jpg';
import dhanterasImg from '../assets/images/dhanteras_celebration_1794240857116.jpg';
import diwaliImg from '../assets/images/diwali_deepavali_festival_1794240871441.jpg';
import govardhanImg from '../assets/images/govardhan_puja_annakoot_1794240899737.jpg';
import bhaidoojImg from '../assets/images/bhai_dooj_celebration_1794240914243.jpg';
import chhathImg from '../assets/images/chhath_puja_arghya_1794240884890.jpg';
import missionImg from '../assets/images/national_youth_mission_1794240929346.jpg';
import devDeepawaliImg from '../assets/images/dev_deepawali_kartik_purnima_1794705085625.jpg';
import tulsiVivahImg from '../assets/images/tulsi_vivah_ekadashi_1794705109000.jpg';
import makarSankrantiImg from '../assets/images/makar_sankranti_lohri_1794705088032.jpg';
import holiImg from '../assets/images/holi_festival_colors_1794705087929.jpg';
import nationalDayImg from '../assets/images/republic_independence_india_1794705088361.jpg';
import templePujaImg from '../assets/images/mahashivaratri_navratri_puja_1794705088614.jpg';
import winterNewYearImg from '../assets/images/winter_festive_newyear_1794705110731.jpg';

export interface DayFestivalInfo {
  id: string;
  nameHindi: string;
  englishName: string;
  tagline: string;
  dateStr: string;
  startDate?: string;       // YYYY-MM-DD
  endDate?: string;         // YYYY-MM-DD
  isUpcoming?: boolean;
  daysRemaining?: number;
  badge: string;
  imageUrl: string;
  themeGradient?: string;
  badgeColor?: string;
  iconName?: HomeSliderItem['iconName'];
  significance: string;     // क्यों मनाया जाता है
  story: string;            // पौराणिक कथा व इतिहास
  shubhMuhurat: string;     // आज का शुभ मुहूर्त
  muhuratDetails: {
    label: string;
    time: string;
    importance: string;
  }[];
  pujaVidhi: string[];      // पूजा विधि
  mantra: string;           // पावन मंत्र
  greetingsMessage: string; // बधाई व स्वागत संदेश
  dosAndDonts: {
    dos: string[];
    donts: string[];
  };
}

export interface LivePanchangDetails {
  dateHindi: string;
  englishDate: string;
  samvat: string;
  shakaSamvat: string;
  hinduMonth: string;
  tithi: string;
  tithiNameOnly: string;
  nextTithi: string;
  tithiEndTime: string;
  paksha: string;
  nakshatra: string;
  nakshatraEndTime: string;
  yoga: string;
  yogaEndTime: string;
  karana: string;
  karanaEndTime: string;
  vaara: string;
  ritu: string;
  ayan: string;
  sunrise: string;
  sunset: string;
  moonrise: string;
  moonset: string;
  suryaRashi: string;
  chandraRashi: string;
  brahmaMuhurat: string;
  abhijitMuhurat: string;
  godhuliMuhurat: string;
  amritKaal: string;
  rahuKaal: string;
  yamaganda: string;
  gulikaKaal: string;
  locationLabel: string;
  panchangSummaryLine: string;
  choghadiya: {
    shubh: string;
    labh: string;
    amrit: string;
    chal: string;
    kaal: string;
    rog: string;
    udveg: string;
  };
  festivalsToday: DayFestivalInfo;
}

interface FestivalCatalogEntry extends Omit<DayFestivalInfo, 'dateStr' | 'isUpcoming' | 'daysRemaining'> {
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
  ctaText: string;
}

const DEG_TO_RAD = Math.PI / 180;

function normDeg(deg: number): number {
  const x = deg % 360;
  return x < 0 ? x + 360 : x;
}

function parseLocalIsoDate(isoKey: string): Date {
  const [y, m, d] = isoKey.split('-').map(Number);
  return new Date(Date.UTC(y, (m || 1) - 1, d || 1, 6, 30, 0));
}

function diffDaysBetweenKeys(fromKey: string, toKey: string): number {
  const fromDate = parseLocalIsoDate(fromKey);
  const toDate = parseLocalIsoDate(toKey);
  return Math.round((toDate.getTime() - fromDate.getTime()) / (1000 * 60 * 60 * 24));
}

function formatHindiDateFromIso(isoKey: string): string {
  return parseLocalIsoDate(isoKey).toLocaleDateString('hi-IN', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function formatIstClock(utcMs: number): string {
  try {
    return new Date(utcMs).toLocaleTimeString('en-US', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  } catch {
    const ist = new Date(utcMs + 5.5 * 3600_000);
    const h24 = ist.getUTCHours();
    const min = ist.getUTCMinutes();
    const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
    return `${String(h12).padStart(2, '0')}:${String(min).padStart(2, '0')} ${h24 >= 12 ? 'PM' : 'AM'}`;
  }
}

function formatIstRange(startMs: number, endMs: number): string {
  return `${formatIstClock(startMs)} - ${formatIstClock(endMs)}`;
}

// =========================================================================
// ASTRONOMICAL DRIK GANITA PANCHANG CORE (Meeus Solar/Lunar + Lahiri Ayanamsa)
// =========================================================================

interface AstronomicalSnapshot {
  sunTrop: number;
  sunSid: number;
  moonTrop: number;
  moonSid: number;
  tithiDiff: number;
  yogaSum: number;
}

function calcAstroAtUtcMs(utcMs: number): AstronomicalSnapshot {
  const jd = utcMs / 86400000 + 2440587.5;
  const d = jd - 2451545.0;
  // Lahiri Chitrapaksha Ayanamsa
  const ayanamsa = 23.853 + (50.29 / 3600) * (d / 365.25);

  // Tropical Sun Longitude
  const Msun = normDeg(357.5291 + 0.98560028 * d);
  const Lsun = normDeg(280.4665 + 0.98564736 * d);
  const sunTrop = normDeg(
    Lsun +
      1.9148 * Math.sin(Msun * DEG_TO_RAD) +
      0.02 * Math.sin(2 * Msun * DEG_TO_RAD)
  );
  const sunSid = normDeg(sunTrop - ayanamsa);

  // Tropical Moon Longitude
  const Lmoon = normDeg(218.3165 + 13.17639648 * d);
  const Mmoon = normDeg(134.9634 + 13.06499295 * d);
  const Dmoon = normDeg(297.8502 + 12.19074912 * d);
  const Fmoon = normDeg(93.272 + 13.22935024 * d);
  const moonTrop = normDeg(
    Lmoon +
      6.2886 * Math.sin(Mmoon * DEG_TO_RAD) +
      1.274 * Math.sin((2 * Dmoon - Mmoon) * DEG_TO_RAD) +
      0.6583 * Math.sin(2 * Dmoon * DEG_TO_RAD) +
      0.2136 * Math.sin(2 * Mmoon * DEG_TO_RAD) -
      0.1851 * Math.sin(Msun * DEG_TO_RAD) -
      0.1143 * Math.sin(2 * Fmoon * DEG_TO_RAD)
  );
  const moonSid = normDeg(moonTrop - ayanamsa);

  const tithiDiff = normDeg(moonTrop - sunTrop);
  const yogaSum = normDeg(sunSid + moonSid);
  return { sunTrop, sunSid, moonTrop, moonSid, tithiDiff, yogaSum };
}

/**
 * NOAA Solar Sunrise / Sunset for India Standard Reference (New Delhi: 28.6139°N, 77.2090°E)
 */
function computeIndiaSunriseSunset(year: number, month: number, day: number): { riseMs: number; setMs: number } {
  const lat = 28.6139;
  const lonEast = 77.209;
  const jdNoon = Date.UTC(year, month - 1, day, 12, 0, 0) / 86400000 + 2440587.5;
  const n = jdNoon - 2451545.0 + 0.0008;
  const jStar = n - lonEast / 360;
  const M = normDeg(357.5291 + 0.98560028 * jStar);
  const C =
    1.9148 * Math.sin(M * DEG_TO_RAD) +
    0.02 * Math.sin(2 * M * DEG_TO_RAD) +
    0.0003 * Math.sin(3 * M * DEG_TO_RAD);
  const lambda = normDeg(M + C + 180 + 102.9372);
  const jTransit =
    2451545.0 +
    jStar +
    0.0053 * Math.sin(M * DEG_TO_RAD) -
    0.0069 * Math.sin(2 * lambda * DEG_TO_RAD);
  const sinDelta = Math.sin(lambda * DEG_TO_RAD) * Math.sin(23.4393 * DEG_TO_RAD);
  const cosDelta = Math.cos(Math.asin(sinDelta));
  const cosOmega =
    (Math.sin(-0.833 * DEG_TO_RAD) - Math.sin(lat * DEG_TO_RAD) * sinDelta) /
    (Math.cos(lat * DEG_TO_RAD) * cosDelta);
  const omega = Math.acos(Math.max(-1, Math.min(1, cosOmega))) / DEG_TO_RAD;
  const jRise = jTransit - omega / 360;
  const jSet = jTransit + omega / 360;
  return {
    riseMs: (jRise - 2440587.5) * 86400000,
    setMs: (jSet - 2440587.5) * 86400000,
  };
}

function findNextDivisionCrossing(
  startMs: number,
  spanDeg: number,
  extractor: (utcMs: number) => number
): { index: number; endMs: number } {
  const v0 = extractor(startMs);
  const index = Math.floor(v0 / spanDeg);
  const needed = (index + 1) * spanDeg - v0;
  let lo = startMs;
  let hi = startMs + 36 * 3600_000;
  for (let mins = 15; mins <= 36 * 60; mins += 15) {
    const t = startMs + mins * 60_000;
    const progressed = normDeg(extractor(t) - v0);
    if (progressed >= needed && progressed < 350) {
      hi = t;
      lo = t - 15 * 60_000;
      break;
    }
  }
  for (let iter = 0; iter < 18; iter++) {
    const mid = (lo + hi) / 2;
    const progressed = normDeg(extractor(mid) - v0);
    if (progressed >= needed && progressed < 350) {
      hi = mid;
    } else {
      lo = mid;
    }
  }
  return { index, endMs: hi };
}

/**
 * Finds the Hindu Amanta & Purnimanta lunar month astronomically from the most recent Amavasya (New Moon).
 */
function resolveHinduLunarMonth(sunriseMs: number, tithiIdx0to29: number): {
  amantaName: string;
  purnimantaName: string;
  hinduYearVikram: number;
  hinduYearShaka: number;
  gregYear: number;
} {
  // Walk backwards up to 31 days to find previous New Moon (tithiDiff crossing 0/360)
  let amavasyaMs = sunriseMs;
  const currentTithiDeg = calcAstroAtUtcMs(sunriseMs).tithiDiff;
  const approxDaysSinceNewMoon = currentTithiDeg / 12.19075;
  let searchGuess = sunriseMs - approxDaysSinceNewMoon * 86400_000;
  // Refine New Moon within ±2 days
  for (let i = 0; i < 16; iterStep(i++)) {
    const diff = calcAstroAtUtcMs(searchGuess).tithiDiff;
    const signedErr = diff > 180 ? diff - 360 : diff;
    searchGuess -= (signedErr / 12.19075) * 86400_000;
    if (Math.abs(signedErr) < 0.01) break;
  }
  function iterStep(_: number) {}
  amavasyaMs = searchGuess;

  // Sidereal Sun Rashi at the previous Amavasya determines the Amanta lunar month:
  // Sun in Meena (11) -> Chaitra (0), Mesha (0) -> Vaishakha (1), ..., Vrishchika (7) -> Margashirsha (8)
  const sunSidAtAmavasya = calcAstroAtUtcMs(amavasyaMs).sunSid;
  const sunRashiAtAmavasya = Math.floor(sunSidAtAmavasya / 30) % 12;
  const amantaIdx = (sunRashiAtAmavasya + 1) % 12;
  const purnimantaIdx = tithiIdx0to29 >= 15 ? (amantaIdx + 1) % 12 : amantaIdx;

  const CHANDRA_MASAS = [
    'चैत्र (Chaitra)',
    'वैशाख (Vaishakha)',
    'ज्येष्ठ (Jyeshtha)',
    'आषाढ़ (Ashadha)',
    'श्रावण (Shravana)',
    'भाद्रपद (Bhadrapada)',
    'आश्विन (Ashwin)',
    'कार्तिक (Kartik)',
    'मार्गशीर्ष (Margashirsha)',
    'पौष (Pausha)',
    'माघ (Magha)',
    'फाल्गुन (Phalguna)',
  ];

  const dt = new Date(sunriseMs + 5.5 * 3600_000);
  const gregYear = dt.getUTCFullYear();
  const gregMonth = dt.getUTCMonth(); // 0..11
  // Vikram Samvat starts on Chaitra Shukla Pratipada (~Mar/Apr); +57 after Chaitra, +56 before
  const hinduYearVikram = gregMonth >= 3 || (gregMonth === 2 && purnimantaIdx === 0) ? gregYear + 57 : gregYear + 56;
  const hinduYearShaka = hinduYearVikram - 135;

  return {
    amantaName: CHANDRA_MASAS[amantaIdx],
    purnimantaName: CHANDRA_MASAS[purnimantaIdx],
    hinduYearVikram,
    hinduYearShaka,
    gregYear,
  };
}

// =========================================================================
// AUTHORITATIVE 2026–2027 INDIAN FESTIVAL CATALOG (EXACT DATES — NO MERGING)
// =========================================================================
const FESTIVAL_CATALOG: FestivalCatalogEntry[] = [
  {
    id: 'dhanteras-2026',
    startDate: '2026-11-05',
    endDate: '2026-11-06',
    nameHindi: 'शुभ धनतेरस (धन्वंतरि त्रयोदशी) महापर्व',
    englishName: 'Dhanteras',
    tagline: 'भगवान धन्वंतरि व मां महालक्ष्मी की असीम कृपा, आरोग्य व समृद्धि',
    badge: 'धनतेरस समृद्धि पर्व',
    imageUrl: dhanterasImg,
    themeGradient: 'from-amber-600/40 via-yellow-950/70 to-slate-950',
    badgeColor: 'bg-amber-500/25 text-amber-300 border-amber-400',
    iconName: 'Sparkles',
    ctaText: 'धनतेरस स्पेशल प्लान देखें',
    significance: 'धनतेरस पर आयुर्वेद के जनक भगवान धन्वंतरि और मां लक्ष्मी की पूजा की जाती है।',
    story: 'समुद्र मंथन के समय भगवान धन्वंतरि अपने हाथों में अमृत कलश लेकर प्रकट हुए थे।',
    shubhMuhurat: 'प्रदोष काल पूजन: सायं 05:42 PM से 07:18 PM',
    muhuratDetails: [
      { label: 'शुभ खरीदारी मुहूर्त', time: '11:45 AM - 01:20 PM', importance: 'अमृत चौघड़िया' },
      { label: 'यम दीपदान समय', time: '05:42 PM - 07:18 PM', importance: 'अकाल मृत्यु निवारण' }
    ],
    pujaVidhi: [
      'चौकी पर पीले वस्त्र बिछाकर भगवान धन्वंतरि और कुबेर देव की प्रतिमा स्थापित करें।',
      'दक्षिण दिशा में यमराज के निमित्त चार मुखी दीपक (यम दीपक) प्रज्वलित करें।'
    ],
    mantra: 'ॐ नमो भगवते महासुदर्शनाय वासुदेवाय धन्वंतरये अमृतकलशहस्ताय नमः॥',
    greetingsMessage: 'IOIS INDIA परिवार की ओर से धनतेरस के पावन अवसर पर आपके घर में सुख, आरोग्य और अखंड समृद्धि की वर्षा हो।',
    dosAndDonts: {
      dos: ['यम दीपदान दक्षिण दिशा में करें।', 'नई उपयोगी वस्तु खरीदें।'],
      donts: ['कांच, लोहे या नुकीली वस्तुओं की खरीद से बचें।']
    }
  },
  {
    id: 'diwali-2026',
    startDate: '2026-11-07',
    endDate: '2026-11-08',
    nameHindi: 'शुभ दीपावली — महालक्ष्मी व श्री गणेश पूजन',
    englishName: 'Diwali / Deepawali',
    tagline: 'अंधकार पर प्रकाश की विजय, हर घर ज्ञान व स्वावलंबन का दीप',
    badge: 'दीपावली महापर्व',
    imageUrl: diwaliImg,
    themeGradient: 'from-red-700/35 via-amber-900/50 to-slate-950',
    badgeColor: 'bg-orange-500/25 text-amber-200 border-orange-400',
    iconName: 'Flame',
    ctaText: 'दीपावली विशेष प्लान्स देखें',
    significance: '14 वर्ष के वनवास के पश्चात भगवान श्रीराम के अयोध्या आगमन पर घी के दीये जलाकर स्वागत किया गया था।',
    story: 'कार्तिक अमावस्या की रात्रि में समुद्र मंथन से मां महालक्ष्मी का प्राकट्य हुआ था।',
    shubhMuhurat: 'प्रदोष काल लक्ष्मी पूजन: सायं 05:38 PM से 08:14 PM',
    muhuratDetails: [
      { label: 'प्रदोष काल मुहूर्त', time: '05:38 PM - 08:14 PM', importance: 'गृहस्थों के लिए सर्वश्रेष्ठ' },
      { label: 'महानिशीथ काल', time: '11:39 PM - 12:31 AM', importance: 'व्यापारियों हेतु' }
    ],
    pujaVidhi: [
      'उत्तर या पूर्व दिशा में चौकी पर लाल वस्त्र बिछाकर मां लक्ष्मी व गणेश जी स्थापित करें।',
      'घर के मुख्य द्वार पर घी व सरसों के तेल के 21 दीये जलाएं।'
    ],
    mantra: 'ॐ श्रीं ह्रीं क्लीं श्रीं सिद्ध लक्ष्म्यै नमः॥',
    greetingsMessage: 'IOIS INDIA परिवार की ओर से शुभ दीपावली! आपके जीवन में सुख, शांति और समृद्धि का दीप सदैव प्रज्वलित रहे।',
    dosAndDonts: {
      dos: ['स्वच्छता रखें और घर के हर कोने में रोशनी करें।'],
      donts: ['घर में अंधेरा न रहने दें।']
    }
  },
  {
    id: 'govardhan-2026',
    startDate: '2026-11-09',
    endDate: '2026-11-10',
    nameHindi: 'गोवर्धन पूजा व अन्नकूट महापर्व',
    englishName: 'Govardhan Puja & Annakoot',
    tagline: 'प्रकृति व गोधन वंदन, श्रीकृष्ण लीला व स्वावलंबन का संकल्प',
    badge: 'गोवर्धन व अन्नकूट उत्सव',
    imageUrl: govardhanImg,
    themeGradient: 'from-emerald-600/35 via-green-950/60 to-slate-950',
    badgeColor: 'bg-emerald-500/25 text-emerald-300 border-emerald-400',
    iconName: 'Sun',
    ctaText: 'ज्वाइन करें / Register Now',
    significance: 'गोवर्धन पूजा प्रकृति, पर्यावरण और गोधन के प्रति हमारी कृतज्ञता का प्रतीक है।',
    story: 'श्रीकृष्ण ने अपनी कनिष्ठिका अंगुली पर सात दिन तक विशाल गोवर्धन पर्वत को धारण कर समस्त ब्रजवासियों की रक्षा की थी।',
    shubhMuhurat: 'प्रातः 06:34 AM से 08:46 AM एवं सायं 03:22 PM से 05:35 PM',
    muhuratDetails: [
      { label: 'प्रातः गोवर्धन पूजन', time: '06:34 AM - 08:46 AM', importance: 'अमृत चौघड़िया' },
      { label: 'संध्या अन्नकूट भोग', time: '03:22 PM - 05:35 PM', importance: 'गोधूलि वेला' }
    ],
    pujaVidhi: ['आंगन में गोवर्धन पर्वत का स्वरूप बनाकर 56 भोग व अन्नकूट अर्पित करें।'],
    mantra: 'गोवर्धन धराधार गोकुल त्राणकारक। विष्णुबाहु कृतोच्छ्राय गवां कोटिप्रदो भव॥',
    greetingsMessage: 'IOIS INDIA की ओर से गोवर्धन पूजा और अन्नकूट महापर्व की हार्दिक बधाई!',
    dosAndDonts: {
      dos: ['गौ माता की सेवा करें और अन्नकूट प्रसाद सभी में बांटें।'],
      donts: ['अन्न का अनादर न करें।']
    }
  },
  {
    id: 'bhaidooj-2026',
    startDate: '2026-11-11',
    endDate: '2026-11-12',
    nameHindi: 'शुभ भाई दूज (यम द्वितीया) महापर्व',
    englishName: 'Bhai Dooj / Yama Dwitiya',
    tagline: 'भाई-बहन के अटूट स्नेह, दीर्घायु व सुरक्षा का पावन पर्व',
    badge: 'भाई दूज विशेष महापर्व',
    imageUrl: bhaidoojImg,
    themeGradient: 'from-rose-600/35 via-pink-950/60 to-slate-950',
    badgeColor: 'bg-pink-500/25 text-pink-300 border-pink-400',
    iconName: 'Heart',
    ctaText: 'विशेष बधाई व ऑफर देखें',
    significance: 'इस दिन बहनें अपने भाइयों के माथे पर तिलक लगाकर उनकी दीर्घायु व समृद्धि की मंगलकामना करती हैं।',
    story: 'मृत्यु के देवता यमराज अपनी बहन यमुना के घर पधारे थे और यमुना जी ने प्रेमपूर्वक उनका सत्कार व तिलक किया था।',
    shubhMuhurat: 'दोपहर 01:10 PM से 03:22 PM (अमृत व विजय मुहूर्त)',
    muhuratDetails: [
      { label: 'सर्वश्रेष्ठ तिलक मुहूर्त', time: '01:10 PM - 03:22 PM', importance: 'विजय व अमृत चौघड़िया' }
    ],
    pujaVidhi: ['बहन भाई के माथे पर चंदन व रोली का तिलक लगाकर सूखा नारियल भेंट करें।'],
    mantra: 'गंगा पूजे यमुना को, यमी पूजे यमराज को। मेरे भाई की आयु बढ़े॥',
    greetingsMessage: 'IOIS INDIA परिवार की ओर से भाई दूज महापर्व की अनंत मंगलकामनाएं!',
    dosAndDonts: {
      dos: ['बहन के घर भोजन करें व उपहार दें।'],
      donts: ['राहु काल के दौरान मुख्य तिलक न करें।']
    }
  },
  {
    id: 'chhath-2026',
    startDate: '2026-11-13',
    endDate: '2026-11-16',
    nameHindi: 'लोक आस्था का महापर्व छठ पूजा — नहाय-खाय से उषा अर्घ्य तक',
    englishName: 'Chhath Puja Mahaparv',
    tagline: 'भगवान सूर्य देव व छठी मैया की असीम कृपा, स्वच्छता व सामाजिक समरसता का महापर्व',
    badge: 'महापर्व छठ पूजा 2026',
    imageUrl: chhathImg,
    themeGradient: 'from-orange-600/45 via-amber-950/75 to-slate-950',
    badgeColor: 'bg-orange-500/25 text-amber-200 border-orange-400',
    iconName: 'Sun',
    ctaText: 'छठ महापर्व कथा व शुभ मुहूर्त देखें',
    significance: 'छठ महापर्व स्वच्छता, कठोर साधना, प्रकृति प्रेम और सूर्य देव के प्रति कृतज्ञता व्यक्त करने का विश्वविख्यात महापर्व है।',
    story: 'महाभारत काल में माता कुंती और द्रौपदी द्वारा सूर्य उपासना तथा भगवान श्रीराम व माता सीता द्वारा अयोध्या आगमन पर सूर्य देव की आराधना से छठ पूजा की परंपरा प्रारंभ हुई।',
    shubhMuhurat: 'संध्या अर्घ्य: सायं 05:26 PM | प्रातः उषा अर्घ्य: सुबह 06:24 AM',
    muhuratDetails: [
      { label: 'खरना प्रसाद समय', time: '05:45 PM - 08:15 PM', importance: 'गुड़ की खीर व रोटी का महाप्रसाद' },
      { label: 'संध्या अर्घ्य समय', time: '05:26 PM (सूर्यास्त)', importance: 'अस्ताचल सूर्य को प्रथम अर्घ्य' },
      { label: 'उषा अर्घ्य समय', time: '06:24 AM (सूर्योदय)', importance: 'उगते सूर्य को अर्घ्य व पारण' }
    ],
    pujaVidhi: [
      'नहाय-खाय के दिन पवित्र स्नान कर कद्दू-भात का सात्विक भोजन ग्रहण करें।',
      'संध्या व उषा अर्घ्य में सूप, दउरा, फल, ईख व ठेकुआ से सूर्य देव को अर्घ्य दें।'
    ],
    mantra: 'ॐ एहि सूर्य सहस्त्रांशो तेजोराशे जगत्पते। अनुकम्पय मां भक्त्या गृहाणार्घ्यं दिवाकर॥',
    greetingsMessage: 'जय छठी मैया! IOIS INDIA परिवार की ओर से लोक आस्था के महापर्व छठ पूजा की हार्दिक बधाई व शुभकामनाएं।',
    dosAndDonts: {
      dos: ['पूर्ण पवित्रता व स्वच्छता का ध्यान रखें।'],
      donts: ['बिना स्नान किए पूजन सामग्री को न छुएं।']
    }
  },
  {
    id: 'tulsi-vivah-2026',
    startDate: '2026-11-20',
    endDate: '2026-11-21',
    nameHindi: 'देवउठनी एकादशी व पावन तुलसी विवाह महापर्व',
    englishName: 'Devuthani Ekadashi & Tulsi Vivah',
    tagline: 'चातुर्मास समाप्ति, भगवान श्रीहरि विष्णु का योगनिद्रा जागरण व शुभ मांगलिक कार्यों का आरंभ',
    badge: 'देवउठनी एकादशी • तुलसी विवाह',
    imageUrl: tulsiVivahImg,
    themeGradient: 'from-emerald-600/40 via-amber-950/65 to-slate-950',
    badgeColor: 'bg-emerald-500/25 text-emerald-200 border-emerald-400',
    iconName: 'Sparkles',
    ctaText: 'देवउठनी एकादशी मुहूर्त व विधि देखें',
    significance: 'कार्तिक शुक्ल एकादशी को भगवान विष्णु चार माह की योगनिद्रा से जागते हैं और माता तुलसी व शालिग्राम जी का विवाह संपन्न होता है।',
    story: 'माता वृंदा (तुलसी) के पातिव्रत्य व भक्ति से प्रसन्न होकर भगवान श्रीहरि ने शालिग्राम स्वरूप में तुलसी के साथ विवाह का वरदान दिया।',
    shubhMuhurat: 'प्रदोष काल तुलसी विवाह: सायं 05:32 PM से 07:48 PM',
    muhuratDetails: [
      { label: 'प्रातः एकादशी पूजन', time: '06:48 AM - 09:20 AM', importance: 'विष्णु सहस्रनाम पाठ' },
      { label: 'शालिग्राम-तुलसी विवाह', time: '05:32 PM - 07:48 PM', importance: 'सर्वश्रेष्ठ गोधूलि वेला' }
    ],
    pujaVidhi: [
      'आंगन में रंगोली से मंडप सजाएं और तुलसी माता को लाल चुनरी व सोलह श्रृंगार अर्पित करें।',
      'भगवान शालिग्राम और तुलसी जी की सात परिक्रमा कर आरती उतारें।'
    ],
    mantra: 'महाप्रसाद जननी सर्व सौभाग्यवर्धिनी। आधि व्याधि हरा नित्यं तुलसी त्वं नमोस्तुते॥',
    greetingsMessage: 'IOIS INDIA की ओर से देवउठनी एकादशी एवं पावन तुलसी विवाह की हार्दिक बधाई!',
    dosAndDonts: {
      dos: ['संध्या समय तुलसी जी के पास गाय के घी का दीपक जलाएं।'],
      donts: ['एकादशी के दिन चावल का सेवन न करें।']
    }
  },
  {
    id: 'dev-deepawali-2026',
    startDate: '2026-11-24',
    endDate: '2026-11-25',
    nameHindi: 'देव दीपावली, कार्तिक पूर्णिमा व श्री गुरु नानक जयंती',
    englishName: 'Dev Deepawali & Kartik Purnima',
    tagline: 'देवताओं का पावन दीपोत्सव, पवित्र गंगा स्नान व गुरु नानक देव जी का प्रकाश पर्व',
    badge: 'देव दीपावली व कार्तिक पूर्णिमा',
    imageUrl: devDeepawaliImg,
    themeGradient: 'from-amber-600/45 via-indigo-950/75 to-slate-950',
    badgeColor: 'bg-amber-500/25 text-amber-200 border-amber-400',
    iconName: 'Flame',
    ctaText: 'देव दीपावली शुभ मुहूर्त देखें',
    significance: 'कार्तिक पूर्णिमा के दिन काशी के घाटों पर लाखों दीप जलाकर देव दीपावली मनाई जाती है और श्री गुरु नानक देव जी का प्रकाश पर्व मनाया जाता है।',
    story: 'देवताओं द्वारा त्रिपुरासुर के अंत की खुशी में स्वर्ग व काशी के गंगा तट पर स्वयं देवगणों ने दीप प्रज्वलित किए थे।',
    shubhMuhurat: 'प्रदोष दीपदान मुहूर्त: सायं 05:18 PM से 07:54 PM',
    muhuratDetails: [
      { label: 'पवित्र स्नान काल', time: '04:52 AM - 06:15 AM', importance: 'गंगा स्नान व सत्यनारायण संकल्प' },
      { label: 'देव दीपावली दीपदान', time: '05:18 PM - 07:54 PM', importance: 'प्रदोष काल 11 या 21 दीपदान' }
    ],
    pujaVidhi: [
      'प्रातः पवित्र नदी या घर के जल में गंगाजल मिलाकर स्नान करें।',
      'संध्या वेला में तुलसी जी, घर के द्वार और मंदिर में घी के दीये जलाएं।'
    ],
    mantra: 'ॐ नमो भगवते वासुदेवाय नमः॥ एक ओंकार सतनाम कर्ता पुरख॥',
    greetingsMessage: 'IOIS INDIA परिवार की ओर से देव दीपावली, कार्तिक पूर्णिमा एवं गुरु नानक जयंती की लख-लख बधाइयां!',
    dosAndDonts: {
      dos: ['कम से कम 5 या 11 दीये घर के द्वार पर जलाएं।'],
      donts: ['किसी भी जीव को कष्ट न पहुंचाएं।']
    }
  },

  // 14 DEC 2026: VIVAH PANCHAMI (MARGASHIRSHA SHUKLA PANCHAMI)
  {
    id: 'vivah-panchami-2026',
    startDate: '2026-12-14',
    endDate: '2026-12-14',
    nameHindi: 'पावन श्री राम-सीता विवाह पंचमी महोत्सव 2026',
    englishName: 'Vivah Panchami 2026',
    tagline: 'मार्गशीर्ष शुक्ल पंचमी — मर्यादा पुरुषोत्तम प्रभु श्रीराम एवं माता जानकी (सीता) का पावन विवाहोत्सव',
    badge: 'विवाह पंचमी (शुक्ल पंचमी)',
    imageUrl: templePujaImg,
    themeGradient: 'from-amber-600/45 via-rose-950/70 to-slate-950',
    badgeColor: 'bg-amber-500/25 text-amber-200 border-amber-400',
    iconName: 'Sparkles',
    ctaText: 'विवाह पंचमी शुभ मुहूर्त व पूजा विधि देखें',
    significance: 'पंचांग के अनुसार मार्गशीर्ष माह के शुक्ल पक्ष की पंचमी तिथि (14 दिसम्बर 2026, सोमवार) को भगवान श्रीराम और माता सीता का पावन विवाह मिथिला (जनकपुर) में संपन्न हुआ था। आज के दिन श्री रामचरितमानस के बालकांड में वर्णित श्रीराम-सीता विवाह प्रसंग का पाठ करने से दाम्पत्य जीवन सुखमय, प्रेमपूर्ण और मंगलमय होता है।',
    story: 'राजा जनक की प्रतिज्ञा के अनुसार स्वयंवर में प्रभु श्रीराम ने भगवान शिव के विशाल पिनाक धनुष पर प्रत्यंचा चढ़ाई और वह तीन खंडों में टूट गया। त्रेतायुग में मार्गशीर्ष शुक्ल पंचमी के पावन दिन माता जानकी और प्रभु श्रीराम का दिव्य विवाह उत्सव देवताओं की उपस्थिति में संपन्न हुआ। आज भी अयोध्या और जनकपुर धाम में विवाह पंचमी बड़े हर्षोल्लास से मनाई जाती है।',
    shubhMuhurat: 'पंचमी तिथि: प्रातः से सायं 07:16 PM तक | अभिजित मुहूर्त: 11:54 AM - 12:36 PM | गोधूलि विवाहोत्सव: 05:25 PM - 07:15 PM',
    muhuratDetails: [
      { label: 'अभिजित मुहूर्त', time: '11:54 AM - 12:36 PM', importance: 'श्रीराम-सीता पूजन व संकल्प' },
      { label: 'प्रदोष विवाहोत्सव', time: '05:25 PM - 07:15 PM', importance: 'रामचरितमानस विवाह प्रसंग व आरती' },
      { label: 'पंचमी तिथि समाप्ति', time: 'सायं 07:16 PM तक', importance: 'तदुपरांत षष्ठी तिथि प्रारंभ' }
    ],
    pujaVidhi: [
      'प्रातः स्नान कर स्वच्छ पीले या लाल वस्त्र धारण करें और पूजा स्थल पर प्रभु श्रीराम व माता सीता की प्रतिमा स्थापित करें।',
      'माता सीता को सिंदूर, चुनरी व सुहाग सामग्री तथा श्रीराम जी को पीले पुष्प, चंदन व तुलसी दल अर्पित करें।',
      'रामचरितमानस के बालकांड में "श्रीराम-सीता विवाह प्रसंग" का सपरिवार पाठ करें और मौली (रक्षा सूत्र) बांधें।',
      'संध्या काल में घी के दीपक जलाकर श्री सीताराम जी की आरती करें और पीले फल व मिठाई का भोग लगाएं।'
    ],
    mantra: 'मंगल भवन अमंगल हारी। द्रवहु सुदसरथ अजर बिहारी॥ ॐ जानकीवल्लभाय नमः॥',
    greetingsMessage: 'जय सियाराम! IOIS INDIA परिवार की ओर से मार्गशीर्ष शुक्ल पंचमी — पावन श्रीराम-सीता विवाह पंचमी महोत्सव की आप सभी को हार्दिक बधाई व मंगलकामनाएं! प्रभु श्रीराम व माता जानकी की कृपा से आपके परिवार में प्रेम, सद्भाव और सुख-समृद्धि सदैव बनी रहे।',
    dosAndDonts: {
      dos: [
        'परिवार सहित श्री सीताराम संकीर्तन और बालकांड पाठ करें।',
        'माता-पिता व बड़ों का आशीर्वाद लें और जरूरतमंदों को पीले वस्त्र या अन्न दान करें।'
      ],
      donts: [
        'आज राहु काल (सुबह 08:23 AM - 09:40 AM) में कोई नया मांगलिक अनुष्ठान न करें।',
        'घर में कलह, कटु वाणी या क्रोध से दूर रहें।'
      ]
    }
  },

  // 20 DEC 2026: MOKSHADA EKADASHI & GITA JAYANTI (MARGASHIRSHA SHUKLA EKADASHI)
  {
    id: 'gita-jayanti-2026',
    startDate: '2026-12-20',
    endDate: '2026-12-20',
    nameHindi: 'मोक्षदा एकादशी एवं पावन श्रीमद्भगवद्गीता जयंती 2026',
    englishName: 'Mokshada Ekadashi & Gita Jayanti',
    tagline: 'मार्गशीर्ष शुक्ल एकादशी (20 दिसम्बर) — श्रीमद्भगवद्गीता का पावन ज्ञान संदेश व भगवान श्रीकृष्ण आराधना',
    badge: 'मोक्षदा एकादशी • गीता जयंती',
    imageUrl: templePujaImg,
    themeGradient: 'from-amber-600/40 via-slate-900/75 to-slate-950',
    badgeColor: 'bg-amber-500/25 text-amber-200 border-amber-400',
    iconName: 'GraduationCap',
    ctaText: 'गीता जयंती व मोक्षदा एकादशी मुहूर्त देखें',
    significance: 'मार्गशीर्ष शुक्ल एकादशी (20 दिसम्बर 2026, रविवार) को कुरुक्षेत्र की युद्धभूमि में योगेश्वर भगवान श्रीकृष्ण ने अर्जुन को श्रीमद्भगवद्गीता का अमर उपदेश दिया था। इसी कारण इस तिथि को मोक्षदा एकादशी और गीता जयंती दोनों रूपों में पूरे श्रद्धाभाव से मनाया जाता है।',
    story: 'महाभारत युद्ध से पूर्व जब अर्जुन अपने परिजनों के विरुद्ध शस्त्र उठाने में मोहग्रस्त हो गए, तब भगवान श्रीकृष्ण ने उन्हें आत्मा की अमरता, निष्काम कर्मयोग और धर्म के मार्ग पर निडर कर्तव्य पालन का दिव्य गीता ज्ञान प्रदान किया।',
    shubhMuhurat: 'एकादशी व्रत व गीता पाठ: प्रातः 07:10 AM से | अभिजित मुहूर्त: 11:58 AM - 12:39 PM',
    muhuratDetails: [
      { label: 'गीता पाठ व विष्णु पूजन', time: '07:10 AM - 10:45 AM', importance: 'भगवद्गीता ग्रंथ व शालिग्राम पूजन' },
      { label: 'अभिजित मुहूर्त', time: '11:58 AM - 12:39 PM', importance: 'दान-पुण्य व संकल्प हेतु श्रेष्ठ' },
      { label: 'पारण समय (द्वादशी)', time: '21 दिसम्बर प्रातः 07:10 AM - 09:15 AM', importance: 'एकादशी व्रत पारण' }
    ],
    pujaVidhi: [
      'प्रातः स्नान कर पीले वस्त्र धारण करें और भगवान श्रीकृष्ण व श्रीमद्भगवद्गीता ग्रंथ को पीले वस्त्र पर स्थापित करें।',
      'तुलसी दल, पीले पुष्प और पंचामृत अर्पित कर कम से कम एक अध्याय गीता का पाठ करें।',
      'मोक्षदा एकादशी का सात्विक व्रत रखकर संध्या में श्री विष्णु सहस्रनाम व गीता आरती करें।'
    ],
    mantra: 'कर्मण्येवाधिकारस्ते मा फलेषु कदाचन। मा कर्मफलहेतुर्भूर्मा ते सङ्गोऽस्त्वकर्मणि॥ ॐ नमो भगवते वासुदेवाय॥',
    greetingsMessage: 'IOIS INDIA की ओर से मोक्षदा एकादशी एवं पावन श्रीमद्भगवद्गीता जयंती की हार्दिक शुभकामनाएं! निष्काम कर्मयोग और ज्ञान के प्रकाश से आपका जीवन सदैव सफल व शांत रहे।',
    dosAndDonts: {
      dos: ['श्रीमद्भगवद्गीता के कम से कम एक अध्याय का पाठ करें और विद्यार्थियों को पुस्तकें भेंट करें।'],
      donts: ['एकादशी के दिन चावल का सेवन और तुलसी के पत्ते तोड़ना वर्जित माना जाता है।']
    }
  },

  // 23 DEC 2026: MARGASHIRSHA PURNIMA & DATTATREYA JAYANTI
  {
    id: 'margashirsha-purnima-2026',
    startDate: '2026-12-23',
    endDate: '2026-12-23',
    nameHindi: 'मार्गशीर्ष (अगहन) पूर्णिमा एवं श्री दत्तात्रेय जयंती 2026',
    englishName: 'Margashirsha Purnima & Dattatreya Jayanti',
    tagline: 'पवित्र स्नान-दान, भगवान सत्यनारायण कथा एवं त्रिदेव स्वरूप श्री दत्तात्रेय जयंती',
    badge: 'मार्गशीर्ष पूर्णिमा',
    imageUrl: devDeepawaliImg,
    themeGradient: 'from-indigo-700/40 via-amber-950/65 to-slate-950',
    badgeColor: 'bg-amber-500/25 text-amber-200 border-amber-400',
    iconName: 'Sparkles',
    ctaText: 'पूर्णिमा स्नान व सत्यनारायण मुहूर्त देखें',
    significance: 'मार्गशीर्ष पूर्णिमा को दान-पुण्य, पवित्र स्नान, भगवान सत्यनारायण की कथा और माता लक्ष्मी के पूजन का विशेष फल प्राप्त होता है। इसी दिन ब्रह्मा, विष्णु और महेश के संयुक्त अवतार भगवान श्री दत्तात्रेय की जयंती मनाई जाती है।',
    story: 'महर्षि अत्रि और माता अनुसूया की तपस्या से प्रसन्न होकर त्रिदेवों ने श्री दत्तात्रेय के रूप में अवतार लिया था। मार्गशीर्ष पूर्णिमा को बत्तीसी पूर्णिमा भी कहा जाता है, क्योंकि इस दिन किए गए दान का बत्तीस गुना पुण्य प्राप्त होता है।',
    shubhMuhurat: 'प्रातः स्नान व दान: 05:25 AM - 08:30 AM | प्रदोष सत्यनारायण कथा: सायं 05:30 PM - 07:15 PM',
    muhuratDetails: [
      { label: 'पुण्य स्नान व दान', time: '05:25 AM - 08:30 AM', importance: 'गंगाजल स्नान व अन्नदान' },
      { label: 'चंद्रोदय अर्घ्य', time: 'सायं 05:18 PM', importance: 'पूर्णिमा चंद्र दर्शन व खीर भोग' }
    ],
    pujaVidhi: [
      'प्रातः पवित्र स्नान कर सूर्य देव को अर्घ्य दें और भगवान सत्यनारायण की कथा सुनें।',
      'रात्रि में चंद्र देव को दूध मिश्रित जल से अर्घ्य देकर परिवार की समृद्धि की कामना करें।'
    ],
    mantra: 'ॐ द्राँ दत्तात्रेयाय नमः॥ ॐ श्रीं ह्रीं श्रीं कमले कमलालये प्रसीद प्रसीद॥',
    greetingsMessage: 'IOIS INDIA परिवार की ओर से पावन मार्गशीर्ष पूर्णिमा एवं श्री दत्तात्रेय जयंती की हार्दिक बधाई व मंगलकामनाएं!',
    dosAndDonts: {
      dos: ['अन्न, गर्म वस्त्र और तिल का दान करें।'],
      donts: ['पूर्णिमा के दिन तामसिक भोजन और क्रोध से दूर रहें।']
    }
  },

  // DEC 25-26 2026: TULSI PUJAN DIWAS & CHRISTMAS JOY
  {
    id: 'winter-festive-2026',
    startDate: '2026-12-25',
    endDate: '2026-12-26',
    nameHindi: 'तुलसी पूजन दिवस व क्रिसमस सद्भावना उत्सव 2026',
    englishName: 'Tulsi Pujan Diwas & Christmas',
    tagline: 'प्रेम, सद्भाव, परिवार मिलन व सकारात्मक ऊर्जा का पावन उत्सव',
    badge: 'सद्भावना व तुलसी पूजन उत्सव',
    imageUrl: winterNewYearImg,
    themeGradient: 'from-rose-600/35 via-emerald-950/60 to-slate-950',
    badgeColor: 'bg-emerald-500/25 text-emerald-200 border-emerald-400',
    iconName: 'Heart',
    ctaText: 'विशेष उत्सव बधाई व प्लान देखें',
    significance: '25 दिसंबर का दिन भारतीय परंपरा में तुलसी पूजन दिवस और विश्वभर में प्रेम व सेवा भाव के प्रतीक क्रिसमस के रूप में हर्षोल्लास के साथ मनाया जाता है।',
    story: 'यह पर्व आपसी भाईचारे, दूसरों की मदद करने, परिवार के साथ खुशियां बांटने और प्रकृति व मानवता की सेवा करने की प्रेरणा देता है।',
    shubhMuhurat: 'प्रातः तुलसी वंदना: 07:10 AM से 09:30 AM | सायं दीप प्रज्वलन: 05:30 PM',
    muhuratDetails: [
      { label: 'प्रातः तुलसी अर्चन', time: '07:10 AM - 09:30 AM', importance: 'आरोग्य व शांति हेतु' },
      { label: 'संध्या उत्सव व मिलन', time: '05:30 PM - 08:30 PM', importance: 'पारिवारिक सद्भाव व उपहार' }
    ],
    pujaVidhi: [
      'तुलसी माता को जल व रोली अर्पित कर परिवार के उत्तम स्वास्थ्य की प्रार्थना करें।',
      'मित्रों व जरूरतमंद बच्चों के साथ उपहार व मिठाइयां साझा करें।'
    ],
    mantra: 'सर्वे भवन्तु सुखिनः सर्वे सन्तु निरामयाः। सर्वे भद्राणि पश्यन्तु मा कश्चिद्दुःखभाग्भवेत्॥',
    greetingsMessage: 'IOIS INDIA परिवार की ओर से तुलसी पूजन दिवस एवं मैरी क्रिसमस की हार्दिक बधाई! आपका घर प्रेम, खुशी और उत्तम स्वास्थ्य से भरपूर रहे।',
    dosAndDonts: {
      dos: ['परिवार व मित्रों को सकारात्मक उपहार दें।'],
      donts: ['किसी के प्रति कटु वचन न बोलें।']
    }
  },

  // NEW YEAR 2027 (31 Dec 2026 – 2 Jan 2027)
  {
    id: 'newyear-2027',
    startDate: '2026-12-31',
    endDate: '2027-01-02',
    nameHindi: 'नूतन वर्ष 2027 — नव संकल्प व स्वावलंबन महोत्सव',
    englishName: 'Happy New Year 2027',
    tagline: 'नए वर्ष में नई ऊर्जा, डिजिटल शिक्षा और आर्थिक स्वावलंबन का स्वर्णिम संकल्प',
    badge: 'नववर्ष स्वागत 2027',
    imageUrl: winterNewYearImg,
    themeGradient: 'from-amber-500/45 via-blue-950/70 to-slate-950',
    badgeColor: 'bg-amber-400/25 text-amber-200 border-amber-300',
    iconName: 'Sparkles',
    ctaText: 'नववर्ष 2027 विशेष शुरुआत करें',
    significance: 'नया साल 2027 हमारे जीवन में नए लक्ष्यों को प्राप्त करने, कौशल सीखने और अपने परिवार को डिजिटल व आर्थिक रूप से सशक्त बनाने का सुनहरा अवसर है।',
    story: 'प्रत्येक नव वर्ष हमें बीते अनुभवों से सीखकर नए उत्साह के साथ आगे बढ़ने की प्रेरणा देता है।',
    shubhMuhurat: 'नववर्ष प्रातः संकल्प समय: 06:45 AM से 11:30 AM',
    muhuratDetails: [
      { label: 'प्रातः सूर्य वंदन', time: '06:55 AM - 08:10 AM', importance: 'नए वर्ष की ऊर्जावान शुरुआत' },
      { label: 'अभिजित मुहूर्त', time: '11:58 AM - 12:42 PM', importance: 'नए लक्ष्य व पंजीकरण का श्रेष्ठ समय' }
    ],
    pujaVidhi: [
      'माता-पिता व गुरुजनों का आशीर्वाद लेकर नए वर्ष के लक्ष्यों की डायरी लिखें।',
      'सकारात्मक ऊर्जा के साथ अपने काम व अध्ययन का शुभारंभ करें।'
    ],
    mantra: 'ॐ भूर्भुवः स्वः तत्सवितुर्वरेण्यं भर्गो देवस्य धीमहि धियो यो नः प्रचोदयात्॥',
    greetingsMessage: 'IOIS INDIA परिवार की ओर से आपको और आपके पूरे परिवार को नूतन वर्ष 2027 की कोटि-कोटि बधाई!',
    dosAndDonts: {
      dos: ['नए वर्ष पर अपनी बचत और शिक्षा का लक्ष्य तय करें।'],
      donts: ['समय व धन को व्यर्थ के कार्यों में न गंवाएं।']
    }
  },

  // JAN 2027: LOHRI (13 Jan), MAKAR SANKRANTI (14 Jan), PONGAL (15 Jan)
  {
    id: 'makar-sankranti-2027',
    startDate: '2027-01-13',
    endDate: '2027-01-15',
    nameHindi: 'लोहड़ी, मकर संक्रांति व पोंगल महापर्व 2027',
    englishName: 'Lohri, Makar Sankranti & Pongal',
    tagline: '13 जन लोहड़ी · 14 जन मकर संक्रांति (सूर्य उत्तरायण) · 15 जन पोंगल',
    badge: 'मकर संक्रांति व उत्तरायण पर्व',
    imageUrl: makarSankrantiImg,
    themeGradient: 'from-amber-500/40 via-sky-950/65 to-slate-950',
    badgeColor: 'bg-yellow-500/25 text-yellow-200 border-yellow-400',
    iconName: 'Sun',
    ctaText: 'मकर संक्रांति पंचांग व दान विधि देखें',
    significance: '14 जनवरी 2027 को भगवान सूर्य धनु राशि से मकर राशि में प्रवेश कर उत्तरायण होते हैं। फसल कटाई, पवित्र नदी स्नान और तिल-गुड़ व खिचड़ी दान का यह महापर्व पूरे भारत में मनाया जाता है।',
    story: 'भीष्म पितामह ने भी देह त्याग के लिए सूर्य के उत्तरायण होने (मकर संक्रांति) की प्रतीक्षा की थी। इस दिन से देवताओं का दिन प्रारंभ होता है।',
    shubhMuhurat: 'मकर संक्रांति महापुण्य काल (14 जनवरी): प्रातः 07:15 AM से सायं 05:45 PM',
    muhuratDetails: [
      { label: 'पुण्य काल स्नान व दान', time: '07:15 AM - 12:30 PM', importance: 'सर्वश्रेष्ठ खिचड़ी व तिल दान समय' }
    ],
    pujaVidhi: [
      'प्रातः स्नान कर तांबे के लोटे से सूर्य देव को जल, लाल पुष्प व रोली अर्पित करें।',
      'तिल, गुड़, खिचड़ी और गर्म वस्त्रों का दान करें।'
    ],
    mantra: 'ॐ घृणि सूर्याय नमः॥ जपाकुसुम संकाशं काश्यपेयं महाद्युतिम्॥',
    greetingsMessage: 'तिल हम हैं और गुड़ आप, मिठाई हम हैं और मिठास आप! IOIS INDIA की ओर से मकर संक्रांति, लोहड़ी व पोंगल की हार्दिक बधाई!',
    dosAndDonts: {
      dos: ['तिल-गुड़ व खिचड़ी का दान करें और सूर्य अर्घ्य दें।'],
      donts: ['तामसिक भोजन और कटु व्यवहार से दूर रहें।']
    }
  },

  // JAN 25-26 2027: REPUBLIC DAY
  {
    id: 'republic-day-2027',
    startDate: '2027-01-25',
    endDate: '2027-01-26',
    nameHindi: '78वां गणतंत्र दिवस राष्ट्रीय गौरव महोत्सव 2027',
    englishName: 'Republic Day India 2027',
    tagline: 'जय हिन्द! संविधान गौरव, राष्ट्रीय एकता व आत्मनिर्भर डिजिटल भारत का संकल्प',
    badge: 'गणतंत्र दिवस राष्ट्रीय पर्व',
    imageUrl: nationalDayImg,
    themeGradient: 'from-orange-600/35 via-slate-900/75 to-emerald-800/45',
    badgeColor: 'bg-emerald-500/25 text-emerald-200 border-amber-400',
    iconName: 'ShieldCheck',
    ctaText: 'आत्मनिर्भर भारत मिशन से जुड़ें',
    significance: '26 जनवरी 1950 को भारत का महान संविधान लागू हुआ था और हमारा देश एक संप्रभु लोकतांत्रिक गणराज्य बना।',
    story: 'बाबा साहेब डॉ. भीमराव अंबेडकर एवं संविधान सभा के महान निर्माताओं के अथक प्रयासों से भारत को विश्व का सबसे विशाल लोकतांत्रिक संविधान प्राप्त हुआ।',
    shubhMuhurat: 'ध्वजारोहण व राष्ट्रीय वंदन: प्रातः 08:00 AM से 10:30 AM',
    muhuratDetails: [
      { label: 'ध्वजारोहण व परेड', time: '08:00 AM - 11:00 AM', importance: 'तिरंगा वंदन व राष्ट्रगान' }
    ],
    pujaVidhi: [
      'तिरंगे ध्वज को सलामी दें और राष्ट्रगान गाकर देश की प्रगति में योगदान का संकल्प लें।',
      'शिक्षा और डिजिटल स्वावलंबन को अपने क्षेत्र में आगे बढ़ाएं।'
    ],
    mantra: 'वन्दे मातरम्! सत्यमेव जयते! जय हिन्द!',
    greetingsMessage: 'सभी देशवासियों और सदस्यों को IOIS INDIA परिवार की ओर से गणतंत्र दिवस की हार्दिक बधाई!',
    dosAndDonts: {
      dos: ['राष्ट्रीय ध्वज का पूर्ण सम्मान करें।'],
      donts: ['प्लास्टिक के झंडों का प्रयोग न करें।']
    }
  },

  // FEB 11 2027: VASANT PANCHAMI & SARASWATI PUJA (EXACT DATE)
  {
    id: 'vasant-panchami-2027',
    startDate: '2027-02-11',
    endDate: '2027-02-11',
    nameHindi: 'वसंत पंचमी एवं मां सरस्वती पूजन महापर्व 2027',
    englishName: 'Vasant Panchami & Saraswati Puja',
    tagline: 'माघ शुक्ल पंचमी (11 फरवरी) — ज्ञान, बुद्धि, विद्या और कला की देवी मां सरस्वती का पावन प्राकट्य उत्सव',
    badge: 'वसंत पंचमी (माघ शुक्ल पंचमी)',
    imageUrl: templePujaImg,
    themeGradient: 'from-yellow-500/40 via-amber-950/65 to-slate-950',
    badgeColor: 'bg-yellow-400/25 text-yellow-200 border-yellow-300',
    iconName: 'GraduationCap',
    ctaText: 'विद्यार्थी अध्ययन व NCERT नोट्स देखें',
    significance: 'माघ शुक्ल पंचमी (11 फरवरी 2027) को मां सरस्वती की आराधना की जाती है। विद्यार्थियों, शिक्षकों और नए कार्य प्रारंभ करने वालों के लिए यह सर्वश्रेष्ठ अबूझ शुभ मुहूर्त है।',
    story: 'ब्रह्मा जी की सृष्टि में वाणी, संगीत और ज्ञान का संचार करने हेतु इसी दिन मां सरस्वती वीणा लेकर प्रकट हुई थीं।',
    shubhMuhurat: 'मां सरस्वती पूजन मुहूर्त: प्रातः 07:05 AM से 12:35 PM',
    muhuratDetails: [
      { label: 'विद्या आरंभ मुहूर्त', time: '07:05 AM - 12:35 PM', importance: 'छात्रों व पुस्तकों के पूजन हेतु' }
    ],
    pujaVidhi: [
      'पीले वस्त्र धारण कर मां सरस्वती को पीले पुष्प, हल्दी, केसरिया भात व पुस्तकें अर्पित करें।',
      'विद्यार्थी पढ़ाई में एकाग्रता व सफलता के लिए मां वीणावादिनी का वंदन करें।'
    ],
    mantra: 'या कुन्देन्दुतुषारहारधवला या शुभ्रवस्त्रावृता। या वीणावरदण्डमण्डितकरा या श्वेतपद्मासना॥',
    greetingsMessage: 'IOIS INDIA परिवार की ओर से सभी विद्यार्थियों एवं देशवासियों को वसंत पंचमी व सरस्वती पूजा की हार्दिक बधाई!',
    dosAndDonts: {
      dos: ['अपनी पुस्तकों व लेखनी का पूजन कर गुरुजनों का सम्मान करें।'],
      donts: ['विद्या व पुस्तकों का अनादर न करें।']
    }
  },

  // MAR 6 2027: MAHA SHIVARATRI (EXACT DATE)
  {
    id: 'mahashivaratri-2027',
    startDate: '2027-03-06',
    endDate: '2027-03-06',
    nameHindi: 'महाशिवरात्रि महापर्व 2027 — हर हर महादेव',
    englishName: 'Maha Shivaratri 2027',
    tagline: 'फाल्गुन कृष्ण चतुर्दशी (6 मार्च) — देवाधिदेव महादेव व माता पार्वती के पावन मिलन का महापर्व',
    badge: 'महाशिवरात्रि महोत्सव',
    imageUrl: templePujaImg,
    themeGradient: 'from-indigo-700/45 via-slate-900/80 to-amber-900/40',
    badgeColor: 'bg-indigo-500/25 text-indigo-200 border-indigo-400',
    iconName: 'Sparkles',
    ctaText: 'महाशिवरात्रि चार प्रहर पूजा मुहूर्त देखें',
    significance: 'फाल्गुन कृष्ण चतुर्दशी (6 मार्च 2027, शनिवार) को भगवान शिव और माता पार्वती का दिव्य विवाह संपन्न हुआ था।',
    story: 'महाशिवरात्रि की पावन रात्रि में चारों प्रहर शिव अभिषेक करने से समस्त कष्ट दूर होते हैं और मनोकामनाएं पूर्ण होती हैं।',
    shubhMuhurat: 'निशीथ काल महापूजन: रात्रि 12:08 AM से 12:56 AM | प्रातः जलाभिषेक: 06:42 AM',
    muhuratDetails: [
      { label: 'प्रातः जलाभिषेक', time: '06:42 AM - 11:15 AM', importance: 'गंगाजल, दूध व बेलपत्र अर्पण' },
      { label: 'निशीथ काल पूजन', time: '12:08 AM - 12:56 AM', importance: 'सर्वश्रेष्ठ रुद्राभिषेक मुहूर्त' }
    ],
    pujaVidhi: [
      'शिवलिंग पर जल, कच्चा दूध, दही, शहद और बेलपत्र अर्पित करें।',
      'ओम नमः शिवाय पंचाक्षर मंत्र का 108 बार जप करें।'
    ],
    mantra: 'ॐ नमः शिवाय॥ ॐ त्र्यम्बकं यजामहे सुगन्धिं पुष्टिवर्धनम्॥',
    greetingsMessage: 'हर हर महादेव! IOIS INDIA परिवार की ओर से महाशिवरात्रि की हार्दिक शुभकामनाएं!',
    dosAndDonts: {
      dos: ['बेलपत्र, धतूरा व जल शिवलिंग पर श्रद्धापूर्वक अर्पित करें।'],
      donts: ['शिव पूजा में केतकी पुष्प या हल्दी का प्रयोग न करें।']
    }
  },

  // MAR 21-22 2027: HOLIKA DAHAN (21 MAR) & RANGWALI HOLI (22 MAR)
  {
    id: 'holi-2027',
    startDate: '2027-03-21',
    endDate: '2027-03-22',
    nameHindi: 'होलिका दहन (21 मार्च) एवं रंगोत्सव होली (22 मार्च) महापर्व 2027',
    englishName: 'Holi Festival of Colors 2027',
    tagline: 'बुराई पर अच्छाई की विजय, प्रेम के इंद्रधनुषी रंग व आपसी सौहार्द का महापर्व',
    badge: 'रंगोत्सव होली महापर्व',
    imageUrl: holiImg,
    themeGradient: 'from-fuchsia-600/40 via-amber-900/55 to-slate-950',
    badgeColor: 'bg-pink-500/25 text-pink-200 border-pink-400',
    iconName: 'Flame',
    ctaText: 'होलिका दहन व होली मुहूर्त देखें',
    significance: '21 मार्च को होलिका दहन और 22 मार्च 2027 को रंगों की होली (धुलंडी) मनाई जाएगी। यह पर्व सत्य की विजय व आपसी भाईचारे का संदेश देता है।',
    story: 'भक्त प्रह्लाद की अटूट ईश्वर भक्ति की रक्षा के लिए भगवान नरसिंह ने उनकी रक्षा की और होलिका अग्नि में भस्म हो गई।',
    shubhMuhurat: 'होलिका दहन (21 मार्च): रात्रि 08:52 PM से 10:45 PM | रंगोत्सव होली: 22 मार्च प्रातः से',
    muhuratDetails: [
      { label: 'होलिका दहन मुहूर्त', time: '21 मार्च • 08:52 PM - 10:45 PM', importance: 'भद्रा रहित पावन समय' },
      { label: 'रंगोत्सव (धुलंडी)', time: '22 मार्च • प्रातः 07:30 AM से', importance: 'अबीर-गुलाल व गुझिया मिलन' }
    ],
    pujaVidhi: [
      'होलिका की परिक्रमा कर अग्नि में नई फसल की बालियां, नारियल व गुलाल अर्पित करें।',
      'हर्बल अबीर-गुलाल से बड़ों का आशीर्वाद लें और स्नेह बांटें।'
    ],
    mantra: 'असतो मा सद्गमय। तमसो मा ज्योतिर्गमय। प्रेम और सौहार्द सदा बना रहे॥',
    greetingsMessage: 'रंग बरसे खुशियों के! IOIS INDIA परिवार की ओर से होलिका दहन व रंगोत्सव होली की हार्दिक बधाई!',
    dosAndDonts: {
      dos: ['प्राकृतिक व हर्बल गुलाल का प्रयोग करें।'],
      donts: ['किसी की इच्छा के विरुद्ध रंग न लगाएं।']
    }
  },

  // APR 7-15 2027: CHAITRA NAVRATRI & RAM NAVAMI
  {
    id: 'navratri-ramnavami-2027',
    startDate: '2027-04-07',
    endDate: '2027-04-15',
    nameHindi: 'चैत्र नवरात्रि (7 अप्रैल से) व श्री राम नवमी (15 अप्रैल) 2027',
    englishName: 'Chaitra Navratri & Ram Navami',
    tagline: 'मां दुर्गा की शक्ति आराधना व मर्यादा पुरुषोत्तम प्रभु श्रीराम का जन्मोत्सव',
    badge: 'नवरात्रि व राम नवमी महोत्सव',
    imageUrl: templePujaImg,
    themeGradient: 'from-orange-600/40 via-red-950/65 to-slate-950',
    badgeColor: 'bg-orange-500/25 text-amber-200 border-orange-400',
    iconName: 'Flame',
    ctaText: 'नवरात्रि पूजा विधि व मुहूर्त देखें',
    significance: 'चैत्र शुक्ल प्रतिपदा (7 अप्रैल 2027) से विक्रम संवत 2084 व चैत्र नवरात्रि प्रारंभ होती है और 15 अप्रैल को श्री राम नवमी मनाई जाएगी।',
    story: 'नौ दिनों तक मां शक्ति के नौ रूपों की उपासना करने से साधक को धर्म, साहस, विद्या और समृद्धि का आशीर्वाद प्राप्त होता है।',
    shubhMuhurat: 'मध्याह्न श्रीराम जन्मोत्सव (15 अप्रैल): प्रातः 11:10 AM से 01:35 PM',
    muhuratDetails: [
      { label: 'मध्याह्न श्रीराम जन्म', time: '11:10 AM - 01:35 PM', importance: 'भये प्रगट कृपाला महाआरती' }
    ],
    pujaVidhi: [
      'मां भगवती के समक्ष अखंड ज्योति प्रज्वलित कर दुर्गा चालीसा व रामचरितमानस का पाठ करें।'
    ],
    mantra: 'सर्वमङ्गलमाङ्गल्ये शिवे सर्वार्थसाधिके। शरण्ये त्र्यम्बके गौरि नारायणि नमोऽस्तु ते॥',
    greetingsMessage: 'जय माता दी! जय श्री राम! IOIS INDIA परिवार की ओर से चैत्र नवरात्रि व श्री राम नवमी की पावन बधाई!',
    dosAndDonts: {
      dos: ['कन्या पूजन कर सात्विक आचरण रखें।'],
      donts: ['नारियों व कन्याओं का अनादर कदापि न करें।']
    }
  },

  // AUG 15 2027: INDEPENDENCE DAY
  {
    id: 'independence-day-2027',
    startDate: '2027-08-15',
    endDate: '2027-08-15',
    nameHindi: '81वां स्वतंत्रता दिवस राष्ट्रीय गौरव महोत्सव 2027',
    englishName: 'Independence Day India 2027',
    tagline: '15 अगस्त — आजादी का अमृत गौरव और आत्मनिर्भर डिजिटल भारत का संकल्प',
    badge: '15 अगस्त राष्ट्रीय पर्व',
    imageUrl: nationalDayImg,
    themeGradient: 'from-orange-600/35 via-slate-900/75 to-emerald-700/45',
    badgeColor: 'bg-emerald-500/25 text-emerald-200 border-amber-400',
    iconName: 'ShieldCheck',
    ctaText: 'राष्ट्रीय मिशन व विशेष प्लान देखें',
    significance: '15 अगस्त भारत की स्वतंत्रता, अमर बलिदानियों के स्मरण और डिजिटल आत्मनिर्भर भारत निर्माण के संकल्प का पावन दिन है।',
    story: 'लाखों स्वतंत्रता सेनानियों के त्याग से भारत ने 15 अगस्त 1947 को आजादी का सूर्य देखा था।',
    shubhMuhurat: 'ध्वजारोहण: प्रातः 07:30 AM से 09:30 AM',
    muhuratDetails: [{ label: 'तिरंगा वंदन', time: '07:30 AM - 09:30 AM', importance: 'राष्ट्रीय गौरव' }],
    pujaVidhi: ['अमर शहीदों को नमन कर शिक्षा और सेवा का संकल्प लें।'],
    mantra: 'जय हिन्द! वन्दे मातरम्!',
    greetingsMessage: 'IOIS INDIA परिवार की ओर से स्वतंत्रता दिवस की हार्दिक बधाई एवं शुभकामनाएं!',
    dosAndDonts: { dos: ['राष्ट्रीय एकता और स्वच्छता बनाए रखें।'], donts: ['तिरंगे का अनादर न करें।'] }
  },

  // AUG 17 2027: RAKSHA BANDHAN
  {
    id: 'raksha-bandhan-2027',
    startDate: '2027-08-17',
    endDate: '2027-08-17',
    nameHindi: 'पावन रक्षाबंधन महोत्सव 2027',
    englishName: 'Raksha Bandhan 2027',
    tagline: 'श्रावण पूर्णिमा (17 अगस्त) — भाई-बहन के अटूट प्रेम व रक्षा सूत्र का पावन पर्व',
    badge: 'रक्षाबंधन पर्व',
    imageUrl: bhaidoojImg,
    themeGradient: 'from-rose-600/40 via-amber-950/60 to-slate-950',
    badgeColor: 'bg-pink-500/25 text-pink-200 border-pink-400',
    iconName: 'Heart',
    ctaText: 'रक्षाबंधन राखी मुहूर्त देखें',
    significance: 'श्रावण शुक्ल पूर्णिमा (17 अगस्त 2027) को बहनें अपने भाइयों की कलाई पर स्नेह और सुरक्षा का रक्षा सूत्र (राखी) बांधती हैं।',
    story: 'इंद्र-शची और श्रीकृष्ण-द्रौपदी की रक्षा सूत्र परंपरा से रक्षाबंधन भारतीय संस्कृति का प्रमुख पारिवारिक पर्व बना।',
    shubhMuhurat: 'राखी बांधने का शुभ समय: प्रातः 06:35 AM से सायं 05:15 PM (भद्रा रहित)',
    muhuratDetails: [{ label: 'राखी शुभ मुहूर्त', time: '06:35 AM - 05:15 PM', importance: 'पूर्णिमा श्रवण योग' }],
    pujaVidhi: ['रोली, अक्षत से भाई का तिलक कर दाहिनी कलाई पर राखी बांधें व मिठाई खिलाएं।'],
    mantra: 'येन बद्धो बली राजा दानवेन्द्रो महाबलः। तेन त्वामनुबध्नामि रक्षे मा चल मा चल॥',
    greetingsMessage: 'IOIS INDIA परिवार की ओर से रक्षाबंधन महापर्व की हार्दिक बधाई व मंगलकामनाएं!',
    dosAndDonts: { dos: ['भद्रा रहित शुभ मुहूर्त में राखी बांधें।'], donts: ['अशुभ भद्रा काल में राखी न बांधें।'] }
  },

  // AUG 25 2027: KRISHNA JANMASHTAMI
  {
    id: 'janmashtami-2027',
    startDate: '2027-08-25',
    endDate: '2027-08-25',
    nameHindi: 'श्री कृष्ण जन्माष्टमी महापर्व 2027 — नंद घर आनंद भयो',
    englishName: 'Krishna Janmashtami 2027',
    tagline: 'भाद्रपद कृष्ण अष्टमी (25 अगस्त) — योगेश्वर भगवान श्रीकृष्ण का पावन जन्मोत्सव',
    badge: 'श्री कृष्ण जन्माष्टमी',
    imageUrl: templePujaImg,
    themeGradient: 'from-indigo-700/45 via-blue-950/75 to-slate-950',
    badgeColor: 'bg-sky-500/25 text-sky-200 border-sky-400',
    iconName: 'Sparkles',
    ctaText: 'निशीथ जन्मोत्सव मुहूर्त देखें',
    significance: 'भाद्रपद कृष्ण अष्टमी की मध्यरात्रि (25 अगस्त 2027) को रोहिणी नक्षत्र में भगवान श्रीकृष्ण का अवतरण हुआ था।',
    story: 'मथुरा के कारागार में देवकी-वासुदेव के घर धर्म की स्थापना और अधर्म के विनाश हेतु प्रभु श्रीकृष्ण ने जन्म लिया।',
    shubhMuhurat: 'निशीथ जन्मोत्सव पूजन: रात्रि 12:00 AM से 12:45 AM',
    muhuratDetails: [{ label: 'मध्यरात्रि महाआरती', time: '12:00 AM - 12:45 AM', importance: 'बाल गोपाल अभिषेक' }],
    pujaVidhi: ['लड्डू गोपाल को पंचामृत से स्नान कराकर माखन-मिश्री व तुलसी का भोग लगाएं।'],
    mantra: 'ॐ नमो भगवते वासुदेवाय॥ हरे कृष्ण हरे कृष्ण कृष्ण कृष्ण हरे हरे॥',
    greetingsMessage: 'जय श्री कृष्ण! IOIS INDIA परिवार की ओर से श्री कृष्ण जन्माष्टमी की हार्दिक बधाई!',
    dosAndDonts: { dos: ['माखन-मिश्री व तुलसी अर्पित करें।'], donts: ['दिनभर सात्विकता बनाए रखें।'] }
  },

  // SEP 4 2027: GANESH CHATURTHI
  {
    id: 'ganesh-chaturthi-2027',
    startDate: '2027-09-04',
    endDate: '2027-09-04',
    nameHindi: 'श्री गणेश चतुर्थी (विनायक चतुर्थी) महापर्व 2027',
    englishName: 'Ganesh Chaturthi 2027',
    tagline: 'भाद्रपद शुक्ल चतुर्थी (4 सितम्बर) — विघ्नहर्ता श्री गणेश जी का पावन प्राकट्य उत्सव',
    badge: 'गणेश चतुर्थी महोत्सव',
    imageUrl: templePujaImg,
    themeGradient: 'from-orange-600/40 via-amber-950/70 to-slate-950',
    badgeColor: 'bg-orange-500/25 text-amber-200 border-orange-400',
    iconName: 'Sparkles',
    ctaText: 'गणपति स्थापना शुभ मुहूर्त देखें',
    significance: 'भाद्रपद शुक्ल चतुर्थी (4 सितम्बर 2027) को बुद्धि, विवेक और मंगल के देवता भगवान श्री गणेश की स्थापना व आराधना की जाती है।',
    story: 'माता पार्वती द्वारा निर्मित श्री गणेश जी को महादेव ने प्रथम पूज्य होने का वरदान प्रदान किया।',
    shubhMuhurat: 'मध्याह्न गणेश स्थापना: प्रातः 11:05 AM से 01:35 PM',
    muhuratDetails: [{ label: 'मध्याह्न गणेश पूजन', time: '11:05 AM - 01:35 PM', importance: 'विघ्नहर्ता स्थापना मुहूर्त' }],
    pujaVidhi: ['दूर्वा, सिंदूर और मोदक अर्पित कर गणपति अथर्वशीर्ष का पाठ करें।'],
    mantra: 'वक्रतुण्ड महाकाय सूर्यकोटि समप्रभ। निर्विघ्नं कुरु मे देव सर्वकार्येषु सर्वदा॥',
    greetingsMessage: 'गणपति बप्पा मोरया! IOIS INDIA परिवार की ओर से गणेश चतुर्थी की हार्दिक शुभकामनाएं!',
    dosAndDonts: { dos: ['गणपति बप्पा को 21 दूर्वा व मोदक अर्पित करें।'], donts: ['चतुर्थी की रात्रि को चंद्र दर्शन से बचें।'] }
  },

  // OCT 9 2027: DUSSEHRA / VIJAYADASHAMI
  {
    id: 'dussehra-2027',
    startDate: '2027-10-09',
    endDate: '2027-10-09',
    nameHindi: 'विजयादशमी (दशहरा) महापर्व 2027',
    englishName: 'Dussehra / Vijayadashami 2027',
    tagline: 'आश्विन शुक्ल दशमी (9 अक्टूबर) — असत्य पर सत्य और धर्म की महाविजय का पर्व',
    badge: 'विजयादशमी महापर्व',
    imageUrl: diwaliImg,
    themeGradient: 'from-amber-600/45 via-red-950/70 to-slate-950',
    badgeColor: 'bg-amber-500/25 text-amber-200 border-amber-400',
    iconName: 'Flame',
    ctaText: 'विजय मुहूर्त व अपराजिता पूजन देखें',
    significance: 'आश्विन शुक्ल दशमी (9 अक्टूबर 2027) को प्रभु श्रीराम ने रावण का संहार किया और मां दुर्गा ने महिषासुर का वध कर धर्म की स्थापना की।',
    story: 'शारदीय नवरात्रि के पश्चात दशमी को शस्त्र, शमी वृक्ष और अपराजिता पूजन कर नए कार्यों में विजय का संकल्प लिया जाता है।',
    shubhMuhurat: 'विजय मुहूर्त: दोपहर 02:04 PM से 02:50 PM',
    muhuratDetails: [{ label: 'विजय मुहूर्त', time: '02:04 PM - 02:50 PM', importance: 'सर्वकार्य सिद्धि मुहूर्त' }],
    pujaVidhi: ['शमी वृक्ष का पूजन करें और बड़ों को शमी पत्र देकर आशीर्वाद लें।'],
    mantra: 'ॐ दशरथाय विद्महे सीतावल्लभाय धीमहि। तन्नो रामः प्रचोदयात्॥',
    greetingsMessage: 'IOIS INDIA परिवार की ओर से विजयादशमी (दशहरा) महापर्व की हार्दिक बधाई व शुभकामनाएं!',
    dosAndDonts: { dos: ['अपने भीतर की बुराइयों को त्यागने का संकल्प लें।'], donts: ['अहंकार और क्रोध न करें।'] }
  },

  // OCT 27-31 2027: DIWALI MAHOTSAV (Dhanteras Oct 27, Diwali Oct 29, Bhai Dooj Oct 31)
  {
    id: 'diwali-2027',
    startDate: '2027-10-27',
    endDate: '2027-10-31',
    nameHindi: 'दीपावली (29 अक्टूबर), धनतेरस व भैया दूज महोत्सव 2027',
    englishName: 'Diwali Mahotsav 2027',
    tagline: 'प्रकाशोत्सव, महालक्ष्मी कृपा और अखंड स्वावलंबन का महापर्व',
    badge: 'दीपावली महापर्व 2027',
    imageUrl: diwaliImg,
    themeGradient: 'from-amber-600/45 via-red-950/70 to-slate-950',
    badgeColor: 'bg-amber-500/25 text-amber-200 border-amber-400',
    iconName: 'Flame',
    ctaText: 'दीपावली विशेष प्लान्स देखें',
    significance: '27 अक्टूबर धनतेरस, 29 अक्टूबर दीपावली (लक्ष्मी पूजन) और 31 अक्टूबर को भैया दूज मनाया जाएगा।',
    story: 'भगवान श्रीराम के अयोध्या आगमन पर संपूर्ण नगरी दीपों से जगमगा उठी थी।',
    shubhMuhurat: 'प्रदोष काल लक्ष्मी पूजन (29 अक्टूबर): सायं 05:40 PM से 08:15 PM',
    muhuratDetails: [{ label: 'लक्ष्मी पूजन (29 अक्टू.)', time: '05:40 PM - 08:15 PM', importance: 'प्रदोष स्थिर लग्न' }],
    pujaVidhi: ['मां लक्ष्मी व गणेश जी का पूजन कर दीपदान करें।'],
    mantra: 'ॐ श्रीं ह्रीं क्लीं श्रीं सिद्ध लक्ष्म्यै नमः॥',
    greetingsMessage: 'IOIS INDIA परिवार की ओर से शुभ दीपावली की हार्दिक बधाई एवं शुभकामनाएं!',
    dosAndDonts: { dos: ['स्वच्छता व रोशनी करें।'], donts: ['अनावश्यक प्रदूषण न करें।'] }
  }
];

function catalogToFestivalInfo(entry: FestivalCatalogEntry, targetDateKey: string, isUpcomingFlag: boolean, daysAhead: number): DayFestivalInfo {
  const cleanDateStr = isUpcomingFlag
    ? formatHindiDateFromIso(entry.startDate)
    : formatHindiDateFromIso(targetDateKey);

  return {
    id: entry.id,
    nameHindi: entry.nameHindi,
    englishName: entry.englishName,
    tagline: entry.tagline,
    dateStr: cleanDateStr,
    startDate: entry.startDate,
    endDate: entry.endDate,
    isUpcoming: isUpcomingFlag,
    daysRemaining: daysAhead,
    badge: entry.badge,
    imageUrl: entry.imageUrl,
    themeGradient: entry.themeGradient,
    badgeColor: entry.badgeColor,
    iconName: entry.iconName,
    significance: entry.significance,
    story: entry.story,
    shubhMuhurat: entry.shubhMuhurat,
    muhuratDetails: entry.muhuratDetails,
    pujaVidhi: entry.pujaVidhi,
    mantra: entry.mantra,
    greetingsMessage: entry.greetingsMessage,
    dosAndDonts: entry.dosAndDonts,
  };
}

/**
 * Returns ALL currently active festivals whose [startDate, endDate] includes targetDate.
 * Automatically ignores any festival whose endDate < today!
 */
export function getActiveFestivalsForDate(date: Date = new Date()): DayFestivalInfo[] {
  const todayKey = toLocalIsoDateKey(date);
  return FESTIVAL_CATALOG
    .filter((f) => f.startDate <= todayKey && todayKey <= f.endDate)
    .map((f) => catalogToFestivalInfo(f, todayKey, false, 0));
}

/**
 * Returns UPCOMING festivals strictly AFTER targetDate (startDate > today),
 * ordered chronologically so nearest upcoming festival comes first.
 */
export function getUpcomingFestivals(date: Date = new Date(), limit: number = 3, maxDaysAhead: number = 75): DayFestivalInfo[] {
  const todayKey = toLocalIsoDateKey(date);
  const futureAll = FESTIVAL_CATALOG
    .filter((f) => f.startDate > todayKey)
    .sort((a, b) => a.startDate.localeCompare(b.startDate));

  const withinWindow = futureAll.filter((f) => diffDaysBetweenKeys(todayKey, f.startDate) <= maxDaysAhead);
  const picked = (withinWindow.length > 0 ? withinWindow : futureAll).slice(0, limit);

  return picked.map((f) => {
    const days = Math.max(1, diffDaysBetweenKeys(todayKey, f.startDate));
    return catalogToFestivalInfo(f, todayKey, true, days);
  });
}

const SHUKLA_TITHI_NAMES = [
  'प्रतिपदा (Pratipada)',
  'द्वितीया (Dwitiya)',
  'तृतीया (Tritiya)',
  'चतुर्थी (Chaturthi)',
  'पंचमी (Panchami)',
  'षष्ठी (Shashthi)',
  'सप्तमी (Saptami)',
  'अष्टमी (Ashtami)',
  'नवमी (Navami)',
  'दशमी (Dashami)',
  'एकादशी (Ekadashi)',
  'द्वादशी (Dwadashi)',
  'त्रयोदशी (Trayodashi)',
  'चतुर्दशी (Chaturdashi)',
  'पूर्णिमा (Purnima)',
];

const KRISHNA_TITHI_NAMES = [
  'प्रतिपदा (Pratipada)',
  'द्वितीया (Dwitiya)',
  'तृतीया (Tritiya)',
  'चतुर्थी (Chaturthi)',
  'पंचमी (Panchami)',
  'षष्ठी (Shashthi)',
  'सप्तमी (Saptami)',
  'अष्टमी (Ashtami)',
  'नवमी (Navami)',
  'दशमी (Dashami)',
  'एकादशी (Ekadashi)',
  'द्वादशी (Dwadashi)',
  'त्रयोदशी (Trayodashi)',
  'चतुर्दशी (Chaturdashi)',
  'अमावस्या (Amavasya)',
];

const NAKSHATRA_NAMES = [
  'अश्विनी (Ashwini)', 'भरणी (Bharani)', 'कृत्तिका (Krittika)', 'रोहिणी (Rohini)',
  'मृगशिरा (Mrigashirsha)', 'आर्द्रा (Ardra)', 'पुनर्वसु (Punarvasu)', 'पुष्य (Pushya)',
  'आश्लेषा (Ashlesha)', 'मघा (Magha)', 'पूर्वाफाल्गुनी (Purva Phalguni)', 'उत्तराफाल्गुनी (Uttara Phalguni)',
  'हस्त (Hasta)', 'चित्रा (Chitra)', 'स्वाति (Swati)', 'विशाखा (Vishakha)',
  'अनुराधा (Anuradha)', 'ज्येष्ठा (Jyeshtha)', 'मूल (Mula)', 'पूर्वाषाढ़ा (Purva Ashadha)',
  'उत्तराषाढ़ा (Uttara Ashadha)', 'श्रवण (Shravana)', 'धनिष्ठा (Dhanishta)', 'शतभिषा (Shatabhisha)',
  'पूर्वाभाद्रपद (Purva Bhadrapada)', 'उत्तराभाद्रपद (Uttara Bhadrapada)', 'रेवती (Revati)'
];

const YOGA_NAMES = [
  'विष्कुम्भ (Vishkumbha)', 'प्रीति (Priti)', 'आयुष्मान (Ayushman)', 'सौभाग्य (Saubhagya)',
  'शोभन (Shobhana)', 'अतिगण्ड (Atiganda)', 'सुकर्मा (Sukarma)', 'धृति (Dhriti)',
  'शूल (Shula)', 'गण्ड (Ganda)', 'वृद्धि (Vriddhi)', 'ध्रुव (Dhruva)',
  'व्याघात (Vyaghata)', 'हर्षण (Harshana)', 'वज्र (Vajra)', 'सिद्धि (Siddhi)',
  'व्यतीपात (Vyatipata)', 'वरीयान (Variyana)', 'परिघ (Parigha)', 'शिव (Shiva)',
  'सिद्ध (Siddha)', 'साध्य (Sadhya)', 'शुभ (Shubha)', 'शुक्ल (Shukla)',
  'ब्रह्म (Brahma)', 'ऐन्द्र (Indra)', 'वैधृति (Vaidhriti)'
];

const RASHI_NAMES = [
  'मेष', 'वृषभ', 'मिथुन', 'कर्क', 'सिंह', 'कन्या',
  'तुला', 'वृश्चिक', 'धनु', 'मकर', 'कुंभ', 'मीन'
];

function getKaranaName(karanaIdx0to59: number): string {
  if (karanaIdx0to59 === 0) return 'किंस्तुघ्न (Kimstughna)';
  if (karanaIdx0to59 === 57) return 'शकुनि (Shakuni)';
  if (karanaIdx0to59 === 58) return 'चतुष्पद (Chatushpada)';
  if (karanaIdx0to59 === 59) return 'नाग (Naga)';
  const movable = [
    'बव (Bava)',
    'बालव (Balava)',
    'कौलव (Kaulava)',
    'तैतिल (Taitila)',
    'गर (Gara)',
    'वणिज (Vanija)',
    'विष्टि / भद्रा (Vishti)',
  ];
  return movable[(karanaIdx0to59 - 1) % 7];
}

function formatTithiLabel(idx0to29: number): { pakshaShort: string; name: string; full: string } {
  const safeIdx = ((idx0to29 % 30) + 30) % 30;
  if (safeIdx < 15) {
    const name = SHUKLA_TITHI_NAMES[safeIdx];
    return { pakshaShort: 'शुक्ल पक्ष', name, full: `शुक्ल ${name}` };
  }
  const name = KRISHNA_TITHI_NAMES[safeIdx - 15];
  return { pakshaShort: 'कृष्ण पक्ष', name, full: `कृष्ण ${name}` };
}

/**
 * Dynamic Astronomical Drik Ganita Vedic Panchang & Muhurat Calculator (IST / India Standard)
 */
export function calculateLiveVedicPanchang(targetDate: Date = new Date()): LivePanchangDetails {
  const istKey = toLocalIsoDateKey(targetDate);
  const [istY, istM, istD] = istKey.split('-').map(Number);
  const year = istY || targetDate.getFullYear();
  const monthNum = istM || targetDate.getMonth() + 1;
  const day = istD || targetDate.getDate();
  const istWeekdayIndex = parseLocalIsoDate(istKey).getUTCDay();

  const hindiDateStr = targetDate.toLocaleDateString('hi-IN', {
    timeZone: 'Asia/Kolkata',
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const englishDateStr = targetDate.toLocaleDateString('en-IN', {
    timeZone: 'Asia/Kolkata',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  const daysOfWeek = [
    'रविवार (Ravivar)',
    'सोमवार (Somvar)',
    'मंगलवार (Mangalvar)',
    'बुधवार (Budhvar)',
    'गुरुवार (Guruvar)',
    'शुक्रवार (Shukravar)',
    'शनिवार (Shanivar)',
  ];
  const vaara = daysOfWeek[istWeekdayIndex] || daysOfWeek[targetDate.getDay()];

  // 1. Exact Sunrise & Sunset (India standard reference)
  const { riseMs, setMs } = computeIndiaSunriseSunset(year, monthNum, day);
  const dayDurationMs = Math.max(8 * 3600_000, setMs - riseMs);
  const eighthPartMs = dayDurationMs / 8;

  // 2. Udaya Tithi, Nakshatra, Yoga, Karana at Sunrise + exact end-times
  const tithiCross = findNextDivisionCrossing(riseMs, 12, (ms) => calcAstroAtUtcMs(ms).tithiDiff);
  const nakCross = findNextDivisionCrossing(riseMs, 360 / 27, (ms) => calcAstroAtUtcMs(ms).moonSid);
  const yogaCross = findNextDivisionCrossing(riseMs, 360 / 27, (ms) => calcAstroAtUtcMs(ms).yogaSum);
  const karanaCross = findNextDivisionCrossing(riseMs, 6, (ms) => calcAstroAtUtcMs(ms).tithiDiff);

  const sunriseAstro = calcAstroAtUtcMs(riseMs);
  const tithiIdx = ((tithiCross.index % 30) + 30) % 30;
  const nextTithiIdx = (tithiIdx + 1) % 30;
  const tithiInfo = formatTithiLabel(tithiIdx);
  const nextTithiInfo = formatTithiLabel(nextTithiIdx);

  const nakIdx = ((nakCross.index % 27) + 27) % 27;
  const nextNakIdx = (nakIdx + 1) % 27;

  const yogaIdx = ((yogaCross.index % 27) + 27) % 27;
  const nextYogaIdx = (yogaIdx + 1) % 27;

  const karanaIdx = ((karanaCross.index % 60) + 60) % 60;
  const nextKaranaIdx = (karanaIdx + 1) % 60;

  // Determine whether end-time falls on next calendar day in IST
  const endDayLabel = (endMs: number) =>
    toLocalIsoDateKey(new Date(endMs)) === istKey ? '' : ' (अगले दिन)';

  // 3. Hindu Lunar Month (Purnimanta & Amanta) & Samvat
  const lunarMonth = resolveHinduLunarMonth(riseMs, tithiIdx);
  const shortMonthHi = lunarMonth.purnimantaName.split(' (')[0];
  const pakshaLabel =
    tithiIdx < 15 ? 'शुक्ल पक्ष (Shukla Paksha)' : 'कृष्ण पक्ष (Krishna Paksha)';

  // 4. Surya & Chandra Rashi (from real sidereal longitudes)
  const suryaRashiIdx = Math.floor(sunriseAstro.sunSid / 30) % 12;
  const chandraRashiIdx = Math.floor(sunriseAstro.moonSid / 30) % 12;

  // 5. Ritu & Ayana from tropical Sun longitude
  const tropSign = Math.floor(sunriseAstro.sunTrop / 30) % 12;
  const ayan =
    sunriseAstro.sunTrop >= 270 || sunriseAstro.sunTrop < 90
      ? 'उत्तरायण (Uttarayana)'
      : 'दक्षिणायन (Dakshinayana)';
  const ritu =
    tropSign === 10 || tropSign === 11
      ? 'शिशिर ऋतु (Shishira)'
      : tropSign === 0 || tropSign === 1
      ? 'वसंत ऋतु (Vasanta)'
      : tropSign === 2 || tropSign === 3
      ? 'ग्रीष्म ऋतु (Grishma)'
      : tropSign === 4 || tropSign === 5
      ? 'वर्षा ऋतु (Varsha)'
      : tropSign === 6 || tropSign === 7
      ? 'शरद ऋतु (Sharad)'
      : 'हेमंत ऋतु (Hemanta)';

  // 6. Approx Moonrise / Moonset from Sun-Moon elongation (~50 min shift per tithi)
  const lunarAgeRatio = sunriseAstro.tithiDiff / 360; // 0 = New Moon, 0.5 = Full Moon
  const moonriseMs = riseMs + lunarAgeRatio * 24 * 3600_000;
  const moonsetMs = setMs + lunarAgeRatio * 24 * 3600_000;

  // 7. Authentic Daytime Muhurat & Inauspicious Slots from Sunrise & Sunset
  const rahuSlotByDay = [7, 1, 6, 4, 5, 3, 2]; // 0-indexed 8ths (Sun=8th, Mon=2nd, Tue=7th, Wed=5th, Thu=6th, Fri=4th, Sat=3rd)
  const yamaSlotByDay = [4, 3, 2, 1, 0, 6, 5]; // Sun=5th, Mon=4th, Tue=3rd, Wed=2nd, Thu=1st, Fri=7th, Sat=6th
  const gulikaSlotByDay = [6, 5, 4, 3, 2, 1, 0]; // Sun=7th, Mon=6th, ..., Sat=1st

  const slotRange = (slotIdx: number) =>
    formatIstRange(riseMs + slotIdx * eighthPartMs, riseMs + (slotIdx + 1) * eighthPartMs);

  const solarNoonMs = (riseMs + setMs) / 2;
  const halfMuhuratMs = dayDurationMs / 30; // 1/15th of daytime (±1/30th)
  const abhijitStr =
    istWeekdayIndex === 3
      ? `${formatIstRange(solarNoonMs - halfMuhuratMs, solarNoonMs + halfMuhuratMs)} (बुधवार — अभिजित वर्जित)`
      : `${formatIstRange(solarNoonMs - halfMuhuratMs, solarNoonMs + halfMuhuratMs)} (सर्वश्रेष्ठ शुभ समय)`;

  const brahmaStr = `${formatIstRange(riseMs - 96 * 60_000, riseMs - 48 * 60_000)} (अमृत बेला)`;
  const godhuliStr = `${formatIstRange(setMs - 12 * 60_000, setMs + 12 * 60_000)} (संध्या वंदन काल)`;
  const amritKaalStr = slotRange((istWeekdayIndex + 2) % 8);

  // 8. Daytime Choghadiya Matrix (8 parts from Sunrise to Sunset based on weekday)
  const CHOGHADIYA_ORDER = ['udveg', 'chal', 'labh', 'amrit', 'kaal', 'shubh', 'rog'] as const;
  // Starting Choghadiya index for Sun..Sat: Sun=udveg(0), Mon=amrit(3), Tue=rog(6), Wed=labh(2), Thu=shubh(5), Fri=chal(1), Sat=kaal(4)
  const START_CHOGHADIYA_BY_DAY = [0, 3, 6, 2, 5, 1, 4];
  const chogStartIdx = START_CHOGHADIYA_BY_DAY[istWeekdayIndex] ?? 0;
  const choghadiyaSlots: Record<'shubh' | 'labh' | 'amrit' | 'chal' | 'kaal' | 'rog' | 'udveg', string[]> = {
    shubh: [],
    labh: [],
    amrit: [],
    chal: [],
    kaal: [],
    rog: [],
    udveg: [],
  };
  for (let i = 0; i < 8; i++) {
    const kind = CHOGHADIYA_ORDER[(chogStartIdx + i) % 7];
    choghadiyaSlots[kind].push(slotRange(i));
  }

  const festival = getFestivalForDate(targetDate);

  const shortNextTithi = nextTithiInfo.name.split(' (')[0];
  const shortNextNak = NAKSHATRA_NAMES[nextNakIdx].split(' (')[0];
  const shortNextYoga = YOGA_NAMES[nextYogaIdx].split(' (')[0];
  const shortNextKarana = getKaranaName(nextKaranaIdx).split(' (')[0];

  const tithiEndTimeStr = `${formatIstClock(tithiCross.endMs)}${endDayLabel(tithiCross.endMs)} तक (तदुपरांत ${shortNextTithi})`;
  const nakEndTimeStr = `${formatIstClock(nakCross.endMs)}${endDayLabel(nakCross.endMs)} तक (तदुपरांत ${shortNextNak})`;
  const yogaEndTimeStr = `${formatIstClock(yogaCross.endMs)}${endDayLabel(yogaCross.endMs)} तक (तदुपरांत ${shortNextYoga})`;
  const karanaEndTimeStr = `${formatIstClock(karanaCross.endMs)}${endDayLabel(karanaCross.endMs)} तक (तदुपरांत ${shortNextKarana})`;

  const fullTithiStr = `${shortMonthHi} ${tithiInfo.full}`;
  const summaryLine = `${shortMonthHi} ${tithiInfo.name.split(' (')[0]} (${tithiInfo.pakshaShort}) · ${vaara.split(' (')[0]} · ${NAKSHATRA_NAMES[nakIdx].split(' (')[0]} नक्षत्र`;

  return {
    dateHindi: hindiDateStr,
    englishDate: englishDateStr,
    samvat: `विक्रम संवत ${lunarMonth.hinduYearVikram}`,
    shakaSamvat: `शक संवत ${lunarMonth.hinduYearShaka}`,
    hinduMonth: `${shortMonthHi} मास (${tithiInfo.pakshaShort})`,
    tithi: fullTithiStr,
    tithiNameOnly: `${tithiInfo.pakshaShort.split(' ')[0]} ${tithiInfo.name.split(' (')[0]}`,
    nextTithi: nextTithiInfo.full,
    tithiEndTime: tithiEndTimeStr,
    paksha: pakshaLabel,
    nakshatra: NAKSHATRA_NAMES[nakIdx],
    nakshatraEndTime: nakEndTimeStr,
    yoga: YOGA_NAMES[yogaIdx],
    yogaEndTime: yogaEndTimeStr,
    karana: getKaranaName(karanaIdx),
    karanaEndTime: karanaEndTimeStr,
    vaara,
    ritu,
    ayan,
    sunrise: formatIstClock(riseMs),
    sunset: formatIstClock(setMs),
    moonrise: formatIstClock(moonriseMs),
    moonset: formatIstClock(moonsetMs),
    suryaRashi: `${RASHI_NAMES[suryaRashiIdx]} राशि (सूर्य देव)`,
    chandraRashi: `${RASHI_NAMES[chandraRashiIdx]} राशि (चंद्र देव)`,
    brahmaMuhurat: brahmaStr,
    abhijitMuhurat: abhijitStr,
    godhuliMuhurat: godhuliStr,
    amritKaal: amritKaalStr,
    rahuKaal: slotRange(rahuSlotByDay[istWeekdayIndex] ?? 1),
    yamaganda: slotRange(yamaSlotByDay[istWeekdayIndex] ?? 3),
    gulikaKaal: slotRange(gulikaSlotByDay[istWeekdayIndex] ?? 5),
    locationLabel: 'नई दिल्ली / भारतीय मानक समय (IST)',
    panchangSummaryLine: summaryLine,
    choghadiya: {
      shubh: choghadiyaSlots.shubh[0] || slotRange(2),
      labh: choghadiyaSlots.labh[0] || slotRange(5),
      amrit: choghadiyaSlots.amrit.join(' | ') || slotRange(0),
      chal: choghadiyaSlots.chal[0] || slotRange(4),
      kaal: choghadiyaSlots.kaal[0] || slotRange(1),
      rog: choghadiyaSlots.rog[0] || slotRange(3),
      udveg: choghadiyaSlots.udveg[0] || slotRange(6),
    },
    festivalsToday: festival,
  };
}

/**
 * Returns active festival for the specified date; if no active festival is on that exact date,
 * returns auspicious daily panchang fallback (past or future festivals NEVER appear as today's live festival).
 */
export function getFestivalForDate(date: Date = new Date()): DayFestivalInfo {
  const activeList = getActiveFestivalsForDate(date);
  if (activeList.length > 0) {
    return activeList[0];
  }

  return {
    id: 'daily-vedic-divas',
    nameHindi: 'आज का पावन सनातन दिवस व दैनिक संकल्प',
    englishName: "Today's Auspicious Day",
    tagline: 'दैनिक वैदिक ऊर्जा, शुभ मुहूर्त, सकारात्मक विचार व स्वावलंबन',
    dateStr: date.toLocaleDateString('hi-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'long', year: 'numeric' }),
    badge: 'आज का पावन दिवस संदेश',
    imageUrl: missionImg,
    themeGradient: 'from-amber-600/35 via-slate-900/75 to-slate-950',
    badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-400',
    iconName: 'Sun',
    significance: 'प्रत्येक नया दिन ईश्वर का दिया हुआ एक अनमोल अवसर है। प्रातःकाल सूर्य देव के दर्शन और शुभ मुहूर्त में किए गए कार्य व्यक्ति को आर्थिक, मानसिक और शारीरिक रूप से सबल बनाते हैं।',
    story: 'सनातन परंपरा में प्रत्येक दिन किसी न किसी देवी-देवता और ग्रह को समर्पित है। आज के दिन शुभ चौघड़िया में नए काम की शुरुआत और स्वावलंबन का संकल्प जीवन में विजय दिलाता है।',
    shubhMuhurat: 'अभिजित मुहूर्त व शुभ चौघड़िया के अनुसार कार्य सिद्धि समय',
    muhuratDetails: [
      { label: 'सूर्योदय अर्घ्य', time: 'प्रातः सूर्योदय काल', importance: 'स्वास्थ्य व सकारात्मक ऊर्जा' },
      { label: 'अभिजित मुहूर्त', time: 'दोपहर मध्याह्न काल', importance: 'सभी शुभ कार्यों के लिए उत्तम' }
    ],
    pujaVidhi: [
      'प्रातः सूर्योदय पूर्व उठकर माता-पिता व बड़ों का चरण स्पर्श करें।',
      'स्नान कर तांबे के लोटे से सूर्य देव को जल (अर्घ्य) अर्पित करें।',
      'गायत्री मंत्र का 11 बार जप करें और दिन की कार्य योजना बनाएं।'
    ],
    mantra: 'ॐ भूर्भुवः स्वः तत्सवितुर्वरेण्यं भर्गो देवस्य धीमहि धियो यो नः प्रचोदयात्॥',
    greetingsMessage: 'IOIS INDIA परिवार की ओर से आपका आज का दिन अत्यंत मंगलमय, ऊर्जावान और फलदायी हो!',
    dosAndDonts: {
      dos: ['सूर्योदय के समय तांबे के लोटे से जल दें।', 'शुभ चौघड़िया देखकर महत्वपूर्ण कार्य करें।'],
      donts: ['राहु काल के समय नए अनुबंध या बड़े निवेश से बचें।']
    }
  };
}

/**
 * 12 Rashis with live IST daily-changing Dainik Rashifal (automatically updates every day)
 */
export function getDetailedRashiHoroscope(rashiId?: string, targetDate: Date = new Date()): DailyRashiForecast[] {
  return computeDailyRashifalForDate(rashiId, targetDate);
}

function festivalToSliderItem(fest: DayFestivalInfo, orderIndex: number): HomeSliderItem {
  const isUpcoming = Boolean(fest.isUpcoming);
  const days = fest.daysRemaining ?? 0;
  const shortMuhurat = fest.shubhMuhurat.split('(')[0].split('|')[0].trim();

  const countdownLabel = !isUpcoming
    ? 'आज का लाइव महापर्व'
    : days === 1
      ? 'कल का आगामी महापर्व'
      : `आगामी महापर्व (${days} दिन शेष)`;

  const title = isUpcoming
    ? `IOIS INDIA की ओर से आगामी ${fest.nameHindi} की अग्रिम बधाई एवं शुभकामनाएं`
    : `IOIS INDIA की ओर से ${fest.nameHindi} की हार्दिक बधाई एवं शुभकामनाएं`;

  const subtitle = isUpcoming
    ? `${fest.dateStr} को मनाया जाएगा ${fest.englishName} — ${fest.tagline}`
    : `${fest.tagline} — ${fest.dateStr}`;

  return {
    id: `dynamic-festive-${fest.id}-${isUpcoming ? 'upcoming' : 'live'}`,
    festivalId: fest.id,
    festivalName: fest.englishName,
    startDate: fest.startDate,
    endDate: fest.endDate,
    isUpcoming,
    daysRemaining: days,
    title,
    subtitle,
    tag: countdownLabel,
    category: 'festival',
    description: fest.greetingsMessage,
    bgGradient: fest.themeGradient || 'from-amber-600/40 via-red-950/60 to-slate-950',
    badgeText: `शुभ मुहूर्त: ${shortMuhurat}`,
    badgeColor: fest.badgeColor || 'bg-amber-500/25 text-amber-300 border-amber-400',
    iconName: fest.iconName || 'Sparkles',
    ctaText: 'पूरा बधाई बैनर व शुभ मुहूर्त देखें',
    ctaAction: 'plans',
    highlightText: `${fest.dateStr} • शुभ मुहूर्त: ${shortMuhurat}`,
    imageUrl: fest.imageUrl || missionImg,
    active: true,
    order: orderIndex,
  };
}

export function generateRealTimeFestivalSliders(targetDate: Date = new Date()): HomeSliderItem[] {
  const activeToday = getActiveFestivalsForDate(targetDate);
  const upcoming = getUpcomingFestivals(targetDate, 2, 75);

  const combined = [...activeToday, ...upcoming];
  if (combined.length === 0) {
    return [festivalToSliderItem(getFestivalForDate(targetDate), 0)];
  }

  return combined.map((fest, idx) => festivalToSliderItem(fest, idx));
}

export function generateRealTimeFestivalPopups(
  targetDate: Date = new Date(),
  options?: { includeUpcoming?: boolean }
): HomePopupPhoto[] {
  const activeToday = getActiveFestivalsForDate(targetDate);
  const upcoming = options?.includeUpcoming ? getUpcomingFestivals(targetDate, 2, 75) : [];
  const combined = [...activeToday, ...upcoming];

  return combined.map((fest, idx) => {
    const isUpcoming = Boolean(fest.isUpcoming);
    const days = fest.daysRemaining ?? 0;
    const timingLabel = !isUpcoming
      ? `आज का लाइव महापर्व (${fest.dateStr})`
      : days === 1
        ? `कल का आगामी पर्व (${fest.dateStr})`
        : `आगामी महापर्व • ${days} दिन शेष (${fest.dateStr})`;

    return {
      id: `realtime-fest-${fest.id}-${fest.startDate || toLocalIsoDateKey(targetDate)}`,
      festivalId: fest.id,
      festivalName: fest.englishName,
      startDate: fest.startDate,
      endDate: fest.endDate,
      dateLabel: timingLabel,
      shubhMuhurat: fest.shubhMuhurat,
      isUpcoming,
      daysRemaining: days,
      themeGradient: fest.themeGradient,
      imageUrl: fest.imageUrl || missionImg,
      title: `IOIS INDIA बधाई बैनर • ${fest.nameHindi}`,
      celebrationHeadline: isUpcoming
        ? `IOIS INDIA परिवार की ओर से आगामी "${fest.nameHindi}" की अग्रिम हार्दिक बधाई एवं मंगलकामनाएं!`
        : `IOIS INDIA परिवार की ओर से "${fest.nameHindi}" की हार्दिक बधाई एवं अनंत शुभकामनाएं!`,
      description: `${fest.greetingsMessage}\n\nतिथि: ${fest.dateStr}\nशुभ मुहूर्त: ${fest.shubhMuhurat}`,
      celebrationEffect: true,
      displayTargets: ['all'],
      actionType: 'panchang-rashifal',
      actionText: 'पर्व कथा, शुभ मुहूर्त व पंचांग देखें',
      active: true,
      order: idx + 1,
    };
  });
}

export function generateFestiveSliderItem(targetDate: Date = new Date()): HomeSliderItem {
  const list = generateRealTimeFestivalSliders(targetDate);
  return list[0];
}

export const _FESTIVAL_ASSET_REGISTRY = {
  smartSavingsImg,
  dhanterasImg,
  diwaliImg,
  govardhanImg,
  bhaidoojImg,
  chhathImg,
  missionImg,
};

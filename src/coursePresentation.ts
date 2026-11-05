/**
 * Course Presentation Configuration for IUT Physics Library
 *
 * Defines course-specific editorial copy and lazy-loaded visual configuration
 * without duplicating canonical course identity or resource catalogs.
 *
 * Optics Laboratory (lab-optics) is the sole flagship pilot with a 3D visualization.
 * All other courses use a restrained, accessible text-first header presentation.
 */

export interface CoursePresentation {
  slug: string;
  lead: string;
  secondary?: string;
  topics?: string[];
  visualKind: "3d-scene" | "text-only";
  visualLoader?: () => Promise<{ initCourseVisual: (container: HTMLElement) => Promise<unknown> }>;
  fallbackSvg?: string;
}

const OPTICS_FALLBACK_SVG = `
  <div class="course-static-fallback" hidden aria-hidden="true">
    <svg viewBox="0 0 520 260" width="100%" height="100%" preserveAspectRatio="xMidYMid meet">
      <defs>
        <linearGradient id="optics-beam" x1="1" y1="0" x2="0" y2="0">
          <stop offset="0%" stop-color="#56d8f5" stop-opacity="0.9" />
          <stop offset="60%" stop-color="#56d8f5" stop-opacity="0.5" />
          <stop offset="100%" stop-color="#56d8f5" stop-opacity="0.2" />
        </linearGradient>
      </defs>
      <rect x="20" y="240" width="480" height="8" rx="4" fill="#425268" />
      <!-- Laser Emitter -->
      <rect x="420" y="90" width="70" height="36" rx="4" fill="#334358" stroke="#56d8f5" stroke-width="1.5" />
      <text x="455" y="113" fill="#a0c4e8" font-size="11" text-anchor="middle" font-family="sans-serif">چشمه تکفام لیزر</text>
      <!-- Incident Beam -->
      <rect x="290" y="103" width="130" height="10" fill="url(#optics-beam)" />
      <!-- Double-slit diaphragm -->
      <line x1="290" y1="50" x2="290" y2="230" stroke="#7a92ad" stroke-width="6" />
      <line x1="290" y1="92" x2="290" y2="102" stroke="#0e131e" stroke-width="8" />
      <line x1="290" y1="114" x2="290" y2="124" stroke="#0e131e" stroke-width="8" />
      <text x="290" y="38" fill="#a0c4e8" font-size="11" text-anchor="middle" font-family="sans-serif">روزنه‌های دوتایی</text>
      <!-- Wavefront Arcs -->
      <path d="M 285 97 A 30 30 0 0 0 260 75" fill="none" stroke="#56d8f5" stroke-width="1.5" opacity="0.7" />
      <path d="M 285 119 A 30 30 0 0 1 260 141" fill="none" stroke="#56d8f5" stroke-width="1.5" opacity="0.7" />
      <path d="M 285 97 A 60 60 0 0 0 235 55" fill="none" stroke="#56d8f5" stroke-width="1.5" opacity="0.5" />
      <path d="M 285 119 A 60 60 0 0 1 235 161" fill="none" stroke="#56d8f5" stroke-width="1.5" opacity="0.5" />
      <!-- Detector Screen -->
      <rect x="60" y="45" width="16" height="170" rx="3" fill="#1b2533" stroke="#425268" stroke-width="1.5" />
      <!-- Interference Fringes on Screen -->
      <line x1="68" y1="60" x2="68" y2="70" stroke="#56d8f5" stroke-width="8" opacity="0.25" />
      <line x1="68" y1="80" x2="68" y2="92" stroke="#56d8f5" stroke-width="8" opacity="0.65" />
      <line x1="68" y1="100" x2="68" y2="120" stroke="#e0f8ff" stroke-width="8" opacity="1.0" />
      <line x1="68" y1="128" x2="68" y2="140" stroke="#56d8f5" stroke-width="8" opacity="0.65" />
      <line x1="68" y1="150" x2="68" y2="160" stroke="#56d8f5" stroke-width="8" opacity="0.25" />
      <text x="68" y="32" fill="#a0c4e8" font-size="11" text-anchor="middle" font-family="sans-serif">پرده تداخل</text>
    </svg>
  </div>
`;

export const coursePresentations: Record<string, CoursePresentation> = {
  "lab-optics": {
    slug: "lab-optics",
    lead: "بررسی تجربی رفتار موجی نور، پدیده‌های تداخل، پراش فرانهوفر و تداخل‌سنجی در محیط آزمایشگاه.",
    secondary: "شامل دستورکار مصوب، گزارشکارهای تفصیلی تداخل‌سنج مایکلسون، دو شکاف یانگ و قانون مالوس.",
    topics: ["تداخل امواج نوری", "تداخل‌سنج مایکلسون", "پراش فرانهوفر", "قطبش و قانون مالوس"],
    visualKind: "3d-scene",
    visualLoader: () => import("./courseVisuals/optics.js"),
    fallbackSvg: OPTICS_FALLBACK_SVG,
  },
  "lab-physics-1": {
    slug: "lab-physics-1",
    lead: "آزمایش‌های تجربی قوانین حرکت، دینامیک نیوتنی، اصطکاک و بقای انرژی در مکانیک کلاسیک.",
    secondary: "مجموعه گزارشکارهای مستند سقوط آزاد، برخورد خطی، آونگ و تحلیل خطای اندازه‌گیری.",
    topics: ["مکانیک کلاسیک", "حرکت و دینامیک", "سقوط آزاد", "تحلیل خطای آزمایش"],
    visualKind: "text-only",
  },
  "lab-physics-2": {
    slug: "lab-physics-2",
    lead: "سنجش تجربی الکتریسیته و مغناطیس، القای فارادی، مدارهای جریان مستقیم و متناوب.",
    secondary: "گزارشکارهای سنجش مقاومت، اثر میدان مغناطیسی، ترانسفورماتور و مدارهای RLC.",
    topics: ["الکتریسیته و مغناطیس", "قوانین کیرشهف", "میدان الکترواستاتیک", "مدارهای الکتریکی"],
    visualKind: "text-only",
  },
  "lab-physics-3": {
    slug: "lab-physics-3",
    lead: "دستورکارهای پدیده‌های گرمایی، ترمودینامیک و آکوستیک امواج صوتی در فیزیک پایه.",
    secondary: "بررسی گرماسنجی، ضریب انبساط حرارتی و سرعت انتشار امواج صوتی.",
    topics: ["ترمودینامیک", "گرماسنجی", "امواج صوتی", "انتشار حرارت"],
    visualKind: "text-only",
  },
  "lab-advanced-physics": {
    slug: "lab-advanced-physics",
    lead: "آزمایش‌های فیزیک تکمیلی و اندازه‌گیری پدیده‌های تجربی پیشرفته.",
    secondary: "دستورکارها و گزارشکارهای جامع مباحث پیشرفته مغناطیس، فوتوالکتریک و طیف‌سنجی.",
    topics: ["فیزیک تجربی پیشرفته", "اثر فوتوالکتریک", "میدان‌های مغناطیسی", "طیف‌سنجی"],
    visualKind: "text-only",
  },
  "lab-solid-state": {
    slug: "lab-solid-state",
    lead: "مشخصه‌یابی تجربی بلورها، ترابرد الکتریکی، خواص نیمه‌رساناها و فیزیک ماده چگال.",
    secondary: "دستورکارها و گزارشکارهای آزمایش‌های اثر هال، ابررسانایی، رسانایی دمایی و لایه‌نشانی.",
    topics: ["اثر هال", "نیمه‌رساناها", "ساختار بلوری", "ابررسانایی"],
    visualKind: "text-only",
  },
  "lab-modern-physics": {
    slug: "lab-modern-physics",
    lead: "آزمایش‌های ورود به فیزیک کوانتومی، اثر فرانک-هرتز، نسبت بار به جرم الکترون و تابش حرارتی.",
    secondary: "دستورکار جامع مصوب دانشکده برای انجام آزمایش‌های فیزیک نوین و اتمی.",
    topics: ["فیزیک کوانتومی", "طیف خطی اتمی", "نسبت e/m", "آزمایش فرانک-هرتز"],
    visualKind: "text-only",
  },
  "lab-chemistry": {
    slug: "lab-chemistry",
    lead: "روش‌های تجربی شیمی عمومی، استوکیومتری، تیتراسیون، سختی‌سنجی و اسپکتروفوتومتری.",
    secondary: "دستورکار عمومی و گزارشکارهای تفکیک‌شده مباحث سنجش عدد آووگادرو، کروماتوگرافی و بقای جرم.",
    topics: ["استوکیومتری", "اسپکتروفوتومتری", "تیتراسیون", "کروماتوگرافی"],
    visualKind: "text-only",
  },
  "lab-nuclear-physics": {
    slug: "lab-nuclear-physics",
    lead: "دستورکار جامع آزمایش‌های هسته‌ای، آشکارسازی پرتوها و شمارش گایگر-مولر.",
    secondary: "بررسی جذب تابش‌های بتا و گاما، نیمه‌عمر و سنجش حفاظ‌های پرتوزا.",
    topics: ["شمارش گایگر-مولر", "پرتوزایی بتا و گاما", "جذب تابش", "نیمه‌عمر"],
    visualKind: "text-only",
  },
  "modern-physics": {
    slug: "modern-physics",
    lead: "درس نظری فیزیک جدید؛ نسبیت خاص، مبانی فیزیک کوانتومی، مدل‌های اتمی و ساختار هسته.",
    secondary: "شامل جزوات درسی کامل، تکالیف نیمسال، نمونه سؤالات آزمون پایان‌ترم، کتاب مرجع و حل‌المسائل.",
    topics: ["نسبیت خاص", "تابش جسم سیاه", "معادله شرودینگر", "کتاب و حل تمرین"],
    visualKind: "text-only",
  },
  "physics-3": {
    slug: "physics-3",
    lead: "درس نظری فیزیک پایه ۳؛ نوسانات و امواج، مبانی ترمودینامیک و نظریه جنبشی گازها.",
    secondary: "درسنامه و جزوه جامع تدریس فیزیک پایه ۳ ویژه دانشجویان کارشناسی دانشکده فیزیک.",
    topics: ["نوسان و موج", "ترمودینامیک", "نظریه جنبشی", "جزوه درسی"],
    visualKind: "text-only",
  },
};

export function getCoursePresentation(slug: string): CoursePresentation {
  return (
    coursePresentations[slug] || {
      slug,
      lead: "منابع آموزشی، دستورکارها و گزارشکارهای مصوب دانشکده فیزیک دانشگاه صنعتی اصفهان.",
      topics: [],
      visualKind: "text-only",
    }
  );
}

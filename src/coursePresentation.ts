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

const EXPANSION_FALLBACK_SVG = `
  <div class="course-static-fallback" hidden aria-hidden="true">
    <svg viewBox="0 0 520 260" width="100%" height="100%" preserveAspectRatio="xMidYMid meet">
      <defs>
        <linearGradient id="copper-gradient" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#c86a3d" />
          <stop offset="60%" stop-color="#e08558" />
          <stop offset="100%" stop-color="#c86a3d" />
        </linearGradient>
      </defs>
      <!-- Base Rail -->
      <rect x="25" y="210" width="470" height="12" rx="4" fill="#1b2535" stroke="#324158" stroke-width="1.5" />
      <!-- Fixed Clamp Block (Left) -->
      <rect x="45" y="125" width="45" height="85" rx="3" fill="#243144" stroke="#465873" stroke-width="1.5" />
      <circle cx="67" cy="115" r="8" fill="#d4af37" />
      <text x="67" y="100" fill="#a0b8d4" font-size="11" text-anchor="middle" font-family="sans-serif">گیره ثابت</text>
      <!-- Copper Specimen Rod -->
      <rect x="90" y="152" width="305" height="10" rx="3" fill="url(#copper-gradient)" />
      <!-- Steam Sleeve / Jacket -->
      <rect x="125" y="137" width="235" height="40" rx="6" fill="#141c28" fill-opacity="0.75" stroke="#3d4f68" stroke-width="1.5" stroke-dasharray="4 2" />
      <text x="242" y="162" fill="#d1e3f8" font-size="11" text-anchor="middle" font-family="sans-serif">میله مسی و غلاف بخار</text>
      <!-- Steam Inlet & Drain -->
      <line x1="165" y1="137" x2="165" y2="115" stroke="#56d8f5" stroke-width="3" />
      <path d="M 160 120 L 165 112 L 170 120" fill="none" stroke="#56d8f5" stroke-width="2" />
      <text x="165" y="102" fill="#56d8f5" font-size="10" text-anchor="middle" font-family="sans-serif">ورودی بخار</text>
      <line x1="320" y1="177" x2="320" y2="198" stroke="#7a8fa6" stroke-width="2.5" />
      <!-- Dial Indicator Assembly (Right) -->
      <rect x="415" y="120" width="35" height="90" rx="3" fill="#243144" stroke="#465873" stroke-width="1.5" />
      <!-- Plunger Spindle contacting rod -->
      <line x1="395" y1="157" x2="425" y2="157" stroke="#e2e8f0" stroke-width="4" stroke-linecap="round" />
      <!-- Circular Dial Gauge -->
      <circle cx="432" cy="95" r="42" fill="#151c27" stroke="#56d8f5" stroke-width="2" />
      <circle cx="432" cy="95" r="38" fill="none" stroke="#2e3e54" stroke-width="1" stroke-dasharray="2 3" />
      <!-- Dial Needle rotated ~252 degrees -->
      <line x1="432" y1="95" x2="412" y2="118" stroke="#56d8f5" stroke-width="2.5" stroke-linecap="round" />
      <circle cx="432" cy="95" r="4" fill="#e2e8f0" />
      <text x="432" y="44" fill="#a0b8d4" font-size="11" text-anchor="middle" font-family="sans-serif">ریزسنج ساعتی</text>
      <text x="432" y="82" fill="#56d8f5" font-size="9" text-anchor="middle" font-family="sans-serif">0.01 mm</text>
    </svg>
  </div>
`;

export const coursePresentations: Record<string, CoursePresentation> = {
  "lab-optics": {
    slug: "lab-optics",
    lead: "دستورکار و گزارشکارهای آزمایشگاه اپتیک، از تداخل یانگ و مایکلسون تا پراش تک‌شکاف، توری پراش و قانون مالوس.",
    secondary: "نسخه‌های تایپ‌شده و دست‌نویس گزارشکارها، به‌همراه فایل اکسل داده‌های قانون مالوس.",
    visualKind: "3d-scene",
    visualLoader: () => import("./courseVisuals/optics.js"),
    fallbackSvg: OPTICS_FALLBACK_SVG,
  },
  "lab-physics-1": {
    slug: "lab-physics-1",
    lead: "گزارشکارهای فیزیک پایه ۱ درباره سقوط آزاد، اصطکاک، آونگ‌های ساده و مرکب، حرکت پرتابی و حرکت دورانی.",
    secondary: "همراه با گزارش‌های مربوط به برآیند نیروها، فنر، گشتاور ماند و اندازه‌گیری و خطا.",
    visualKind: "text-only",
  },
  "lab-physics-2": {
    slug: "lab-physics-2",
    lead: "گزارشکارهای فیزیک پایه ۲ شامل قانون اهم و کیرشهف، شارژ و دشارژ خازن، خطوط هم‌پتانسیل و قوانین فاراده و لنز.",
    secondary: "گزارش‌های جداگانه‌ای درباره اسیلوسکوپ، مقاومت سیم، دیود و قانون بیو–ساوار نیز موجود است.",
    visualKind: "text-only",
  },
  "lab-physics-3": {
    slug: "lab-physics-3",
    lead: "دستورکارهای بخش حرارت و بخش صوت آزمایشگاه فیزیک پایه ۳، در دو فایل جداگانه.",
    visualKind: "3d-scene",
    visualLoader: () => import("./courseVisuals/physics3Expansion.js"),
    fallbackSvg: EXPANSION_FALLBACK_SVG,
  },
  "lab-advanced-physics": {
    slug: "lab-advanced-physics",
    lead: "دستورکار آزمایشگاه فیزیک تکمیلی همراه با گزارشکارهای آونگ فوکو، بسط فوریه، معادله برنولی و فیزیک پرواز.",
    secondary: "گزارش‌های دینامیک حرکت دورانی و نوسانگر هماهنگ ساده نیز در این مجموعه قرار دارند.",
    visualKind: "text-only",
  },
  "lab-solid-state": {
    slug: "lab-solid-state",
    lead: "دستورکار و گزارشکارهای آزمایشگاه حالت جامد با موضوعاتی مانند اثر هال، پراش پرتو ایکس، مواد فرومغناطیس و مقاومت نیم‌رساناها.",
    secondary: "گزارش‌های اثر سیبک، حلقه پسماند و تشدید مغناطیسی هسته‌ای نیز فهرست شده‌اند.",
    visualKind: "text-only",
  },
  "lab-modern-physics": {
    slug: "lab-modern-physics",
    lead: "دستورکار آزمایشگاه فیزیک جدید برای مراجعه به مراحل و توضیحات آزمایش‌های این درس.",
    visualKind: "text-only",
  },
  "lab-chemistry": {
    slug: "lab-chemistry",
    lead: "دستورکار آزمایشگاه شیمی و گزارشکارهایی درباره تیتراسیون اسید–باز، اکسایش–کاهش، تعیین سختی آب و عدد آووگادرو.",
    secondary: "گزارش‌های کروماتوگرافی کاغذی، اسپکتروفوتومتری و قانون بقای جرم هم موجودند.",
    visualKind: "text-only",
  },
  "lab-nuclear-physics": {
    slug: "lab-nuclear-physics",
    lead: "دستورکار آزمایشگاه فیزیک هسته‌ای در قالب یک فایل آموزشی.",
    visualKind: "text-only",
  },
  "modern-physics": {
    slug: "modern-physics",
    lead: "جزوه درس فیزیک جدید، مجموعه تکالیف و نمونه‌سؤال پایان‌ترم، در کنار کتاب‌های مرجع تیپلر و کرین.",
    secondary: "حل‌المسائل تیپلر و حل تمرین‌های فصل‌های ۱ تا ۷ کرین نیز در فهرست منابع قرار دارند.",
    visualKind: "text-only",
  },
  "physics-3": {
    slug: "physics-3",
    lead: "جزوه و درسنامه فیزیک پایه ۳ دکتر شیرزاد، مربوط به نیمسال ۴۰۲۳.",
    visualKind: "text-only",
  },
};

export function getCoursePresentation(slug: string): CoursePresentation {
  return (
    coursePresentations[slug] || {
      slug,
      lead: "منابع آموزشی، دستورکارها و گزارشکارهای مصوب دانشکده فیزیک دانشگاه صنعتی اصفهان.",
      visualKind: "text-only",
    }
  );
}

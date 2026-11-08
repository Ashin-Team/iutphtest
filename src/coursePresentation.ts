/**
 * Course Presentation Configuration for IUT Physics Library
 *
 * Defines course-specific editorial copy and lazy-loaded visual configuration
 * without duplicating canonical course identity or resource catalogs.
 *
 * Optics Laboratory (lab-optics), Physics Laboratory 1 (lab-physics-1), and Physics Laboratory 3 (lab-physics-3) feature dedicated 3D visualizations.
 * The other 8 courses use a restrained, accessible text-first header presentation.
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
    <svg viewBox="0 0 540 280" width="100%" height="100%" preserveAspectRatio="xMidYMid meet">
      <defs>
        <linearGradient id="copper-specimen" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#df7644" />
          <stop offset="50%" stop-color="#f2925a" />
          <stop offset="100%" stop-color="#df7644" />
        </linearGradient>
        <linearGradient id="steam-plume" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stop-color="#56d8f5" stop-opacity="0.45" />
          <stop offset="100%" stop-color="#56d8f5" stop-opacity="0.0" />
        </linearGradient>
      </defs>
      <!-- Base Machine Rail with Dovetail Runners -->
      <rect x="20" y="225" width="500" height="16" rx="4" fill="#161e2a" stroke="#2e3c50" stroke-width="1.5" />
      <line x1="25" y1="231" x2="515" y2="231" stroke="#485870" stroke-width="2" />
      <!-- Leveling Feet -->
      <rect x="45" y="241" width="26" height="8" rx="2" fill="#d4af37" />
      <rect x="470" y="241" width="26" height="8" rx="2" fill="#d4af37" />
      <!-- Fixed Clamp Assembly (Left) -->
      <rect x="40" y="135" width="44" height="90" rx="4" fill="#222c3e" stroke="#425268" stroke-width="1.5" />
      <circle cx="62" cy="122" r="10" fill="#d4af37" />
      <text x="62" y="104" fill="#a8bcd4" font-size="11" text-anchor="middle" font-family="sans-serif">گیره ثابت</text>
      <!-- Heated Copper Specimen Rod -->
      <rect x="84" y="164" width="312" height="14" rx="3" fill="url(#copper-specimen)" />
      <!-- Steam Sleeve / Jacket with Cutaway Viewing Window -->
      <rect x="115" y="148" width="250" height="46" rx="6" fill="#121924" fill-opacity="0.82" stroke="#384860" stroke-width="1.5" />
      <rect x="130" y="156" width="220" height="30" rx="3" fill="none" stroke="#56d8f5" stroke-width="1" stroke-opacity="0.4" stroke-dasharray="4 2" />
      <text x="240" y="175" fill="#e0ecf8" font-size="11" font-weight="bold" text-anchor="middle" font-family="sans-serif">میله مسی و غلاف بخار</text>
      <!-- Immersion Thermometer with Red Mercury Column -->
      <rect x="237" y="92" width="6" height="56" rx="3" fill="#ffffff" fill-opacity="0.25" stroke="#a0b8d0" stroke-width="1" />
      <rect x="238" y="108" width="4" height="40" rx="2" fill="#ef2c42" />
      <circle cx="240" cy="150" r="5" fill="#ef2c42" />
      <text x="240" y="82" fill="#ef6a78" font-size="10" text-anchor="middle" font-family="sans-serif">95 °C</text>
      <!-- Steam Circuit and Rising Vapor -->
      <path d="M 145 148 L 145 120 C 145 105 130 95 110 95" fill="none" stroke="#2e3c50" stroke-width="4" />
      <circle cx="145" cy="144" r="5" fill="#d4af37" />
      <path d="M 320 148 Q 325 125 315 105 Q 330 85 320 65" fill="none" stroke="url(#steam-plume)" stroke-width="14" stroke-linecap="round" />
      <text x="145" y="110" fill="#56d8f5" font-size="10" text-anchor="middle" font-family="sans-serif">ورودی بخار</text>
      <!-- Dial Indicator Mount and Gauge (Right) -->
      <rect x="425" y="128" width="38" height="97" rx="4" fill="#222c3e" stroke="#425268" stroke-width="1.5" />
      <line x1="396" y1="171" x2="435" y2="171" stroke="#cedee8" stroke-width="5" stroke-linecap="round" />
      <!-- Dial Gauge Circle -->
      <circle cx="444" cy="92" r="50" fill="#101622" stroke="#cedee8" stroke-width="3" />
      <circle cx="444" cy="92" r="46" fill="none" stroke="#56d8f5" stroke-width="1.5" />
      <circle cx="444" cy="92" r="42" fill="none" stroke="#253448" stroke-width="1" stroke-dasharray="2 3" />
      <!-- Sub-dial -->
      <circle cx="444" cy="74" r="12" fill="#151e2c" stroke="#b3a9ff" stroke-width="1" />
      <line x1="444" y1="74" x2="451" y2="69" stroke="#b3a9ff" stroke-width="1.5" />
      <!-- Pointer Needle Rotated to ~252.5 degrees -->
      <line x1="444" y1="92" x2="418" y2="119" stroke="#56d8f5" stroke-width="3" stroke-linecap="round" />
      <circle cx="444" cy="92" r="5" fill="#d4af37" />
      <text x="444" y="32" fill="#a8bcd4" font-size="11" font-weight="bold" text-anchor="middle" font-family="sans-serif">ریزسنج ساعتی</text>
      <text x="444" y="112" fill="#56d8f5" font-size="9" font-weight="bold" text-anchor="middle" font-family="sans-serif">0.01 mm</text>
    </svg>
  </div>
`;

const PROJECTILE_FALLBACK_SVG = `
  <div class="course-static-fallback" hidden aria-hidden="true">
    <svg viewBox="0 0 540 280" width="100%" height="100%" preserveAspectRatio="xMidYMid meet">
      <!-- Base Machine Rail with Dovetail Runners -->
      <rect x="20" y="235" width="500" height="14" rx="4" fill="#161f2e" stroke="#2e3d52" stroke-width="1.5" />
      <line x1="25" y1="240" x2="515" y2="240" stroke="#485870" stroke-width="2" />
      <!-- Leveling Feet -->
      <rect x="45" y="249" width="24" height="8" rx="2" fill="#c8bea8" />
      <rect x="470" y="249" width="24" height="8" rx="2" fill="#c8bea8" />
      <!-- Vertical Support Column & Launcher Mount (Left) -->
      <rect x="65" y="130" width="16" height="105" rx="3" fill="#222c3e" stroke="#425268" stroke-width="1.5" />
      <!-- Protractor Arc for 38 Degree Elevation -->
      <path d="M 73 135 A 40 40 0 0 1 113 135" fill="none" stroke="#56d8f5" stroke-width="1.5" stroke-dasharray="3 3" opacity="0.6" />
      <circle cx="73" cy="135" r="9" fill="#c8bea8" />
      <!-- Launcher Barrel at 38 Degrees -->
      <line x1="55" y1="149" x2="125" y2="95" stroke="#334358" stroke-width="14" stroke-linecap="round" />
      <line x1="55" y1="149" x2="125" y2="95" stroke="#56d8f5" stroke-width="2" opacity="0.4" />
      <circle cx="125" cy="95" r="8" fill="#c8bea8" />
      <!-- Photogate Timing Gate -->
      <rect x="130" y="80" width="6" height="30" rx="2" fill="#2e3d52" />
      <line x1="120" y1="95" x2="140" y2="95" stroke="#56d8f5" stroke-width="1.5" stroke-dasharray="2 2" />
      <text x="80" y="70" fill="#a0c4e8" font-size="11" text-anchor="middle" font-family="sans-serif">پرتابگر زاویه‌دار (۳۸°)</text>
      <!-- Parabolic Ballistic Trajectory Curve -->
      <path d="M 125 95 Q 235 5 450 220" fill="none" stroke="#56d8f5" stroke-width="2" stroke-dasharray="6 4" opacity="0.75" />
      <text x="235" y="32" fill="#56d8f5" font-size="11" font-weight="bold" text-anchor="middle" font-family="sans-serif">مسیر حرکت پرتابی</text>
      <!-- Equal-Time Stroboscopic Ghost Positions -->
      <circle cx="175" cy="62" r="5" fill="#56d8f5" opacity="0.35" />
      <circle cx="235" cy="52" r="7" fill="#f0f6fc" stroke="#56d8f5" stroke-width="1.5" />
      <circle cx="300" cy="72" r="5" fill="#56d8f5" opacity="0.35" />
      <circle cx="370" cy="128" r="5" fill="#56d8f5" opacity="0.35" />
      <circle cx="430" cy="195" r="5" fill="#56d8f5" opacity="0.35" />
      <!-- Target & Impact Registering Pad (Right) -->
      <rect x="420" y="215" width="60" height="20" rx="3" fill="#222c3e" stroke="#425268" stroke-width="1.5" />
      <ellipse cx="450" cy="216" rx="28" ry="7" fill="#171e2c" stroke="#56d8f5" stroke-width="1.5" />
      <ellipse cx="450" cy="216" rx="18" ry="4.5" fill="none" stroke="#56d8f5" stroke-width="1" opacity="0.6" />
      <ellipse cx="450" cy="216" rx="8" ry="2" fill="none" stroke="#56d8f5" stroke-width="1" opacity="0.8" />
      <circle cx="450" cy="216" r="3" fill="#c8bea8" />
      <text x="450" y="188" fill="#a0c4e8" font-size="11" text-anchor="middle" font-family="sans-serif">صفحه فرود و ثبت برد</text>
      <text x="450" y="202" fill="#56d8f5" font-size="10" font-weight="bold" text-anchor="middle" font-family="sans-serif">R = ۱٫۵۶ m</text>
      <!-- Range Scale Dimension Line -->
      <line x1="125" y1="240" x2="450" y2="240" stroke="#56d8f5" stroke-width="1" opacity="0.4" />
      <line x1="125" y1="236" x2="125" y2="244" stroke="#56d8f5" stroke-width="1.5" />
      <line x1="450" y1="236" x2="450" y2="244" stroke="#56d8f5" stroke-width="1.5" />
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
    visualKind: "3d-scene",
    visualLoader: () => import("./courseVisuals/physics1Projectile.js"),
    fallbackSvg: PROJECTILE_FALLBACK_SVG,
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

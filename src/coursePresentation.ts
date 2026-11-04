/**
 * Course Presentation Configuration for IUT Physics Library
 *
 * Defines course-specific editorial copy, scientific identity,
 * and lazy-loaded visual configuration without duplicating
 * course identity or resource catalogs.
 */

export interface CoursePresentation {
  slug: string;
  lead: string;
  secondary?: string;
  topics?: string[];
  visualKind: "optics-3d" | "static-fallback";
  visualLoader?: () => Promise<{ initCourseVisual: (container: HTMLElement) => Promise<unknown> }>;
}

export const coursePresentations: Record<string, CoursePresentation> = {
  "lab-optics": {
    slug: "lab-optics",
    lead: "بررسی تجربی رفتار موجی و ذره‌ای نور، پدیده‌های تداخل، پراش، قطبش و طیف‌سنجی نوری در محیط آزمایشگاه.",
    secondary: "شامل دستورکار مصوب، گزارشکارهای تفصیلی تداخل‌سنج مایکلسون، پراش فرانهوفر، قانون مالوس و اندازه‌گیری ضریب شکست.",
    topics: ["تداخل امواج نوری", "تداخل‌سنج مایکلسون", "پراش تک‌شکاف و فرانهوفر", "قانون مالوس و قطبش"],
    visualKind: "optics-3d",
    visualLoader: () => import("./courseVisuals/optics.js"),
  },
  "lab-physics-1": {
    slug: "lab-physics-1",
    lead: "اندازه‌گیری و سنجش تجربی قوانین حرکت، دینامیک نیوتنی، اصطکاک و بقای انرژی در مکانیک کلاسیک.",
    secondary: "مجموعه گزارشکارهای مستند سقوط آزاد، برخورد خطی، آونگ ساده و محاسبات خطای اندازه‌گیری.",
    topics: ["مکانیک کلاسیک", "حرکت و دینامیک", "سقوط آزاد و گرانش", "تحلیل خطای آزمایش"],
    visualKind: "static-fallback",
  },
  "lab-physics-2": {
    slug: "lab-physics-2",
    lead: "آزمایش‌های تجربی الکتریسیته، بار الکتریکی، پتانسیل، القای الکترومغناطیسی و مدارهای جریان مستقیم و متناوب.",
    secondary: "شامل گزارشکارهای سنجش مقاومت، اثر میدان مغناطیسی، ترانسفورماتور و قوانین مدارهای الکتریکی.",
    topics: ["الکتریسیته و مغناطیس", "قوانین کیرشهف", "میدان الکترواستاتیک", "مدارهای RLC"],
    visualKind: "static-fallback",
  },
  "lab-physics-3": {
    slug: "lab-physics-3",
    lead: "دستورکارهای تخصصی پدیده‌های گرمایی، ترمودینامیک و آکوستیک امواج صوتی در فیزیک پایه.",
    secondary: "مطالعه گرماسنجی، ضریب انبساط حرارتی و سرعت انتشار صوت در گازها و جامدات.",
    topics: ["ترمودینامیک", "گرماسنجی", "امواج صوتی", "انتشار حرارت"],
    visualKind: "static-fallback",
  },
  "lab-advanced-physics": {
    slug: "lab-advanced-physics",
    lead: "آزمایش‌های مرحله تکمیلی فیزیک و اندازه‌گیری‌های حساس پدیده‌های فیزیکی پیشرفته.",
    secondary: "دستورکارها و گزارشکارهای جامع مباحث پیشرفته مغناطیس، فوتوالکتریک و اندازه‌گیری‌های کوانتومی.",
    topics: ["فیزیک تجربی پیشرفته", "اثر فوتوالکتریک", "میدان‌های قوی", "طیف‌سنجی تجربی"],
    visualKind: "static-fallback",
  },
  "lab-solid-state": {
    slug: "lab-solid-state",
    lead: "مشخصه‌یابی تجربی بلورها، خواص ترابرد الکتریکی، نیمه‌رساناها و ساختار ماده چگال.",
    secondary: "دستورکارها و گزارشکارهای آزمایش‌های اثر هال، ابررسانایی، رسانایی دمایی و لایه‌نشانی.",
    topics: ["اثر هال", "نیمه‌رساناها", "ساختار بلوری", "ابررسانایی"],
    visualKind: "static-fallback",
  },
  "lab-modern-physics": {
    slug: "lab-modern-physics",
    lead: "آزمایش‌های بنیادین ورود به جهان کوانتوم، طیف اتمی هیدروژن، اثر فرانک-هرتز و نسبت e/m الکترون.",
    secondary: "دستورکار جامع مصوب دانشکده برای انجام آزمایش‌های فیزیک نوین و مکانیک کوانتومی.",
    topics: ["فیزیک کوانتومی", "طیف خطی اتمی", "نسبت e/m", "آزمایش فرانک-هرتز"],
    visualKind: "static-fallback",
  },
  "lab-chemistry": {
    slug: "lab-chemistry",
    lead: "روش‌های تجربی شیمی عمومی، استوکیومتری، تیتراسیون، سختی‌سنجی آب و اسپکتروفوتومتری.",
    secondary: "دستورکار عمومی و گزارشکارهای تفکیک‌شده مباحث سنجش عدد آووگادرو، کروماتوگرافی و بقای جرم.",
    topics: ["استوکیومتری", "اسپکتروفوتومتری", "تیتراسیون", "کروماتوگرافی"],
    visualKind: "static-fallback",
  },
  "lab-nuclear-physics": {
    slug: "lab-nuclear-physics",
    lead: "دستورکار جامع آزمایش‌های هسته‌ای، آشکارسازی پرتوهای رادیواکتیو و شمارش گایگر-مولر.",
    secondary: "بررسی جذب تابش گاما و بتا، نیمه‌عمر و حفاظ‌بندی مواد پرتوزا.",
    topics: ["شمارش گایگر-مولر", "پرتوزایی بتا و گاما", "جذب تابش", "نیمه‌عمر"],
    visualKind: "static-fallback",
  },
  "modern-physics": {
    slug: "modern-physics",
    lead: "درس نظری فیزیک جدید؛ نسبیت خاص، نظریه کوانتومی نور، مدل‌های اتمی و ساختار هسته.",
    secondary: "شامل جزوات درسی کامل، تکالیف نیمسال، نمونه سؤالات آزمون پایان‌ترم، کتاب مرجع و حل‌المسائل تیپلر و کرین.",
    topics: ["نسبیت خاص", "تابش جسم سیاه", "معادله شرودینگر", "کتاب و حل تمرین"],
    visualKind: "static-fallback",
  },
  "physics-3": {
    slug: "physics-3",
    lead: "درس نظری فیزیک پایه ۳؛ نوسانات و امواج، مبانی ترمودینامیک و نظریه جنبشی گازها.",
    secondary: "درسنامه و جزوه جامع تدریس فیزیک پایه ۳ ویژه دانشجویان کارشناسی دانشکده فیزیک.",
    topics: ["نوسان و موج", "ترمودینامیک", "نظریه جنبشی", "جزوه درسی"],
    visualKind: "static-fallback",
  },
};

export function getCoursePresentation(slug: string): CoursePresentation {
  return (
    coursePresentations[slug] || {
      slug,
      lead: "مجموعه منابع، فایل‌ها و اسناد آموزشی دانشگاه صنعتی اصفهان.",
      visualKind: "static-fallback",
    }
  );
}

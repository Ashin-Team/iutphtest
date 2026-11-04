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
  visualKind: "optics-3d" | "text-only";
  visualLoader?: () => Promise<{ initCourseVisual: (container: HTMLElement) => Promise<unknown> }>;
}

export const coursePresentations: Record<string, CoursePresentation> = {
  "lab-optics": {
    slug: "lab-optics",
    lead: "بررسی تجربی رفتار موجی نور، پدیده‌های تداخل، پراش فرانهوفر و تداخل‌سنجی در محیط آزمایشگاه.",
    secondary: "شامل دستورکار مصوب، گزارشکارهای تفصیلی تداخل‌سنج مایکلسون، دو شکاف یانگ و قانون مالوس.",
    topics: ["تداخل امواج نوری", "تداخل‌سنج مایکلسون", "پراش فرانهوفر", "قطبش و قانون مالوس"],
    visualKind: "optics-3d",
    visualLoader: () => import("./courseVisuals/optics.js"),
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

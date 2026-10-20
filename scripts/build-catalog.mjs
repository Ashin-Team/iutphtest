import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const auditPath = path.resolve(
  rootDir,
  "docs/audits/iutbox/IUTBox_Inventory_Verified.json",
);

if (!fs.existsSync(auditPath)) {
  console.error("Audit file not found:", auditPath);
  process.exit(1);
}

const audit = JSON.parse(fs.readFileSync(auditPath, "utf8"));

const explicitlyEnabledIds = new Set([
  "file_5fd7bdf50974ef05", // Tipler solutions
  "file_e78a653ba0514344", // Tipler textbook
  "file_38095ec86e0c5941", // Krane solutions
  "file_d2ec0ea777f1164d", // Krane textbook
]);

export function formatResource(f) {
  const p = f.relativePath;
  const name = f.exactFilename;
  let courseId = "";
  let category = "report";
  let subgroup = "";
  let title = "";
  let requiresReview = false;

  if (p.startsWith("آزمایشگاه‌ها/آز اپتیک/")) {
    courseId = "lab-optics";
    if (p.includes("/دستورکار/")) {
      category = "manual";
      title = "دستورکار آزمایشگاه اپتیک (مخصوص دانشجو - مهر ۱۴۰۱)";
      subgroup = "دستورکار";
    } else if (f.extension === ".xlsx") {
      category = "supplementary";
      title = "داده‌های محاسباتی آزمایش قانون مالوس (فایل اکسل)";
      subgroup = "تایپ‌شده (دوران مجازی)";
    } else if (p.includes("تایپ شده دوران مجازی")) {
      category = "report";
      subgroup = "تایپ‌شده (دوران مجازی)";
      const base = name.replace(/\.pdf$/, "");
      if (base === "آز تداخل سنج  مایکلسون2") {
        title = "گزارشکار آزمایش تداخل‌سنج مایکلسون ۲";
      } else if (base === "پراش تک‌شکاف") {
        title = "گزارشکار آزمایش پراش تک‌شکاف";
      } else if (base === "پراش فرانهوفر") {
        title = "گزارشکار آزمایش پراش فرانهوفر";
      } else if (base === "تداخل امواج") {
        title = "گزارشکار آزمایش تداخل امواج";
      } else if (base === "تداخل‌سنج") {
        title = "گزارشکار آزمایش تداخل‌سنج";
      } else if (base === "توری پراش") {
        title = "گزارشکار آزمایش توری پراش";
      } else if (base === "مالوس") {
        title = "گزارشکار آزمایش قانون مالوس";
      } else if (base === "مایکلسون") {
        title = "گزارشکار آزمایش مایکلسون";
      } else {
        title = "گزارشکار " + base;
      }
    } else if (p.includes("دستنویس 4032")) {
      category = "report";
      subgroup = "دستنویس (نیمسال ۴۰۳۲)";
      const base = name.replace(/\.pdf$/, "");
      title = "گزارشکار دستنویس: " + base;
    }
  } else if (p.startsWith("آزمایشگاه‌ها/آز پایه 1/")) {
    courseId = "lab-physics-1";
    category = "report";
    subgroup = "گزارشکارها";
    const base = name.replace(/\.pdf$/, "");
    title = base;
  } else if (p.startsWith("آزمایشگاه‌ها/آز پایه 2/")) {
    courseId = "lab-physics-2";
    category = "report";
    subgroup = "گزارشکارها";
    const base = name.replace(/\.pdf$/, "");
    title = base;
  } else if (p.startsWith("آزمایشگاه‌ها/آز پایه 3/")) {
    courseId = "lab-physics-3";
    category = "manual";
    subgroup = "دستورکار";
    const base = name.replace(/\.pdf$/, "");
    title = base;
  } else if (p.startsWith("آزمایشگاه‌ها/آز تکمیلی/")) {
    courseId = "lab-advanced-physics";
    if (p.includes("/دستورکار/")) {
      category = "manual";
      subgroup = "دستورکار";
      title = "دستورکار آزمایشگاه فیزیک تکمیلی";
    } else {
      category = "report";
      subgroup = "گزارشکارها";
      const base = name.replace(/\.pdf$/, "");
      title = "گزارشکار " + base;
    }
  } else if (p.startsWith("آزمایشگاه‌ها/آز جامد/")) {
    courseId = "lab-solid-state";
    if (p.includes("/دستورکار/")) {
      category = "manual";
      subgroup = "دستورکار";
      title = "دستورکار آزمایشگاه حالت جامد (اسکن جزوه)";
    } else {
      category = "report";
      subgroup = "گزارشکارها";
      const base = name.replace(/\.(pdf|docx)$/, "");
      if (f.extension === ".docx") {
        title = "گزارشکار آزمایش پراش اشعه ایکس (نسخه Word)";
      } else if (name === "گزارشکار پراش اشعه ایکس.pdf") {
        title = "گزارشکار آزمایش پراش اشعه ایکس (نسخه PDF)";
      } else {
        title = base.replace(/_/g, " ");
      }
    }
  } else if (p.startsWith("آزمایشگاه‌ها/آز جدید/")) {
    courseId = "lab-modern-physics";
    category = "manual";
    subgroup = "دستورکار";
    title = "دستورکار آزمایشگاه فیزیک جدید";
  } else if (p.startsWith("آزمایشگاه‌ها/آز شیمی/")) {
    courseId = "lab-chemistry";
    if (p.includes("/دستورکار/")) {
      category = "manual";
      subgroup = "دستورکار عمومی";
      title = "دستورکار آزمایشگاه عمومی ۱ (مهر ۱۴۰۳)";
    } else {
      category = "report";
      const segs = p.split("/");
      if (segs.length === 5) {
        subgroup = segs[3];
      } else {
        subgroup = "گزارشکار عمومی";
      }
      const base = name.replace(/\.pdf$/, "");
      title = base.replace(/_/g, " ");
    }
  } else if (p.startsWith("آزمایشگاه‌ها/آز هسته‌ای/")) {
    courseId = "lab-nuclear-physics";
    category = "manual";
    subgroup = "دستورکار";
    title = "دستورکار آزمایشگاه فیزیک هسته‌ای";
  } else if (p.startsWith("فیزیک پایه 3/")) {
    courseId = "physics-3";
    category = "lecture";
    subgroup = "جزوه و درسنامه";
    title = "درسنامه و جزوه فیزیک پایه ۳ (دکتر شیرزاد - نیمسال ۴۰۲۳)";
  } else if (p.startsWith("فیزیک جدید/")) {
    courseId = "modern-physics";
    if (p.includes("جزوه")) {
      category = "lecture";
      subgroup = "جزوه و درسنامه";
      title = "درسنامه فیزیک جدید (دکتر میرزا - نیمسال ۴۰۳۱)";
    } else if (p.includes("آزمون")) {
      category = "exam";
      subgroup = "نمونه سؤالات آزمون";
      title = "نمونه سؤال آزمون پایان‌ترم فیزیک جدید (دکتر میرزا)";
    } else if (p.includes("تکالیف")) {
      category = "assignment";
      subgroup = "تکالیف";
      title = "مجموعه تکالیف فیزیک جدید (دکتر میرزا - نیمسال ۴۰۳۱)";
    } else if (p.includes("تیپلر")) {
      requiresReview = true;
      if (p.includes("حل")) {
        category = "solution";
        subgroup = "کتاب و حل‌المسائل تیپلر";
        title = "حل‌المسائل فیزیک جدید تیپلر (ویرایش ششم)";
      } else {
        category = "textbook";
        subgroup = "کتاب و حل‌المسائل تیپلر";
        title = "کتاب فیزیک جدید تیپلر (ویرایش ششم)";
      }
    } else if (p.includes("کرین")) {
      requiresReview = true;
      if (p.includes("حل")) {
        category = "solution";
        subgroup = "کتاب و حل‌المسائل کرین";
        title = "حل تمرین‌های فیزیک جدید کرین (فصل‌های ۱ تا ۷ فارسی)";
      } else {
        category = "textbook";
        subgroup = "کتاب و حل‌المسائل کرین";
        title = "کتاب فیزیک جدید کرین (ترجمه فارسی)";
      }
    }
  }

  return {
    id: f.stableInventoryId,
    courseId,
    category,
    title,
    filename: f.exactFilename,
    relativePath: f.relativePath,
    extension: f.extension,
    mimeType: f.mimeType,
    sizeBytes: f.sizeBytes,
    published: !requiresReview || explicitlyEnabledIds.has(f.stableInventoryId),
    subgroup,
    requiresReview,
  };
}

const resources = audit.files.map(formatResource);

const courses = [
  {
    id: "lab-optics",
    title: "آزمایشگاه اپتیک",
    shortTitle: "آز اپتیک",
    description: "دستورکارها و گزارشکارهای تایپ‌شده و دستنویس آزمایشگاه اپتیک",
    type: "laboratory",
    slug: "lab-optics",
    href: "./library.html?course=lab-optics",
    resourceIds: resources.filter((r) => r.courseId === "lab-optics").map((r) => r.id),
    subgroups: ["دستورکار", "تایپ‌شده (دوران مجازی)", "دستنویس (نیمسال ۴۰۳۲)"],
  },
  {
    id: "lab-physics-1",
    title: "آزمایشگاه فیزیک پایه ۱",
    shortTitle: "آز فیزیک ۱",
    description: "گزارشکارهای کامل آزمایش‌های فیزیک مکانیک و حرکت",
    type: "laboratory",
    slug: "lab-physics-1",
    href: "./library.html?course=lab-physics-1",
    resourceIds: resources.filter((r) => r.courseId === "lab-physics-1").map((r) => r.id),
    subgroups: ["گزارشکارها"],
  },
  {
    id: "lab-physics-2",
    title: "آزمایشگاه فیزیک پایه ۲",
    shortTitle: "آز فیزیک ۲",
    description: "گزارشکارهای الکتریسیته، مغناطیس و مدارهای الکتریکی",
    type: "laboratory",
    slug: "lab-physics-2",
    href: "./library.html?course=lab-physics-2",
    resourceIds: resources.filter((r) => r.courseId === "lab-physics-2").map((r) => r.id),
    subgroups: ["گزارشکارها"],
  },
  {
    id: "lab-physics-3",
    title: "آزمایشگاه فیزیک پایه ۳",
    shortTitle: "آز فیزیک ۳",
    description: "دستورکارهای بخش‌های حرارت و صوت آزمایشگاه فیزیک ۳",
    type: "laboratory",
    slug: "lab-physics-3",
    href: "./library.html?course=lab-physics-3",
    resourceIds: resources.filter((r) => r.courseId === "lab-physics-3").map((r) => r.id),
    subgroups: ["دستورکار"],
  },
  {
    id: "lab-advanced-physics",
    title: "آزمایشگاه فیزیک تکمیلی",
    shortTitle: "آز تکمیلی",
    description: "دستورکار و گزارشکارهای پیشرفته آزمایش‌های فیزیک تکمیلی",
    type: "laboratory",
    slug: "lab-advanced-physics",
    href: "./library.html?course=lab-advanced-physics",
    resourceIds: resources.filter((r) => r.courseId === "lab-advanced-physics").map((r) => r.id),
    subgroups: ["دستورکار", "گزارشکارها"],
  },
  {
    id: "lab-solid-state",
    title: "آزمایشگاه حالت جامد",
    shortTitle: "آز جامد",
    description: "دستورکار و گزارشکارهای فیزیک حالت جامد و مشخصه‌یابی مواد",
    type: "laboratory",
    slug: "lab-solid-state",
    href: "./library.html?course=lab-solid-state",
    resourceIds: resources.filter((r) => r.courseId === "lab-solid-state").map((r) => r.id),
    subgroups: ["دستورکار", "گزارشکارها"],
  },
  {
    id: "lab-modern-physics",
    title: "آزمایشگاه فیزیک جدید",
    shortTitle: "آز فیزیک جدید",
    description: "دستورکار جامع آزمایشگاه فیزیک جدید و فیزیک کوانتومی",
    type: "laboratory",
    slug: "lab-modern-physics",
    href: "./library.html?course=lab-modern-physics",
    resourceIds: resources.filter((r) => r.courseId === "lab-modern-physics").map((r) => r.id),
    subgroups: ["دستورکار"],
  },
  {
    id: "lab-chemistry",
    title: "آزمایشگاه شیمی",
    shortTitle: "آز شیمی",
    description: "دستورکار عمومی و گزارشکارهای تفکیک‌شده مباحث آزمایشگاه شیمی",
    type: "laboratory",
    slug: "lab-chemistry",
    href: "./library.html?course=lab-chemistry",
    resourceIds: resources.filter((r) => r.courseId === "lab-chemistry").map((r) => r.id),
    subgroups: [
      "دستورکار عمومی",
      "بقای جرم",
      "تعیین سختی آب",
      "تعیین عدد آووگادرو",
      "تعیین غلظت به روش اسپکتروفوتومتری",
      "کروماتوگرافی کاغذی",
      "گزارشکار عمومی",
    ],
  },
  {
    id: "lab-nuclear-physics",
    title: "آزمایشگاه فیزیک هسته‌ای",
    shortTitle: "آز هسته‌ای",
    description: "دستورکار جامع آزمایشگاه فیزیک هسته‌ای",
    type: "laboratory",
    slug: "lab-nuclear-physics",
    href: "./library.html?course=lab-nuclear-physics",
    resourceIds: resources.filter((r) => r.courseId === "lab-nuclear-physics").map((r) => r.id),
    subgroups: ["دستورکار"],
  },
  {
    id: "modern-physics",
    title: "فیزیک جدید",
    shortTitle: "فیزیک جدید",
    description: "درسنامه، تکالیف، نمونه آزمون پایان‌ترم، کتاب‌های مرجع و حل‌المسائل",
    type: "theory",
    slug: "modern-physics",
    href: "./library.html?course=modern-physics",
    resourceIds: resources.filter((r) => r.courseId === "modern-physics").map((r) => r.id),
    subgroups: [
      "جزوه و درسنامه",
      "تکالیف",
      "نمونه سؤالات آزمون",
      "کتاب و حل‌المسائل تیپلر",
      "کتاب و حل‌المسائل کرین",
    ],
  },
  {
    id: "physics-3",
    title: "فیزیک پایه ۳",
    shortTitle: "فیزیک ۳",
    description: "درسنامه و جزوه جامع فیزیک پایه ۳ دکتر شیرزاد",
    type: "theory",
    slug: "physics-3",
    href: "./library.html?course=physics-3",
    resourceIds: resources.filter((r) => r.courseId === "physics-3").map((r) => r.id),
    subgroups: ["جزوه و درسنامه"],
  },
];

// Generate src/catalog.ts
const catalogTsContent = `/**
 * Curated Catalog Manifest for IUT Physics Resource Library
 *
 * Source of truth: docs/audits/iutbox/IUTBox_Inventory_Verified.json
 * Snapshot invariants: 86 files, 11 courses, 486,978,155 bytes
 *
 * NOTE: This is an explicit curated allowlist.
 * Unapproved files on Nextcloud / WebDAV will NOT appear or resolve.
 */

export type ResourceCategory =
  | "manual"
  | "report"
  | "lecture"
  | "assignment"
  | "exam"
  | "textbook"
  | "solution"
  | "supplementary";

export const CATEGORY_LABELS: Record<ResourceCategory, string> = {
  manual: "دستورکار",
  report: "گزارشکار",
  lecture: "جزوه و درسنامه",
  assignment: "تکلیف",
  exam: "نمونه‌سؤال / آزمون",
  textbook: "کتاب مرجع",
  solution: "حل‌المسائل",
  supplementary: "فایل تکمیلی / داده",
};

export type SupportedExtension = ".pdf" | ".docx" | ".xlsx" | ".jpg";

export type CuratedResource = {
  id: string;
  courseId: string;
  title: string;
  category: ResourceCategory;
  filename: string;
  relativePath: string;
  extension: SupportedExtension;
  mimeType: string;
  sizeBytes: number;
  published: boolean;
  subgroup?: string;
  requiresReview?: boolean;
};

export type Resource = CuratedResource;

export const resources: CuratedResource[] = ${JSON.stringify(resources, null, 2)};

export const normalize = (value: string): string =>
  value
    .normalize("NFKC")
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[\\u064B-\\u065F]/g, "")
    .replace(/[\\u200C\\u200B–-]/g, " ")
    .replace(/\\s+/g, " ")
    .trim()
    .toLowerCase();

export const filterResources = (
  category: string = "all",
  query: string = "",
  courseId?: string,
): CuratedResource[] => {
  const normQuery = normalize(query);
  return resources.filter((r) => {
    if (!r.published) return false;
    if (courseId && courseId !== "all" && r.courseId !== courseId) return false;
    if (category && category !== "all" && r.category !== category) return false;
    if (!normQuery) return true;
    const searchTarget = normalize(
      \`\${r.title} \${r.filename} \${r.subgroup ?? ""} \${CATEGORY_LABELS[r.category] ?? ""}\`,
    );
    return searchTarget.includes(normQuery);
  });
};
`;

// Generate src/collections.ts
const collectionsTsContent = `/**
 * Curated Educational Collections / Courses for IUT Physics Resource Library
 *
 * Exactly 11 courses: 9 laboratories, 2 theoretical courses.
 */
import { resources, type CuratedResource } from "./catalog.js";

export type CourseType = "laboratory" | "theory";

export type Course = {
  id: string;
  title: string;
  shortTitle: string;
  description: string;
  type: CourseType;
  slug: string;
  href: string;
  resourceIds: string[];
  subgroups?: string[];
};

export type Collection = Course;

export const collections: Course[] = ${JSON.stringify(courses, null, 2)};

export function getCourseById(id: string): Course | undefined {
  return collections.find((c) => c.id === id || c.slug === id);
}

export function getCourseResources(courseId: string): CuratedResource[] {
  return resources.filter((r) => r.courseId === courseId && r.published);
}
`;

fs.writeFileSync(path.resolve(rootDir, "src/catalog.ts"), catalogTsContent, "utf8");
fs.writeFileSync(path.resolve(rootDir, "src/collections.ts"), collectionsTsContent, "utf8");

console.log("Successfully generated src/catalog.ts and src/collections.ts!");

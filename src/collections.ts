/**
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

export const collections: Course[] = [
  {
    "id": "lab-optics",
    "title": "آزمایشگاه اپتیک",
    "shortTitle": "آز اپتیک",
    "description": "دستورکار، گزارشکارهای تداخل و پراش نور و داده‌های آزمایش قانون مالوس",
    "type": "laboratory",
    "slug": "lab-optics",
    "href": "./library.html?course=lab-optics",
    "resourceIds": [
      "file_da22f353542f36af",
      "file_2c51f8731048e5bb",
      "file_d9e3ffdc17df1a61",
      "file_915b50272a4ffbc8",
      "file_d3234e163ebcadd1",
      "file_82934b4f2d9f60e3",
      "file_85c7ffd85ce6b77f",
      "file_48f73ed1610b04e7",
      "file_c4abf29017e6ffd7",
      "file_7b4b5a1cc722c08a",
      "file_3f63c8e4d93bb259",
      "file_5885d782d9f8154e",
      "file_17017696a5e28779",
      "file_4a071a64f4f0d983",
      "file_e37c7dc30aa0c3fa",
      "file_218b829e7a387cb3",
      "file_927e847f77332db6"
    ],
    "subgroups": [
      "دستورکار",
      "تایپ‌شده (دوران مجازی)",
      "دستنویس (نیمسال ۴۰۳۲)"
    ]
  },
  {
    "id": "lab-physics-1",
    "title": "آزمایشگاه فیزیک پایه ۱",
    "shortTitle": "آز فیزیک ۱",
    "description": "گزارشکارهای آزمایش‌های حرکت، نیرو، آونگ، فنر و اندازه‌گیری خطا",
    "type": "laboratory",
    "slug": "lab-physics-1",
    "href": "./library.html?course=lab-physics-1",
    "resourceIds": [
      "file_8b50472e4f87c485",
      "file_08805848a9c65428",
      "file_f0770b9f711158a2",
      "file_326c1b8b2bafbea6",
      "file_a796389d2b512aec",
      "file_d22306aaf561e714",
      "file_cfec9c33ea48c386",
      "file_8f1c8a185c1dbbc4",
      "file_07e8e3c283ec82c6",
      "file_b99e785f3875218e",
      "file_d01d2d7786743228"
    ],
    "subgroups": [
      "گزارشکارها"
    ]
  },
  {
    "id": "lab-physics-2",
    "title": "آزمایشگاه فیزیک پایه ۲",
    "shortTitle": "آز فیزیک ۲",
    "description": "گزارشکارهای مدارهای الکتریکی، میدان، القا و ابزار اندازه‌گیری",
    "type": "laboratory",
    "slug": "lab-physics-2",
    "href": "./library.html?course=lab-physics-2",
    "resourceIds": [
      "file_7fc2f8f6db18cd00",
      "file_4ef967af154755f1",
      "file_5b22e787c2dec875",
      "file_8b06a7363f0f92d3",
      "file_15d2e1fc9aa097a3",
      "file_be864393037f1dfc",
      "file_7ea667d83a6ded36",
      "file_a1e6cb339eea1fca",
      "file_3ba283af2caf69d5",
      "file_568ff965d9bf4141"
    ],
    "subgroups": [
      "گزارشکارها"
    ]
  },
  {
    "id": "lab-physics-3",
    "title": "آزمایشگاه فیزیک پایه ۳",
    "shortTitle": "آز فیزیک ۳",
    "description": "دو دستورکار آزمایشگاه فیزیک پایه ۳ برای بخش‌های حرارت و صوت",
    "type": "laboratory",
    "slug": "lab-physics-3",
    "href": "./library.html?course=lab-physics-3",
    "resourceIds": [
      "file_8e5e3894533f9e59",
      "file_bcfac20d9b2d7b40"
    ],
    "subgroups": [
      "دستورکار"
    ]
  },
  {
    "id": "lab-advanced-physics",
    "title": "آزمایشگاه فیزیک تکمیلی",
    "shortTitle": "آز تکمیلی",
    "description": "دستورکار و گزارشکارهای آونگ فوکو، بسط فوریه، شاره‌ها و حرکت",
    "type": "laboratory",
    "slug": "lab-advanced-physics",
    "href": "./library.html?course=lab-advanced-physics",
    "resourceIds": [
      "file_b94835afa4cd009f",
      "file_a955724e94002eae",
      "file_7598de51c771bee8",
      "file_24638e166ab53af1",
      "file_a4d4da8dac510c95",
      "file_86a075bf7c4edbf3",
      "file_683b47c5ac250d09"
    ],
    "subgroups": [
      "دستورکار",
      "گزارشکارها"
    ]
  },
  {
    "id": "lab-solid-state",
    "title": "آزمایشگاه حالت جامد",
    "shortTitle": "آز جامد",
    "description": "دستورکار و گزارشکارهای اثر هال، پراش پرتو ایکس و خواص مواد",
    "type": "laboratory",
    "slug": "lab-solid-state",
    "href": "./library.html?course=lab-solid-state",
    "resourceIds": [
      "file_f786ea046a18c9d1",
      "file_6f488d1e23457b17",
      "file_2432f5efec1915e5",
      "file_8be5738b00f41742",
      "file_d15400258cc36394",
      "file_39138ce29973437a",
      "file_93aaaaa5ae283c08",
      "file_9f9e0bbddae56881",
      "file_b06d218b883d0061",
      "file_ef6b326be8871b1e",
      "file_1f96171b4a18b76e",
      "file_e5d4aac6417a5cec",
      "file_bd545f50471f7f84",
      "file_4bd04990c58683a5",
      "file_5efe1cedcdc83a3d"
    ],
    "subgroups": [
      "دستورکار",
      "گزارشکارها"
    ]
  },
  {
    "id": "lab-modern-physics",
    "title": "آزمایشگاه فیزیک جدید",
    "shortTitle": "آز فیزیک جدید",
    "description": "دستورکار آزمایشگاه فیزیک جدید",
    "type": "laboratory",
    "slug": "lab-modern-physics",
    "href": "./library.html?course=lab-modern-physics",
    "resourceIds": [
      "file_db214825f96799cc"
    ],
    "subgroups": [
      "دستورکار"
    ]
  },
  {
    "id": "lab-chemistry",
    "title": "آزمایشگاه شیمی",
    "shortTitle": "آز شیمی",
    "description": "دستورکار و گزارشکارهای تیتراسیون، سختی آب و روش‌های سنجش",
    "type": "laboratory",
    "slug": "lab-chemistry",
    "href": "./library.html?course=lab-chemistry",
    "resourceIds": [
      "file_8f4c9e5bd29f8bac",
      "file_7e34321c2c2970e6",
      "file_d362a5475a2ed632",
      "file_b71cc1756e02e782",
      "file_caecfc6fc79b152c",
      "file_6dc3c5b6a573fcb3",
      "file_adb3c71b559e2a92",
      "file_f64a24a680372139",
      "file_e479213155b8ddca",
      "file_f83fe6ba2bca5dd9",
      "file_76182bd4208780da",
      "file_0539d2e73e91a944",
      "file_9998ffff7d7ffa7a",
      "file_1455b970acdea846"
    ],
    "subgroups": [
      "دستورکار عمومی",
      "بقای جرم",
      "تعیین سختی آب",
      "تعیین عدد آووگادرو",
      "تعیین غلظت به روش اسپکتروفوتومتری",
      "کروماتوگرافی کاغذی",
      "گزارشکار عمومی"
    ]
  },
  {
    "id": "lab-nuclear-physics",
    "title": "آزمایشگاه فیزیک هسته‌ای",
    "shortTitle": "آز هسته‌ای",
    "description": "دستورکار آزمایشگاه فیزیک هسته‌ای",
    "type": "laboratory",
    "slug": "lab-nuclear-physics",
    "href": "./library.html?course=lab-nuclear-physics",
    "resourceIds": [
      "file_7e7125e4cedab02d"
    ],
    "subgroups": [
      "دستورکار"
    ]
  },
  {
    "id": "modern-physics",
    "title": "فیزیک جدید",
    "shortTitle": "فیزیک جدید",
    "description": "جزوه، تکالیف و نمونه‌آزمون همراه با کتاب‌ها و حل‌المسائل مرجع",
    "type": "theory",
    "slug": "modern-physics",
    "href": "./library.html?course=modern-physics",
    "resourceIds": [
      "file_5a5e8d8ae049d788",
      "file_49f2a539ad390fb0",
      "file_7ea26b0dab5a0f7c",
      "file_5fd7bdf50974ef05",
      "file_e78a653ba0514344",
      "file_38095ec86e0c5941",
      "file_d2ec0ea777f1164d"
    ],
    "subgroups": [
      "جزوه و درسنامه",
      "تکالیف",
      "نمونه سؤالات آزمون",
      "کتاب و حل‌المسائل تیپلر",
      "کتاب و حل‌المسائل کرین"
    ]
  },
  {
    "id": "physics-3",
    "title": "فیزیک پایه ۳",
    "shortTitle": "فیزیک ۳",
    "description": "جزوه درس فیزیک پایه ۳ دکتر شیرزاد، نیمسال ۴۰۲۳",
    "type": "theory",
    "slug": "physics-3",
    "href": "./library.html?course=physics-3",
    "resourceIds": [
      "file_922143edbf547b71"
    ],
    "subgroups": [
      "جزوه و درسنامه"
    ]
  }
];

export function getCourseById(id: string): Course | undefined {
  return collections.find((c) => c.id === id || c.slug === id);
}

export function getCourseResources(courseId: string): CuratedResource[] {
  return resources.filter((r) => r.courseId === courseId && r.published);
}

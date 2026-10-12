export type Resource = {
  id: string;
  title: string;
  category: "manual" | "report";
  filename: string | null;
  downloadUrl: string | null;
};
export const resources: Resource[] = [
  {
    id: "manual",
    title: "دستور کار فیزیک جدید",
    category: "manual",
    filename: null,
    downloadUrl: null,
  },
  ...[
    ["آزمایش میلیکان", "میلیکان.pdf"],
    ["آزمایش فوتوالکتریک", "فوتوالکتریک.pdf"],
    ["آزمایش فرانک–هرتز", "فرانک هرتز.pdf"],
    ["فرانک", "فرانک.pdf"],
    ["آزمایش زیمن", "زیمن.pdf"],
    ["آزمایش جسم سیاه", "جسم سیاه.pdf"],
    ["آزمایش تامسون", "تامسون.pdf"],
    ["آزمایش نسبت بار به جرم الکترون", "آز نسبت بار به جرم الکترون1.pdf"],
    ["آزمایش بالمر", "آز بالمر1.pdf"],
  ].map(([title, filename], i): Resource => ({
    id: `report-${i + 1}`,
    title,
    filename,
    category: "report",
    downloadUrl: null,
  })),
];
export const normalize = (value: string) =>
  value
    .normalize("NFKC")
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[\u064B-\u065F]/g, "")
    .replace(/[\u200C\u200B–-]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
export const filterResources = (category: string, query: string) =>
  resources.filter(
    (r) =>
      (category === "all" || r.category === category) &&
      normalize(`${r.title} ${r.filename ?? ""}`).includes(normalize(query)),
  );

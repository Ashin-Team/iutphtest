import { resources } from "./catalog";

export type Collection = {
  title: string;
  description: string;
  href: string;
  resourceIds: string[];
};

export const collections: Collection[] = [
  {
    title: "آز جدید",
    description: "آزمایشگاه فیزیک جدید",
    href: "./library.html",
    resourceIds: resources.map(({ id }) => id),
  },
];

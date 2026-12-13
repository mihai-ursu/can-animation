import sodaUrl from "@/assets/models/soda-web.glb";

export type CanVariant = {
  slug: string;
  name: string;
  modelUrl: string;
  labelPath: string | null;
};

const placeholder = { modelUrl: sodaUrl, labelPath: null };

export const canVariants: readonly CanVariant[] = [
  { ...placeholder, slug: "classic", name: "Classic" },
  { ...placeholder, slug: "zero", name: "Zero" },
  { ...placeholder, slug: "diet", name: "Diet" },
  { ...placeholder, slug: "blackberry", name: "Blackberry" },
  { ...placeholder, slug: "blackberry-zero", name: "Blackberry Zero" },
];

export function canHref({ slug }: CanVariant) {
  return `/cans/${slug}`;
}

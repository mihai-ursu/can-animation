import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CanDetailModel } from "@/components/can-detail-model";
import { canVariants } from "@/lib/can-variants";

type CanPageProps = PageProps<"/cans/[slug]">;

export function generateStaticParams() {
  return canVariants.map(({ slug }) => ({ slug }));
}

async function getVariant(params: CanPageProps["params"]) {
  const { slug } = await params;
  const variant = canVariants.find((can) => can.slug === slug);
  if (!variant) notFound();
  return variant;
}

export async function generateMetadata({ params }: CanPageProps): Promise<Metadata> {
  const variant = await getVariant(params);
  return { title: `Dr Pepper® — ${variant.name}` };
}

export default async function CanPage({ params }: CanPageProps) {
  const variant = await getVariant(params);

  return (
    <main className="min-h-dvh bg-cherry px-6 py-8 text-paper sm:px-12 sm:py-10">
      <div className="mx-auto max-w-6xl">
        <Link href="/" className="inline-flex items-center gap-2 rounded text-sm underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4">
          <span aria-hidden="true">←</span> Back to gallery
        </Link>
        <div className="grid items-center gap-6 pt-10 sm:min-h-[75svh] sm:grid-cols-2 sm:pt-0">
          <h1 className="font-display text-[clamp(3.25rem,8vw,7.5rem)] leading-[0.94] font-bold tracking-tight">
            {variant.name}
          </h1>
          <CanDetailModel variant={variant} />
        </div>
      </div>
    </main>
  );
}

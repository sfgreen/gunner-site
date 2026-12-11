import type { GetStaticPaths, GetStaticProps } from 'next';
import GuideLayout from '../../components/GuideLayout';
import type { PathwayLink } from '../../components/GuideLayout';
import { allGuideSlugs, getGuide } from '../../lib/guides';
import type { GuideData } from '../../lib/guides/types';
import { publishedEntries } from '../../lib/pathways/data';

// One statically-generated page per live guide, read straight from the data model.
// Adding lib/guides/<slug>.ts + registering it in lib/guides/index.ts is all it
// takes to ship a new clerkship here (and in the hub and sitemap).
export default function GuidePage({ guide, pathwayLinks }: { guide: GuideData; pathwayLinks: PathwayLink[] }) {
  return <GuideLayout guide={guide} pathwayLinks={pathwayLinks} />;
}

export const getStaticPaths: GetStaticPaths = async () => ({
  paths: allGuideSlugs().map((slug) => ({ params: { slug } })),
  fallback: false,
});

export const getStaticProps: GetStaticProps = async ({ params }) => {
  const slug = params?.slug as string;
  const guide = getGuide(slug);
  if (!guide) return { notFound: true };
  // Related ED pathways: only the ones this build publishes (the gate in lib/pathways/data),
  // linked by the pathway's own title.
  const want = guide.relatedPathways;
  const pathwayLinks = want
    ? publishedEntries()
        .filter((e) => want === 'all' || want.includes(e.slug))
        .map((e) => ({ slug: e.slug, title: e.pathway.title }))
    : [];
  return { props: { guide, pathwayLinks } };
};

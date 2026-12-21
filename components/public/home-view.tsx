import type { HomeView as HomeContent } from '@/lib/portfolio/types';
import { Gallery } from './works-gallery';
import { Hero } from './hero';

export function HomeView({ content, embedded = false }: { content: HomeContent; embedded?: boolean }) {
  return (
    <Hero title={content.title} description={content.description} cta={content.cta} backdrop={content.backdrop} backdropStill={content.backdropStill} heroVisible={content.heroVisible} embedded={embedded}>
      {content.worksVisible && <section id="works" className="works"><h2>{content.worksHeading}</h2><Gallery categories={content.categories} /></section>}
    </Hero>
  );
}

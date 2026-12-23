import type { HomeView as HomeContent } from '@/lib/portfolio/types';
import { EntryGate } from './entry-gate';
import { Gallery } from './works-gallery';
import { Hero } from './hero';

export function HomeView({ content, embedded = false }: { content: HomeContent; embedded?: boolean }) {
  return (
    <>
      {!embedded && <EntryGate />}
      <Hero
        title={content.title}
        description={content.description}
        cta={content.cta}
        backdrop={content.backdrop}
        backdropStill={content.backdropStill}
        heroVisible={content.heroVisible}
        embedded={embedded}
      >
        {content.worksVisible && (
          <section id="works" className="works">
            <div className="works-heading-wrap">
              <h2>{content.worksHeading}</h2>
              <svg className="hand-section-underline" viewBox="0 0 180 14" fill="none" aria-hidden="true">
                <path
                  d="M3 9 C42 4, 118 11, 175 5"
                  stroke="rgba(251,243,230,0.82)"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </svg>
            </div>
            <Gallery categories={content.categories} />
          </section>
        )}
      </Hero>
    </>
  );
}

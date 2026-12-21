import { portfolioAssets } from './local-assets';
import type { CategoryView, HomeView, MediaView } from './types';

function media(file: string, alt = ''): MediaView {
  const item = portfolioAssets.find(entry => entry.path === `/portfolio-assets/${file}`);
  if (!item) throw new Error(`Unknown portfolio asset: ${file}`);
  return { url: item.path, kind: item.kind, width: item.width, height: item.height, alt };
}

const categoryData = [
  ['Music Videos', 'music-videos', 'musicVideosThumbnail.jpg', 'musicVideosHover.gif', 'music-videos'],
  ['Films', 'films', 'FilmsThumbNail.jpg', 'FilmsHover.gif', 'films-1'],
  ['Side Projects / Camcorder', 'side-projects', 'SideProjectsThumbnail.jpg', 'SideProjectsHover.gif', 'side-projects'],
  ['Brands', 'brands', 'brandsThumbnail.png', 'BrandsHover.gif', 'brands'],
  ['Commissions', 'commissions', 'ComissionsThumbnail.jpg', 'ComissionsHover.gif', 'commissions'],
  ['Content Creators', 'content-creators', 'ContentCreatorsThumbnail.png', 'ContentCreatorsHobver.gif', 'content-creators'],
  ['Internship', 'internship', 'InternshipThumbnail.png', 'InternshipHover.jpg', 'internship'],
] as const;

export const categories: CategoryView[] = categoryData.map(([name, slug, cover, rollover, path]) => ({
  name, slug, cover: media(cover), rollover: rollover ? media(rollover) : null,
  projectUrl: `https://ashantilovexposure.myportfolio.com/${path}`,
}));

export const homepage: HomeView = {
  heroVisible: true,
  title: 'Love Exposure',
  backdrop: media('GoldFishGIF.gif'),
  backdropStill: media('GoldFishStill.png'),
  worksVisible: true,
  worksHeading: 'Works',
  categories,
};

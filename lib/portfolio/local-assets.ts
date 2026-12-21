export type PortfolioAsset = { name: string; path: string; kind: 'still' | 'gif'; width: number; height: number };
const entries: [string, string, 'still' | 'gif', number, number][] = [
 ['Masthead', 'Logo.png', 'still', 628, 360], ['Goldfish', 'GoldFishGIF.gif', 'gif', 500, 375], ['Goldfish still', 'GoldFishStill.png', 'still', 500, 375],
 ['Music Videos cover', 'musicVideosThumbnail.jpg', 'still', 640, 500], ['Music Videos rollover', 'musicVideosHover.gif', 'gif', 539, 422], ['Music Videos backdrop', 'MusicVideosBG.gif', 'gif', 480, 348],
 ['Films cover', 'FilmsThumbNail.jpg', 'still', 1381, 1080], ['Films rollover', 'FilmsHover.gif', 'gif', 414, 324], ['Films backdrop', 'FilmsBG.gif', 'gif', 694, 438],
 ['Side Projects cover', 'SideProjectsThumbnail.jpg', 'still', 524, 409], ['Side Projects rollover', 'SideProjectsHover.gif', 'gif', 661, 516], ['Side Projects backdrop', 'SideProjectsBG.gif', 'gif', 500, 635],
 ['Brands cover', 'brandsThumbnail.png', 'still', 640, 500], ['Brands rollover', 'BrandsHover.gif', 'gif', 403, 315], ['Brands backdrop', 'BrandsBG.gif', 'gif', 403, 316],
 ['Commissions cover', 'ComissionsThumbnail.jpg', 'still', 487, 381], ['Commissions rollover', 'ComissionsHover.gif', 'gif', 479, 374], ['Commissions backdrop', 'ComissionsBG.gif', 'gif', 423, 400],
 ['Content Creators cover', 'ContentCreatorsThumbnail.png', 'still', 2455, 1919], ['Content Creators rollover', 'ContentCreatorsHobver.gif', 'gif', 479, 374], ['Content Creators backdrop', 'ContentCreatorsBG.gif', 'gif', 500, 500],
 ['Internship cover', 'InternshipThumbnail.png', 'still', 853, 666], ['Internship alternate', 'InternshipHover.jpg', 'still', 1381, 1080],
];
export const portfolioAssets: PortfolioAsset[] = entries.map(([name, file, kind, width, height]) => ({ name, path: `/portfolio-assets/${file}`, kind, width, height }));

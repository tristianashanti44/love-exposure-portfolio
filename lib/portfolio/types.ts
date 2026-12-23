export type MediaView = {
  url: string;
  kind: 'still' | 'gif';
  width?: number;
  height?: number;
  alt: string;
  missing?: boolean;
};

export type CategoryNavLink = {
  name: string;
  slug: string;
};

export type CategoryView = {
  name: string;
  slug: string;
  cover: MediaView;
  rollover: MediaView | null;
  background?: MediaView | null;
  projectUrl?: string;
  description?: string;
  projects?: ProjectView[];
  navigation?: {
    prev: CategoryNavLink | null;
    next: CategoryNavLink | null;
    all: CategoryNavLink[];
  };
};

export type ProjectView = {
  id: string;
  title: string;
  youtubeUrl: string;
  youtubeVideoId: string;
  description?: string;
  contribution?: string;
  year?: number;
  credits?: string;
  displayOrder: number;
};

export type HomeView = {
  heroVisible: boolean;
  title: string;
  description?: string;
  cta?: { label: string; url: string };
  backdrop: MediaView | null;
  backdropStill?: MediaView | null;
  worksVisible: boolean;
  worksHeading: string;
  categories: CategoryView[];
};

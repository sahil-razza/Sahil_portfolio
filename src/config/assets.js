/**
 * Centralized asset & integration configuration for Sahil Razza's portfolio.
 */

export const ASSETS = {
  PROFILE_IMAGE: 'assets/images/sahil-profile.jpg',
  ABOUT_IMAGE: 'assets/images/sahil-about.jpg',
  PROFILE_FALLBACK: 'assets/images/sahil-profile.jpg',

  HERO_POSTER: 'assets/images/sahil-video-poster.jpg',
  HERO_VIDEO: {
    enabled: true,
    webm: 'assets/videos/sahil-walking-transparent.webm',
    mp4: 'assets/videos/sahil-walking-original.mp4',
    track: 'assets/videos/sahil-walking-track.json',
    packedMatte: false,
    loopFade: 0.65,
  },

  RESUME_PDF: 'assets/documents/Sahil-Razza-Resume.pdf',
  RESUME_FILENAME: 'Sahil-Razza-Resume.pdf',
  RESUME_AVAILABLE: true,

  TEXTURES: {
    grain: 'assets/textures/grain.png',
    grunge: 'assets/textures/grunge.png',
  },

  PROJECT_IMAGES: {
    yuriel: 'assets/images/project-yuriel.svg',
    portfolio: 'assets/images/project-portfolio.svg',
    academic: 'assets/images/project-academic.svg',
  },
};

export const CONTACT_CONFIG = {
  endpoint: '/api/contact',
  email: 'sahilrazza670@gmail.com',
};

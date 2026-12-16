import { ASSETS } from '../config/assets.js';

/**
 * Reusable project registry.
 * Add new projects by appending an entry matching this schema — no layout
 * redesign required.
 */
export const PROJECTS = [
  {
    id: 'yuriel',
    index: '01',
    title: 'YURIEL',
    subtitle: 'Multi-Category Repair Marketplace Platform',
    category: 'Full-Stack Web Development',
    status: 'UNDER DEVELOPMENT',
    statusTone: 'developing',
    problemStatement:
      'Connecting customers who need trustworthy electronics and vehicle repairs with verified mechanics through a structured booking, tracking, and account workflow.',
    description:
      'YURIEL is a repair marketplace platform currently under active development, architected to connect customers with professional mechanics and repair service providers across electronics and vehicle repair categories. Incomplete workflows are actively being engineered and are not yet deployed as live operational services.',
    features: [
      'Customer and mechanic account architecture (in development)',
      'Secure JWT authentication & OTP-based verification architecture',
      'Repair booking & multi-category dispatch flow (electronics & vehicle repair)',
      'Mechanic management & customer repair status tracking structure',
      'Razorpay payment integration architecture (in development)',
    ],
    technologies: [
      'HTML',
      'CSS',
      'JavaScript',
      'Python',
      'FastAPI',
      'SQLAlchemy',
      'Alembic',
      'JWT',
      'Razorpay',
    ],
    screenshot: ASSETS.PROJECT_IMAGES.yuriel,
    screenshotAlt: 'YURIEL repair marketplace architecture preview',
    githubUrl: 'https://github.com/sahil-razza',
    liveUrl: null,
    depth: 0.14,
  },
  {
    id: 'portfolio',
    index: '02',
    title: 'PERSONAL PORTFOLIO',
    subtitle: 'Cinematic Digital Identity (2026–2029)',
    category: 'Personal Branding / Web Development',
    status: 'ACTIVE BUILD',
    statusTone: 'active',
    problemStatement:
      'Translating an emerging AI/ML engineering journey into a cohesive, accessible, high-performance cinematic web experience without bloated frameworks.',
    description:
      'A framework-free cinematic personal portfolio engineered with WebGL2 custom GLSL shaders, interactive clock-driven journey mechanics, responsive typography, centralized asset management, and a lightweight Python/Node-compatible contact integration.',
    features: [
      'Custom WebGL2 compositor with distressed wordmark glyph atlas and film grain',
      'Interactive 3D domain universe with parametric light-painting ribbon & embers',
      'Cursor-projected interactive timeline clock covering 2024–2029 milestones',
      'Centralized asset & project registry for effortless media and project updates',
      'Full keyboard accessibility, reduced-motion fallbacks, and responsive mobile layouts',
    ],
    technologies: [
      'HTML',
      'CSS',
      'JavaScript',
      'WebGL2',
      'GLSL',
      'Node.js / Python Tools',
    ],
    screenshot: ASSETS.PROJECT_IMAGES.portfolio,
    screenshotAlt: 'Cinematic personal portfolio visual architecture preview',
    githubUrl: 'https://github.com/sahil-razza',
    liveUrl: '#hero',
    depth: 0.36,
  },
  {
    id: 'academic',
    index: '03',
    title: 'ACADEMIC & PROGRAMMING PROJECTS',
    subtitle: 'Foundations, DSA & Emerging AI/ML Labs',
    category: 'Foundations / Algorithms / Python',
    status: 'ONGOING',
    statusTone: 'ongoing',
    problemStatement:
      'Building durable algorithmic intuition, clean implementation habits, and practical Python fluency alongside B.Tech AIML coursework.',
    description:
      'A structured collection of programming assignments, Python utilities, Data Structures and Algorithms implementations, and upcoming AI/ML experiments built during my B.Tech studies at Dr. A. P. J. Abdul Kalam Technical University (AKTU).',
    features: [
      'Core C & Python programming assignments focused on clean logic and edge cases',
      'Data Structures & Algorithms implementations (arrays, linked structures, trees, sorting)',
      'Data exploration notebooks using NumPy, Pandas, and Matplotlib',
      'Foundational sandbox for upcoming Machine Learning & Generative AI projects',
    ],
    technologies: [
      'C Programming',
      'Python',
      'Data Structures & Algorithms',
      'NumPy',
      'Pandas',
      'Matplotlib',
    ],
    screenshot: ASSETS.PROJECT_IMAGES.academic,
    screenshotAlt: 'Academic programming and DSA implementation preview',
    githubUrl: 'https://github.com/sahil-razza',
    liveUrl: null,
    depth: 0.24,
  },
];

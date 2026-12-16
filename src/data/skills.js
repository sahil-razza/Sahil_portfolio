/**
 * Honest technical skills matrix.
 * Allowed labels strictly: "Learning", "Beginner", "Developing", "Familiar".
 * No fabricated percentages or inflated proficiency claims.
 */

export const SKILL_CATEGORIES = [
  {
    id: 'programming',
    index: '01',
    title: 'Programming',
    summary: 'Core language fluency and algorithmic problem-solving foundations.',
    items: [
      { name: 'C Programming', level: 'Developing' },
      { name: 'Python', level: 'Developing' },
      { name: 'Data Structures and Algorithms', level: 'Learning' },
    ],
  },
  {
    id: 'aiml',
    index: '02',
    title: 'Artificial Intelligence & Machine Learning',
    summary: 'Core AIML theory paired with Python scientific data libraries.',
    items: [
      { name: 'Machine Learning Fundamentals', level: 'Learning' },
      { name: 'Artificial Intelligence Fundamentals', level: 'Learning' },
      { name: 'Generative AI Fundamentals', level: 'Learning' },
      { name: 'Data Science Fundamentals', level: 'Learning' },
      { name: 'NumPy', level: 'Familiar' },
      { name: 'Pandas', level: 'Familiar' },
      { name: 'Matplotlib', level: 'Familiar' },
    ],
  },
  {
    id: 'web',
    index: '03',
    title: 'Web Development',
    summary: 'Semantic structure, responsive styling, and interactive browser engineering.',
    items: [
      { name: 'HTML', level: 'Developing' },
      { name: 'CSS', level: 'Developing' },
      { name: 'JavaScript', level: 'Developing' },
      { name: 'Responsive Web Design', level: 'Developing' },
      { name: 'Frontend Development', level: 'Developing' },
      { name: 'Backend Development Fundamentals', level: 'Learning' },
    ],
  },
  {
    id: 'backend',
    index: '04',
    title: 'Backend & Development Tools',
    summary: 'API architecture, persistence tooling, version control, and workspace setup.',
    items: [
      { name: 'Python FastAPI', level: 'Learning' },
      { name: 'Flask', level: 'Familiar' },
      { name: 'REST APIs', level: 'Learning' },
      { name: 'SQLAlchemy', level: 'Learning' },
      { name: 'Git', level: 'Developing' },
      { name: 'GitHub', level: 'Developing' },
      { name: 'Visual Studio Code', level: 'Familiar' },
    ],
  },
];

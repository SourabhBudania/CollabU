export const categories = ['All', 'Tech', 'Design', 'Marketing', 'Writing', 'Video Editing'];

export const projects = [
  {
    id: 1,
    title: 'Campus Lost & Found App',
    category: 'Tech',
    owner: {
      name: 'Riya Sharma',
      avatar: 'RS',
      avatarColor: '#ff7675',
      campus: 'MBM Jodhpur',
      role: 'Sophomore, CS'
    },
    status: 'Recruiting',
    stage: 'Prototype',
    description:
      'Building a QR-powered campus lost-and-found board so students can report, verify, and safely recover misplaced items across academic blocks.',
    needs: ['React', 'Supabase', 'UI Design'],
    members: [
      { name: 'Abhishek', avatar: 'A', color: '#74b9ff' },
      { name: 'Kunal', avatar: 'K', color: '#55efc4' }
    ],
    applicantsCount: 8,
    posted: '2 hours ago',
    match: 94,
    bookmarked: false
  },
  {
    id: 2,
    title: 'Short-Form Science Channel',
    category: 'Video Editing',
    owner: {
      name: 'Aman Khan',
      avatar: 'AK',
      avatarColor: '#ffeaa7',
      campus: 'Bangalore Creative Circle',
      role: 'Final Year, Animation'
    },
    status: 'Open',
    stage: 'Content Sprint',
    description:
      'A reels-first educational channel explaining core engineering concepts using fast-paced edits, motion graphics, and relatable college examples.',
    needs: ['Editing', 'Motion Graphics', 'Scriptwriting'],
    members: [
      { name: 'Zoya', avatar: 'Z', color: '#a29bfe' }
    ],
    applicantsCount: 5,
    posted: 'Yesterday',
    match: 88,
    bookmarked: true
  },
  {
    id: 3,
    title: 'Peer Notes Marketplace',
    category: 'Marketing',
    owner: {
      name: 'Dev Meena',
      avatar: 'DM',
      avatarColor: '#81ecec',
      campus: 'MBM Jodhpur',
      role: 'Pre-final, Business'
    },
    status: 'Recruiting',
    stage: 'Validation',
    description:
      'A digital note exchange platform where students upload verified exam summaries and class binders, earning credits they can trade or cash out.',
    needs: ['Growth', 'Branding', 'Backend'],
    members: [
      { name: 'Sneha', avatar: 'S', color: '#fd79a8' },
      { name: 'Rahul', avatar: 'R', color: '#fab1a0' },
      { name: 'Vijay', avatar: 'V', color: '#ffeaa7' }
    ],
    applicantsCount: 12,
    posted: '3 days ago',
    match: 81,
    bookmarked: false
  },
  {
    id: 4,
    title: 'Design System for College Clubs',
    category: 'Design',
    owner: {
      name: 'Mehak Jain',
      avatar: 'MJ',
      avatarColor: '#fd79a8',
      campus: 'Jaipur Design College',
      role: 'Sophomore, Fine Arts'
    },
    status: 'Open',
    stage: 'MVP Stage',
    description:
      'Creating a comprehensive Figma toolkit, poster templates, and frontend component presets to help local campus clubs look professional instantly.',
    needs: ['Figma', 'Copywriting', 'Frontend'],
    members: [
      { name: 'Aarav', avatar: 'A', color: '#74b9ff' }
    ],
    applicantsCount: 4,
    posted: '5 days ago',
    match: 76,
    bookmarked: false
  }
];

export const students = [
  {
    id: 1,
    name: 'Naina Kapoor',
    role: 'Product Designer',
    level: 'Advanced',
    availability: 'Weekends',
    campus: 'MBM Jodhpur',
    skills: ['Figma', 'UX Research', 'Branding'],
    bio: 'Turns raw student ideas into clickable prototypes and launch-ready landing pages.',
    projects: 9,
  },
  {
    id: 2,
    name: 'Arjun Rawat',
    role: 'Full-Stack Developer',
    level: 'Advanced',
    availability: 'Evenings',
    campus: 'Bangalore',
    skills: ['React', 'Node', 'Supabase'],
    bio: 'Ships MVPs quickly, enjoys realtime apps, dashboards, and clean database design.',
    projects: 12,
  },
  {
    id: 3,
    name: 'Sara Ali',
    role: 'Video Editor',
    level: 'Intermediate',
    availability: 'Open this week',
    campus: 'Jaipur',
    skills: ['Premiere Pro', 'After Effects', 'Storytelling'],
    bio: 'Builds fast-paced reels, launch videos, and founder story edits for student startups.',
    projects: 7,
  },
  {
    id: 4,
    name: 'Kabir Sethi',
    role: 'Growth Marketer',
    level: 'Intermediate',
    availability: 'Flexible',
    campus: 'Delhi NCR',
    skills: ['Launch Strategy', 'Copywriting', 'Analytics'],
    bio: 'Helps campus products find their first 100 users through practical growth loops.',
    projects: 6,
  }
];

export const dashboard = {
  myProjects: [
    { title: 'CollabU MVP', status: 'Ongoing', progress: 68 },
    { title: 'Campus Creator Directory', status: 'Pending review', progress: 34 },
    { title: 'Hackathon Reel Pack', status: 'Completed', progress: 100 }
  ],
  mySkills: ['React', 'Product Strategy', 'Pitch Decks', 'Video Direction'],
  messages: [
    { from: 'Naina', body: 'Shared the first dashboard wireframe. Can you review the project cards?' },
    { from: 'Arjun', body: 'Supabase schema looks clean. I can wire Discover first.' },
    { from: 'Sara', body: 'I can cut a 20-sec launch teaser once the landing page is ready.' }
  ],
  notifications: [
    '3 new applicants for CollabU MVP',
    'Campus Lost & Found matches your React skill',
    'Mehak invited you to Design System for College Clubs'
  ]
};

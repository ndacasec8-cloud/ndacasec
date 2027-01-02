/** Titles previously invented by the launch seed. Removed if an earlier run created them. */
export const RETIRED_SEED_TITLES = {
  announcements: ["Welcome to the career portal"],
  events: [
    "Career fair 2025",
    "CV writing workshop 2025",
    "Alumni panel 2025",
    "Interview skills clinic 2025",
    "Internship briefing 2025",
    "Graduate opportunities evening 2025",
    "CV clinic drop-in",
    "Employer networking hour",
    "Interview practice session",
  ],
  resources: [
    "Writing a clear CV",
    "Cover letter checklist",
    "Interview preparation",
    "Finding internships",
    "Career planning",
    "CV tips video",
    "Interview practice video",
  ],
}

/** Baseline events from the public casec.com.ng events table. Dates are date-only in the source. */
export const BASELINE_EVENTS = [
  {
    title: "Entrepreneurship Bootcamp",
    description: "Three-day bootcamp on business ideation, pitching, and startup fundamentals.",
    date: "2025-08-10",
    location: "Business School Annex",
    category: "Training",
    organiser: "Business School & CASEC",
    recordingUrl: null,
    summary: null,
  },
  {
    title: "Career Fair 2025",
    description: "Annual career fair bringing together top employers and graduating students across departments.",
    date: "2025-07-20",
    location: "RUN Main Hall, Ede",
    category: "Networking",
    organiser: "Career Services Centre",
    recordingUrl: null,
    summary: null,
  },
  {
    title: "CV Writing & Interview Skills Workshop",
    description: "Hands-on workshop to help students craft compelling CVs and ace job interviews.",
    date: "2025-07-05",
    location: "Senate Building, Room 101",
    category: "Workshop",
    organiser: "Career Services Centre",
    recordingUrl: null,
    summary: null,
  },
  {
    title: "Career Fair 2024",
    description: "Annual career fair bringing together top employers and graduating students across departments.",
    date: "2024-07-18",
    location: "RUN Main Hall, Ede",
    category: "Networking",
    organiser: "Career Services Centre",
    recordingUrl: "https://www.youtube.com/embed/dQw4w9WgXcQ",
    summary: "The 2024 Career Fair was our most successful yet, attracting over 400 students and 45 leading companies.",
  },
  {
    title: "LinkedIn Masterclass Workshop",
    description: "Interactive workshop on optimizing LinkedIn profiles and leveraging the platform for career growth.",
    date: "2024-06-15",
    location: "ICT Building, Room 205",
    category: "Workshop",
    organiser: "Career Services Centre",
    recordingUrl: "https://www.youtube.com/embed/dQw4w9WgXcQ",
    summary: "An insightful session teaching students how to create compelling LinkedIn profiles.",
  },
  {
    title: "Mock Interview Series 2024",
    description: "Comprehensive mock interview program with feedback from experienced HR professionals.",
    date: "2024-05-22",
    location: "Conference Room A & B",
    category: "Training",
    organiser: "CASEC & HR Partners",
    recordingUrl: "https://www.youtube.com/embed/dQw4w9WgXcQ",
    summary: "Intensive mock interview program where students practiced with real HR professionals.",
  },
] as const

/** Baseline documents. The public resources rows have file names but no download URL. */
export const BASELINE_RESOURCES = [
  {
    title: "Professional Email & Communication Guide",
    description: "How to write professional emails and communicate effectively in the workplace",
    category: "Soft Skills",
  },
  {
    title: "Cover Letter Templates & Examples",
    description: "Ready-to-use cover letter templates for different job types and industries",
    category: "CV",
  },
  {
    title: "Time Management for Students",
    description: "Practical time management techniques to balance studies and career prep",
    category: "Soft Skills",
  },
  {
    title: "Interview Preparation Handbook",
    description: "Master interview techniques with real examples and practice questions",
    category: "Interview",
  },
  {
    title: "CV Writing Guide 2025",
    description: "Comprehensive guide on crafting an effective CV that stands out to employers",
    category: "CV",
  },
  {
    title: "Scholarship Application Guide",
    description: "Step-by-step guide to applying for scholarships and maximizing your chances",
    category: "Scholarship",
  },
  {
    title: "SIWES Student Guide",
    description: "Complete guide for industrial training students",
    category: "Internship",
  },
] as const

export const BASELINE_VIDEOS = [
  {
    title: "Scholarship Application Tips & Tricks",
    description: "Insider tips on how to stand out in scholarship applications.",
    category: "Scholarship",
    duration: "9:50",
    speaker: "Prof. Ade Okunowo",
    thumbnailUrl: "https://images.unsplash.com/photo-1552664730-d307ca884978?w=400&h=300&fit=crop&q=80",
    videoUrl: "https://www.youtube.com/embed/dQw4w9WgXcQ",
  },
  {
    title: "How to Write a Compelling CV in 2025",
    description: "Expert tips on creating a CV that gets you interviews.",
    category: "CV",
    duration: "12:34",
    speaker: "Ms. Omotoke Abadi",
    thumbnailUrl: "https://images.unsplash.com/photo-1552664730-d307ca884978?w=400&h=300&fit=crop&q=80",
    videoUrl: "https://www.youtube.com/embed/dQw4w9WgXcQ",
  },
  {
    title: "Mastering the Job Interview - Complete Guide",
    description: "Learn interview strategies, how to answer tough questions, and impress hiring managers.",
    category: "Interview",
    duration: "18:45",
    speaker: "Mr. Chinedu Okafor",
    thumbnailUrl: "https://images.unsplash.com/photo-1552664730-d307ca884978?w=400&h=300&fit=crop&q=80",
    videoUrl: "https://www.youtube.com/embed/dQw4w9WgXcQ",
  },
  {
    title: "LinkedIn Profile Optimization Tutorial",
    description: "Turn your LinkedIn into a job search powerhouse.",
    category: "LinkedIn",
    duration: "15:20",
    speaker: "Ms. Ada Okafor",
    thumbnailUrl: "https://images.unsplash.com/photo-1552664730-d307ca884978?w=400&h=300&fit=crop&q=80",
    videoUrl: "https://www.youtube.com/embed/dQw4w9WgXcQ",
  },
  {
    title: "Tech Interview Prep - Coding Challenges",
    description: "Prepare for technical interviews in software development roles.",
    category: "Interview",
    duration: "22:15",
    speaker: "Mr. David Chen",
    thumbnailUrl: "https://images.unsplash.com/photo-1552664730-d307ca884978?w=400&h=300&fit=crop&q=80",
    videoUrl: "https://www.youtube.com/embed/dQw4w9WgXcQ",
  },
  {
    title: "Salary Negotiation 101",
    description: "How to negotiate your first salary and get what you deserve.",
    category: "Career Skills",
    duration: "11:30",
    speaker: "Mr. Emeka Uche",
    thumbnailUrl: "https://images.unsplash.com/photo-1552664730-d307ca884978?w=400&h=300&fit=crop&q=80",
    videoUrl: "https://www.youtube.com/embed/dQw4w9WgXcQ",
  },
] as const

export const BASELINE_CV_TEMPLATES = [
  {
    title: "Minimal CV",
    description: "Elegant and simple design that focuses on content",
  },
  {
    title: "Academic CV",
    description: "Traditional design ideal for academic and research positions",
  },
  {
    title: "Modern CV",
    description: "Clean, contemporary design perfect for tech and creative industries",
  },
  {
    title: "Corporate CV",
    description: "Professional design for corporate and financial roles",
  },
] as const

import { flattenDepartments, type FacultyConfig } from "@/school/campus"

export type ModuleKey =
  | "opportunities"
  | "events"
  | "resources"
  | "counselling"
  | "alumni"
  | "siwes"
  | "cvClinic"
  | "traineeSeasons"
  | "outcomes"
  | "readiness"

export type { FacultyConfig }

export type NavItem = {
  href: string
  label: string
  module?: ModuleKey
}

export type SchoolConfig = {
  schoolName: string
  centreName: string
  shortName: string
  domain: string
  timeZone: string
  supportEmail: string
  contactPhone: string
  address: string
  logoSrc: string
  logoAlt: string
  publicEmployerSignup: boolean
  modules: Record<ModuleKey, boolean>
  nav: NavItem[]
  faculties: FacultyConfig[]
  departments: string[]
  levels: string[]
  gradingScale: string
  industrialTrainingLabel: string
  roleLabels: {
    student: string
    alumni: string
    employer: string
    counsellor: string
    casecAdmin: string
    systemAdmin: string
  }
  auth: {
    loginTitle: string
    loginSubtitle: string
    registerTitle: string
    registerSubtitle: string
  }
  dashboard: {
    studentTitle: string
    alumniTitle: string
    employerTitle: string
    counsellorTitle: string
    adminTitle: string
  }
  email: {
    senderName: string
    footer: string
  }
  legal: {
    privacyLabel: string
    termsLabel: string
    aboutLabel: string
    contactLabel: string
    footerPrivacyLabel: string
    footerTermsLabel: string
    faqLabel: string
  }
}

export const schoolConfig: SchoolConfig = {
  schoolName: "Nigerian Defence Academy (NDA), Kaduna",
  centreName: "Career Services Centre",
  shortName: "CASEC",
  domain: "localhost",
  timeZone: "Africa/Lagos",
  supportEmail: "info@nda.edu.ng",
  contactPhone: "",
  address: "Nigerian Defence Academy, Kaduna",
  logoSrc: "/images/hero-bg.jpg",
  logoAlt: "Career Services Centre, Nigerian Defence Academy",
  publicEmployerSignup: true,
  modules: {
    opportunities: true,
    events: true,
    resources: true,
    counselling: true,
    alumni: true,
    siwes: true,
    cvClinic: true,
    traineeSeasons: true,
    outcomes: true,
    readiness: true,
  },
  nav: [
    { href: "/", label: "Home" },
    { href: "/about", label: "About" },
    { href: "/opportunities", label: "Jobs", module: "opportunities" },
    { href: "/events", label: "Events", module: "events" },
    { href: "/resources", label: "Resources", module: "resources" },
    { href: "/alumni-connect", label: "Alumni Connect", module: "alumni" },
  ],
  faculties: [
    {
      name: "Faculty of Arts and Social Sciences",
      departments: [
        "Defence and Security Studies",
        "Geography",
        "History and War Studies",
        "Languages",
        "Political Science",
        "Psychology",
      ],
    },
    {
      name: "Faculty of Science",
      departments: [
        "Biological Sciences",
        "Biotechnology",
        "Chemistry",
        "Mathematical Science",
        "Physics",
      ],
    },
    {
      name: "Faculty of Engineering and Technology",
      departments: [
        "Civil Engineering",
        "Electrical/Electronic Engineering",
        "Mechanical Engineering",
        "Mechatronic Engineering",
      ],
    },
    {
      name: "Faculty of Military Science and Interdisciplinary Studies",
      departments: [
        "Computer Science",
        "Cybersecurity",
        "Intelligence and Security Science",
        "Military Science",
      ],
    },
    {
      name: "Faculty of Management Sciences",
      departments: [
        "Accounting",
        "Economics",
        "Logistics and Supply Chain Management",
        "Management Studies",
      ],
    },
  ],
  departments: [],
  levels: ["100", "200", "300", "400", "500"],
  gradingScale: "5.00",
  industrialTrainingLabel: "SIWES",
  roleLabels: {
    student: "Student",
    alumni: "Alumni",
    employer: "Employer",
    counsellor: "Counsellor",
    casecAdmin: "Centre Administrator",
    systemAdmin: "System Administrator",
  },
  auth: {
    loginTitle: "Welcome Back",
    loginSubtitle: "Sign in to the NDA Career Services Centre",
    registerTitle: "Create Account",
    registerSubtitle: "Join the Career Services Centre at the Nigerian Defence Academy",
  },
  dashboard: {
    studentTitle: "Dashboard",
    alumniTitle: "Dashboard",
    employerTitle: "Overview",
    counsellorTitle: "Overview",
    adminTitle: "Overview",
  },
  email: {
    senderName: "CASEC",
    footer: "Career Services Centre, Nigerian Defence Academy (NDA), Kaduna",
  },
  legal: {
    privacyLabel: "Privacy notice",
    termsLabel: "Terms of use",
    aboutLabel: "About Us",
    contactLabel: "Contact Us",
    footerPrivacyLabel: "Privacy Policy",
    footerTermsLabel: "Terms & Condition",
    faqLabel: "FAQs & Help",
  },
}

schoolConfig.departments = flattenDepartments(schoolConfig.faculties)

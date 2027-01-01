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
  schoolName: "University, Nigeria",
  centreName: "Career Services Centre",
  shortName: "CASEC",
  domain: "localhost",
  timeZone: "Africa/Lagos",
  supportEmail: "info@utrust.com.ng",
  contactPhone: "+234 (0)703",
  address: "Ede, Osun State",
  logoSrc: "/images/hero-bg.jpg",
  logoAlt: "Career Services Centre",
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
    { href: "/run-las", label: "RUN-LAS" },
  ],
  departments: [
    "Computing",
    "Business",
    "Engineering",
    "Sciences",
    "Arts",
  ],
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
    loginSubtitle: "Sign in to your CASEC account",
    registerTitle: "Create Account",
    registerSubtitle: "Join the CASEC Career Portal today",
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
    footer: "Career Services Centre, University, Nigeria",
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

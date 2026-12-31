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
  }
}

export const schoolConfig: SchoolConfig = {
  schoolName: "CASEC",
  centreName: "Career and Employability Centre",
  shortName: "CASEC",
  domain: "localhost",
  supportEmail: "careers@example.edu",
  contactPhone: "",
  address: "",
  logoSrc: "/brand/logo.svg",
  logoAlt: "CASEC career portal",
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
    { href: "/opportunities", label: "Opportunities", module: "opportunities" },
    { href: "/events", label: "Events", module: "events" },
    { href: "/resources", label: "Resources", module: "resources" },
    { href: "/about", label: "About" },
    { href: "/contact", label: "Contact" },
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
    loginTitle: "Sign in",
    loginSubtitle: "Use your portal account to continue.",
    registerTitle: "Create an account",
    registerSubtitle: "Students, alumni, and employers can register here.",
  },
  dashboard: {
    studentTitle: "Student dashboard",
    alumniTitle: "Alumni dashboard",
    employerTitle: "Employer dashboard",
    counsellorTitle: "Counsellor dashboard",
    adminTitle: "Centre dashboard",
  },
  email: {
    senderName: "CASEC Careers",
    footer: "Career and Employability Centre",
  },
  legal: {
    privacyLabel: "Privacy notice",
    termsLabel: "Terms of use",
  },
}

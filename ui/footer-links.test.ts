import { describe, expect, it } from "vitest"
import { audienceFooterLinks, fillFooterLine, socialIconKind, telHref } from "@/ui/footer-links"

const modules = {
  opportunities: true,
  events: true,
  resources: false,
  counselling: true,
  alumni: true,
  siwes: true,
  cvClinic: true,
  traineeSeasons: true,
  outcomes: true,
  readiness: true,
}

describe("footer links", () => {
  it("uses navigation labels and hides modules that are off", () => {
    const links = audienceFooterLinks({
      nav: [
        { href: "/opportunities", label: "Jobs" },
        { href: "/events", label: "Campus events" },
        { href: "/alumni-connect", label: "Alumni Connect" },
      ],
      modules,
      employerSignup: true,
    })
    expect(links.map((link) => link.label)).toEqual([
      "Jobs",
      "Register",
      "Campus events",
      "Alumni Connect",
      "Employer sign up",
    ])
    expect(links.some((link) => link.href === "/resources")).toBe(false)
  })

  it("fills the copyright line and builds a telephone link", () => {
    expect(
      fillFooterLine("{centreName}, {schoolName}.", {
        year: 2027,
        centreName: "Careers",
        schoolName: "Campus",
        shortName: "CC",
      }),
    ).toBe("Careers, Campus.")
    expect(telHref("+234 (0)703")).toBe("tel:+2340703")
    expect(socialIconKind("LinkedIn", "https://www.linkedin.com/school/example")).toBe("linkedin")
    expect(socialIconKind("Campus site", "https://example.edu")).toBe("link")
  })
})

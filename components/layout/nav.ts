import {
  ArrowLeftRight, Briefcase, Building2, Factory, FileText, GraduationCap, Globe2, Home, Layers,
  MessageSquare, Plane, Plus, Search, Send, User, Users, Wallet, type LucideIcon,
} from "lucide-react"

/**
 * The app's menu, in one place, for the side panel, the search and the phone bar.
 * `main` are the pages opened every day; `groups` are the rest, folded by subject;
 * `phone` are the four that sit in the bar at the foot of a phone (the rest is under More).
 */
export type NavLink = { href: string; label: string; icon: LucideIcon }
export type NavGroup = { title: string; icon: LucideIcon; links: NavLink[] }
export type Nav = { main: NavLink[]; groups: NavGroup[]; phone: NavLink[]; kind: string }

const admin: Nav = {
  kind: "Admin",
  main: [
    { href: "/admin/dashboard", label: "Home", icon: Home },
    { href: "/admin/applications", label: "All applications", icon: Layers },
    { href: "/admin/messages", label: "Messages", icon: MessageSquare },
  ],
  groups: [
    { title: "Study", icon: GraduationCap, links: [
      { href: "/admin/study-applications", label: "Study applications", icon: FileText },
      { href: "/admin/scholarships", label: "Programmes", icon: GraduationCap },
      { href: "/admin/scholarships/new", label: "Add a programme", icon: Plus },
      { href: "/admin/universities", label: "Universities", icon: Building2 },
    ] },
    { title: "Business", icon: Briefcase, links: [
      { href: "/admin/visa-applications", label: "Visa applications", icon: Plane },
      { href: "/admin/opportunities", label: "Opportunities", icon: Globe2 },
      { href: "/admin/opportunities/new", label: "Add an opportunity", icon: Plus },
    ] },
    { title: "Money", icon: Wallet, links: [
      { href: "/admin/exchange", label: "Money exchange", icon: ArrowLeftRight },
    ] },
    { title: "People", icon: Users, links: [
      { href: "/admin/users", label: "Users", icon: Users },
    ] },
  ],
  phone: [
    { href: "/admin/dashboard", label: "Home", icon: Home },
    { href: "/admin/applications", label: "Applications", icon: Layers },
    { href: "/admin/study-applications", label: "Study", icon: GraduationCap },
    { href: "/admin/exchange", label: "Money", icon: Wallet },
  ],
}

const student: Nav = {
  kind: "Student",
  main: [
    { href: "/dashboard", label: "Home", icon: Home },
    { href: "/dashboard/applications", label: "My applications", icon: FileText },
    { href: "/messages", label: "Messages", icon: MessageSquare },
  ],
  groups: [
    { title: "Study", icon: GraduationCap, links: [
      { href: "/apply-to-china", label: "Apply to study", icon: Send },
      { href: "/scholarships", label: "Programmes", icon: GraduationCap },
    ] },
    { title: "Money", icon: Wallet, links: [
      { href: "/exchange", label: "Money exchange", icon: ArrowLeftRight },
    ] },
    { title: "Account", icon: User, links: [
      { href: "/profile", label: "Profile", icon: User },
    ] },
  ],
  phone: [
    { href: "/dashboard", label: "Home", icon: Home },
    { href: "/apply-to-china", label: "Apply", icon: Send },
    { href: "/scholarships", label: "Programmes", icon: GraduationCap },
    { href: "/dashboard/applications", label: "My files", icon: FileText },
  ],
}

const business: Nav = {
  kind: "Business",
  main: [
    { href: "/dashboard", label: "Home", icon: Home },
    { href: "/dashboard/applications", label: "My requests", icon: FileText },
    { href: "/messages", label: "Messages", icon: MessageSquare },
  ],
  groups: [
    { title: "Services", icon: Briefcase, links: [
      { href: "/apply-visa", label: "Business visa", icon: Plane },
      { href: "/factory-visits", label: "Factory visits", icon: Factory },
      { href: "/sourcing", label: "Product sourcing", icon: Search },
    ] },
    { title: "Money", icon: Wallet, links: [
      { href: "/exchange", label: "Money exchange", icon: ArrowLeftRight },
    ] },
    { title: "Account", icon: User, links: [
      { href: "/profile", label: "Profile", icon: User },
    ] },
  ],
  phone: [
    { href: "/dashboard", label: "Home", icon: Home },
    { href: "/apply-visa", label: "Visa", icon: Plane },
    { href: "/exchange", label: "Exchange", icon: ArrowLeftRight },
    { href: "/dashboard/applications", label: "Requests", icon: FileText },
  ],
}

export function navFor(accountType: string, userRole: string): Nav {
  if (["ADMIN", "SUPER_ADMIN"].includes(userRole)) return admin
  return accountType === "BUSINESS" ? business : student
}

export const allLinks = (nav: Nav): NavLink[] => [...nav.main, ...nav.groups.flatMap((g) => g.links)]

/** The one link the current page belongs to: the longest address that starts the path. */
export function activeHref(pathname: string, nav: Nav): string {
  let best = ""
  for (const { href } of allLinks(nav)) {
    if ((pathname === href || pathname.startsWith(href + "/")) && href.length > best.length) best = href
  }
  return best
}

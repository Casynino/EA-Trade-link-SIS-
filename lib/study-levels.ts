import { Languages, GraduationCap, BookOpen, Microscope, Award, School } from "lucide-react"

/**
 * The degree levels a student picks from. `value` matches
 * Opportunity.degreeLevel exactly, so these drive the database query directly.
 */
export const STUDY_LEVELS = [
  {
    value: "LANGUAGE",
    slug: "language",
    label: "Chinese Language",
    short: "Language",
    icon: Languages,
    blurb: "Learn Mandarin from zero, or push on to HSK 6.",
    duration: "3 weeks – 2 years",
  },
  {
    value: "BACHELOR",
    slug: "undergraduate",
    label: "Undergraduate",
    short: "Bachelor",
    icon: BookOpen,
    blurb: "Four-year bachelor degrees taught in English or Chinese.",
    duration: "4 – 5 years",
  },
  {
    value: "MASTER",
    slug: "masters",
    label: "Masters",
    short: "Masters",
    icon: GraduationCap,
    blurb: "Postgraduate degrees, most with scholarship places.",
    duration: "2 – 3 years",
  },
  {
    value: "PHD",
    slug: "phd",
    label: "PhD",
    short: "PhD",
    icon: Microscope,
    blurb: "Doctoral research with full funding and a stipend.",
    duration: "3 – 4 years",
  },
  {
    value: "DIPLOMA",
    slug: "diploma",
    label: "Diploma",
    short: "Diploma",
    icon: School,
    blurb: "Three-year college diplomas, with a route into a degree.",
    duration: "2 – 3 years",
  },
  {
    value: "CERTIFICATE",
    slug: "certificate",
    label: "Certificate",
    short: "Certificate",
    icon: Award,
    blurb: "Short professional and foundation courses.",
    duration: "6 months – 1 year",
  },
] as const

export type StudyLevel = (typeof STUDY_LEVELS)[number]

export const LEVEL_BY_SLUG: Record<string, StudyLevel> = Object.fromEntries(
  STUDY_LEVELS.map((l) => [l.slug, l])
)
export const LEVEL_BY_VALUE: Record<string, StudyLevel> = Object.fromEntries(
  STUDY_LEVELS.map((l) => [l.value, l])
)

export function levelLabel(value?: string | null): string {
  if (!value) return "Programme"
  return LEVEL_BY_VALUE[value]?.label ?? value
}

/** Fields of study used as the secondary filter on the programmes page. */
export const STUDY_FIELDS = [
  "Chinese Language",
  "Business & Management",
  "Economics & Trade",
  "Engineering",
  "Computer Science & IT",
  "Medicine & Health",
  "Science",
  "Law",
  "Education",
  "Agriculture",
  "Arts & Design",
  "Media & Communication",
] as const

/** Teaching language options. */
export const TEACHING_LANGUAGES = ["English", "Chinese", "Bilingual"] as const

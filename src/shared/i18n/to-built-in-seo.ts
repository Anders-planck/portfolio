import type { Messages } from './messages'

/**
 * The title and description each page has before the owner writes any: its
 * route's head uses them, and the CMS shows them where a field is empty. A
 * template's `{title}` is the project's or note's own title, and its
 * description comes from the document.
 */
export const BUILT_IN_SEO = {
  home: ({ site }: Messages) => ({
    title: site.name,
    description: site.description,
  }),
  projects: ({ projects, site }: Messages) => ({
    title: `${projects.title} · ${site.name}`,
    description: projects.intro,
  }),
  careerPath: ({ percorso, site }: Messages) => ({
    title: `${percorso.title} · ${site.name}`,
    description: percorso.description,
  }),
  notes: ({ notes, site }: Messages) => ({
    title: `${notes.title} · ${site.name}`,
    description: notes.intro,
  }),
  project: ({ site }: Messages) => ({
    title: `{title} · ${site.name}`,
    description: '',
  }),
  note: ({ site }: Messages) => ({
    title: `{title} · ${site.name}`,
    description: '',
  }),
  notFound: ({ notFound, site }: Messages) => ({
    title: notFound.documentTitle(site.name),
    description: '',
  }),
}

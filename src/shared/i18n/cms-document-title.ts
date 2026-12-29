/**
 * The CMS's document title, apart from the rest of its copy: the `head` of
 * the /cms route needs it, and a route's `head` is in every page's initial
 * chunk, so importing all of `cms-messages` there would ship it to the site.
 */
export const CMS_DOCUMENT_TITLE = 'CMS · Anders Planck'

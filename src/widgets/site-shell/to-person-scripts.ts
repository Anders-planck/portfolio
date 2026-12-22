/** The part of the published Profile the Person data is made of. */
interface Person {
  name: string
  links: readonly { href: string }[]
}

/**
 * The schema.org Person of Home, as a head script: only what the published
 * Profile says. None without a name.
 */
export function toPersonScripts(person: Person | null, url: string) {
  if (person === null || person.name.trim() === '') {
    return []
  }
  const sameAs = person.links
    .map(({ href }) => href)
    .filter((href) => href.startsWith('https://'))
  const data = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: person.name,
    url,
    ...(sameAs.length === 0 ? {} : { sameAs }),
  }
  // `<` as its escape, so no text of the Profile can end the script.
  const children = JSON.stringify(data).replaceAll('<', '\\u003c')
  return [{ type: 'application/ld+json', children }]
}

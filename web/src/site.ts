declare const __SHARED__: boolean, __SITE_URL__: string
/** True in the single-file preview, where the viewer blocks printing and downloads. */
export const SHARED = __SHARED__
/** The product name lives here only. Change it once and rebuild. */
export const SITE = {
  name: 'Open Peak',
  tagline: 'Indian businesses and startups, read from their own accounts.',
  /** The live address, such as https://example.com. Set it as SITE_URL when building; search engines need it. */
  url: __SITE_URL__,
  owner: 'InfraNova Labs',
  ownerUrl: 'https://infranovalabs.com',
  /** Replace with an email link when an address is chosen. */
  briefUrl: 'https://infranovalabs.com/#contact',
}

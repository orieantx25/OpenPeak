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
  /** Where the contact form sends. The key is meant to be public: it only lets a form reach the inbox it was made for. */
  form: { url: 'https://api.web3forms.com/submit', key: 'f9a56094-bed7-44c2-a8f0-85da03bb6154' },
  /** The Google Analytics stream for the live site. Empty turns it off. */
  analytics: 'G-CXPZQ4730L',
  /** The same links as on infranovalabs.com. */
  socials: [['LinkedIn', 'https://www.linkedin.com/in/infranovalabs-undefined-b7842042a/'], ['Instagram', 'https://www.instagram.com/infranovalabs/'], ['GitHub', 'https://github.com/Helix-dev-ai'], ['Reddit', 'https://www.reddit.com/user/infranovaexp/']],
}

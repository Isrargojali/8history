// server/config/site.js

/**
 * Authoritative Server Site & Technical SEO Configuration
 * Centralizes public brand identity, canonical domains, and default metadata.
 */
const CANONICAL_HOST = (process.env.SITE_URL || process.env.BASE_URL || "https://8history.com").replace(/\/+$/, "");

module.exports = {
  SITE_NAME: "8bloggen",
  SITE_FULL_NAME: "8bloggen | Community Stories",
  CANONICAL_HOST,
  DEFAULT_DESCRIPTION:
    "Explore personal stories and sourced articles about the people, places and traditions that shape everyday life.",
  DEFAULT_OG_IMAGE: `${CANONICAL_HOST}/logo.png`,
  PUBLISHER: {
    name: "8bloggen",
    url: CANONICAL_HOST,
    logo: `${CANONICAL_HOST}/logo.png`
  },
  DEFAULT_ROBOTS: "index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1"
};

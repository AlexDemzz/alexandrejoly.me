import {
  DOWNLOAD_URL,
  GITHUB_URL,
  LICENSE_URL,
  SITE_DESCRIPTION,
  SITE_NAME,
  absoluteUrl,
} from "./site.ts";

const HOME_URL = absoluteUrl("/");

/** The home page's schema.org graph. No version: the page isn't rebuilt on a release. */
export const homeJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@id": `${HOME_URL}#website`,
      "@type": "WebSite",
      description: SITE_DESCRIPTION,
      name: SITE_NAME,
      url: HOME_URL,
    },
    {
      "@id": `${HOME_URL}#app`,
      "@type": "SoftwareApplication",
      applicationCategory: "BusinessApplication",
      description: SITE_DESCRIPTION,
      downloadUrl: absoluteUrl(DOWNLOAD_URL),
      license: LICENSE_URL,
      name: SITE_NAME,
      offers: { "@type": "Offer", price: 0, priceCurrency: "USD" },
      operatingSystem: "macOS 26 or later, Apple silicon",
      sameAs: [GITHUB_URL],
      url: HOME_URL,
    },
  ],
};

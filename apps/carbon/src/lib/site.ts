export const SITE_URL = "https://carbon.alexandrejoly.me";
export const SITE_NAME = "Carbon";
export const SITE_TITLE =
  "Carbon: free, open source meeting transcription for Mac";
export const SITE_DESCRIPTION =
  "Free, open source meeting transcription for Mac. Carbon turns every meeting into a Markdown file on your Mac, ready for any AI agent. No bot, no cloud.";
// Served by the release Worker (DMGs in R2) once the release pipeline ships.
export const DOWNLOAD_URL = "/download";
export const PRIVACY_PATH = "/privacy";
export const AUTHOR_URL = "https://alexandrejoly.me";
export const CONTACT_EMAIL = "alexandre.joly36@gmail.com";
export const GITHUB_URL = "https://github.com/AlexDemzz/carbon";
export const LICENSE_URL = `${GITHUB_URL}/blob/main/LICENSE`;

export const absoluteUrl = (path: string) => new URL(path, SITE_URL).href;

const REPOSITORY = 'https://github.com/quangshuynh/feedlens';

export const LINKS = {
  source: REPOSITORY,
  license: `${REPOSITORY}/blob/main/LICENSE`,
  userGuide: `${REPOSITORY}/blob/main/docs/USER_GUIDE.md`,
  attribution: `${REPOSITORY}/blob/main/docs/ASSET_ATTRIBUTION.md`,
  layoutNotes: `${REPOSITORY}/blob/main/docs/YOUTUBE_LAYOUT.md`,
  reportProblem: `${REPOSITORY}/issues/new?template=bug_report.yml`,
  suggestFeature: `${REPOSITORY}/issues/new?template=feature_request.yml`,
  youtubeTesting: 'https://support.google.com/youtube/answer/13861714',
  githubPrivacy: 'https://docs.github.com/site-policy/privacy-policies/github-privacy-statement',
} as const;

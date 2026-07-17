export interface PostDraft {
  title: string;
  body: string;
  subreddit: string;
}

export interface CredentialsStatus {
  twitterConfigured: boolean;
  redditConfigured: boolean;
  geminiConfigured: boolean;
}

export interface PublishResult {
  success: boolean;
  error?: string;
  id?: string;
  link?: string;
  subreddit?: string;
}

export interface HistoryItem {
  id: string;
  timestamp: string;
  title: string;
  body: string;
  subreddit: string;
  twitterEnabled: boolean;
  redditEnabled: boolean;
  results: {
    twitter: PublishResult;
    reddit: PublishResult;
  };
}

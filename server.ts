import express from "express";
import path from "path";
import fs from "fs";
import os from "os";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import { TwitterApi } from "twitter-api-v2";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini SDK with telemetry User-Agent
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

const HISTORY_FILE = path.join(process.cwd(), "data", "history.json");

// Helper to ensure history directory and file exist
function getHistory() {
  try {
    const dir = path.dirname(HISTORY_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    if (!fs.existsSync(HISTORY_FILE)) {
      fs.writeFileSync(HISTORY_FILE, "[]", "utf-8");
    }
    const data = fs.readFileSync(HISTORY_FILE, "utf-8");
    return JSON.parse(data);
  } catch (error) {
    console.error("Error reading history file:", error);
    return [];
  }
}

function saveHistory(history: any[]) {
  try {
    const dir = path.dirname(HISTORY_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(HISTORY_FILE, JSON.stringify(history, null, 2), "utf-8");
  } catch (error) {
    console.error("Error saving history file:", error);
  }
}

// 1. Get credentials status
app.get("/api/credentials/status", (req, res) => {
  const twitterConfigured = !!(
    process.env.TWITTER_CONSUMER_KEY &&
    process.env.TWITTER_CONSUMER_SECRET &&
    process.env.TWITTER_ACCESS_TOKEN &&
    process.env.TWITTER_ACCESS_SECRET
  );

  const redditConfigured = !!(
    process.env.REDDIT_CLIENT_ID &&
    process.env.REDDIT_CLIENT_SECRET &&
    process.env.REDDIT_USERNAME &&
    process.env.REDDIT_PASSWORD
  );

  const geminiConfigured = !!process.env.GEMINI_API_KEY;

  res.json({
    twitterConfigured,
    redditConfigured,
    geminiConfigured,
  });
});

// 2. Publish post endpoint
app.post("/api/publish", async (req, res) => {
  const {
    title,
    body,
    subreddit,
    twitterEnabled,
    redditEnabled,
    attachedMedia,
    customTwitter,
    customReddit,
  } = req.body;

  if (!title || !body) {
    return res.status(400).json({ error: "Title and body content are required." });
  }

  const results: any = {
    twitter: { success: false, error: null },
    reddit: { success: false, error: null },
  };

  // 1. Execute Twitter Post
  if (twitterEnabled) {
    try {
      const consumerKey = customTwitter?.consumerKey || process.env.TWITTER_CONSUMER_KEY;
      const consumerSecret = customTwitter?.consumerSecret || process.env.TWITTER_CONSUMER_SECRET;
      const accessToken = customTwitter?.accessToken || process.env.TWITTER_ACCESS_TOKEN;
      const accessSecret = customTwitter?.accessSecret || process.env.TWITTER_ACCESS_SECRET;

      if (!consumerKey || !consumerSecret || !accessToken || !accessSecret) {
        throw new Error("Missing Twitter credentials. Set them in Env or Settings.");
      }

      // Twitter Client initialization
      const client = new TwitterApi({
        appKey: consumerKey,
        appSecret: consumerSecret,
        accessToken: accessToken,
        accessSecret: accessSecret,
      });

      // Construct tweet - truncate properly just like the Python draft
      // We do f"{title}\n\n{body[:200]}..." but check if text itself is within 280 chars first.
      const tweetText = `${title}\n\n${body.length > 200 ? body.substring(0, 197) + "..." : body}`;

      let mediaIds: string[] = [];
      if (attachedMedia && attachedMedia.length > 0) {
        for (const media of attachedMedia) {
          try {
            const base64Data = media.base64;
            // Extract pure base64 code (ignoring data URL prefix)
            const commaIndex = base64Data.indexOf(",");
            const pureBase64 = commaIndex !== -1 ? base64Data.slice(commaIndex + 1) : base64Data;
            
            const buffer = Buffer.from(pureBase64, "base64");
            const tempFilePath = path.join(os.tmpdir(), `sprouto_upload_${Date.now()}_${media.name}`);
            
            await fs.promises.writeFile(tempFilePath, buffer);
            const mediaId = await client.v1.uploadMedia(tempFilePath);
            mediaIds.push(mediaId);
            
            // Delete temp file after upload
            await fs.promises.unlink(tempFilePath).catch(() => {});
          } catch (uploadErr: any) {
            console.error(`Failed to upload Twitter media item (${media.name}):`, uploadErr);
          }
        }
      }

      let tweetResult;
      if (mediaIds.length > 0) {
        tweetResult = await client.v2.tweet({
          text: tweetText,
          media: { media_ids: mediaIds as any }
        });
      } else {
        tweetResult = await client.v2.tweet(tweetText);
      }
      results.twitter = {
        success: true,
        id: tweetResult.data.id,
        link: `https://twitter.com/any/status/${tweetResult.data.id}`,
      };
    } catch (err: any) {
      console.error("Twitter publication failed:", err);
      results.twitter = {
        success: false,
        error: err.message || JSON.stringify(err),
      };
    }
  }

  // 2. Execute Reddit Post
  if (redditEnabled) {
    try {
      const clientId = customReddit?.clientId || process.env.REDDIT_CLIENT_ID;
      const clientSecret = customReddit?.clientSecret || process.env.REDDIT_CLIENT_SECRET;
      const username = customReddit?.username || process.env.REDDIT_USERNAME;
      const password = customReddit?.password || process.env.REDDIT_PASSWORD;
      const userAgent = customReddit?.userAgent || process.env.REDDIT_USER_AGENT || "ProductUpdateBot:v1.0";

      if (!clientId || !clientSecret || !username || !password) {
        throw new Error("Missing Reddit credentials. Set them in Env or Settings.");
      }

      const targetSubreddit = subreddit || "SaaS";

      // Reddit OAuth Token Password-Grant
      const auth = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
      const tokenRes = await fetch("https://www.reddit.com/api/v1/access_token", {
        method: "POST",
        headers: {
          Authorization: `Basic ${auth}`,
          "Content-Type": "application/x-www-form-urlencoded",
          "User-Agent": userAgent,
        },
        body: new URLSearchParams({
          grant_type: "password",
          username: username,
          password: password,
        }).toString(),
      });

      if (!tokenRes.ok) {
        const errText = await tokenRes.text();
        throw new Error(`Reddit authentication failed: ${errText || tokenRes.statusText}`);
      }

      const tokenData: any = await tokenRes.json();
      if (!tokenData.access_token) {
        throw new Error(`Reddit access token not received: ${JSON.stringify(tokenData)}`);
      }

      const accessToken = tokenData.access_token;

      // Submit to Subreddit
      const submitRes = await fetch("https://oauth.reddit.com/api/submit", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/x-www-form-urlencoded",
          "User-Agent": userAgent,
        },
        body: new URLSearchParams({
          api_type: "json",
          kind: "self",
          sr: targetSubreddit,
          title: title,
          text: body,
        }).toString(),
      });

      if (!submitRes.ok) {
        const errText = await submitRes.text();
        throw new Error(`Reddit submission API error: ${errText || submitRes.statusText}`);
      }

      const submitData: any = await submitRes.json();
      if (submitData.json && submitData.json.errors && submitData.json.errors.length > 0) {
        const errorsStr = submitData.json.errors.map((e: any) => `${e[0]}: ${e[1]}`).join(", ");
        throw new Error(`Reddit API errors: ${errorsStr}`);
      }

      const redditPostUrl = submitData.json?.data?.url || `https://www.reddit.com/r/${targetSubreddit}/new/`;
      results.reddit = {
        success: true,
        link: redditPostUrl,
        subreddit: targetSubreddit,
      };
    } catch (err: any) {
      console.error("Reddit publication failed:", err);
      results.reddit = {
        success: false,
        error: err.message || JSON.stringify(err),
      };
    }
  }

  // 3. Log into History
  const history = getHistory();
  const historyItem = {
    id: Date.now().toString(),
    timestamp: new Date().toISOString(),
    title,
    body,
    subreddit: subreddit || "SaaS",
    twitterEnabled,
    redditEnabled,
    results,
  };
  history.unshift(historyItem);
  saveHistory(history);

  res.json({
    success: (twitterEnabled ? results.twitter.success : true) && (redditEnabled ? results.reddit.success : true),
    results,
  });
});

// Helper to strip HTML tags and extract readable text
function cleanHtmlToText(html: string): string {
  let text = html;
  // Strip head, style, and script tags completely
  text = text.replace(/<head[^>]*>[\s\S]*?<\/head>/gi, "");
  text = text.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "");
  text = text.replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "");
  text = text.replace(/<svg[^>]*>[\s\S]*?<\/svg>/gi, "");
  text = text.replace(/<nav[^>]*>[\s\S]*?<\/nav>/gi, "");
  text = text.replace(/<footer[^>]*>[\s\S]*?<\/footer>/gi, "");
  // Replace HTML tags with space
  text = text.replace(/<[^>]+>/g, " ");
  // Normalize whitespace
  text = text.replace(/\s+/g, " ").trim();
  return text.substring(0, 15000); // Limit context size
}

// 2.5 Web Scraping / Crawler Endpoint
app.post("/api/crawl", async (req, res) => {
  const { url } = req.body;

  if (!url) {
    return res.status(400).json({ error: "A URL is required to scrape." });
  }

  try {
    const fetchResponse = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0.0.0 Safari/537.36 SproutoCrawler/1.0",
      },
    });

    if (!fetchResponse.ok) {
      throw new Error(`Failed to fetch URL. HTTP status: ${fetchResponse.status}`);
    }

    const contentType = fetchResponse.headers.get("content-type") || "";
    let contentText = "";

    if (contentType.includes("application/json")) {
      const json = await fetchResponse.json();
      contentText = JSON.stringify(json, null, 2);
    } else {
      const html = await fetchResponse.text();
      contentText = cleanHtmlToText(html);
    }

    res.json({
      url,
      text: contentText,
    });
  } catch (error: any) {
    console.error("Scraping failed:", error);
    res.status(500).json({ error: error.message || "Failed to retrieve content from the URL." });
  }
});

// 3. AI Drafting Endpoint
app.post("/api/ai/draft", async (req, res) => {
  const { prompt, groundingContext } = req.body;

  if (!prompt) {
    return res.status(400).json({ error: "A topic or prompt is required for the AI draft." });
  }

  if (!process.env.GEMINI_API_KEY) {
    return res.status(500).json({ error: "Gemini API key is not configured on the server." });
  }

  try {
    const systemInstruction = `You are a professional social media marketing assistant. Your job is to draft content for both Twitter (X) and Reddit based on a single topic or prompt, heavily grounded in any provided reference material (like documentation, changelogs, or articles).
You must output a strictly formatted JSON object with exactly three properties:
- "title": A catchy, attention-grabbing title suitable for a blog post or Reddit post. It should be concise and professional.
- "tweet": A short-form version of the content optimized for Twitter. It MUST be under 240 characters to leave room for formatting. It should use professional tone, custom emoji accents (at most 2), and include highly relevant hashtags if appropriate.
- "body": A long-form post written in standard Markdown, perfect for a Reddit post. It should be comprehensive, well-structured (using bullet points, bold sections, and short paragraphs), engaging, and professional.

Ensure your entire output is valid JSON matching this schema. Avoid any extra formatting outside the JSON codeblock. Do not include markdown code ticks around the JSON output, just plain valid JSON text.`;

    let userMessage = `Draft a post for the following topic: ${prompt}`;
    if (groundingContext) {
      userMessage += `\n\nReference Material/Context to ground the draft on:\n${groundingContext}`;
    }

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: userMessage,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
      },
    });

    const text = response.text?.trim() || "{}";
    const draftData = JSON.parse(text);

    res.json({
      title: draftData.title || "AI Drafted Post",
      tweet: draftData.tweet || "",
      body: draftData.body || "",
    });
  } catch (error: any) {
    console.error("AI Draft Generation failed:", error);
    res.status(500).json({ error: error.message || "Failed to generate draft with Gemini AI." });
  }
});

// 4. Get publication history
app.get("/api/history", (req, res) => {
  res.json(getHistory());
});

// 5. Delete specific history item
app.delete("/api/history/:id", (req, res) => {
  const { id } = req.params;
  const history = getHistory();
  const updated = history.filter((item: any) => item.id !== id);
  saveHistory(updated);
  res.json({ success: true });
});

// Serve static assets or use Vite in development mode
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();

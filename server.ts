import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { createServer as createViteServer } from 'vite';
import { z } from 'zod';
import { validateAndNormalizeUrl } from './src/shared/urlValidation';
import {
  analyzeWebsiteHtml,
  enrichTechnicalSignals,
  fetchPageSpeedInsights,
} from './src/server/htmlAnalyzer';
import { generateFullGeminiAudit } from './src/server/geminiAudit';
import type { AuditSseEvent } from './src/shared/types';

const app = express();
app.set('trust proxy', true);
app.use(express.json({ limit: '100kb' }));

const PORT = Number(process.env.PORT) || 3000;
const DIST_DIR = path.resolve(process.cwd(), 'dist');

// Lightweight per-IP rate limiting for audit endpoint (12 requests per 10 minutes)
const rateBuckets = new Map<string, number[]>();
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX = 12;

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const history = (rateBuckets.get(ip) || []).filter((ts) => now - ts < RATE_WINDOW_MS);
  if (history.length >= RATE_MAX) {
    rateBuckets.set(ip, history);
    return true;
  }
  history.push(now);
  rateBuckets.set(ip, history);
  return false;
}

const auditRequestSchema = z.object({
  url: z.string().min(1).max(500),
});

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    aiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    pagespeedKeyConfigured: Boolean(process.env.PAGESPEED_API_KEY?.trim()),
    searchConsoleConnected: false,
  });
});

app.post('/api/audit/stream', async (req, res) => {
  const clientIp = req.ip || 'unknown';
  if (isRateLimited(clientIp)) {
    res.status(429).json({
      error: 'Too many audits requested recently. Please wait a few minutes and try again.',
    });
    return;
  }

  const parsedBody = auditRequestSchema.safeParse(req.body);
  if (!parsedBody.success) {
    res.status(400).json({ error: 'Please provide a valid website URL string.' });
    return;
  }

  const urlCheck = validateAndNormalizeUrl(parsedBody.data.url);
  if (!urlCheck.valid || !urlCheck.normalizedUrl) {
    res.status(400).json({ error: urlCheck.error || 'Invalid website URL.' });
    return;
  }

  // Configure SSE headers
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  let clientClosed = false;
  req.on('close', () => {
    clientClosed = true;
  });

  const sendEvent = (event: AuditSseEvent) => {
    if (clientClosed) return;
    res.write(`data: ${JSON.stringify(event)}\n\n`);
  };

  try {
    // Stage 1: Validate & scan website structure
    sendEvent({
      type: 'stage',
      stageId: 'scan',
      status: 'active',
      detail: `Connecting safely to ${urlCheck.hostname}...`,
    });
    const baseSignals = await analyzeWebsiteHtml(urlCheck.normalizedUrl);
    sendEvent({
      type: 'stage',
      stageId: 'scan',
      status: 'done',
      detail: `Fetched HTTP ${baseSignals.statusCode} (${baseSignals.wordCount} words, ${baseSignals.internalLinksCount} internal links)`,
    });

    // Stage 2: Check technical SEO files & sample links
    sendEvent({
      type: 'stage',
      stageId: 'technical',
      status: 'active',
      detail: 'Checking robots.txt, XML sitemap, and sample links...',
    });
    const technicalSignals = await enrichTechnicalSignals(baseSignals);
    sendEvent({
      type: 'stage',
      stageId: 'technical',
      status: 'done',
      detail: `robots.txt: ${technicalSignals.robotsTxtAvailable === true ? 'Found' : technicalSignals.robotsTxtAvailable === false ? 'Missing' : 'Unverified'} · sitemap.xml: ${technicalSignals.sitemapXmlAvailable === true ? 'Found' : technicalSignals.sitemapXmlAvailable === false ? 'Missing' : 'Unverified'}`,
    });

    // Stage 3: Performance check via PageSpeed Insights
    sendEvent({
      type: 'stage',
      stageId: 'performance',
      status: 'active',
      detail: 'Requesting mobile lab metrics from Google PageSpeed Insights...',
    });
    const enrichedSignals = await fetchPageSpeedInsights(technicalSignals);
    sendEvent({
      type: 'stage',
      stageId: 'performance',
      status: enrichedSignals.pagespeedStatus === 'available' ? 'done' : 'warning',
      detail:
        enrichedSignals.pagespeedStatus === 'available'
          ? `Mobile performance score: ${enrichedSignals.performanceScore}/100`
          : 'PageSpeed metrics unavailable — marked honestly in report',
    });

    // Stage 4: Gemini AI evaluation across SEO, content, keywords, and GEO/AEO
    sendEvent({
      type: 'stage',
      stageId: 'ai',
      status: 'active',
      detail: 'Analysing content quality, keywords, and AI search readiness...',
    });
    const report = await generateFullGeminiAudit(enrichedSignals);
    sendEvent({
      type: 'stage',
      stageId: 'ai',
      status: 'done',
      detail: `Generated ${report.keywords.length} keyword ideas and ${report.recommendations.length} prioritised actions`,
    });

    // Stage 5: Finalizing report
    sendEvent({
      type: 'stage',
      stageId: 'report',
      status: 'done',
      detail: `Overall Marketing Score: ${report.scores.overall}/100`,
    });
    sendEvent({ type: 'complete', report });
  } catch (err) {
    const rawMsg = err instanceof Error ? err.message : 'An unexpected error occurred during the audit.';
    let friendly = rawMsg;
    if (/API_KEY_INVALID|PERMISSION_DENIED/i.test(rawMsg)) {
      friendly =
        'The server AI service key is invalid or unauthorized. Please verify GEMINI_API_KEY in Settings > Secrets, or explore the Sample Audit.';
    } else if (/RESOURCE_EXHAUSTED|429/i.test(rawMsg)) {
      friendly =
        'The AI analysis service has reached its current quota limit. Please try again later or explore the Sample Audit.';
    }
    sendEvent({ type: 'error', message: friendly });
  } finally {
    if (!clientClosed) {
      res.end();
    }
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(DIST_DIR);

  if (isProd) {
    app.use(express.static(DIST_DIR));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(DIST_DIR, 'index.html'));
    });
  } else {
    // Ensure vite.config.ts disables HMR and file watching when running behind Express middlewareMode
    process.env.DISABLE_HMR = 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });

    // Vite 8 @vite/client still invokes transport.connect() toward port 24678 even with hmr/ws disabled.
    // Intercept /@vite/client in middleware mode with HMR disabled so no failing WebSocket is opened.
    app.get('/@vite/client', async (_req, res, next) => {
      try {
        const result = await vite.transformRequest('/@vite/client');
        if (!result?.code) {
          next();
          return;
        }
        const patched = result.code
          .replace(
            'transport.connect(createHMRHandler(handleMessage));',
            '/* HMR disabled: skip WebSocket connection */',
          )
          .replace(
            'ws.send(JSON.stringify(data));',
            'ws?.send(JSON.stringify(data));',
          );
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache');
        res.send(patched);
      } catch (err) {
        next(err);
      }
    });

    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`DWD AI Marketing Auditor listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

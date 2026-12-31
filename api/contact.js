/**
 * Serverless Proxy for n8n Contact Form Webhook (Vercel / Node server.js)
 * Reads N8N_WEBHOOK_URL strictly from environment variables (.env.local / Vercel Env)
 * so your private n8n webhook URL never leaks in client-side code.
 */

module.exports = async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    return res.status(204).send('');
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const webhookUrl = (process.env.N8N_WEBHOOK_URL || '').trim();
  if (!webhookUrl) {
    return res.status(503).json({
      ok: false,
      error: 'N8N_WEBHOOK_URL is not configured yet.',
      code: 'WEBHOOK_NOT_CONFIGURED',
    });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body || '{}');
    } catch {
      return res.status(400).json({ ok: false, error: 'Invalid JSON payload' });
    }
  }
  body = body || {};

  const name = String(body.name || '').trim();
  const email = String(body.email || '').trim();
  const subject = String(body.subject || '').trim();
  const message = String(body.message || '').trim();

  if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || subject.length < 3 || message.length < 10) {
    return res.status(400).json({ ok: false, error: 'Please fill out all fields validly.' });
  }

  const payload = {
    name,
    email,
    subject,
    message,
    source: 'akhilesh-portfolio',
    timestamp: new Date().toISOString(),
    pageUrl: String(body.pageUrl || ''),
  };

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    const webhookHost = (() => {
      try { return new URL(webhookUrl).host; } catch { return 'invalid-url'; }
    })();
    const upstream = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    clearTimeout(timer);

    const rawText = await upstream.text().catch(() => '');
    let upstreamJson = null;
    try { upstreamJson = rawText ? JSON.parse(rawText) : null; } catch { upstreamJson = null; }

    if (!upstream.ok) {
      console.error('[contact] n8n error', { host: webhookHost, status: upstream.status, body: rawText.slice(0, 200) });
      return res.status(502).json({
        ok: false,
        error: `n8n webhook returned HTTP ${upstream.status}`,
        detail: rawText.slice(0, 200),
      });
    }

    if (upstreamJson && upstreamJson.ok === false) {
      console.error('[contact] n8n reported ok:false', { host: webhookHost, body: rawText.slice(0, 200) });
      return res.status(502).json({
        ok: false,
        error: String(upstreamJson.error || upstreamJson.message || 'n8n workflow failed to send email.'),
      });
    }

    console.log('[contact] forwarded to n8n', {
      host: webhookHost,
      status: upstream.status,
      emailed: Boolean(upstreamJson && upstreamJson.emailed),
      msg: upstreamJson && upstreamJson.message ? String(upstreamJson.message).slice(0, 120) : '',
    });

    return res.status(200).json({
      ok: true,
      delivered: true,
      emailed: Boolean(upstreamJson && upstreamJson.emailed),
    });
  } catch (err) {
    console.error('[contact] fetch failed', { name: err && err.name, message: err && err.message });
    return res.status(502).json({
      ok: false,
      error: err && err.name === 'AbortError' ? 'n8n webhook timed out.' : 'Could not reach n8n webhook.',
    });
  }
};

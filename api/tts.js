/**
 * Vercel Serverless Function: /api/tts
 * Securely proxies text-to-speech requests to Cartesia Sonic ("Daniel" voice)
 * so CARTESIA_API_KEY stays strictly on the server and is never exposed publicly.
 *
 * Set CARTESIA_API_KEY in Vercel Project Settings → Environment Variables.
 */

const DEFAULT_VOICE_ID = 'a825d201-a75b-4b03-8edb-3bf4471008cf'; // Daniel — Modern Assistant
const DEFAULT_MODEL_ID = 'sonic-english';

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.CARTESIA_API_KEY;
  if (!apiKey) {
    return res.status(503).json({
      error: 'CARTESIA_API_KEY is not configured on the server.',
    });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const transcript = String(body.transcript || '').trim().slice(0, 800);
    if (!transcript) {
      return res.status(400).json({ error: 'Missing transcript text.' });
    }

    const upstream = await fetch('https://api.cartesia.ai/tts/bytes', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': apiKey,
        'Cartesia-Version': '2024-06-10',
      },
      body: JSON.stringify({
        model_id: body.model_id || DEFAULT_MODEL_ID,
        transcript,
        voice: {
          mode: 'id',
          id: (body.voice && body.voice.id) || DEFAULT_VOICE_ID,
        },
        output_format: {
          container: 'mp3',
          encoding: 'mp3',
          sample_rate: 44100,
        },
      }),
    });

    if (!upstream.ok) {
      const errText = await upstream.text().catch(() => '');
      return res.status(upstream.status).json({
        error: 'Cartesia API request failed.',
        detail: errText.slice(0, 300),
      });
    }

    const audioBuffer = Buffer.from(await upstream.arrayBuffer());
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).send(audioBuffer);
  } catch (err) {
    console.error('TTS proxy error:', err);
    return res.status(500).json({ error: 'Internal TTS proxy error.' });
  }
}

const GROQ_STT_URL = 'https://api.groq.com/openai/v1/audio/transcriptions';
const STT_MODEL = 'whisper-large-v3-turbo';

module.exports = async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.end(JSON.stringify({ error: 'Method not allowed' }));
    return;
  }

  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    res.statusCode = 503;
    res.end(
      JSON.stringify({
        error: 'GROQ_API_KEY is not configured yet.',
        setupRequired: true,
      })
    );
    return;
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
    const { audioBase64, mimeType } = body;

    if (!audioBase64 || typeof audioBase64 !== 'string') {
      res.statusCode = 400;
      res.end(JSON.stringify({ error: 'Missing audio data.' }));
      return;
    }

    // Cap raw base64 size (~4.5 MB max, plenty for 60s of compressed webm voice)
    if (audioBase64.length > 6 * 1024 * 1024) {
      res.statusCode = 413;
      res.end(JSON.stringify({ error: 'Recording is too long. Please keep voice questions under 45 seconds.' }));
      return;
    }

    const safeMime = typeof mimeType === 'string' && mimeType.startsWith('audio/') ? mimeType : 'audio/webm';
    const ext = safeMime.includes('mp4') ? 'm4a' : safeMime.includes('ogg') ? 'ogg' : 'webm';
    const buffer = Buffer.from(audioBase64, 'base64');
    const blob = new Blob([buffer], { type: safeMime });

    const form = new FormData();
    form.append('file', blob, `question.${ext}`);
    form.append('model', STT_MODEL);
    form.append('response_format', 'json');

    const response = await fetch(GROQ_STT_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
      body: form,
    });

    const data = await response.json();

    if (!response.ok) {
      res.statusCode = response.status;
      res.end(JSON.stringify({ error: data?.error?.message || 'Transcription failed.' }));
      return;
    }

    const text = (data?.text || '').trim();
    res.statusCode = 200;
    res.end(JSON.stringify({ text, model: STT_MODEL }));
  } catch (err) {
    res.statusCode = 500;
    res.end(JSON.stringify({ error: 'Could not transcribe voice input.' }));
  }
};

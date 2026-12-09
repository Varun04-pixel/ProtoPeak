import express from 'express';
import { rateLimit } from 'express-rate-limit';
import { AI_SYSTEM_PROMPT } from '../config/aiKnowledge.js';

const router = express.Router();

const chatLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Too many chat requests. Please try again in 15 minutes.' },
});

function isValidBody(body) {
  return (
    body !== null &&
    typeof body === 'object' &&
    !Array.isArray(body) &&
    Object.keys(body).length === 1 &&
    Array.isArray(body.messages) &&
    body.messages.length > 0 &&
    body.messages.length <= 10 &&
    body.messages.every(
      (message) =>
        message !== null &&
        typeof message === 'object' &&
        !Array.isArray(message) &&
        Object.keys(message).length === 2 &&
        (message.role === 'user' || message.role === 'assistant') &&
        typeof message.content === 'string' &&
        message.content.trim().length > 0 &&
        message.content.length <= 500
    )
  );
}

// Public usage help only; rate limiting applies only to this endpoint.
router.post('/chat', chatLimiter, express.json({ limit: '64kb' }), async (req, res) => {
  if (!isValidBody(req.body)) {
    return res.status(400).json({
      message: 'Send 1-10 messages with a user or assistant role and 1-500 characters each.',
    });
  }

  const apiKey = process.env.AI_API_KEY?.trim();
  if (!apiKey) {
    return res.status(503).json({
      message: 'The chat helper is unavailable right now. Please try again later.',
    });
  }

  const endpointUrl =
    process.env.AI_BASE_URL?.trim() ||
    'https://api.groq.com/openai/v1/chat/completions';

  const modelName = process.env.AI_MODEL?.trim() || 'openai/gpt-oss-20b';

  try {
    const response = await fetch(endpointUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      signal: AbortSignal.timeout(15_000),
      body: JSON.stringify({
        model: modelName,
        messages: [
          { role: 'system', content: AI_SYSTEM_PROMPT },
          ...req.body.messages.slice(-10).map(({ role, content }) => ({
            role,
            content,
          })),
        ],
        max_tokens: 300,
      }),
    });

    if (!response.ok) {
      const errBody = await response.text().catch(() => '');
      console.error('AI provider error:', response.status, errBody);
      return res
        .status(response.status === 429 || response.status >= 500 ? 503 : 502)
        .json({
          message: 'The chat helper is temporarily unavailable. Please try again shortly.',
        });
    }

    const data = await response.json();
    const reply = data?.choices?.[0]?.message?.content;
    if (typeof reply !== 'string' || !reply.trim()) {
      return res.status(502).json({
        message: 'The chat helper could not answer. Please try again.',
      });
    }

    return res.status(200).json({ reply: reply.trim() });
  } catch (err) {
    console.error('AI chat route error:', err);
    if (err.name === 'TimeoutError' || err.name === 'AbortError') {
      return res.status(504).json({
        message: 'The chat helper took too long to respond. Please try again.',
      });
    }
    return res.status(502).json({
      message: 'Could not reach the chat helper. Please try again shortly.',
    });
  }
});

// This router owns its JSON parser so malformed chat JSON gets a friendly 400.
router.use((err, _req, res, next) => {
  if (err.type === 'entity.parse.failed' || err.type === 'entity.too.large') {
    return res.status(400).json({
      message: 'Please send a valid JSON body with up to 10 chat messages.',
    });
  }
  return next(err);
});

export default router;
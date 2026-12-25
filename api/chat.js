const { buildSystemPrompt } = require('./_knowledge');
const { getCompactSlots, createBooking, cancelBooking, rescheduleBooking } = require('./_cal');

const GROQ_CHAT_URL = 'https://api.groq.com/openai/v1/chat/completions';

// Exact same 4 independent free-tier TPM buckets as apm-job-resume (~30,000 TPM combined)
const MODELS = [
  'openai/gpt-oss-20b',
  'openai/gpt-oss-120b',
  'qwen/qwen3.8-27b',
  'allam-2-7b',
];

const TOOL_CAPABLE = new Set([
  'openai/gpt-oss-20b',
  'openai/gpt-oss-120b',
  'qwen/qwen3.8-27b',
]);

let rrIndex = 0;

const TOOLS = [
  {
    type: 'function',
    function: {
      name: 'get_available_slots',
      description:
        'Fetch real-time available dates and 30-minute discovery call time slots (IST) from Subham\'s Cal.com calendar. Always call this before telling the user which dates or times are free.',
      parameters: {
        type: 'object',
        properties: {
          startDate: {
            type: 'string',
            description: 'Optional start date in YYYY-MM-DD format (IST). Defaults to today.',
          },
          endDate: {
            type: 'string',
            description: 'Optional end date in YYYY-MM-DD format (IST). Defaults to 14 days from today.',
          },
        },
        required: [],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'book_discovery_call',
      description:
        'Book a confirmed 30-minute discovery call on Subham\'s Cal.com calendar. Only call this AFTER checking availability with get_available_slots AND collecting both the user\'s full name and email address.',
      parameters: {
        type: 'object',
        properties: {
          date: {
            type: 'string',
            description: 'Chosen date in YYYY-MM-DD format (e.g. "2026-12-29").',
          },
          time: {
            type: 'string',
            description: 'Chosen time in IST (e.g. "4:00 PM" or "2:30 PM").',
          },
          name: {
            type: 'string',
            description: 'Full name of the person booking the call.',
          },
          email: {
            type: 'string',
            description: 'Email address of the person booking the call.',
          },
          notes: {
            type: 'string',
            description: 'Optional brief note about what they want to discuss.',
          },
        },
        required: ['date', 'time', 'name', 'email'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'cancel_booking',
      description:
        'Cancel an existing upcoming discovery call on Subham\'s Cal.com calendar using the attendee\'s email address.',
      parameters: {
        type: 'object',
        properties: {
          email: {
            type: 'string',
            description: 'Email address used when the call was booked.',
          },
          reason: {
            type: 'string',
            description: 'Optional short reason for cancellation.',
          },
        },
        required: ['email'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'reschedule_booking',
      description:
        'Reschedule an existing upcoming discovery call on Subham\'s Cal.com calendar to a new verified date and time (IST).',
      parameters: {
        type: 'object',
        properties: {
          email: {
            type: 'string',
            description: 'Email address used when the call was booked.',
          },
          date: {
            type: 'string',
            description: 'New date in YYYY-MM-DD format (e.g. "2026-12-30").',
          },
          time: {
            type: 'string',
            description: 'New time in IST (e.g. "5:00 PM").',
          },
          reason: {
            type: 'string',
            description: 'Optional short reason for rescheduling.',
          },
        },
        required: ['email', 'date', 'time'],
      },
    },
  },
];

function cleanReplyText(str) {
  return String(str || '')
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .replace(/\s*[\u2014\u2015]\s*/g, ', ')
    .replace(/[\u2010-\u2013]/g, '-')
    .replace(/[\u00A0\u202F]/g, ' ')
    .trim();
}

async function callGroq(apiKey, model, messages, includeTools = true) {
  const payload = {
    model,
    temperature: 0.35,
    max_tokens: 360,
    messages,
  };

  if (includeTools && TOOL_CAPABLE.has(model)) {
    payload.tools = TOOLS;
    payload.tool_choice = 'auto';
  }

  if (model.startsWith('openai/gpt-oss')) {
    payload.reasoning_effort = 'low';
  }

  const response = await fetch(GROQ_CHAT_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const data = await response.json();
  return { ok: response.ok, status: response.status, data };
}

async function executeTool(name, args) {
  if (name === 'get_available_slots') {
    return await getCompactSlots({
      startDate: args?.startDate,
      endDate: args?.endDate,
    });
  }
  if (name === 'book_discovery_call') {
    return await createBooking({
      date: args?.date,
      time: args?.time,
      start: args?.start,
      name: args?.name,
      email: args?.email,
      notes: args?.notes || '',
    });
  }
  if (name === 'cancel_booking') {
    return await cancelBooking({
      email: args?.email,
      reason: args?.reason || '',
    });
  }
  if (name === 'reschedule_booking') {
    return await rescheduleBooking({
      email: args?.email,
      date: args?.date,
      time: args?.time,
      reason: args?.reason || '',
    });
  }
  return { ok: false, error: `Unknown tool: ${name}` };
}

async function runWithModel(apiKey, model, baseMessages) {
  const convo = [...baseMessages];
  let bookedDetails = null;
  const canUseTools = TOOL_CAPABLE.has(model);

  for (let step = 0; step < 3; step++) {
    let result = await callGroq(apiKey, model, convo, canUseTools && step < 2);

    // If Groq returns 400 tool_use_failed on first step, retry cleanly without tools
    if (!result.ok && result.status === 400 && canUseTools && step === 0) {
      result = await callGroq(apiKey, model, convo, false);
    }

    if (!result.ok) {
      return { ok: false, status: result.status, data: result.data };
    }

    const msg = result.data?.choices?.[0]?.message;
    if (!msg) {
      return { ok: false, status: 500, data: { error: { message: 'Empty model response' } } };
    }

    const toolCalls = Array.isArray(msg.tool_calls) ? msg.tool_calls : [];
    if (toolCalls.length === 0) {
      const reply = cleanReplyText(msg.content) || 'Sorry, I could not generate a reply right now.';
      return { ok: true, reply, model, booking: bookedDetails };
    }

    convo.push({
      role: 'assistant',
      content: msg.content || '',
      tool_calls: toolCalls,
    });

    for (const tc of toolCalls) {
      const fnName = tc?.function?.name;
      let fnArgs = {};
      try {
        fnArgs = tc?.function?.arguments ? JSON.parse(tc.function.arguments) : {};
      } catch (e) {
        fnArgs = {};
      }
      const toolResult = await executeTool(fnName, fnArgs);
      if (fnName === 'book_discovery_call' && toolResult?.ok) {
        bookedDetails = toolResult;
      }
      convo.push({
        role: 'tool',
        tool_call_id: tc.id,
        name: fnName,
        content: JSON.stringify(toolResult),
      });
    }
  }

  return { ok: false, status: 500, data: { error: { message: 'Tool loop exceeded' } } };
}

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
    const rawMessages = Array.isArray(body.messages) ? body.messages : [];

    // Keep last 8 messages (4 full turns) — enough for date -> time -> name -> email while staying super lean on TPM
    const cleanMessages = rawMessages
      .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
      .slice(-8)
      .map((m) => ({
        role: m.role,
        content: m.content.trim().slice(0, 700),
      }))
      .filter((m) => m.content.length > 0);

    if (cleanMessages.length === 0) {
      res.statusCode = 400;
      res.end(JSON.stringify({ error: 'Please provide a message.' }));
      return;
    }

    const baseMessages = [{ role: 'system', content: buildSystemPrompt() }, ...cleanMessages];

    // Round-robin starting model across top 3 fast models, falling back across all 4 (exact same pattern as resume project)
    const start = rrIndex % 3;
    rrIndex = (rrIndex + 1) % 3;
    const orderedModels = [
      MODELS[start],
      MODELS[(start + 1) % 3],
      MODELS[(start + 2) % 3],
      MODELS[3],
    ];

    let lastStatus = 500;
    let lastError = 'The assistant is briefly busy. Please try again in a few seconds.';

    for (const model of orderedModels) {
      const result = await runWithModel(apiKey, model, baseMessages);
      if (result.ok) {
        res.statusCode = 200;
        res.end(JSON.stringify({ reply: result.reply, model: result.model, booking: result.booking }));
        return;
      }

      lastStatus = result.status || 500;
      console.error(`[chat] model=${model} status=${lastStatus} err=${result.data?.error?.message || 'unknown'}`);
      if (lastStatus !== 429 && lastStatus !== 404 && lastStatus !== 503 && lastStatus !== 400) {
        lastError = result.data?.error?.message || lastError;
        break;
      }
    }

    res.statusCode = lastStatus;
    res.end(
      JSON.stringify({
        error:
          lastStatus === 429
            ? 'Too many questions in one minute on the free tier. Wait 5 seconds and try again.'
            : lastError,
      })
    );
  } catch (err) {
    console.error('[chat] unhandled error:', err);
    res.statusCode = 500;
    res.end(JSON.stringify({ error: 'Something went wrong while contacting the assistant.' }));
  }
};

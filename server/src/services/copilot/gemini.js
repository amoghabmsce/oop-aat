import { GoogleGenAI } from '@google/genai';
import { COPILOT_LIMITS } from './constants.js';
import {
  SCOPE_GATE_SYSTEM_PROMPT,
  buildMainSystemPrompt,
  SUGGESTION_REASONS_SYSTEM_PROMPT,
} from './prompts.js';
import { COPILOT_TOOL_DECLARATIONS, executeCopilotTool } from './tools.js';

let mockService = null;
let cachedClient = null;
let cachedKey = null;

/**
 * Allows tests to inject a mock Gemini service without making real network calls.
 */
export function setGeminiServiceForTesting(mock) {
  mockService = mock;
}

export function resetGeminiServiceForTesting() {
  mockService = null;
}

function getModelId() {
  return (process.env.GEMINI_MODEL || 'gemini-2.5-flash').trim();
}

function getClient() {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    const err = new Error('GEMINI_API_KEY is not configured on the server.');
    err.code = 'COPILOT_MISCONFIGURED';
    throw err;
  }
  if (!cachedClient || cachedKey !== apiKey) {
    cachedClient = new GoogleGenAI({ apiKey });
    cachedKey = apiKey;
  }
  return cachedClient;
}

async function withTimeoutAndRetry(fn) {
  let lastError;
  const maxAttempts = 1 + COPILOT_LIMITS.MODEL_MAX_RETRIES;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const result = await Promise.race([
        fn(),
        new Promise((_, reject) =>
          setTimeout(() => {
            const timeoutErr = new Error('Copilot model request timed out');
            timeoutErr.code = 'COPILOT_TIMEOUT';
            reject(timeoutErr);
          }, COPILOT_LIMITS.MODEL_TIMEOUT_MS)
        ),
      ]);
      return result;
    } catch (err) {
      lastError = err;
      // Do not retry misconfiguration errors
      if (err.code === 'COPILOT_MISCONFIGURED') throw err;
    }
  }
  throw lastError;
}

function safeParseJson(text) {
  if (!text || typeof text !== 'string') return null;
  const trimmed = text.trim();
  const stripped = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    return JSON.parse(stripped);
  } catch {
    return null;
  }
}

/**
 * Cheap first call to classify scope: 'in_scope' | 'out_of_scope' | 'probe'
 */
export async function classifyScope(userMessage) {
  if (mockService?.classifyScope) {
    return mockService.classifyScope(userMessage);
  }

  const client = getClient();
  const model = getModelId();

  return withTimeoutAndRetry(async () => {
    const response = await client.models.generateContent({
      model,
      contents: [{ role: 'user', parts: [{ text: userMessage }] }],
      config: {
        systemInstruction: SCOPE_GATE_SYSTEM_PROMPT,
        responseMimeType: 'application/json',
        temperature: 0,
      },
    });

    const parsed = safeParseJson(response?.text);
    const cls = parsed?.classification;
    if (cls === 'in_scope' || cls === 'out_of_scope' || cls === 'probe') {
      return cls;
    }
    return 'out_of_scope';
  });
}

/**
 * Main Copilot turn with server-defined function calling.
 * Executes tool calls in Node against MongoDB, collects all returned items
 * in `allowedItemsMap`, and returns the model's final JSON output.
 */
export async function runChatWithTools({ userMessage, userContext, currentUserId }) {
  if (mockService?.runChatWithTools) {
    return mockService.runChatWithTools({
      userMessage,
      userContext,
      currentUserId,
      executeCopilotTool,
    });
  }

  const client = getClient();
  const model = getModelId();
  const systemInstruction = buildMainSystemPrompt(userContext);
  const allowedItemsMap = new Map();

  return withTimeoutAndRetry(async () => {
    const contents = [{ role: 'user', parts: [{ text: userMessage }] }];
    const MAX_TOOL_ROUNDS = 3;

    for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
      const response = await client.models.generateContent({
        model,
        contents,
        config: {
          systemInstruction,
          tools: [{ functionDeclarations: COPILOT_TOOL_DECLARATIONS }],
          temperature: 0.2,
        },
      });

      const functionCalls = response?.functionCalls;
      if (Array.isArray(functionCalls) && functionCalls.length > 0) {
        const modelParts = functionCalls.map((fc) => ({
          functionCall: { name: fc.name, args: fc.args || {} },
        }));
        contents.push({ role: 'model', parts: modelParts });

        const responseParts = [];
        for (const fc of functionCalls) {
          const toolResults = await executeCopilotTool(fc.name, fc.args || {}, currentUserId);
          for (const card of toolResults) {
            allowedItemsMap.set(`${card.kind}:${card.id}`, card);
          }
          responseParts.push({
            functionResponse: {
              name: fc.name,
              response: { results: toolResults },
            },
          });
        }
        contents.push({ role: 'user', parts: responseParts });
        continue;
      }

      const parsed = safeParseJson(response?.text);
      return {
        rawOutput: parsed,
        allowedItemsMap,
      };
    }

    return {
      rawOutput: null,
      allowedItemsMap,
    };
  });
}

/**
 * Optional call to write short match reasons for suggestion cards.
 * Returns { [id]: reason } or null on failure.
 */
export async function writeSuggestionReasons({ userContext, candidates }) {
  if (mockService?.writeSuggestionReasons) {
    return mockService.writeSuggestionReasons({ userContext, candidates });
  }

  if (!process.env.GEMINI_API_KEY) {
    return null;
  }

  const client = getClient();
  const model = getModelId();

  return withTimeoutAndRetry(async () => {
    const payload = {
      user: userContext,
      items: candidates.map((c) => ({
        id: c.id,
        kind: c.kind,
        title: c.card?.title || c.card?.name || '',
        skills: c.card?.tags || c.card?.skills || c.card?.skillsITeach || [],
      })),
    };

    const response = await client.models.generateContent({
      model,
      contents: [{ role: 'user', parts: [{ text: JSON.stringify(payload) }] }],
      config: {
        systemInstruction: SUGGESTION_REASONS_SYSTEM_PROMPT,
        responseMimeType: 'application/json',
        temperature: 0.2,
      },
    });

    const parsed = safeParseJson(response?.text);
    return parsed?.reasons && typeof parsed.reasons === 'object' ? parsed.reasons : null;
  });
}

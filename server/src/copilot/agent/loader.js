import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function stripMarkdownHeadings(text) {
  return String(text || '')
    .replace(/^#+\s*/gm, '')
    .replace(/^-\s*/gm, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function readJson(relPath) {
  const fullPath = path.join(__dirname, relPath);
  return JSON.parse(fs.readFileSync(fullPath, 'utf8'));
}

function readMarkdown(relPath, maxLen) {
  const fullPath = path.join(__dirname, relPath);
  const raw = fs.readFileSync(fullPath, 'utf8');
  return stripMarkdownHeadings(raw).slice(0, maxLen);
}

/**
 * Loads the canonical Campus Copilot agent definition from git-tracked files
 * under `server/src/copilot/agent/`.
 */
export function loadRepoAgentDefinition() {
  const persona = readMarkdown('persona.md', 800);
  const taskAndScope = readMarkdown('scope.md', 1200);
  const answerStyleRules =
    'Use plain text only, stay concise (under 600 characters), never invent users or posts, and mark held features (Messages, Events, Clubs, Notifications, Search, Settings) as coming soon.';

  const chips = readJson('chips.json');
  const trends = readJson('trends.json');

  const knowledgeDir = path.join(__dirname, 'knowledge');
  const knowledgeFiles = fs
    .readdirSync(knowledgeDir)
    .filter((f) => f.endsWith('.json'))
    .sort();

  const knowledgeEntries = [];
  for (const file of knowledgeFiles) {
    const items = readJson(path.join('knowledge', file));
    if (Array.isArray(items)) {
      for (const item of items) {
        knowledgeEntries.push({
          entryId: item.entryId,
          id: item.entryId,
          title: item.title,
          triggers: item.triggers || [],
          answer: item.answer,
          category: item.category || 'general',
          enabled: item.enabled !== false,
          order: Number.isFinite(Number(item.order)) ? Number(item.order) : 0,
        });
      }
    }
  }

  knowledgeEntries.sort((a, b) => a.order - b.order);

  return {
    version: 1,
    status: 'published',
    persona,
    taskAndScope,
    answerStyleRules,
    starterChips: chips.starterChips || [],
    featured: chips.featured || [],
    trendingTopics: trends.trendingTopics || [],
    suggestionWeights: trends.suggestionWeights || {
      skillMatch: 4,
      teamMatch: 3,
      deptMatch: 1,
      recency: 3,
    },
    knowledgeEntries,
  };
}

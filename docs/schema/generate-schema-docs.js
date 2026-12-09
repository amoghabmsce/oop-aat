import fs from 'fs';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import puppeteer from 'puppeteer';
import { buildAllChenErDiagrams } from './chen-er-builder.js';
import { buildAllSchemaDiagrams } from './schema-diagram-builder.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '../..');

const EXCLUDED_USER_LEGACY_FIELDS = new Set(['skillsToShare', 'skillsToLearn', 'refreshToken']);

function loadTokensPalette(rootDir) {
  const css = fs.readFileSync(path.join(rootDir, 'client/src/styles/tokens.css'), 'utf8');
  const getToken = (name) => {
    const m = css.match(new RegExp(`${name}:\\s*([^;]+);`));
    return m ? m[1].trim() : '';
  };
  return {
    teal: getToken('--atlas-primary'),
    tealDark: getToken('--atlas-primary-hover'),
    softGreen: getToken('--atlas-soft-green'),
    skyTint: getToken('--atlas-sky-surface'),
    ink: getToken('--atlas-text'),
    muted: getToken('--atlas-text-muted-strong'),
    surface: getToken('--atlas-surface'),
    bg: getToken('--atlas-bg'),
    border: getToken('--atlas-border'),
    borderStrong: getToken('--atlas-border-strong'),
    warnBg: getToken('--atlas-warning-surface'),
    warnText: getToken('--atlas-warning-text'),
    danger: getToken('--atlas-danger'),
  };
}

const COLLECTION_META = [
  { file: 'User.js', module: 'Users & Auth', db: 'campus_connect', figEr: 'Fig. 2, 3', figSchema: 'Fig. 12, 13', purpose: 'Stores campus user accounts, authentication credentials, role, Campus Connect ID, and profile attributes.' },
  { file: 'Session.js', module: 'Users & Auth', db: 'campus_connect', figEr: 'Fig. 2', figSchema: 'Fig. 13', purpose: 'Stores active refresh/session records with automatic TTL expiry.' },
  { file: 'OAuthAttempt.js', module: 'Users & Auth', db: 'campus_connect', figEr: 'Fig. 2', figSchema: 'Fig. 13', purpose: 'Stores short-lived Google OAuth 2.0 PKCE state tokens with 10-minute TTL expiry.' },
  { file: 'SkillPost.js', module: 'Skill Share', db: 'campus_connect', figEr: 'Fig. 4', figSchema: 'Fig. 14', purpose: 'Stores peer teaching and learning Skill Share listings.' },
  { file: 'SkillRequest.js', module: 'Skill Share', db: 'campus_connect', figEr: 'Fig. 4', figSchema: 'Fig. 14', purpose: 'Tracks connection requests between learners/teachers and post authors.' },
  { file: 'SkillSession.js', module: 'Skill Share', db: 'campus_connect', figEr: 'Fig. 4', figSchema: 'Fig. 14', purpose: 'Stores scheduled peer learning sessions linked 1:1 to confirmed SkillRequests.' },
  { file: 'TeamPost.js', module: 'Find Teammates', db: 'campus_connect', figEr: 'Fig. 5, 6', figSchema: 'Fig. 15, 16', purpose: 'Stores hackathon, project, competition, and study-group team recruitment listings.' },
  { file: 'TeamMember.js', module: 'Find Teammates', db: 'campus_connect', figEr: 'Fig. 5', figSchema: 'Fig. 16', purpose: 'Junction collection tracking pending applications, admitted members, and declined users per team.' },
  { file: 'TeamHistory.js', module: 'Find Teammates', db: 'campus_connect', figEr: 'Fig. 5', figSchema: 'Fig. 16', purpose: 'Preserves compact Past Teammates records for formed teams even after posts expire or are deleted.' },
  { file: 'Post.js', module: 'Home Feed', db: 'campus_connect', figEr: 'Fig. 7', figSchema: 'Fig. 17', purpose: 'Stores quick campus requirement/collaboration posts displayed on the Home feed.' },
  { file: 'SuggestionDismissal.js', module: 'Home Feed', db: 'campus_connect', figEr: 'Fig. 7', figSchema: 'Fig. 17', purpose: 'Tracks dismissed Home peer suggestions with 90-day TTL expiry.' },
  { file: 'Notification.js', module: 'Notifications', db: 'campus_connect', figEr: 'Fig. 7', figSchema: 'Fig. 17', purpose: 'Stores prioritized in-app notifications (important vs. normal) with 60-day TTL expiry.' },
  { file: 'CopilotConversation.js', module: 'Campus Copilot (User)', db: 'campus_connect', figEr: 'Fig. 8', figSchema: 'Fig. 18', purpose: 'Stores user-owned Copilot chat threads with pin state and category metadata.' },
  { file: 'CopilotMessage.js', module: 'Campus Copilot (User)', db: 'campus_connect', figEr: 'Fig. 8', figSchema: 'Fig. 18', purpose: 'Stores compact Copilot conversation turns (up to 600 chars text and ID references, max 200 per thread).' },
  { file: 'CopilotProfileProposal.js', module: 'Campus Copilot (User)', db: 'campus_connect', figEr: 'Fig. 8', figSchema: 'Fig. 18', purpose: 'Stores pending confirm-before-write profile update patches proposed by Copilot.' },
  { file: 'CopilotStrike.js', module: 'Campus Copilot (User)', db: 'campus_connect', figEr: 'Fig. 9', figSchema: 'Fig. 19', purpose: 'Tracks deterministic prompt-injection strikes and exponential cooldown windows per user.' },
  { file: 'CopilotUsage.js', module: 'Campus Copilot (User)', db: 'campus_connect', figEr: 'Fig. 9', figSchema: 'Fig. 19', purpose: 'Meters per-user daily Copilot model calls and suggestion refreshes with TTL expiry.' },
  { file: 'CopilotSuggestionCache.js', module: 'Campus Copilot (User)', db: 'campus_connect', figEr: 'Fig. 9', figSchema: 'Fig. 19', purpose: 'Caches personalized Copilot suggestion ID lists for 6 hours per user.' },
  { file: 'CopilotSuggestionDismissal.js', module: 'Campus Copilot (User)', db: 'campus_connect', figEr: 'Fig. 9', figSchema: 'Fig. 19', purpose: 'Records dismissed Copilot suggestions per user with 90-day TTL expiry.' },
  { file: 'agent/AgentConfigVersion.js', module: 'Copilot Agent DB', db: 'campus_connect_agent', figEr: 'Fig. 10', figSchema: 'Fig. 20', purpose: 'Stores versioned Copilot persona, scope, and style rules (draft, published, archived).' },
  { file: 'agent/AgentKnowledgeEntry.js', module: 'Copilot Agent DB', db: 'campus_connect_agent', figEr: 'Fig. 10', figSchema: 'Fig. 20', purpose: 'Stores versioned FAQ/how-to knowledge entries used by the zero-cost fast path.' },
  { file: 'agent/AgentChipsAndTrends.js', module: 'Copilot Agent DB', db: 'campus_connect_agent', figEr: 'Fig. 10', figSchema: 'Fig. 20', purpose: 'Stores starter chips, trending topics, featured items, and suggestion ranking weights per config version.' },
  { file: 'agent/AgentAuditLog.js', module: 'Copilot Agent DB', db: 'campus_connect_agent', figEr: 'Fig. 10', figSchema: 'Fig. 20', purpose: 'Records immutable admin audit entries for Copilot config saves, publishes, and rollbacks.' },
];

const MODULE_BUSINESS_RULES = {
  'Users & Auth': 'Roles (`student`, `faculty`, `admin`) are assigned strictly server-side (`admin` via `ADMIN_EMAILS`). Passwords are hashed with bcryptjs; `password` and `avatarKey` are `select: false` and omitted from public API projections. Campus Connect IDs (`username`) are 3–20 chars lowercase, unique case-insensitively, and changeable once every 30 days.',
  'Skill Share': 'Authors cannot request connections on their own posts (`403 FORBIDDEN`). Users are capped at 5 `pending` outgoing requests (`429 LIMIT`). Scheduling a session runs a non-blocking overlap check returning `conflict: true` if overlapping another upcoming session. Deleting a post removes suggestion dismissals while keeping `SkillRequest.postTitle` snapshots.',
  'Find Teammates': 'Hosts cannot apply to their own posts (`403 FORBIDDEN`). Non-host active team memberships are capped at 3 per user (`LIMIT` / `APPLICANT_LIMIT`). Applicant admission runs inside a MongoDB transaction (`session`) verifying `member_count < team_size` before updating `TeamMember`. Declined applicants are permanently blocked from re-applying. `TeamHistory` is written before any `TeamPost`/`TeamMember` deletion.',
  'Home Feed': 'Feed queries validate `type` and cap `limit` at 20 using stable descending cursor pagination. Dismissed peer suggestions are excluded for 90 days via TTL.',
  'Notifications': 'Deduplication is enforced per `(user_id, dedupe_key)` partial unique index. All notifications auto-expire after 60 days (`5184000s` TTL).',
  'Campus Copilot (User)': 'Conversations are owner-isolated (`404 NOT_FOUND` for non-owners). Messages cap at 200 per thread and 600 chars text. Three prompt-injection strikes within 15 minutes trigger a 10-minute lockout doubling up to 1 hour. Profile proposals expire in 15 minutes and require explicit owner confirmation before writing to `User`.',
  'Copilot Agent DB': 'Stored in `campus_connect_agent` (`getAgentDb()`), completely isolated from user cascades and `db:cleanup`. Only one config version may hold `status: "published"` at a time (enforced via partial unique index).',
};

const RELATIONSHIPS = [
  { parent: 'users', child: 'sessions', field: 'userId', card: '1:N', opt: 'Mandatory', onDelete: 'Cascade on user delete + 0s TTL', crossDb: false, notes: 'Explicit ref -> User' },
  { parent: 'users', child: 'skillposts', field: 'authorId', card: '1:N', opt: 'Mandatory', onDelete: 'Cascade on user delete', crossDb: false, notes: 'Explicit ref -> User' },
  { parent: 'users', child: 'skillrequests', field: 'fromId / toId', card: '1:N', opt: 'Mandatory', onDelete: 'Cascade on user delete', crossDb: false, notes: 'Explicit refs -> User (requester & author)' },
  { parent: 'skillposts', child: 'skillrequests', field: 'postId', card: '1:N', opt: 'Optional (nullable)', onDelete: 'Set null; postTitle snapshot kept', crossDb: false, notes: 'Explicit ref -> SkillPost' },
  { parent: 'skillrequests', child: 'skillsessions', field: 'requestId', card: '1:0..1', opt: 'Mandatory', onDelete: 'Cascade on request delete', crossDb: false, notes: 'Explicit unique ref -> SkillRequest' },
  { parent: 'users', child: 'skillsessions', field: 'createdBy', card: '1:N', opt: 'Mandatory', onDelete: 'Cascade via request/user delete', crossDb: false, notes: 'Explicit ref -> User (creator)' },
  { parent: 'users', child: 'teamposts', field: 'host_id', card: '1:N', opt: 'Mandatory', onDelete: 'Ensure TeamHistory then cascade', crossDb: false, notes: 'Explicit ref -> User' },
  { parent: 'teamposts', child: 'teammembers', field: 'post_id', card: '1:N', opt: 'Mandatory', onDelete: 'Ensure TeamHistory then cascade', crossDb: false, notes: 'Explicit ref -> TeamPost' },
  { parent: 'users', child: 'teammembers', field: 'user_id', card: '1:N', opt: 'Mandatory', onDelete: 'Cascade on user delete', crossDb: false, notes: 'Explicit ref -> User; unique (post_id, user_id)' },
  { parent: 'users', child: 'team_history', field: 'ownerId / teammateIds[]', card: '1:N / M:N', opt: 'Mandatory (ownerId)', onDelete: 'Owner entries deleted on user delete; peer IDs resolve as "Former member"', crossDb: false, notes: 'Explicit refs -> User' },
  { parent: 'teamposts', child: 'team_history', field: 'postId', card: '1:N', opt: 'Optional', onDelete: 'Retained as snapshot (title, eventName, eventDate)', crossDb: false, notes: 'Explicit ref -> TeamPost' },
  { parent: 'users', child: 'posts', field: 'authorId', card: '1:N', opt: 'Mandatory', onDelete: 'Cascade on user delete', crossDb: false, notes: 'Explicit ref -> User' },
  { parent: 'users', child: 'suggestiondismissals', field: 'user_id / dismissed_user_id', card: '1:N', opt: 'Mandatory', onDelete: 'Cascade on user delete + 90d TTL', crossDb: false, notes: 'Explicit refs -> User' },
  { parent: 'users', child: 'notifications', field: 'user_id / actor_id', card: '1:N', opt: 'Mandatory (user_id) / Optional (actor_id)', onDelete: 'Cascade on user delete + 60d TTL', crossDb: false, notes: 'Recipient & actor refs' },
  { parent: 'teamposts / skillposts / skillrequests / skillsessions / users', child: 'notifications', field: 'ref_type + ref_id', card: '1:N (Poly)', opt: 'Mandatory', onDelete: '60d TTL', crossDb: false, notes: 'Polymorphic target (team_post, skill_post, skill_request, skill_session, profile)' },
  { parent: 'users', child: 'copilot_conversations', field: 'ownerId', card: '1:N', opt: 'Mandatory', onDelete: 'Cascade on user delete', crossDb: false, notes: 'Explicit ref -> User' },
  { parent: 'copilot_conversations', child: 'copilot_messages', field: 'conversationId', card: '1:N', opt: 'Mandatory', onDelete: 'Cascade on conversation delete', crossDb: false, notes: 'Explicit ref -> CopilotConversation (cap 200)' },
  { parent: 'users', child: 'copilot_messages', field: 'ownerId', card: '1:N', opt: 'Mandatory', onDelete: 'Cascade on user delete', crossDb: false, notes: 'Explicit ref -> User' },
  { parent: 'users', child: 'copilot_proposals', field: 'ownerId', card: '1:N', opt: 'Mandatory', onDelete: 'Cascade on user delete + 7d post-expiry TTL', crossDb: false, notes: 'Explicit ref -> User' },
  { parent: 'copilot_conversations', child: 'copilot_proposals', field: 'conversationId', card: '1:N', opt: 'Optional', onDelete: 'Retained until TTL', crossDb: false, notes: 'Explicit ref -> CopilotConversation' },
  { parent: 'users', child: 'copilot_strikes', field: 'ownerId', card: '1:0..1', opt: 'Mandatory', onDelete: 'Cascade on user delete + 0s TTL', crossDb: false, notes: 'Explicit unique ref -> User' },
  { parent: 'users', child: 'copilot_usages', field: 'ownerId', card: '1:N', opt: 'Mandatory', onDelete: 'Cascade on user delete + 0s TTL', crossDb: false, notes: 'Explicit ref -> User; unique (ownerId, day)' },
  { parent: 'users', child: 'copilot_suggestion_caches', field: 'ownerId', card: '1:0..1', opt: 'Mandatory', onDelete: 'Cascade on user delete + 0s TTL', crossDb: false, notes: 'Explicit unique ref -> User' },
  { parent: 'users', child: 'copilot_suggestion_dismissals', field: 'ownerId', card: '1:N', opt: 'Mandatory', onDelete: 'Cascade on user delete + 90d TTL', crossDb: false, notes: 'Explicit ref -> User' },
  { parent: 'skillposts / teamposts / users', child: 'copilot_suggestion_dismissals', field: 'itemKind + itemId', card: '1:N (Poly)', opt: 'Mandatory', onDelete: 'Cascade on target/user delete + 90d TTL', crossDb: false, notes: 'Polymorphic itemKind (skill_post, team_post, person)' },
  { parent: 'users', child: 'agent_config_versions', field: 'updatedBy', card: '1:N', opt: 'Optional', onDelete: 'Logical ref only; never cascaded', crossDb: true, notes: 'Cross-DB logical reference (campus_connect_agent -> campus_connect)' },
  { parent: 'users', child: 'agent_audit_log', field: 'adminId', card: '1:N', opt: 'Mandatory', onDelete: 'Logical ref only; immutable audit log', crossDb: true, notes: 'Cross-DB logical reference (campus_connect_agent -> campus_connect)' },
  { parent: 'agent_config_versions', child: 'agent_knowledge_entries', field: 'version', card: '1:N', opt: 'Mandatory', onDelete: 'Versioned together', crossDb: false, notes: 'Implicit version key' },
  { parent: 'agent_config_versions', child: 'agent_chips_and_trends', field: 'version', card: '1:1', opt: 'Mandatory', onDelete: 'Versioned together', crossDb: false, notes: 'Implicit version key (unique)' },
  { parent: 'agent_chips_and_trends', child: 'agent_audit_log', field: 'version', card: '1:N', opt: 'Mandatory', onDelete: 'Immutable audit history', crossDb: false, notes: 'Implicit version key' },
];

function mapType(schemaPath) {
  const inst = schemaPath.instance;
  if (inst === 'ObjectId' || inst === 'ObjectID') return { full: 'ObjectId', short: 'ObjectId' };
  if (inst === 'Array') {
    const sub = schemaPath.caster?.instance;
    if (sub === 'ObjectId' || sub === 'ObjectID') return { full: 'Array of ObjectId', short: '[ObjectId]' };
    if (sub === 'String') return { full: 'Array of String', short: '[String]' };
    return { full: 'Array of Embedded object', short: '[Object]' };
  }
  if (inst === 'Mixed') return { full: 'Embedded object', short: 'Object' };
  if (schemaPath.options?.enum) return { full: 'Enum', short: 'Enum' };
  if (['String', 'Number', 'Boolean', 'Date'].includes(inst)) return { full: inst, short: inst };
  return { full: inst || 'Embedded object', short: inst || 'Object' };
}

function formatDefault(val) {
  if (val === undefined) return '—';
  if (typeof val === 'function') return val.name === 'now' ? 'Date.now' : 'Dynamic';
  if (Array.isArray(val)) return '[]';
  if (typeof val === 'object' && val !== null) return '{}';
  if (val === '') return '""';
  return String(val);
}

function formatConstraints(p, colName) {
  const o = p.options || {};
  const parts = [];
  if (o.unique) parts.push('Unique');
  if (o.enum) {
    const vals = Array.isArray(o.enum) ? o.enum : o.enum.values;
    if (Array.isArray(vals)) parts.push(`Enum: ${vals.filter((v) => v !== '').join(', ')}`);
  }
  if (o.minlength) parts.push(`minLen: ${Array.isArray(o.minlength) ? o.minlength[0] : o.minlength}`);
  if (o.maxlength) parts.push(`maxLen: ${Array.isArray(o.maxlength) ? o.maxlength[0] : o.maxlength}`);
  if (o.min !== undefined) parts.push(`min: ${Array.isArray(o.min) ? o.min[0] : o.min}`);
  if (o.max !== undefined) parts.push(`max: ${Array.isArray(o.max) ? o.max[0] : o.max}`);
  if (o.lowercase) parts.push('lowercase');
  if (o.trim) parts.push('trim');
  if (colName === 'users' && o.select === false) parts.push('Hidden (select: false)');
  return parts.length ? parts.join('; ') : '—';
}

async function introspectAllModels() {
  const modelsDir = path.join(ROOT_DIR, 'server/src/models');
  const agentMod = await import(pathToFileURL(path.join(modelsDir, 'agent/index.js')).href);
  const loadedByFile = {
    'agent/AgentConfigVersion.js': agentMod.AgentConfigVersion,
    'agent/AgentKnowledgeEntry.js': agentMod.AgentKnowledgeEntry,
    'agent/AgentChipsAndTrends.js': agentMod.AgentChipsAndTrends,
    'agent/AgentAuditLog.js': agentMod.AgentAuditLog,
  };

  const models = [];
  const modelsByCol = {};

  for (const meta of COLLECTION_META) {
    let m = loadedByFile[meta.file];
    if (!m) {
      const mod = await import(pathToFileURL(path.join(modelsDir, meta.file)).href);
      m = mod.default;
    }
    const s = m.schema;
    const colName = m.collection?.name || meta.file.replace('.js', '').toLowerCase();

    const rawIndexes = s.indexes();
    const indexedFields = new Set();
    const uniqueFields = new Set();
    const ttlFields = new Set();

    const indexes = rawIndexes
      .map(([spec, opts]) => {
        const keys = Object.keys(spec);
        keys.forEach((k) => indexedFields.add(k));
        if (opts?.unique && keys.length === 1) uniqueFields.add(keys[0]);
        if (opts?.expireAfterSeconds !== undefined) keys.forEach((k) => ttlFields.add(k));
        return {
          spec,
          fields: keys.map((k) => `${k}: ${spec[k]}`).join(', '),
          type: Object.values(spec).includes('text')
            ? 'Text'
            : opts?.expireAfterSeconds !== undefined
              ? 'TTL'
              : opts?.partialFilterExpression
                ? 'Partial'
                : opts?.sparse
                  ? 'Sparse'
                  : keys.length > 1
                    ? 'Compound'
                    : 'Single',
          unique: Boolean(opts?.unique),
          ttl: opts?.expireAfterSeconds !== undefined ? `${opts.expireAfterSeconds}s` : '—',
        };
      })
      .sort((a, b) => a.fields.localeCompare(b.fields));

    const rawPaths = Object.entries(s.paths).filter(
      ([k]) => k !== '__v' && !(colName === 'users' && EXCLUDED_USER_LEGACY_FIELDS.has(k))
    );

    const priorityOrder = (name) => {
      if (name === '_id') return '0';
      if (['createdAt', 'created_at', 'updatedAt', 'updated_at'].includes(name)) return `2_${name}`;
      return `1_${name}`;
    };
    rawPaths.sort(([a], [b]) => priorityOrder(a).localeCompare(priorityOrder(b)));

    const fields = rawPaths.map(([name, p]) => {
      const o = p.options || {};
      const { full, short } = mapType(p);
      const refTarget = o.ref || p.caster?.options?.ref || '';
      const implicitRef =
        !refTarget &&
        ((colName.startsWith('agent_') && (name === 'updatedBy' || name === 'adminId')) ||
          (colName === 'notifications' && name === 'ref_id') ||
          (colName === 'copilot_suggestion_dismissals' && name === 'itemId'));
      const required = Boolean(o.required) || name === '_id';
      const hidden = o.select === false;
      const neverPublic =
        (colName === 'users' && ['email', 'password', 'googleId', 'avatarKey', 'status', 'role'].includes(name)) ||
        hidden;

      return {
        name,
        type: full,
        shortType: short,
        required: name === '_id' ? 'Yes (PK)' : required ? (typeof o.required === 'function' ? 'Conditional' : 'Yes') : 'No',
        defaultVal: formatDefault(o.default),
        constraints: formatConstraints(p, colName),
        ref: refTarget || (implicitRef ? 'Logical ref' : '—'),
        implicitRef,
        unique: Boolean(o.unique) || uniqueFields.has(name),
        indexed: indexedFields.has(name),
        ttl: ttlFields.has(name),
        hidden,
        notes: [
          hidden ? 'Hidden (`select: false`)' : '',
          neverPublic && !hidden ? 'Never exposed in public APIs' : '',
          colName === 'skillsessions' && name === '_id' ? 'Virtual `completed` derived from `endAt`' : '',
        ]
          .filter(Boolean)
          .join('; ') || '—',
      };
    });

    const record = {
      ...meta,
      modelName: m.modelName,
      collection: colName,
      autoPluralized: !s.options.collection,
      timestamps: Boolean(s.options.timestamps),
      fields,
      indexes,
    };
    models.push(record);
    modelsByCol[colName] = record;
  }

  return { models, modelsByCol };
}

function writeMarkdownDocs(models) {
  const ddLines = [
    '# Campus Connect — Database Data Dictionary',
    '',
    'Generated deterministically from the Mongoose 8 schema definitions in `server/src/models/`.',
    '',
  ];
  const seenModules = new Set();
  for (const m of models) {
    if (!seenModules.has(m.module)) {
      seenModules.add(m.module);
      ddLines.push(`## Module: ${m.module}`, '');
      if (MODULE_BUSINESS_RULES[m.module]) ddLines.push(`**Module Business Rules:** ${MODULE_BUSINESS_RULES[m.module]}`, '');
    }
    ddLines.push(
      `### Collection: \`${m.collection}\` (Model: \`${m.modelName}\`)`,
      '',
      `- **Database:** \`${m.db}\``,
      `- **Collection Naming:** ${m.autoPluralized ? 'Mongoose auto-pluralized' : 'Explicit schema option'}`,
      `- **Figures:** ${m.figEr} (Chen ER) · ${m.figSchema} (Schema)`,
      `- **Purpose:** ${m.purpose}`,
      '',
      '| Field | Type | Required | Default | Constraints | Reference | Notes |',
      '| --- | --- | --- | --- | --- | --- | --- |'
    );
    for (const f of m.fields) {
      ddLines.push(`| \`${f.name}\` | ${f.type} | ${f.required} | ${f.defaultVal} | ${f.constraints} | ${f.ref} | ${f.notes} |`);
    }
    ddLines.push('', '**Indexes:**', '');
    if (m.indexes.length === 0) ddLines.push('- Default `_id` primary index only.', '');
    else {
      ddLines.push('| Fields | Type | Unique | TTL |', '| --- | --- | --- | --- |');
      for (const idx of m.indexes) ddLines.push(`| \`${idx.fields}\` | ${idx.type} | ${idx.unique ? 'Yes' : 'No'} | ${idx.ttl} |`);
      ddLines.push('');
    }
  }
  fs.writeFileSync(path.join(__dirname, 'data-dictionary.md'), ddLines.join('\n') + '\n', 'utf8');

  const relLines = [
    '# Campus Connect — Entity Relationships & Database Split',
    '',
    '## 1. Collection Relationships',
    '',
    '| Parent Entity | Child Entity | Linking Field | Cardinality | Optionality | Behavior on Delete | Cross-DB | Notes |',
    '| --- | --- | --- | --- | --- | --- | --- | --- |',
  ];
  for (const r of RELATIONSHIPS) {
    relLines.push(`| \`${r.parent}\` | \`${r.child}\` | \`${r.field}\` | ${r.card} | ${r.opt} | ${r.onDelete} | ${r.crossDb ? 'Yes (Logical)' : 'No'} | ${r.notes} |`);
  }
  relLines.push(
    '',
    '## 2. Logical Cross-Database References',
    '',
    '- `agent_config_versions.updatedBy` -> `users._id`',
    '- `agent_audit_log.adminId` -> `users._id`',
    '',
    '## 3. Two-Database Split (`campus_connect` vs. `campus_connect_agent`)',
    '',
    '| Aspect | Main Database (`campus_connect`) | Agent Database (`campus_connect_agent`) |',
    '| --- | --- | --- |',
    '| Owner | End users & application runtime | Admin Copilot governance & `seed:copilot-config` |',
    '| Collections | 19 active collections (`users`, `skill*`, `team*`, `copilot_*`, etc.) | 4 versioned collections (`agent_config_versions`, `agent_knowledge_entries`, `agent_chips_and_trends`, `agent_audit_log`) |',
    '| Who Writes | Authenticated users via Express API & TTL/cleanup jobs | Admins via `/api/copilot/admin/config/*` & seed script |',
    '| Retention | TTL indexes (0s–90d) + `db:cleanup` + user cascades | Indefinite versioned audit history; never touched by user deletes |',
    ''
  );
  fs.writeFileSync(path.join(__dirname, 'relationships.md'), relLines.join('\n') + '\n', 'utf8');

  const sumLines = [
    '# Campus Connect — Schema Summary',
    '',
    '| Collection | Database | Module | Fields | Indexes | Chen ER Figure | Schema Figure | Primary Relationships |',
    '| --- | --- | --- | --- | --- | --- | --- | --- |',
  ];
  for (const m of models) {
    const rels =
      RELATIONSHIPS.filter((r) => r.child === m.collection)
        .map((r) => `→ \`${r.parent}\` (\`${r.field}\`)`)
        .join(', ') || (m.collection === 'users' ? 'Root user entity' : 'Standalone pre-login TTL');
    sumLines.push(`| \`${m.collection}\` | \`${m.db}\` | ${m.module} | ${m.fields.length} | ${m.indexes.length} | ${m.figEr} | ${m.figSchema} | ${rels} |`);
  }
  fs.writeFileSync(path.join(__dirname, 'schema-summary.md'), sumLines.join('\n') + '\n', 'utf8');

  const readmeLines = [
    '# Campus Connect Database Schema Documentation',
    '',
    'Generated deterministically from the Mongoose 8 schema definitions in `server/src/models/` without connecting to MongoDB.',
    '',
    '## Regenerating Outputs',
    '```bash',
    'npm run docs:schema',
    '```',
    '',
    '## Generated Files',
    '- `data-dictionary.md` — Field-level dictionary, constraints, indexes, TTLs, and business rules for all 23 active collections.',
    '- `relationships.md` — Explicit, implicit, polymorphic, and cross-database logical relationships.',
    '- `schema-summary.md` — Summary table with collection counts and figure cross-references.',
    '- `er-chen/*.svg|png` — Standard Chen-notation ER diagrams (Figures 1–10).',
    '- `schema-diagrams/*.svg|png` — Relational-style Schema diagrams (Figures 11–20).',
    '- `Campus_Connect_ER_Chen_Diagrams.pdf` — Combined A4 landscape Chen ER PDF with bookmarks.',
    '- `Campus_Connect_Schema_Diagrams.pdf` — Combined A4 landscape Schema PDF with bookmarks.',
    '',
  ];
  fs.writeFileSync(path.join(__dirname, 'README.md'), readmeLines.join('\n') + '\n', 'utf8');
}

async function renderFigureGroup(figures, outDirName, pdfFileName, pdfTitle, browser) {
  const dir = path.join(__dirname, outDirName);
  fs.mkdirSync(dir, { recursive: true });

  for (const f of figures) {
    if (!f.check.ok) {
      throw new Error(`Layout check failed for ${f.id}: ${f.check.errors.join(' | ')}`);
    }
    fs.writeFileSync(path.join(dir, `${f.id}.svg`), f.svg, 'utf8');
  }

  const page = await browser.newPage();
  await page.setViewport({ width: 1123, height: 794, deviceScaleFactor: 2.5 });

  for (const f of figures) {
    await page.setContent(`<!DOCTYPE html><html><body style="margin:0;padding:0;background:#fff;">${f.svg}</body></html>`, { waitUntil: 'load' });
    await page.screenshot({ path: path.join(dir, `${f.id}.png`), fullPage: false });
  }

  const pdfHtml = `<!DOCTYPE html><html><head><meta charset="UTF-8"/><title>${pdfTitle}</title>
    <style>
      @page { size: A4 landscape; margin: 10mm; }
      body { margin: 0; padding: 0; background: #ffffff; }
      .page-break { page-break-before: always; break-before: page; }
      h1 { position: absolute; left: -9999px; font-size: 1pt; }
    </style></head><body>${figures
      .map(
        (f, i) => `
      <section class="${i > 0 ? 'page-break' : ''}">
        <h1>${f.title}</h1>
        <div style="width:100%;max-height:186mm;">${f.svg}</div>
      </section>`
      )
      .join('')}</body></html>`;

  await page.setContent(pdfHtml, { waitUntil: 'load' });
  await page.pdf({
    path: path.join(__dirname, pdfFileName),
    format: 'A4',
    landscape: true,
    printBackground: true,
    outline: true,
    displayHeaderFooter: false,
    margin: { top: '10mm', right: '10mm', bottom: '10mm', left: '10mm' },
  });
  await page.close();
}

async function main() {
  const palette = loadTokensPalette(ROOT_DIR);
  const { models, modelsByCol } = await introspectAllModels();
  if (models.length !== 23) throw new Error(`Expected 23 collections, found ${models.length}`);

  writeMarkdownDocs(models);

  const chenFigures = buildAllChenErDiagrams(palette);
  const schemaFigures = buildAllSchemaDiagrams(modelsByCol, palette);

  const browser = await puppeteer.launch({ headless: true });
  try {
    await renderFigureGroup(chenFigures, 'er-chen', 'Campus_Connect_ER_Chen_Diagrams.pdf', 'Campus Connect — Chen ER Diagrams', browser);
    await renderFigureGroup(schemaFigures, 'schema-diagrams', 'Campus_Connect_Schema_Diagrams.pdf', 'Campus Connect — Schema Diagrams', browser);
  } finally {
    await browser.close();
  }

  for (const f of [...chenFigures, ...schemaFigures]) {
    console.log(`[Layout] ${f.id}: ok=${f.check.ok}, crossings=${f.check.crossings}`);
  }
  console.log(`[Schema] Generated ${models.length} collections, ${RELATIONSHIPS.length} relationships, ${chenFigures.length} Chen ER figures, ${schemaFigures.length} Schema figures.`);
}

main().catch((err) => {
  console.error('[Schema] Generation failed:', err);
  process.exit(1);
});

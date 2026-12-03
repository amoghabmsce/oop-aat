import dns from 'dns';
import mongoose from 'mongoose';

const DEFAULT_AGENT_DB_NAME = 'campus_connect_agent';

let agentConnection = null;

function resolveAgentDbName() {
  const customUri = process.env.AGENT_MONGO_URI?.trim();
  if (customUri) {
    try {
      const parsed = new URL(customUri);
      const dbPath = parsed.pathname.replace(/^\/+/, '');
      if (dbPath) return dbPath;
    } catch {
      // Fallback to default name if URI cannot be parsed as standard URL
    }
  }
  return DEFAULT_AGENT_DB_NAME;
}

/**
 * Returns the dedicated Mongoose Connection for the agent definition database
 * (`campus_connect_agent` by default, or `AGENT_MONGO_URI` when configured).
 * Shares the primary connection pool via `useDb(..., { useCache: true })` when
 * using the same MongoDB server.
 */
export function getAgentDb() {
  if (agentConnection) {
    return agentConnection;
  }

  const customUri = process.env.AGENT_MONGO_URI?.trim();
  if (customUri) {
    if (customUri.startsWith('mongodb+srv://')) {
      try {
        dns.setServers(['8.8.8.8', '1.1.1.1']);
      } catch {
        // Ignore if environment does not allow overriding DNS servers
      }
    }
    agentConnection = mongoose.createConnection(customUri, {
      serverSelectionTimeoutMS: 5000,
    });
    return agentConnection;
  }

  agentConnection = mongoose.connection.useDb(resolveAgentDbName(), {
    useCache: true,
  });
  return agentConnection;
}

export function isAgentDbReady() {
  const db = getAgentDb();
  return db.readyState === 1;
}

export async function closeAgentDb() {
  if (agentConnection && process.env.AGENT_MONGO_URI?.trim()) {
    await agentConnection.close();
  }
  agentConnection = null;
}

// KNUMATIC Studio connection config — edit these to match your local setup.

export const STUDIO_CONFIG = {
  // KNUMATIC Daemon (local task engine)
  daemonUrl: import.meta.env.VITE_DAEMON_URL || "http://localhost:9032",

  // KUHUL MCP gateway
  mcpUrl: import.meta.env.VITE_MCP_URL || "https://mcp.kuhul.dev/mcp",

  // Local studio port (vite.config.js default: 7620)
  studioPort: 7620,

  // Your KNUMATIC API token (set in .env.local as VITE_KNUMATIC_TOKEN)
  apiToken: import.meta.env.VITE_KNUMATIC_TOKEN || "",
};

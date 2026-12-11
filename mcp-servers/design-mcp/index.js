#!/usr/bin/env node

/**
 * Awesome Design MCP Server
 * Conforms to Model Context Protocol (MCP) JSON-RPC 2.0 specification.
 * Provides design tokens, map theme specifications, and component styling rules
 * for Aapka Aahar GovTech & Humanitarian Logistics Platform.
 */

const readline = require("readline");

const DESIGN_TOKENS = {
  philosophy: "Human-Crafted GovTech & Humanitarian Logistics Design Standard (Stripe / Linear / Apple HIG)",
  antiAiSlop: {
    noRadioactiveGlow: true,
    noFakeScanlines: true,
    noMonospaceForProse: true,
    noArbitraryObsidianBackgrounds: true,
  },
  typography: {
    fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    monoFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace (restricted strictly to IDs & numerical countdowns)',
    scale: {
      pageTitle: "text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white",
      sectionHeader: "text-sm sm:text-base font-semibold text-slate-800 dark:text-slate-100",
      body: "text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed",
      meta: "text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 font-medium",
      badge: "text-[10px] sm:text-[11px] font-semibold px-2 py-0.5 rounded-lg",
    },
  },
  colors: {
    canvasLight: "#F8FAFC",
    surfaceLight: "#FFFFFF",
    borderLight: "#E2E8F0",
    canvasDark: "#0B0F19",
    surfaceDark: "#111827",
    borderDark: "#1F2937",
    primary: {
      brand: "#2563EB",
      brandHover: "#1D4ED8",
      brandSubtleLight: "#EFF6FF",
      brandSubtleDark: "rgba(37, 99, 235, 0.15)",
    },
    status: {
      verifiedEmerald: "#10B981",
      urgentSurplusRose: "#EF4444",
      warningAmber: "#F59E0B",
      courierInfoBlue: "#0284C7",
    },
  },
  elevation: {
    card: "shadow-xs border border-slate-200/80 dark:border-slate-800 rounded-2xl",
    modal: "shadow-2xl border border-slate-200 dark:border-slate-800 rounded-3xl",
    button: "shadow-xs active:scale-[0.98] transition-all rounded-xl",
  },
};

const MAP_THEMES = {
  roadmap: {
    id: "roadmap",
    name: "Roadmap (Vector Streets)",
    provider: "Google Maps Embed",
    layerCode: "m",
    bestFor: "Urban courier navigation, landmark visibility, street names",
  },
  satellite: {
    id: "satellite",
    name: "Satellite Topography",
    provider: "Google Maps Embed",
    layerCode: "k",
    bestFor: "Aerial banquet lawn verification, high-altitude mountain terrain, roof inspection",
  },
  terrain: {
    id: "terrain",
    name: "Physical Terrain & Elevation",
    provider: "Google Maps Embed",
    layerCode: "p",
    bestFor: "Kumaon Himalayan elevation analysis, slope logistics, bridge bottlenecks",
  },
  navigation: {
    id: "navigation",
    name: "Turn-by-Turn Courier Navigation",
    provider: "Google Maps Embed Directions API",
    bestFor: "Real-time volunteer courier delivery route from Banquet Hall to NGO Shelters",
  },
};

const COMPONENT_SPECS = {
  segmentedControl: {
    container: "inline-flex p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl border border-slate-200/60 dark:border-slate-700/60",
    activeTab: "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs font-semibold px-3 py-1.5 text-xs rounded-lg transition-all",
    inactiveTab: "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white px-3 py-1.5 text-xs font-medium rounded-lg transition-all",
  },
  filterChip: {
    active: "bg-blue-600 text-white font-semibold px-2.5 py-1 rounded-lg text-xs transition-colors",
    inactive: "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 px-2.5 py-1 rounded-lg text-xs font-medium transition-colors",
  },
  kpiMetricCard: {
    container: "bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 rounded-2xl shadow-xs flex flex-col justify-between",
    label: "text-[11px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider",
    value: "text-2xl font-bold text-slate-900 dark:text-white tracking-tight",
  },
};

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
  terminal: false,
});

function sendResponse(id, result, error = null) {
  const msg = {
    jsonrpc: "2.0",
    id: id !== undefined ? id : null,
  };
  if (error) {
    msg.error = error;
  } else {
    msg.result = result;
  }
  process.stdout.write(JSON.stringify(msg) + "\n");
}

rl.on("line", (line) => {
  if (!line.trim()) return;
  try {
    const req = JSON.parse(line);
    const { id, method, params } = req;

    if (method === "initialize") {
      sendResponse(id, {
        protocolVersion: "2024-11-05",
        capabilities: {
          tools: {},
        },
        serverInfo: {
          name: "awesome-design-mcp",
          version: "1.0.0",
        },
      });
      return;
    }

    if (method === "notifications/initialized") {
      return;
    }

    if (method === "tools/list") {
      sendResponse(id, {
        tools: [
          {
            name: "get_design_tokens",
            description: "Retrieve complete Aapka Aahar visual design tokens (colors, typography, effects, glassmorphism)",
            inputSchema: {
              type: "object",
              properties: {
                category: {
                  type: "string",
                  enum: ["all", "colors", "typography", "effects"],
                  description: "Category of tokens to return",
                },
              },
            },
          },
          {
            name: "get_map_theme",
            description: "Retrieve map theme styling specifications (Roadmap, Satellite, Terrain, Turn-by-Turn Navigation)",
            inputSchema: {
              type: "object",
              properties: {
                themeId: {
                  type: "string",
                  enum: ["all", "roadmap", "satellite", "terrain", "navigation"],
                  description: "Specific map theme identifier or all",
                },
              },
            },
          },
          {
            name: "get_component_specs",
            description: "Retrieve UI component animation and visual specs (segmentedControl, filterChip, kpiMetricCard)",
            inputSchema: {
              type: "object",
              properties: {
                component: {
                  type: "string",
                  enum: ["all", "segmentedControl", "filterChip", "kpiMetricCard"],
                  description: "Component name",
                },
              },
            },
          },
        ],
      });
      return;
    }

    if (method === "tools/call") {
      const toolName = params?.name;
      const args = params?.arguments || {};

      if (toolName === "get_design_tokens") {
        const cat = args.category || "all";
        const result = cat === "all" ? DESIGN_TOKENS : DESIGN_TOKENS[cat] || DESIGN_TOKENS;
        sendResponse(id, {
          content: [
            {
              type: "text",
              text: JSON.stringify(result, null, 2),
            },
          ],
        });
        return;
      }

      if (toolName === "get_map_theme") {
        const tid = args.themeId || "all";
        const result = tid === "all" ? MAP_THEMES : MAP_THEMES[tid] || MAP_THEMES;
        sendResponse(id, {
          content: [
            {
              type: "text",
              text: JSON.stringify(result, null, 2),
            },
          ],
        });
        return;
      }

      if (toolName === "get_component_specs") {
        const cname = args.component || "all";
        const result = cname === "all" ? COMPONENT_SPECS : COMPONENT_SPECS[cname] || COMPONENT_SPECS;
        sendResponse(id, {
          content: [
            {
              type: "text",
              text: JSON.stringify(result, null, 2),
            },
          ],
        });
        return;
      }

      sendResponse(id, null, {
        code: -32601,
        message: `Tool not found: ${toolName}`,
      });
      return;
    }

    sendResponse(id, null, {
      code: -32601,
      message: `Method not found: ${method}`,
    });
  } catch (e) {
    sendResponse(null, null, {
      code: -32700,
      message: "Parse error: " + e.message,
    });
  }
});

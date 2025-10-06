#!/usr/bin/env node

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import { z } from 'zod';
import { loadShortcutData } from './data-loader.js';
import { OpusClient } from './opus-client.js';
import { handleGetShortcuts } from './handlers.js';
import type { GetShortcutsParams } from './types.js';

// Initialize data store and Opus client
const dataStore = loadShortcutData();
const opusClient = new OpusClient();

// Zod schema for tool parameters
const GetShortcutsParamsSchema = z.object({
  os: z.string().describe('Operating system (e.g., ubuntu, macos, windows)'),
  query: z.string().describe('Natural language query about keyboard shortcuts'),
  desktop: z.string().optional().describe('Desktop environment (e.g., gnome, kde)'),
  application: z.string().optional().describe('Specific application (e.g., firefox, tmux)'),
});

// Create MCP server
const server = new Server(
  {
    name: 'keyboard-shortcuts-mcp',
    version: '1.0.0',
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// Register tools
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: 'get_shortcuts',
        description: 'Query keyboard shortcuts for a specific OS, desktop environment, and/or application. Uses Claude Opus to intelligently search and return relevant shortcuts based on natural language queries.',
        inputSchema: {
          type: 'object',
          properties: {
            os: {
              type: 'string',
              description: 'Operating system (e.g., ubuntu, macos, windows)',
            },
            query: {
              type: 'string',
              description: 'Natural language query about keyboard shortcuts (e.g., "how do I split a pane vertically?")',
            },
            desktop: {
              type: 'string',
              description: 'Desktop environment (e.g., gnome, kde) - optional',
            },
            application: {
              type: 'string',
              description: 'Specific application (e.g., firefox, tmux) - optional',
            },
          },
          required: ['os', 'query'],
        },
      },
    ],
  };
});

// Handle tool calls
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  if (request.params.name === 'get_shortcuts') {
    const params = GetShortcutsParamsSchema.parse(request.params.arguments) as GetShortcutsParams;
    return handleGetShortcuts(params, dataStore, opusClient);
  }

  throw new Error(`Unknown tool: ${request.params.name}`);
});

// Start server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('Keyboard Shortcuts MCP Server running on stdio');
}

main().catch((error) => {
  console.error('Server error:', error);
  process.exit(1);
});

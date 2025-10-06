#!/usr/bin/env node

import { readFileSync, writeFileSync, readdirSync, statSync } from 'fs';
import { join, dirname, basename, relative } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const dataDir = join(__dirname, '..', 'data');

function parseMdToJson(mdContent, filePath) {
  const lines = mdContent.split('\n');
  const categories = [];
  let currentCategory = null;

  // Extract metadata from file path
  const relativePath = relative(dataDir, filePath);
  const parts = relativePath.split('/');

  const os = parts[0]; // ubuntu
  const type = parts[1]; // desktops, apps, tools
  let desktop = null;
  let application = null;

  if (type === 'desktops') {
    desktop = parts[2]; // gnome
  } else if (type === 'apps') {
    const appCategory = parts[2]; // browser, editor, etc
    application = basename(filePath, '.md');
  } else if (type === 'tools') {
    application = basename(filePath, '.md');
  }

  const fileName = basename(filePath, '.md');

  for (const line of lines) {
    // Skip title line
    if (line.startsWith('# ')) continue;

    // Category header
    if (line.startsWith('## ')) {
      if (currentCategory) {
        categories.push(currentCategory);
      }
      currentCategory = {
        name: line.replace('## ', '').trim(),
        shortcuts: []
      };
      continue;
    }

    // Shortcut line: - `keys` - description
    const match = line.match(/^-\s+`([^`]+)`\s+-\s+(.+)$/);
    if (match && currentCategory) {
      currentCategory.shortcuts.push({
        keys: match[1],
        description: match[2].trim()
      });
    }
  }

  // Add last category
  if (currentCategory && currentCategory.shortcuts.length > 0) {
    categories.push(currentCategory);
  }

  return {
    os,
    desktop,
    application,
    file: fileName,
    categories
  };
}

function convertFile(mdPath) {
  try {
    const mdContent = readFileSync(mdPath, 'utf-8');
    const jsonData = parseMdToJson(mdContent, mdPath);
    const jsonPath = mdPath.replace('.md', '.json');

    writeFileSync(jsonPath, JSON.stringify(jsonData, null, 2));
    console.log(`✓ Converted: ${relative(dataDir, mdPath)}`);
  } catch (error) {
    console.error(`✗ Failed: ${relative(dataDir, mdPath)}`, error.message);
  }
}

function findMdFiles(dir) {
  const files = [];
  const entries = readdirSync(dir);

  for (const entry of entries) {
    const fullPath = join(dir, entry);
    const stat = statSync(fullPath);

    if (stat.isDirectory()) {
      files.push(...findMdFiles(fullPath));
    } else if (entry.endsWith('.md')) {
      files.push(fullPath);
    }
  }

  return files;
}

// Main execution
const mdFiles = findMdFiles(dataDir);
console.log(`Found ${mdFiles.length} markdown files to convert\n`);

for (const mdFile of mdFiles) {
  convertFile(mdFile);
}

console.log(`\n✓ Conversion complete!`);

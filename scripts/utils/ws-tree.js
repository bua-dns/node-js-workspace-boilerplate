#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { execFileSync } from "node:child_process";

/* ---------------- CLI ---------------- */

function parseArgs(argv) {
  const args = {
    root: process.cwd(),
    gitignore: false,
    maxDepth: Infinity,
    dirsOnly: false,
  };

  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--root" || a === "-r") args.root = path.resolve(argv[++i] ?? ".");
    else if (a === "--gitignore" || a === "--git") args.gitignore = true;
    else if (a === "--maxDepth" || a === "-d") args.maxDepth = Number(argv[++i] ?? "Infinity");
    else if (a === "--dirsOnly") args.dirsOnly = true;
    else if (a === "--help" || a === "-h") {
      console.log(`Usage:
  node scripts/ws-tree.js [--root <path>] [--gitignore] [--maxDepth <n>] [--dirsOnly]
`);
      process.exit(0);
    }
  }

  if (!Number.isFinite(args.maxDepth) || args.maxDepth < 0) args.maxDepth = Infinity;
  return args;
}

/* ---------------- Config ---------------- */

const DEFAULT_EXCLUDES = new Set([
  "node_modules",
  ".git",
  ".nuxt",
  ".output",
  "dist",
  "build",
  "coverage",
]);

function isExcludedName(name) {
  return DEFAULT_EXCLUDES.has(name);
}

/* ---------------- Helpers ---------------- */

function readDirSorted(dirAbs) {
  const entries = fs.readdirSync(dirAbs, { withFileTypes: true });
  entries.sort((a, b) => {
    const ad = a.isDirectory() ? 0 : 1;
    const bd = b.isDirectory() ? 0 : 1;
    if (ad !== bd) return ad - bd;
    return a.name.localeCompare(b.name, "en");
  });
  return entries;
}

/* ---------------- Build: filesystem ---------------- */

function buildFsTree(rootAbs, maxDepth, dirsOnly) {
  const rootName = path.basename(rootAbs) || rootAbs;
  const root = { name: rootName + "/", children: [] };

  function walk(currentAbs, currentNode, depth) {
    if (depth >= maxDepth) return;

    let entries;
    try {
      entries = readDirSorted(currentAbs);
    } catch {
      return;
    }

    for (const e of entries) {
      if (isExcludedName(e.name)) continue;

      const abs = path.join(currentAbs, e.name);
      const isDir = e.isDirectory();
      if (dirsOnly && !isDir) continue;

      const child = { name: e.name + (isDir ? "/" : ""), children: isDir ? [] : undefined };
      currentNode.children.push(child);

      if (isDir) walk(abs, child, depth + 1);
    }
  }

  walk(rootAbs, root, 0);
  return root;
}

/* ---------------- Build: git tracked ---------------- */

function buildGitTree(rootAbs, dirsOnly) {
  let out;
  try {
    out = execFileSync("git", ["ls-files", "-z"], {
      cwd: rootAbs,
      stdio: ["ignore", "pipe", "ignore"],
    });
  } catch {
    console.error("Error: --gitignore requested but this is not a git repository.");
    process.exit(2);
  }

  const files = out
    .toString("utf8")
    .split("\0")
    .filter(Boolean);

  const rootName = path.basename(rootAbs) || rootAbs;
  const root = { name: rootName + "/", children: [] };

  const dirMap = new Map();
  dirMap.set("", root);

  function getOrCreateDirNode(relDir) {
    if (dirMap.has(relDir)) return dirMap.get(relDir);

    const parentDir = path.posix.dirname(relDir);
    const base = path.posix.basename(relDir);
    const parentNode = parentDir === "." ? root : getOrCreateDirNode(parentDir);

    const node = { name: base + "/", children: [] };
    parentNode.children.push(node);
    dirMap.set(relDir, node);
    return node;
  }

  for (const relPathRaw of files) {
    const relPath = relPathRaw.replace(/\\/g, "/");
    const dir = path.posix.dirname(relPath);
    const base = path.posix.basename(relPath);

    const dirKey = dir === "." ? "" : dir;
    const dirNode = getOrCreateDirNode(dirKey);

    if (!dirsOnly) dirNode.children.push({ name: base });
  }

  function sortNode(node) {
    if (!node.children) return;
    node.children.sort((a, b) => {
      const ad = a.children ? 0 : 1;
      const bd = b.children ? 0 : 1;
      if (ad !== bd) return ad - bd;
      return a.name.localeCompare(b.name, "en");
    });
    node.children.forEach(sortNode);
  }
  sortNode(root);

  return root;
}

/* ---------------- Render: ASCII tree ---------------- */

function renderChildren(children, prefix) {
  children.forEach((child, idx) => {
    const isLast = idx === children.length - 1;

    const branch = isLast ? "`-- " : "|-- ";
    console.log(prefix + branch + child.name);

    if (child.children && child.children.length > 0) {
      const nextPrefix = prefix + (isLast ? "    " : "|   ");
      renderChildren(child.children, nextPrefix);
    }
  });
}

function printTree(root) {
  // Root without connector
  console.log(root.name);
  renderChildren(root.children ?? [], "");
}

/* ---------------- Main ---------------- */

function main() {
  const args = parseArgs(process.argv.slice(2));
  const rootAbs = args.root;

  if (!fs.existsSync(rootAbs) || !fs.statSync(rootAbs).isDirectory()) {
    console.error(`Error: not a directory: ${rootAbs}`);
    process.exit(1);
  }

  const tree = args.gitignore
    ? buildGitTree(rootAbs, args.dirsOnly)
    : buildFsTree(rootAbs, args.maxDepth, args.dirsOnly);

  printTree(tree);
}

main();

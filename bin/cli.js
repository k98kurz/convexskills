#!/usr/bin/env node

import { fileURLToPath } from "url";
import { dirname, join, resolve } from "path";
import {
  readFileSync,
  writeFileSync,
  mkdirSync,
  existsSync,
  copyFileSync,
  readdirSync,
  symlinkSync,
} from "fs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const packageRoot = join(__dirname, "..");

const SKILLS = {
  "convex-best-practices":
    "Guidelines for building production-ready Convex apps",
  "convex-functions": "Writing queries, mutations, actions, and HTTP actions",
  "convex-realtime": "Patterns for building reactive applications",
  "convex-schema-validator": "Database schema definition and validation",
  "convex-file-storage": "File upload, storage, and serving",
  "convex-agents": "Building AI agents with Convex",
  "convex-cron-jobs": "Scheduled functions and background tasks",
  "convex-http-actions": "HTTP endpoints and webhook handling",
  "convex-migrations": "Schema evolution and data migrations",
  "convex-security-check": "Quick security audit checklist",
  "convex-security-audit": "Deep security review patterns",
  "convex-component-authoring": "Creating reusable Convex components",
};

const TARGET_ALIASES = new Map([
  ["claude", ".claude/skills"],
  ["opencode", ".opencode/skills"],
  ["codex", ".codex/skills"],
  ["agents", ".agents/skills"],
]);

function printHelp() {
  console.log(`
convex-skills - Agent skills for building Convex applications

USAGE:
  convex-skills <command> [options]

COMMANDS:
  list                    List all available skills
  install <skill>         Install a skill to AI agent skills directory
  install-all             Install all skills to AI agent skills directory
  install-templates       Install template files to your project
                          (use --target to specify agents: claude, opencode, codex, agents, all, *)
  path <skill>            Print the path to a skill file
  show <skill>            Print a skill's content

OPTIONS:
  --dir <path>            Target directory (default: current directory)
  --target <name|path>     Install target: claude, opencode, codex, agents, or a path
  --link                  Symlink SKILL.md instead of copying
  --help, -h              Show this help message

EXAMPLES:
  convex-skills list
  convex-skills install convex-best-practices
  convex-skills install-all
  convex-skills install-all --target claude
  convex-skills install-all --target opencode
  convex-skills install-all --target agents
  convex-skills install convex-functions --target .agents/skills
  convex-skills install convex-best-practices --target codex --link
  convex-skills install-templates
  convex-skills install-templates --target claude
  convex-skills install-templates --target opencode
  convex-skills install-templates --target claude,opencode
  convex-skills install-templates --target all
  convex-skills show convex-functions

AVAILABLE SKILLS:
${Object.entries(SKILLS)
  .map(([name, desc]) => `  ${name.padEnd(30)} ${desc}`)
  .join("\n")}
`);
}

function listSkills() {
  console.log("\nAvailable Convex Skills:\n");
  Object.entries(SKILLS).forEach(([name, desc]) => {
    console.log(`  ${name.padEnd(30)} ${desc}`);
  });
  console.log("");
}

function ensureDir(dirPath) {
  if (!existsSync(dirPath)) {
    mkdirSync(dirPath, { recursive: true });
  }
}

function resolveTargetSkillsDir(targetDir, target) {
  if (!target) {
    // Intelligent default: check if .opencode exists, otherwise default to .claude
    const opencodeDir = join(targetDir, ".opencode");
    const claudeDir = join(targetDir, ".claude");

    const result = existsSync(opencodeDir)
      ? join(targetDir, ".opencode", "skills")
      : join(targetDir, ".claude", "skills");

    const reason = existsSync(opencodeDir)
      ? "found existing .opencode directory"
      : "no .opencode directory found";

    console.log(`Using default target: ${result} (${reason})`);
    return result;
  }

  const alias = TARGET_ALIASES.get(target);
  if (alias) {
    return join(targetDir, alias);
  }

  const resolved = resolve(targetDir, target);
  return resolved.endsWith("skills") ? resolved : join(resolved, "skills");
}

function installSkill(skillName, targetSkillsDir, useSymlink) {
  const skillsPath = join(packageRoot, "skills", skillName, "SKILL.md");

  if (!existsSync(skillsPath)) {
    console.error(`Error: Skill not found: ${skillName}`);
    console.log("Run 'convex-skills list' to see available skills.");
    process.exit(1);
  }

  const targetPath = join(targetSkillsDir, skillName, "SKILL.md");
  const targetSkillDir = dirname(targetPath);

  ensureDir(targetSkillDir);

  if (useSymlink) {
    if (!existsSync(targetPath)) {
      symlinkSync(skillsPath, targetPath);
    }
    console.log(`Linked ${skillName} to ${targetPath}`);
    return;
  }

  copyFileSync(skillsPath, targetPath);
  console.log(`Installed ${skillName} to ${targetPath}`);
}

function installAllSkills(targetSkillsDir, useSymlink) {
  const skillsDir = join(packageRoot, "skills");
  const skills = readdirSync(skillsDir, { withFileTypes: true })
    .filter((dirent) => dirent.isDirectory())
    .map((dirent) => dirent.name);

  console.log(`Installing ${skills.length} skills...\n`);

  skills.forEach((skillName) => {
    installSkill(skillName, targetSkillsDir, useSymlink);
  });

  console.log(
    `\nDone! Installed ${skills.length} skills to ${targetSkillsDir}`,
  );
}

function installSkillTemplatesToDir(
  targetDir,
  skillTemplatesDir,
  targetName,
) {
  if (!existsSync(skillTemplatesDir)) {
    return;
  }

  const templates = readdirSync(skillTemplatesDir).filter((f) =>
    f.endsWith(".md"),
  );

  ensureDir(targetDir);
  templates.forEach((template) => {
    const src = join(skillTemplatesDir, template);
    const dest = join(targetDir, template);
    if (!existsSync(dest)) {
      copyFileSync(src, dest);
      console.log(`Installed template to ${targetName}: ${template}`);
    } else {
      console.log(`Skipping ${template} in ${targetName} (already exists)`);
    }
  });
}

function installTemplates(targetDir, target = null) {
  const templatesDir = join(packageRoot, "templates");

  // Parse target specification (supports CSV, "all", or "*")
  let targets = [];
  if (!target) {
    // Default to all supported targets for backward compatibility
    targets = ["claude", "opencode"];
  } else if (target === "all" || target === "*") {
    targets = Array.from(TARGET_ALIASES.keys());
  } else {
    targets = target.split(",").map((t) => t.trim());
  }

  // Validate targets
  const invalidTargets = targets.filter((t) => !TARGET_ALIASES.has(t));
  if (invalidTargets.length > 0) {
    console.error(
      `Error: Invalid target(s): ${invalidTargets.join(", ")}`,
    );
    console.error(
      `Valid targets are: ${Array.from(TARGET_ALIASES.keys()).join(", ")}`,
    );
    process.exit(1);
  }

  // Determine which agents to install templates for
  const installClaude = targets.includes("claude");
  const installOpencode = targets.includes("opencode");

  // Install CLAUDE.md template (if needed)
  if (installClaude) {
    const claudeTemplate = join(templatesDir, "CLAUDE.md");
    if (existsSync(claudeTemplate)) {
      const targetClaude = join(targetDir, "CLAUDE.md");
      if (!existsSync(targetClaude)) {
        copyFileSync(claudeTemplate, targetClaude);
        console.log(`Installed CLAUDE.md template`);
      } else {
        console.log(`Skipping CLAUDE.md (already exists)`);
      }
    }
  }

  // Install OPENCODE.md template (if needed)
  if (installOpencode) {
    const opencodeTemplate = join(templatesDir, "OPENCODE.md");
    if (existsSync(opencodeTemplate)) {
      const targetOpencode = join(targetDir, "OPENCODE.md");
      if (!existsSync(targetOpencode)) {
        copyFileSync(opencodeTemplate, targetOpencode);
        console.log(`Installed OPENCODE.md template`);
      } else {
        console.log(`Skipping OPENCODE.md (already exists)`);
      }
    }
  }

  // Install skill templates to specified targets
  const skillTemplatesDir = join(templatesDir, "skills");

  if (installClaude) {
    const claudeSkillsDir = join(targetDir, ".claude", "skills");
    installSkillTemplatesToDir(
      claudeSkillsDir,
      skillTemplatesDir,
      ".claude/skills",
    );
  }

  if (installOpencode) {
    const opencodeSkillsDir = join(targetDir, ".opencode", "skills");
    installSkillTemplatesToDir(
      opencodeSkillsDir,
      skillTemplatesDir,
      ".opencode/skills",
    );
  }

  // Install skill templates to other targets (codex, agents, etc.)
  targets.forEach((t) => {
    if (t !== "claude" && t !== "opencode") {
      const alias = TARGET_ALIASES.get(t);
      const targetSkillsDir = join(targetDir, alias);
      installSkillTemplatesToDir(
        targetSkillsDir,
        skillTemplatesDir,
        alias,
      );
    }
  });

  console.log("\nDone!");
}

function showSkill(skillName) {
  const skillsPath = join(packageRoot, "skills", skillName, "SKILL.md");

  if (!existsSync(skillsPath)) {
    console.error(`Error: Skill not found: ${skillName}`);
    process.exit(1);
  }

  const content = readFileSync(skillsPath, "utf-8");
  console.log(content);
}

function printSkillPath(skillName) {
  const skillsPath = join(packageRoot, "skills", skillName, "SKILL.md");

  if (!existsSync(skillsPath)) {
    console.error(`Error: Skill not found: ${skillName}`);
    process.exit(1);
  }

  console.log(skillsPath);
}

// Parse arguments
const args = process.argv.slice(2);
let targetDir = process.cwd();
let target = null;
let useSymlink = false;

// Check for --dir flag
const dirIndex = args.indexOf("--dir");
if (dirIndex !== -1 && args[dirIndex + 1]) {
  targetDir = resolve(args[dirIndex + 1]);
  args.splice(dirIndex, 2);
}

const targetIndex = args.indexOf("--target");
if (targetIndex !== -1 && args[targetIndex + 1]) {
  target = args[targetIndex + 1];
  args.splice(targetIndex, 2);
}

const linkIndex = args.indexOf("--link");
if (linkIndex !== -1) {
  useSymlink = true;
  args.splice(linkIndex, 1);
}

const command = args[0];
const arg = args[1];
const targetSkillsDir = resolveTargetSkillsDir(targetDir, target);

switch (command) {
  case "list":
    listSkills();
    break;
  case "install":
    if (!arg) {
      console.error("Error: Please specify a skill to install.");
      console.log("Run 'convex-skills list' to see available skills.");
      process.exit(1);
    }
    installSkill(arg, targetSkillsDir, useSymlink);
    break;
  case "install-all":
    installAllSkills(targetSkillsDir, useSymlink);
    break;
  case "install-templates":
    installTemplates(targetDir, target);
    break;
  case "show":
    if (!arg) {
      console.error("Error: Please specify a skill to show.");
      process.exit(1);
    }
    showSkill(arg);
    break;
  case "path":
    if (!arg) {
      console.error("Error: Please specify a skill.");
      process.exit(1);
    }
    printSkillPath(arg);
    break;
  case "--help":
  case "-h":
  case "help":
  case undefined:
    printHelp();
    break;
  default:
    console.error(`Unknown command: ${command}`);
    printHelp();
    process.exit(1);
}

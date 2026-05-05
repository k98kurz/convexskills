# AI Agent Skills Templates

These are template skills for AI coding agents. Copy them to your project's AI agent skills directory and customize as needed.

## Installation

1. Create the skills directory in your project for your AI agent:

```bash
# For Claude
mkdir -p .claude/skills

# For OpenCode
mkdir -p .opencode/skills
```

2. Copy the skills you want:

```bash
# For Claude
cp templates/skills/dev.md .claude/skills/
cp templates/skills/help.md .claude/skills/
cp templates/skills/gitrules.md .claude/skills/

# For OpenCode
cp templates/skills/dev.md .opencode/skills/
cp templates/skills/help.md .opencode/skills/
cp templates/skills/gitrules.md .opencode/skills/
```

3. Customize each skill for your project's needs.

## Available Templates

| Template | Purpose |
|----------|---------|
| `dev.md` | Full-stack Convex development practices and coding standards |
| `help.md` | Problem-solving methodology and change management guidelines |
| `gitrules.md` | Git safety protocols to prevent accidental data loss |

## Customization Tips

**dev.md**
- Add your specific tech stack
- Include project-specific documentation links
- Add custom coding conventions

**help.md**
- Adjust the confidence threshold (default 98%)
- Add project-specific change restrictions
- Include team-specific documentation policies

**gitrules.md**
- Generally keep as-is (safety rules are universal)
- Add project-specific branch protection rules if needed

## Usage with AI Agents

Once installed, your AI agent (Claude, OpenCode, etc.) will automatically use these skills when working in your project. You can also reference them explicitly:

```
Use the dev skill for this task
Follow gitrules before any git operation
```

## References

- Convex documentation: https://docs.convex.dev/

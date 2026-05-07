# git-commit-diy-hook

Add a fixed timestamp suffix to Git commit titles in this format:

```text
feat: demo <🐥 2026-05-07 10:11:14>
```

The package exposes a small CLI and a reusable core API.

## Install

```bash
npm install -D git-commit-diy-hook
```

## CLI

### Install a plain Git hook

Use this when the repository does not already use `simple-git-hooks` or `husky`:

```bash
npx git-commit-diy-hook install
```

This writes a managed `commit-msg` hook. If an unmanaged `commit-msg` hook already exists, the command fails instead of overwriting it.

### Run inside an existing hook manager

If the target repository already uses `simple-git-hooks`:

```json
{
  "simple-git-hooks": {
    "commit-msg": "git-commit-diy-hook run \"$1\""
  }
}
```

If the target repository already uses Husky:

```sh
npx husky add .husky/commit-msg 'git-commit-diy-hook run "$1"'
```

### Direct CLI usage

```bash
git-commit-diy-hook run .git/COMMIT_EDITMSG
```

## Configuration

Configure the whitelist in the consuming repository `package.json`:

```json
{
  "gitCommitDiyHook": {
    "allowedEmails": ["alice@example.com", "bob@example.com"]
  }
}
```

- If `gitCommitDiyHook.allowedEmails` is **not configured**, the hook is enabled for all users.
- If `gitCommitDiyHook.allowedEmails` is configured, only matching `git config user.email` values will trigger the timestamp suffix.
- Email matching is case-insensitive and trims surrounding spaces.

## API

```ts
import {
  formatTimestamp,
  shouldRunForCurrentUser,
  transformCommitMessage,
} from 'git-commit-diy-hook';

const timestamp = formatTimestamp(new Date());
if (shouldRunForCurrentUser()) {
  const nextMessage = transformCommitMessage('feat: demo\n', timestamp);
}
```

## Behavior

- Only the first non-empty, non-comment line is modified.
- The suffix format is fixed to `<🐥 YYYY-MM-DD HH:MM:SS>`.
- If the same format already exists at the end of the title, it is replaced.
- Body text and `#` comment lines are preserved.

import { execSync } from 'node:child_process';

function getTicket() {
  try {
    const branch = execSync('git rev-parse --abbrev-ref HEAD', { stdio: ['pipe', 'pipe', 'ignore'] })
      .toString()
      .trim();
    const match = branch.match(/[A-Z][A-Z0-9]*-\d+/);
    return match ? match[0] : '';
  } catch {
    return '';
  }
}

const ticket = getTicket();

const config = {
  types: [
    { value: 'feat', name: 'feat:     A new feature' },
    { value: 'fix', name: 'fix:      A bug fix' },
    { value: 'docs', name: 'docs:     Documentation only changes' },
    { value: 'style', name: 'style:    Code style changes, formatting only' },
    { value: 'refactor', name: 'refactor: Code change that neither fixes a bug nor adds a feature' },
    { value: 'perf', name: 'perf:     Performance improvement' },
    { value: 'test', name: 'test:     Add or update tests' },
    { value: 'build', name: 'build:    Build system or dependency changes' },
    { value: 'ci', name: 'ci:       CI/CD changes' },
    { value: 'chore', name: 'chore:    Maintenance tasks' },
    { value: 'revert', name: 'revert:   Revert a previous commit' },
  ],
  scopes: [
    { name: 'questions' },
    { name: 'mcq' },
    { name: 'cheatsheets' },
    { name: 'content' },
    { name: 'routine' },
    { name: 'ui' },
    { name: 'layout' },
    { name: 'deps' },
    { name: 'config' },
    { name: 'repo' },
  ],
  allowCustomScopes: true,
  allowEmptyScopes: true,
  messages: {
    type: 'Select the type of change:',
    scope: 'Select the scope:',
    subject: 'Write a short commit message:',
    body: 'Longer description, optional:',
    breaking: 'Breaking changes, optional:',
    footerPrefixsSelect: 'Footer type, optional:',
    customFooterPrefixs: 'Custom footer prefix, optional:',
    footer: 'Footer, optional:',
    confirmCommit: 'Confirm commit?',
  },
  formatMessageCB: ({ defaultMessage }) => (ticket ? `${ticket} | ${defaultMessage}` : defaultMessage),
};

export default config;

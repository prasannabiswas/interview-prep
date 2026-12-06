/** Accepts an optional "TICKET | " prefix, which cz.config.mjs adds when the branch name carries a ticket. */
const config = {
  extends: ['@commitlint/config-conventional'],
  parserPreset: {
    parserOpts: {
      headerPattern: /^(?:[A-Z][A-Z0-9]*-\d+ \| )?(\w*)(?:\(([\w$.\-*/ ]*)\))?!?: (.*)$/,
      headerCorrespondence: ['type', 'scope', 'subject'],
    },
  },
};

export default config;

/** @type {import("prettier").Config} */
const config = {
  printWidth: 140,
  tabWidth: 2,
  singleQuote: true,
  semi: true,
  trailingComma: 'es5',
  endOfLine: 'lf',
  arrowParens: 'always',
  plugins: ['@trivago/prettier-plugin-sort-imports', 'prettier-plugin-tailwindcss'],
  tailwindStylesheet: './src/app/globals.css',
  tailwindFunctions: ['cn', 'cva'],
  importOrder: [
    '<BUILTIN_MODULES>',
    '^(react/(.*)$)|^(react$)',
    '^(next/(.*)$)|^(next$)',
    '<THIRD_PARTY_MODULES>',
    '^@/lib/(.*)$',
    '^@/hooks/(.*)$',
    '^@/providers/(.*)$',
    '^@/components/ui/(.*)$',
    '^@/components/(.*)$',
    '^[./]',
  ],
  importOrderSeparation: false,
  importOrderSortSpecifiers: true,
};

export default config;

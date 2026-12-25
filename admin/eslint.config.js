import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import eslintConfigPrettier from 'eslint-config-prettier/flat';
import { defineConfig, globalIgnores } from 'eslint/config';

export default defineConfig([
  globalIgnores(['dist', 'coverage']),
  {
    files: ['**/*.{js,jsx}'],
    extends: [
      js.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
  },
  {
    // Chữ viết thẳng trong code sẽ không đổi theo ngôn ngữ. Ba hook bỏ qua chỉ báo lỗi cho người viết code.
    files: ['src/**/*.{js,jsx}'],
    ignores: ['src/hooks/use{Auth,Confirm,Toast}.js'],
    rules: {
      'no-restricted-syntax': [
        'error',
        ...[
          'JSXText[value=/[À-ỹ]/]',
          'Literal[value=/[À-ỹ]/]',
          'TemplateElement[value.raw=/[À-ỹ]/]',
        ].map((selector) => ({
          selector,
          message: 'Chữ hiện trên trang đặt trong src/locales (cả vi và en), rồi gọi bằng t().',
        })),
      ],
    },
  },
  {
    // Test không chạy qua Vite dev server nên không cần luật của Fast Refresh: file hỗ trợ test
    // được export cả component lẫn hàm.
    files: ['tests/**/*.{js,jsx}'],
    rules: { 'react-refresh/only-export-components': 'off' },
  },
  {
    // Test E2E (Playwright) và file cấu hình chạy trong Node, không phải trình duyệt.
    files: ['e2e/**/*.js', 'playwright.config.js'],
    languageOptions: { globals: globals.node },
    rules: { 'react-refresh/only-export-components': 'off' },
  },
  eslintConfigPrettier,
]);

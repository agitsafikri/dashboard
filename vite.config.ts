import path from 'path';
import Pages from 'vite-plugin-pages';
import Layouts from 'vite-plugin-vue-layouts';
import Components from 'unplugin-vue-components/vite';
import AutoImport from 'unplugin-auto-import/vite';
import { defineConfig, loadEnv } from 'vite';
import vue from '@vitejs/plugin-vue';
import checker from 'vite-plugin-checker';
// https://vitejs.dev/config/
export default ({ mode }: any) => {
  // Load app-level env vars to node-level env vars.
  process.env = { ...process.env, ...loadEnv(mode, process.cwd()) };

  return defineConfig({
    base: process.env.VITE_PATH,
    mode: process.env.NODE_ENV,
    build: {
      outDir: path.resolve(__dirname, process.env.VITE_OUTPUT_DIR || './dist'),
      emptyOutDir: false,
    },
    resolve: {
      alias: {
        '~/': `${path.resolve(__dirname, 'src')}/`,
        '@/': `${path.resolve(__dirname, 'src/assets')}/`,
        icons: path.resolve(
          __dirname,
          'node_modules/vue-material-design-icons'
        ),
      },
    },
    plugins: [
      vue(),

      // https://github.com/hannoeru/vite-plugin-pages
      Pages({
        extensions: ['vue'],
      }),

      // https://github.com/JohnCampionJr/vite-plugin-vue-layouts
      Layouts(),

      // https://github.com/antfu/unplugin-auto-import
      AutoImport({
        imports: [
          'vue',
          'vue-router',
          'vue/macros',
          '@vueuse/head',
          '@vueuse/core',
          'pinia',
        ],
        dirs: [
          'src/stores',
          'src/functions',
          'src/modules/**/stores',
          'src/apiConfig',
        ],
        dts: 'src/auto-imports.d.ts',
      }),

      // https://github.com/antfu/unplugin-vue-components
      Components({
        dirs: ['src/components', 'src/modules/**/components'],
        extensions: ['vue'],
        include: [/\.vue$/, /\.vue\?vue/],
        dts: 'src/components.d.ts',
      }),

      // https://github.com/fi3ework/vite-plugin-checker
      // checker({
      //   vueTsc: true,
      // }),
    ],
  });
};

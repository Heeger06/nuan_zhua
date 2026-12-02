import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

export default defineConfig({
  plugins: [vue()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/zrender')) return 'vendor-zrender';
          if (id.includes('node_modules/echarts')) return 'vendor-echarts';
          if (id.includes('node_modules/element-plus')) {
            const componentMatch = id.match(/element-plus[\\/]es[\\/]components[\\/]([^\\/]+)/);
            if (componentMatch?.[1] === 'table') return 'vendor-element-plus-table';
            return 'vendor-element-plus';
          }
          if (id.includes('node_modules/@element-plus/icons-vue')) return 'vendor-element-plus';
          if (
            id.includes('node_modules/vue/') ||
            id.includes('node_modules/vue-router') ||
            id.includes('node_modules/pinia') ||
            id.includes('node_modules/@vue')
          ) return 'vendor-vue';
          if (id.includes('node_modules/axios')) return 'vendor-http';
          return undefined;
        }
      }
    }
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:3000',
        changeOrigin: true
      },
      '/uploads': {
        target: 'http://127.0.0.1:3000',
        changeOrigin: true
      }
    }
  }
});
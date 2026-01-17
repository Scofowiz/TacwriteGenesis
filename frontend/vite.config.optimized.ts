/**
 * Bundle Optimization Configuration - T222
 * 
 * Vite configuration for optimal bundle splitting and size reduction.
 */

import { defineConfig, splitVendorChunkPlugin } from 'vite';
import react from '@vitejs/plugin-react';
import { visualizer } from 'rollup-plugin-visualizer';
import { compression } from 'vite-plugin-compression2';

export default defineConfig(({ mode }) => {
  const isDev = mode === 'development';
  const isAnalyze = process.env.ANALYZE === 'true';
  
  return {
    plugins: [
      react({
        // Use SWC for faster builds
        babel: {
          plugins: isDev ? [] : [
            ['transform-remove-console', { exclude: ['error', 'warn'] }]
          ]
        }
      }),
      
      // Split vendor chunks for better caching
      splitVendorChunkPlugin(),
      
      // Compression for production
      !isDev && compression({
        algorithm: 'gzip',
        exclude: [/\.(br)$/, /\.(gz)$/],
        threshold: 1024
      }),
      
      !isDev && compression({
        algorithm: 'brotliCompress',
        exclude: [/\.(br)$/, /\.(gz)$/],
        threshold: 1024
      }),
      
      // Bundle analyzer
      isAnalyze && visualizer({
        open: true,
        gzipSize: true,
        brotliSize: true,
        filename: 'dist/stats.html'
      })
    ].filter(Boolean),
    
    build: {
      // Target modern browsers for smaller bundles
      target: 'es2020',
      
      // Chunk size warning threshold
      chunkSizeWarningLimit: 500, // 500KB target
      
      // Enable source maps for production debugging
      sourcemap: true,
      
      // Minification settings
      minify: 'terser',
      terserOptions: {
        compress: {
          drop_console: !isDev,
          drop_debugger: true,
          pure_funcs: ['console.log', 'console.info', 'console.debug']
        },
        mangle: {
          safari10: true
        },
        format: {
          comments: false
        }
      },
      
      // Manual chunk splitting for optimal loading
      rollupOptions: {
        output: {
          manualChunks: {
            // Core React
            'react-vendor': ['react', 'react-dom', 'react-router-dom'],
            
            // State management
            'state': ['zustand', '@tanstack/react-query'],
            
            // Editor core
            'tiptap-core': [
              '@tiptap/core',
              '@tiptap/react',
              '@tiptap/starter-kit'
            ],
            
            // Editor extensions
            'tiptap-extensions': [
              '@tiptap/extension-placeholder',
              '@tiptap/extension-character-count',
              '@tiptap/extension-collaboration',
              '@tiptap/extension-collaboration-cursor'
            ],
            
            // CRDT sync
            'yjs': ['yjs', 'y-indexeddb', 'y-websocket'],
            
            // UI components
            'ui': [
              'framer-motion',
              'lucide-react',
              '@radix-ui/react-dialog',
              '@radix-ui/react-dropdown-menu',
              '@radix-ui/react-tooltip'
            ],
            
            // Charts (lazy loaded)
            'charts': ['recharts'],
            
            // Date utilities
            'date': ['date-fns'],
            
            // Local database
            'dexie': ['dexie', 'dexie-react-hooks']
          },
          
          // Asset naming for cache busting
          assetFileNames: (assetInfo) => {
            const info = assetInfo.name?.split('.') ?? [];
            const ext = info[info.length - 1];
            
            if (/\.(png|jpe?g|gif|svg|webp|avif|ico)$/.test(assetInfo.name ?? '')) {
              return 'assets/images/[name]-[hash][extname]';
            }
            if (/\.(woff2?|eot|ttf|otf)$/.test(assetInfo.name ?? '')) {
              return 'assets/fonts/[name]-[hash][extname]';
            }
            if (ext === 'css') {
              return 'assets/css/[name]-[hash][extname]';
            }
            return 'assets/[name]-[hash][extname]';
          },
          
          // JS chunk naming
          chunkFileNames: 'assets/js/[name]-[hash].js',
          entryFileNames: 'assets/js/[name]-[hash].js'
        }
      }
    },
    
    // Optimize deps
    optimizeDeps: {
      include: [
        'react',
        'react-dom',
        'react-router-dom',
        'zustand',
        '@tanstack/react-query'
      ],
      exclude: ['@tiptap/extension-collaboration']
    },
    
    // CSS optimization
    css: {
      devSourcemap: true,
      modules: {
        localsConvention: 'camelCaseOnly'
      }
    },
    
    // Preview server for testing production build
    preview: {
      port: 4173,
      strictPort: true
    }
  };
});

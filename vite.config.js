/// <reference types="vitest" />
/// <reference types="vitest/globals" />
import {defineConfig, transformWithEsbuild} from 'vite'
import react from '@vitejs/plugin-react'
import {resolve} from 'path'
import precachePlugin from './src/serviceWorker/precachePlugin.js'

export default defineConfig(({mode}) => ({
    plugins: [
        {
            name: 'treat-js-files-as-jsx',
            async transform(code, id) {
                if (!id.match(/src\/.*\.js$/)) return null
                // Use the exposed transform from vite, instead of directly transforming with esbuild
                return transformWithEsbuild(code, id, {
                    loader: 'jsx',
                    jsx: 'automatic',
                })
            },
        },
        react(),
        precachePlugin(),
    ],

    optimizeDeps: {
        esbuildOptions: {
            loader: {
                '.js': 'jsx',
            },
        },
    },

    envPrefix: ['VITE_'],

    // Dev server configuration - optimized for Docker compatibility
    server: {
        port: 3000,
        host: '0.0.0.0', // Allow connections from Docker host
        strictPort: true,
        hmr: {
            port: 3000, // Use same port for HMR in Docker
            host: 'localhost'
        }
    },

    // Build configuration - maintain CRA-like output structure
    build: {
        outDir: 'build',
        sourcemap: (mode || 'development') !== 'production',

        // Rollup options to match CRA output structure
        rollupOptions: {
            output: {
                // Create similar file structure to CRA for deployment compatibility
                entryFileNames: 'static/js/[name].[hash].js',
                chunkFileNames: 'static/js/[name].[hash].js',
                assetFileNames: (assetInfo) => {
                    const info = assetInfo.name.split('.')
                    const extType = info[info.length - 1]
                    if (/\.(css)$/.test(assetInfo.name)) {
                        return 'static/css/[name].[hash].[ext]'
                    }
                    if (/\.(png|jpe?g|gif|svg|ico|webp)$/.test(assetInfo.name)) {
                        return 'static/media/[name].[hash].[ext]'
                    }
                    return 'static/[ext]/[name].[hash].[ext]'
                }
            }
        },
        esbuild: {
            drop: mode === 'production' ? ['console', 'debugger'] : []
        }
    },

    // Path resolution - handle absolute imports if needed
    resolve: {
        alias: {
            '@': resolve(__dirname, 'src'),
            'src': resolve(__dirname, 'src')
        }
    },

    // CSS configuration - PostCSS auto-detected from postcss.config.js

    // Preview server configuration (for production builds)
    preview: {
        port: 3000,
        host: '0.0.0.0'
    },

    // Additional dependency optimization
    // optimizeDeps also configured above for JSX handling

    // Vitest configuration - following official setup guide
    test: {
        globals: true,
        environment: 'jsdom',
        setupFiles: ['./src/setupTests.js'],
        // 要比 src/setupTests.js 的 asyncUtilTimeout 長,否則等待還沒放棄、整條測試先被判逾時(票 53vsz)。
        testTimeout: 20000,
    }
}))

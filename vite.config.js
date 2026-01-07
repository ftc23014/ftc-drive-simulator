import { defineConfig } from 'vite';

export default defineConfig({
    // Production optimizations
    build: {
        target: 'es2015',
        minify: 'terser',
        terserOptions: {
            compress: {
                drop_console: true, // Remove console logs in production
                drop_debugger: true
            }
        },
        rollupOptions: {
            output: {
                manualChunks: {
                    'three': ['three'],
                    'cannon': ['cannon-es']
                }
            }
        },
        chunkSizeWarningLimit: 1000
    },

    // Performance optimizations
    optimizeDeps: {
        include: ['three', 'cannon-es']
    },

    // Server config (for dev)
    server: {
        port: 3000,
        host: true
    }
});

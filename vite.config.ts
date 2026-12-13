import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify — file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
    build: {
      sourcemap: false,
      reportCompressedSize: false,
      chunkSizeWarningLimit: 5000,
      rollupOptions: {
        maxParallelFileOps: 8,
        output: {
          manualChunks(id) {
            if (id.includes('/src/data/')) return 'app-data';
            if (!id.includes('node_modules')) return;
            if (id.includes('/react/') || id.includes('/react-dom/') || id.includes('/scheduler/')) {
              return 'vendor-react';
            }
            if (id.includes('/three/') || id.includes('node_modules/three')) return 'vendor-three';
            if (id.includes('firebase')) return 'vendor-firebase';
            if (id.includes('pdfjs-dist')) return 'vendor-pdf';
            if (id.includes('docx') || id.includes('mammoth') || id.includes('react-doc-viewer')) {
              return 'vendor-docx';
            }
            if (id.includes('pptx') || id.includes('jszip')) return 'vendor-pptx';
            if (id.includes('xlsx')) return 'vendor-xlsx';
            if (id.includes('jspdf') || id.includes('html2canvas')) return 'vendor-export';
            if (id.includes('katex')) return 'vendor-katex';
            if (id.includes('recharts') || id.includes('/d3')) return 'vendor-charts';
            if (id.includes('lucide-react')) return 'vendor-icons';
            if (id.includes('@google/genai') || id.includes('motion')) return 'vendor-ai-ui';
          },
        },
      },
    },
  };
});

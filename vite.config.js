export default {
  build: {
    target: 'esnext',
    lib: {
      entry: './src/index.js',
      formats: ['es'],
      fileName: 'bundle',
    },
    rollupOptions: {
      external: [
        '@deck.gl/core',
        '@deck.gl/layers',
        '@luma.gl/core',
        '@oceanum/deck-gl-grid',
        '@oceanum/datamesh',
        /^@zarrita\//,
      ],
    },
  },
};

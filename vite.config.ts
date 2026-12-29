import { reactRouter } from '@react-router/dev/vite'
import { reactRouterDevTools } from 'react-router-devtools'
import { defineConfig } from 'vite'

const isStorybook = !!process.env.STORYBOOK

export default defineConfig({
  resolve: {
    // RouterProvider og route-hooks må dele samme React Router-kontekst.
    dedupe: ['react', 'react-dom', 'react-router'],
    tsconfigPaths: true,
  },
  server: {
    port: 3000,
  },
  plugins: [...(!isStorybook ? [reactRouterDevTools(), reactRouter()] : [])],
})

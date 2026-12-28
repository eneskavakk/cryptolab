import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// base './' sayesinde derleme herhangi bir alt klasörden de sunulabilir.
export default defineConfig({ base: './', plugins: [react()] })

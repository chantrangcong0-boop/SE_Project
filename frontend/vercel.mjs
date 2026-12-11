const apiOrigin = process.env.ANCU_API_ORIGIN
const invalidOrigin = 'ANCU_API_ORIGIN must be the HTTPS origin of the An Cư demo API (no path, credentials, query or fragment).'

if (!apiOrigin) {
  throw new Error('Set ANCU_API_ORIGIN to the HTTPS origin of the An Cư demo API before deploying.')
}

let upstream
try {
  upstream = new URL(apiOrigin)
} catch {
  throw new Error(invalidOrigin)
}

if (upstream.protocol !== 'https:' || upstream.username || upstream.password
  || upstream.pathname !== '/' || upstream.search || upstream.hash) {
  throw new Error(invalidOrigin)
}

if (process.env.VITE_APARTMENT_DATA_SOURCE !== 'api') {
  throw new Error('Set VITE_APARTMENT_DATA_SOURCE=api for the Vercel deployment.')
}

export const config = {
  framework: 'vite',
  installCommand: 'npm ci',
  buildCommand: 'npm run build',
  outputDirectory: 'dist',
  rewrites: [
    {
      source: '/api/v1/:path*',
      destination: `${upstream.origin}/api/v1/:path*`,
    },
  ],
}

export default {
  content: ['./index.html','./src/**/*.{ts,tsx}'],
  theme: { extend: {
    colors: { midnight:'#071727', deep:'#102A3D', teal:'#13B8A6', cyan:'#48D6C1', ivory:'#F5F3EC', slate:'#91A4B5', amber:'#E8B45B' },
    fontFamily: { display:['"Fraunces Variable"','Georgia','serif'], sans:['"IBM Plex Sans"','system-ui','sans-serif'], mono:['"IBM Plex Mono"','monospace'] }
  } }, plugins: []
}

const esbuild = require('esbuild')
const fs = require('fs')
const path = require('path')

const isWatch = process.argv.includes('--watch')
const uiHtml = fs.readFileSync(path.join(__dirname, 'widget-src', 'ui.html'), 'utf8')

const buildConfig = {
  entryPoints: ['widget-src/code.tsx'],
  bundle: true,
  outfile: 'code.js',
  target: ['es2017'],
  jsxFactory: 'figma.widget.h',
  jsxFragment: 'figma.widget.Fragment',
  define: {
    __html__: JSON.stringify(uiHtml),
  },
  logLevel: 'info',
}

if (isWatch) {
  esbuild.context(buildConfig).then(ctx => {
    ctx.watch()
    console.log('Watching for changes...')
  })
} else {
  esbuild.build(buildConfig).catch(() => process.exit(1))
}

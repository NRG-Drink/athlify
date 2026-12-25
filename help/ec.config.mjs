import { definePlugin } from '@astrojs/starlight/expressive-code'
import { h, select } from '@astrojs/starlight/expressive-code/hast'

/** How a language is called in the header of a code block; others show the name used in the page. */
const languageNames = {
  bash: 'Bash',
  dotenv: 'Environment',
  powershell: 'PowerShell',
  shell: 'Bash or PowerShell',
  yaml: 'YAML',
}

const languageLabel = definePlugin({
  name: 'Language label',
  hooks: {
    postprocessRenderedBlock: ({ codeBlock, renderData }) => {
      const { language } = codeBlock
      select('.header', renderData.blockAst)?.children.push(
        h('span.language', languageNames[language] ?? language),
      )
    },
  },
})

export default {
  plugins: [languageLabel],
  styleOverrides: {
    borderColor: 'var(--sl-color-gray-5)',
    borderRadius: '0.5rem',
    frames: { frameBoxShadowCssValue: 'none' },
  },
}

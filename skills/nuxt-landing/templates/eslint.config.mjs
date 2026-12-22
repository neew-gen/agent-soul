import withNuxt from './.nuxt/eslint.config.mjs'

export default withNuxt({ ignores: ['.claude/**'] }, { rules: { 'vue/html-self-closing': 'off' } })

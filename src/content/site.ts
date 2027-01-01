// Copy and links for the page, so sections stay presentational.
/** The CLI itself: what the install steps clone. */
const CLI = 'https://github.com/sadeeqrabiu/architect-cli-v2'

export const links = {
  /** Where "GitHub" and "View the source" go. */
  repo: 'https://github.com/OsGuild-HQ/architect-client',
  guide: `${CLI}#getting-started`,
  uv: 'https://docs.astral.sh/uv/',
  osguild: 'https://osguild.dev',
} as const

export const example = {
  question: 'Where are secret files blocked?',
  answer: 'At one checkpoint.',
} as const

export const steps: readonly { title: string; code: readonly string[] }[] = [
  {
    title: 'Install',
    code: [
      'git clone \\',
      '\u00a0\u00a0https://github.com/sadeeqrabiu/\u200barchitect-cli-v2.git',
      'cd architect-cli-v2',
      'uv tool install .',
      'uv tool update-shell',
    ],
  },
  { title: 'Connect a model', code: ['ollama pull qwen2.5-coder:7b'] },
  { title: 'Ask', code: ['# in a new terminal', 'cd path/to/your/project', 'architect --model qwen2.5-coder:7b'] },
]

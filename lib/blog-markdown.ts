import { randomUUID } from 'node:crypto'
import hljs from 'highlight.js/lib/common'
import katex from 'katex'
import { Marked, type Renderer } from 'marked'

const escapeHtml = (text: string) => text.replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[character]!))

function blockMath(src: string) {
  const opening = src.startsWith('$$') ? '$$' : src.startsWith('\\[') ? '\\[' : null
  if (!opening) return
  const closing = opening === '$$' ? '$$' : '\\]'
  const end = src.indexOf(closing, opening.length)
  if (end < 0 || end > 10000) return
  const tail = /^[ \t]*(?:\n|$)/.exec(src.slice(end + closing.length))
  if (!tail) return
  const text = src.slice(opening.length, end).trim()
  if (!text) return
  return { type: 'blogMathBlock', raw: src.slice(0, end + closing.length + tail[0].length), text }
}

function inlineMath(src: string) {
  if (src.startsWith('\\(')) {
    const end = src.indexOf('\\)', 2)
    if (end < 0 || end > 10000) return
    const text = src.slice(2, end)
    if (!text.trim() || text.includes('\n')) return
    return { type: 'blogMathInline', raw: src.slice(0, end + 2), text }
  }
  if (!src.startsWith('$') || src.startsWith('$$')) return
  for (let end = 1; end < src.length && end <= 10000; end++) {
    if (src[end] === '\n') return
    if (src[end] === '\\') { end++; continue }
    if (src[end] !== '$') continue
    const text = src.slice(1, end)
    if (!text || /^\s|\s$/.test(text)) return
    return { type: 'blogMathInline', raw: src.slice(0, end + 1), text }
  }
}

function firstIndex(src: string, ...needles: string[]) {
  const positions = needles.map(needle => src.indexOf(needle)).filter(index => index >= 0)
  return positions.length ? Math.min(...positions) : undefined
}

export function parseBlogMarkdown(markdown: string, renderer: Renderer) {
  const math = new Map<string, string>()
  const prefix = `CEDRAI_MATH_${randomUUID().replaceAll('-', '')}_`
  const placeMath = (source: string, displayMode: boolean) => {
    if (source.length > 10000) return escapeHtml(source)
    try {
      const key = `${prefix}${math.size}END`
      math.set(key, katex.renderToString(source, {
        displayMode, output: 'htmlAndMathml', throwOnError: false, trust: false, maxExpand: 1000,
      }))
      return key
    } catch {
      return escapeHtml(source)
    }
  }

  renderer.code = ({ text, lang }) => {
    const language = lang?.trim().split(/\s+/)[0].toLowerCase()
    let content = escapeHtml(text)
    if (language && /^[a-z0-9_+-]{1,30}$/.test(language) && hljs.getLanguage(language)) {
      try { content = hljs.highlight(text, { language, ignoreIllegals: true }).value } catch { /* Keep escaped code if highlighting fails. */ }
    }
    const className = language && /^[a-z0-9_+-]{1,30}$/.test(language) ? ` class="language-${language.replace(/[^a-z0-9_-]/g, '-')}"` : ''
    return `<pre><code${className}>${content}</code></pre>`
  }

  const parser = new Marked({ renderer, gfm: true, breaks: true, async: false, extensions: [
    {
      name: 'blogMathBlock', level: 'block',
      start: src => firstIndex(src, '$$', '\\['),
      tokenizer: blockMath,
      renderer: token => `${placeMath(token.text, true)}\n`,
    },
    {
      name: 'blogMathInline', level: 'inline',
      start: src => firstIndex(src, '$', '\\('),
      tokenizer: inlineMath,
      renderer: token => placeMath(token.text, false),
    },
    {
      name: 'blogMark', level: 'inline',
      start: src => firstIndex(src, '=='),
      tokenizer(src) {
        if (!src.startsWith('==')) return
        const end = src.indexOf('==', 2)
        if (end < 0 || end > 10000) return
        const text = src.slice(2, end)
        if (!text.trim() || text.includes('\n')) return
        return { type: 'blogMark', raw: src.slice(0, end + 2), tokens: this.lexer.inlineTokens(text) }
      },
      renderer(token) { return `<mark class="blog-mark">${this.parser.parseInline(token.tokens || [])}</mark>` },
    },
  ] })
  const raw = parser.parse(markdown, { async: false })
  return { raw, restoreMath: (clean: string) => clean.replace(/CEDRAI_MATH_[a-f0-9]{32}_[0-9]+END/g, key => math.get(key) || key) }
}

const assert = require('node:assert/strict')
const fs = require('node:fs')
const Module = require('node:module')
const path = require('node:path')
const ts = require('typescript')
const { Renderer } = require('marked')
const sanitizeHtml = require('sanitize-html')

const filename = path.resolve(__dirname, '../lib/blog-markdown.ts')
const source = fs.readFileSync(filename, 'utf8')
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
}).outputText
const loaded = new Module(filename, module)
loaded.filename = filename
loaded.paths = Module._nodeModulePaths(path.dirname(filename))
loaded._compile(compiled, filename)
const { parseBlogMarkdown } = loaded.exports

function render(markdown) {
  const { raw, restoreMath } = parseBlogMarkdown(markdown, new Renderer())
  const clean = sanitizeHtml(raw, {
    allowedTags: [...sanitizeHtml.defaults.allowedTags, 'mark', 'input'],
    allowedAttributes: { code: ['class'], span: ['class'], mark: ['class'], input: ['type', 'checked', 'disabled'] },
    transformTags: {
      input: (_tag, attributes) => ({ tagName: 'input', attribs: {
        type: 'checkbox', disabled: '', ...(attributes.type === 'checkbox' && Object.hasOwn(attributes, 'checked') ? { checked: '' } : {}),
      } }),
    },
  })
  return restoreMath(clean)
}

const math = render('Inline $x^2$ and \\(a+b\\).\n\n$$\n\\frac{a}{b}\n$$\n\n\\[y^2\\]')
assert.equal((math.match(/class="katex"/g) || []).length, 4)
assert.equal((math.match(/class="katex-display"/g) || []).length, 2)
assert.match(math, /<math /)
assert.doesNotMatch(math, /CEDRAI_MATH_/)

const emphasis = render('==**important**== and `==literal==`')
assert.match(emphasis, /<mark class="blog-mark"><strong>important<\/strong><\/mark>/)
assert.match(emphasis, /<code>==literal==<\/code>/)

const code = render('```python\nprint(42)\n```\n\n```unknown\n<script>alert(1)<\/script>\n```')
assert.match(code, /class="hljs-built_in"/)
assert.match(code, /class="hljs-number"/)
assert.match(code, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/)
assert.doesNotMatch(code, /<script>/)

const tasks = render('- [x] done\n- [ ] later')
assert.match(tasks, /<input type="checkbox" disabled checked \/>/)
assert.match(tasks, /<input type="checkbox" disabled \/>/)

const literals = render('`$x$` and $5 and $6 and `==x==`')
assert.doesNotMatch(literals, /class="katex"|<mark/)
assert.match(literals, /\$5 and \$6/)

const unsafe = render('==<img src="x" onerror="alert(1)">== \\(\\href{javascript:alert(1)}{bad}\\)')
assert.doesNotMatch(unsafe, /onerror=|href="javascript:/)

console.log('Blog Markdown math, emphasis, highlighting, checklist, and escaping OK')

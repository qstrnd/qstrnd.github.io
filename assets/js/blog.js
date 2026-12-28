// The glass and the search of the blog. Without this script the page is complete:
// the glass is only frosted.
{
  const NS = 'http://www.w3.org/2000/svg'
  const el = (name, attrs) => {
    const e = document.createElementNS(NS, name)
    for (const k in attrs) e.setAttribute(k, attrs[k])
    return e
  }
  const svg = el('svg', { width: 0, height: 0, 'aria-hidden': 'true', style: 'position:absolute' })
  document.body.append(svg)

  // A picture that tells feDisplacementMap how a rounded piece of glass bends what
  // is under it: red moves sideways, green up and down, and grey 128 stays put.
  // `edge` is how wide the curved rim is.
  const bend = (w, h, edge, scale) => {
    const c = document.createElement('canvas')
    c.width = w; c.height = h
    const ctx = c.getContext('2d'), img = ctx.createImageData(w, h), r = Math.min(w, h) / 2
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const cx = Math.min(Math.max(x + .5, r), w - r), cy = Math.min(Math.max(y + .5, r), h - r)
      const dx = x + .5 - cx, dy = y + .5 - cy, len = Math.hypot(dx, dy) || 1
      const t = Math.max(0, 1 - (r - len) / edge)
      const push = -(1 - Math.sqrt(1 - Math.min(t, 1) ** 2)) * scale / 2
      const i = (y * w + x) * 4
      img.data[i] = 128 + push * dx / len / scale * 255
      img.data[i + 1] = 128 + push * dy / len / scale * 255
      img.data[i + 2] = 128; img.data[i + 3] = 255
    }
    ctx.putImageData(img, 0, 0)
    return c.toDataURL()
  }

  let count = 0
  const makeFilter = (w, h, { edge, scale, blur }) => {
    const id = 'glass-' + ++count
    const f = el('filter', { id, x: 0, y: 0, width: w, height: h, filterUnits: 'userSpaceOnUse', primitiveUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB' })
    f.append(el('feImage', { href: bend(w, h, edge, scale), x: 0, y: 0, width: w, height: h, preserveAspectRatio: 'none', result: 'map' }))
    f.append(el('feGaussianBlur', { in: 'SourceGraphic', stdDeviation: blur, result: 'soft' }))
    f.append(el('feDisplacementMap', { in: 'soft', in2: 'map', scale, xChannelSelector: 'R', yChannelSelector: 'G' }))
    svg.append(f)
    return { url: `url(#${id})`, remove: () => f.remove() }
  }

  // Only Chromium can bend what is behind an element
  if (window.chrome && CSS.supports('backdrop-filter', 'url(#a)') && !matchMedia('(prefers-reduced-transparency: reduce)').matches) {
    const old = new Map()
    const fit = new ResizeObserver(entries => {
      for (const { target } of entries) {
        const w = Math.round(target.offsetWidth), h = Math.round(target.offsetHeight)
        if (!w || !h) continue
        const f = makeFilter(w, h, { edge: h * .42, scale: 70, blur: 3.5 })
        target.style.backdropFilter = f.url + ' saturate(1.6)'
        old.get(target)?.remove()
        old.set(target, f)
      }
    })
    document.querySelectorAll('.glass').forEach(e => fit.observe(e))
  }

  // Search
  const find = document.getElementById('find'), input = document.getElementById('find-input')
  const list = document.getElementById('find-results'), empty = document.getElementById('find-empty')
  let posts
  // A line of the post around the first word found, or its beginning
  const excerpt = (content, words, size = 150) => {
    const lower = content.toLowerCase(), at = Math.min(...words.map(w => lower.indexOf(w)).filter(i => i >= 0))
    let from = 0
    if (at !== Infinity && at > size - 30) from = content.indexOf(' ', at - 50) + 1
    if (from > at) from = at
    const part = content.slice(from, from + size), more = from + size < content.length
    return (from ? '…' : '') + (more ? part.replace(/\s+\S*$/, '') + '…' : part)
  }
  const show = () => {
    const words = input.value.toLowerCase().split(/\s+/).filter(Boolean)
    list.replaceChildren(); empty.textContent = ''
    if (!words.length || !posts) return
    const hits = posts.filter(p => words.every(w => p.text.includes(w)))
    for (const p of hits.slice(0, 20)) {
      const li = document.createElement('li'), a = document.createElement('a'), b = document.createElement('strong')
      a.href = p.url; b.textContent = p.title
      a.append(b, excerpt(p.content, words)); li.append(a); list.append(li)
    }
    if (!hits.length) empty.textContent = `No posts match “${input.value.trim()}”.`
  }
  const open = async () => {
    find.showModal(); input.select()
    if (posts) return
    try {
      const all = await (await fetch(list.dataset.index)).json()
      posts = all.map(p => {
        // The file has &amp; and the like in it
        const content = new DOMParser().parseFromString(p.content || '', 'text/html').body.textContent.replace(/\s+/g, ' ').trim()
        return { ...p, content, text: [p.title, p.categories, p.tags, content].join(' ').toLowerCase() }
      })
      show()
    } catch { empty.textContent = 'Search didn’t load. Check your connection and try again.' }
  }
  document.getElementById('find-open').addEventListener('click', open)
  input.addEventListener('input', show)
  find.addEventListener('click', e => { if (e.target === find) find.close() })
  // Return opens the first result instead of closing the window
  input.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); list.querySelector('a')?.click() } })
  addEventListener('keydown', e => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable
    if (!find.open && !typing && (e.key === '/' || (e.key === 'k' && (e.metaKey || e.ctrlKey)))) { e.preventDefault(); open() }
  })
}

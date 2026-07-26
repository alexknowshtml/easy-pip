const _ICON_CHEVRON_DOWN = '<svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>'
const _ICON_CHEVRON_UP = '<svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m18 15-6-6-6 6"/></svg>'
const _ICON_X = '<svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>'
const _BTN_STYLE = 'background:none;border:none;color:var(--fp-color);padding:4px;border-radius:6px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;opacity:.65;transition:background .15s,opacity .15s;line-height:1;flex-shrink:0;'

export default class FloatPlayer {
  constructor({
    videoId = null,
    src = null,
    trigger = null,
    adopt = null,
    scrollTrigger = null,
    padding = 16,
    paddingTop = null,
    corner = 'bottom-right',
    snap = true,
    label = null,
    placeholderText = '▶ Playing in floating window — tap to return',
    theme = {},
  } = {}) {
    this.videoId = videoId
    this.src = src
    this.padding = padding
    this.paddingTop = paddingTop ?? padding
    this.corner = corner
    this.snapEnabled = snap
    this.theme = theme
    this.label = label
    this.placeholderText = placeholderText
    this._open = false
    this._minimized = false
    this._dragging = false
    this._dragOffset = { x: 0, y: 0 }
    this._el = null
    this._mediaContainer = null
    this._mediaEl = null
    this._adoptMode = false
    this._adoptedEl = null
    this._adoptSource = null
    this._placeholder = null
    this._scrollTriggerEl = null
    this._build()

    // Resolve adopt element
    if (adopt) {
      this._adoptMode = true
      this._adoptSource = typeof adopt === 'string' ? document.querySelector(adopt) : adopt
    }

    // Bind scroll trigger if provided
    if (scrollTrigger) {
      this._scrollTriggerEl = typeof scrollTrigger === 'string' ? document.querySelector(scrollTrigger) : scrollTrigger
      this._bindScrollTrigger()
    } else if (trigger !== false) {
      // Only bind click trigger if scrollTrigger not used and trigger not explicitly disabled
      this._bindTrigger(trigger)
    }
  }

  _resolvedSrc() {
    if (this.src) return this.src
    if (this.videoId) return `https://www.youtube.com/embed/${this.videoId}?autoplay=1`
    return null
  }

  _isAudioSrc(src) {
    return /\.(mp3|m4a|ogg|wav|flac)(\?|$)/i.test(src)
  }

  _ensureMedia(isAudio) {
    const needed = isAudio ? 'AUDIO' : 'IFRAME'
    if (this._mediaEl && this._mediaEl.tagName === needed) return
    this._mediaContainer.innerHTML = ''
    if (isAudio) {
      const audio = document.createElement('audio')
      audio.controls = true
      Object.assign(audio.style, {
        width: '100%',
        display: 'block',
        padding: '12px',
        boxSizing: 'border-box',
      })
      this._mediaContainer.appendChild(audio)
      this._mediaEl = audio
    } else {
      const iframe = document.createElement('iframe')
      iframe.allowFullscreen = true
      iframe.allow = 'autoplay; encrypted-media'
      Object.assign(iframe.style, {
        width: '100%',
        display: 'block',
        border: 'none',
        aspectRatio: 'var(--fp-aspect-ratio, 16/9)',
      })
      this._mediaContainer.appendChild(iframe)
      this._mediaEl = iframe
    }
  }

  _build() {
    const el = document.createElement('div')
    el.className = 'yt-float'

    const defaults = {
      '--fp-bg': '#1a1a1a',
      '--fp-color': '#ccc',
      '--fp-radius': '8px',
      '--fp-width': '340px',
      '--fp-shadow': '0 4px 24px rgba(0,0,0,.5)',
      '--fp-aspect-ratio': '16/9',
    }
    Object.entries({ ...defaults, ...this.theme }).forEach(([k, v]) => el.style.setProperty(k, v))

    const labelText = this.label || '▶ Video'
    el.innerHTML = `
      <div class="yt-float-handle" style="padding:6px 10px;background:var(--fp-bg);cursor:grab;display:flex;align-items:center;gap:4px;">
        <span class="yt-float-label" style="font-size:12px;color:var(--fp-color);font-family:sans-serif;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;letter-spacing:.01em;">${labelText}</span>
        <button class="yt-float-minimize" aria-label="Minimize" style="${_BTN_STYLE}">${_ICON_CHEVRON_DOWN}</button>
        <button class="yt-float-close" aria-label="Close" style="${_BTN_STYLE}">${_ICON_X}</button>
      </div>
      <div class="yt-float-media"></div>
    `

    const _isRight = !this.corner || this.corner.includes('right')
    const _isTop = this.corner && this.corner.includes('top')
    Object.assign(el.style, {
      position: 'fixed',
      [_isRight ? 'right' : 'left']: this.padding + 'px',
      [_isTop ? 'top' : 'bottom']: (_isTop ? this.paddingTop : this.padding) + 'px',
      width: 'var(--fp-width)',
      borderRadius: 'var(--fp-radius)',
      boxShadow: 'var(--fp-shadow)',
      overflow: 'hidden',
      display: 'none',
      zIndex: '9999',
      userSelect: 'none',
    })

    document.body.appendChild(el)
    this._el = el
    this._mediaContainer = el.querySelector('.yt-float-media')

    el.querySelector('.yt-float-close').addEventListener('click', () => this.close())
    el.querySelector('.yt-float-minimize').addEventListener('click', () => this.minimize())

    el.querySelectorAll('.yt-float-minimize, .yt-float-close').forEach(btn => {
      btn.addEventListener('mouseenter', () => { btn.style.opacity = '1'; btn.style.background = 'rgba(255,255,255,0.12)' })
      btn.addEventListener('mouseleave', () => { btn.style.opacity = '.65'; btn.style.background = 'none' })
    })

    this._bindDrag(el.querySelector('.yt-float-handle'))
  }

  _buildPlaceholder() {
    if (this._placeholder) return this._placeholder
    const ph = document.createElement('div')
    ph.className = 'yt-float-placeholder'
    Object.assign(ph.style, {
      background: 'rgba(28,28,28,0.04)',
      border: '2px dashed rgba(28,28,28,0.18)',
      borderRadius: '4px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      color: 'rgba(28,28,28,0.4)',
      fontFamily: 'monospace',
      fontSize: '0.8em',
      cursor: 'pointer',
      minHeight: '3.5rem',
      margin: '1.5rem 0',
    })
    ph.textContent = this.placeholderText
    ph.addEventListener('click', () => {
      this.close()
      window.scrollTo({ top: 0, behavior: 'smooth' })
    })
    this._placeholder = ph
    return ph
  }

  _bindTrigger(trigger) {
    let btn
    if (typeof trigger === 'string') btn = document.querySelector(trigger)
    else if (trigger instanceof Element) btn = trigger
    if (!btn) {
      btn = document.createElement('button')
      btn.className = 'yt-float-trigger'
      btn.textContent = '▶ Watch'
      document.body.appendChild(btn)
    }
    btn.addEventListener('click', () => this.toggle())
  }

  _bindScrollTrigger() {
    if (!this._scrollTriggerEl) return
    const checkScroll = () => {
      if (this._open) {
        // Close when placeholder (or trigger element) comes back into view
        const checkEl = this._placeholder?.parentNode ? this._placeholder : this._scrollTriggerEl
        if (checkEl.getBoundingClientRect().top >= 0) this.close()
      } else {
        // Open when trigger scrolls above viewport
        if (this._scrollTriggerEl.getBoundingClientRect().top < 0) this.open()
      }
    }
    window.addEventListener('scroll', checkScroll, { passive: true })
  }

  _bindDrag(handle) {
    const onStart = (e) => {
      if (e.target.closest('button')) return
      const rect = this._el.getBoundingClientRect()
      const cx = e.touches ? e.touches[0].clientX : e.clientX
      const cy = e.touches ? e.touches[0].clientY : e.clientY
      this._dragOffset = { x: cx - rect.left, y: cy - rect.top }
      Object.assign(this._el.style, { left: rect.left + 'px', top: rect.top + 'px', right: 'auto', bottom: 'auto' })
      const media = this._mediaContainer.firstElementChild
      if (media) media.style.pointerEvents = 'none'
      handle.style.cursor = 'grabbing'
      this._dragging = true
    }

    const onMove = (e) => {
      if (!this._dragging) return
      if (e.cancelable) e.preventDefault()
      const cx = e.touches ? e.touches[0].clientX : e.clientX
      const cy = e.touches ? e.touches[0].clientY : e.clientY
      const rect = this._el.getBoundingClientRect()
      const x = Math.min(Math.max(0, cx - this._dragOffset.x), window.innerWidth - rect.width)
      const y = Math.min(Math.max(0, cy - this._dragOffset.y), window.innerHeight - rect.height)
      this._el.style.left = x + 'px'
      this._el.style.top = y + 'px'
    }

    const onEnd = () => {
      if (!this._dragging) return
      this._dragging = false
      const media = this._mediaContainer.firstElementChild
      if (media) media.style.pointerEvents = ''
      handle.style.cursor = 'grab'
      if (this.snapEnabled) this._snapToCorner()
    }

    handle.addEventListener('mousedown', onStart)
    handle.addEventListener('touchstart', onStart, { passive: true })
    document.addEventListener('mousemove', onMove)
    document.addEventListener('touchmove', onMove, { passive: false })
    document.addEventListener('mouseup', onEnd)
    document.addEventListener('touchend', onEnd)
  }

  _snapToCorner() {
    const rect = this._el.getBoundingClientRect()
    const toRight = (rect.left + rect.width / 2) > window.innerWidth / 2
    const toBottom = (rect.top + rect.height / 2) > window.innerHeight / 2
    const px = this.padding
    const pt = this.paddingTop
    const targetLeft = toRight ? window.innerWidth - rect.width - px : px
    const targetTop = toBottom ? window.innerHeight - rect.height - px : pt
    this._el.style.transition = 'left .22s cubic-bezier(.4,0,.2,1), top .22s cubic-bezier(.4,0,.2,1)'
    this._el.style.left = targetLeft + 'px'
    this._el.style.top = targetTop + 'px'
    setTimeout(() => { this._el.style.transition = '' }, 250)
  }

  open(videoIdOrSrc) {
    // Allow switching media even when open (for trigger mode)
    const alreadyOpen = this._open

    if (this._adoptMode && this._adoptSource && !alreadyOpen) {
      // Adopt mode: move existing element into pip (only on first open)
      const el = this._adoptSource.querySelector('video, audio, .plyr, iframe') || this._adoptSource.firstElementChild
      if (el) {
        this._adoptedEl = el
        const ph = this._buildPlaceholder()
        this._adoptSource.parentNode.insertBefore(ph, this._adoptSource)
        this._adoptSource.style.display = 'none'
        this._mediaContainer.appendChild(el)
        // Update label based on element type
        const labelEl = this._el.querySelector('.yt-float-label')
        if (labelEl && !this.label) {
          labelEl.textContent = el.tagName === 'AUDIO' ? '♪ Audio' : '▶ Video'
        }
      }
    } else if (!this._adoptMode) {
      // Create mode: build iframe/audio from src
      if (videoIdOrSrc) {
        if (videoIdOrSrc.includes('://') || videoIdOrSrc.startsWith('//')) {
          this.src = videoIdOrSrc
          this.videoId = null
        } else {
          this.videoId = videoIdOrSrc
          this.src = null
        }
      }
      const resolved = this._resolvedSrc()
      if (resolved) {
        const isAudio = this._isAudioSrc(resolved)
        this._ensureMedia(isAudio)
        this._mediaEl.src = resolved
        const labelEl = this._el.querySelector('.yt-float-label')
        if (labelEl && !this.label) labelEl.textContent = isAudio ? '♪ Audio' : '▶ Video'
      }
    }

    if (this._minimized) this.minimize()
    this._el.style.display = 'block'
    this._open = true
  }

  close() {
    if (!this._open) return

    if (this._adoptMode && this._adoptedEl) {
      // Return adopted element to its source
      this._adoptSource.appendChild(this._adoptedEl)
      this._adoptSource.style.display = ''
      if (this._placeholder?.parentNode) {
        this._placeholder.parentNode.removeChild(this._placeholder)
      }
      this._adoptedEl = null
    } else {
      // Clear created media
      if (this._mediaEl) {
        if (this._mediaEl.tagName === 'AUDIO') this._mediaEl.pause()
        this._mediaEl.src = ''
      }
    }

    this._el.style.display = 'none'
    this._open = false

    if (this._minimized) {
      this._minimized = false
      const media = this._mediaContainer.firstElementChild
      if (media) media.style.display = ''
      const btn = this._el.querySelector('.yt-float-minimize')
      btn.textContent = '▼'
      btn.setAttribute('aria-label', 'Minimize')
    }
  }

  minimize() {
    this._minimized = !this._minimized
    const media = this._mediaContainer.firstElementChild
    if (media) media.style.display = this._minimized ? 'none' : ''
    const btn = this._el.querySelector('.yt-float-minimize')
    btn.innerHTML = this._minimized ? _ICON_CHEVRON_UP : _ICON_CHEVRON_DOWN
    btn.setAttribute('aria-label', this._minimized ? 'Expand' : 'Minimize')
  }

  setLabel(text) {
    const labelEl = this._el.querySelector('.yt-float-label')
    if (labelEl) labelEl.textContent = text
  }

  setTheme(vars) {
    Object.entries(vars).forEach(([k, v]) => this._el.style.setProperty(k, v))
  }

  toggle(videoIdOrSrc) {
    this._open ? this.close() : this.open(videoIdOrSrc)
  }

  destroy() {
    this._el.remove()
    if (this._placeholder?.parentNode) this._placeholder.remove()
  }
}

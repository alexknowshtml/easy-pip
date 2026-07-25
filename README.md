# easy-pip

A draggable, snap-to-corner floating video widget. Zero dependencies.

**[Demo →](./demo.html)**

## Features

- Drag to reposition, snaps to nearest corner on release
- Minimize to title bar (audio keeps playing)
- Touch support (iOS + Android)
- Works with YouTube, Vimeo, Loom, or any iframe URL
- **Scroll-triggered mode**: pip opens when element scrolls out of view
- **Adopt mode**: moves existing DOM element (no rebuffering) instead of creating iframe
- Themeable via CSS custom properties

## Install

```html
<script type="module">
  import FloatPlayer from 'https://cdn.jsdelivr.net/gh/alexknowshtml/easy-pip/float-player.js'
</script>
```

Or clone/download `float-player.js` — no build step required.

## Usage

### Mode 1: Trigger Button (original)

Click a button to open a YouTube embed in pip.

```js
import FloatPlayer from './float-player.js'

const player = new FloatPlayer({
  videoId: 'dQw4w9WgXcQ',
  trigger: '#watch-btn',
})
```

### Mode 2: Scroll-Triggered Adopt

The video floats into pip when scrolled out of view, returns when scrolled back. The DOM element is physically moved — no rebuffering.

```js
new FloatPlayer({
  adopt: '#video-container',
  scrollTrigger: '#video-container',
  paddingTop: 56,  // clear fixed headers/buttons
  label: 'Meeting Recording',
})
```

### Mode 3: Trigger + Adopt (hybrid)

Click a button to float an existing video element.

```js
new FloatPlayer({
  adopt: '#my-player',
  trigger: '#pip-btn',
})
```

## Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `videoId` | string | `null` | YouTube video ID (builds embed URL automatically) |
| `src` | string | `null` | Raw iframe src — any provider (overrides `videoId`) |
| `trigger` | string \| Element | `null` | CSS selector or DOM element for click-to-open |
| `adopt` | string \| Element | `null` | Existing element to move into pip (preserves playback) |
| `scrollTrigger` | string \| Element | `null` | Open pip when this scrolls above viewport |
| `padding` | number | `16` | Corner padding in px (sides and bottom) |
| `paddingTop` | number | same as `padding` | Top edge padding (use to clear fixed headers) |
| `snap` | boolean | `true` | Snap to nearest corner on drag end |
| `label` | string | auto | Custom pip header text (auto-detects "Video"/"Audio") |
| `placeholderText` | string | `'▶ Playing in floating window — tap to return'` | Placeholder shown where adopted element was |
| `theme` | object | `{}` | CSS variable overrides (see Theming) |

## Methods

```js
player.open('videoId')                          // YouTube ID
player.open('https://player.vimeo.com/...')     // raw src URL
player.close()                                  // close and return adopted element
player.minimize()                               // toggle minimize (audio continues)
player.toggle()                                 // toggle open/closed
player.setLabel('New Title')                    // update header text
player.destroy()                                // remove from DOM
```

## Theming

Override CSS custom properties via the `theme` option or by targeting `.yt-float` in CSS:

```js
new FloatPlayer({
  videoId: '...',
  theme: {
    '--fp-bg': '#0f172a',      // handle background
    '--fp-color': '#94a3b8',   // handle text/icon color
    '--fp-radius': '12px',     // border radius
    '--fp-width': '280px',     // widget width
    '--fp-shadow': '0 8px 32px rgba(0,0,0,.6)',
    '--fp-aspect-ratio': '16/9', // video aspect ratio
  }
})
```

## How it works

**Trigger mode**: `iframe.src` is injected on open, cleared on close.

**Adopt mode**: The existing `<video>`, `<audio>`, or player element is physically moved into the pip container. A placeholder is inserted at the original location. On close, the element is moved back. This preserves playback state — no rebuffering.

**Scroll trigger**: Uses a passive scroll listener. Opens when the trigger element's top crosses above viewport; closes when the placeholder comes back into view.

**Drag**: Reads `getBoundingClientRect()`, writes `left`/`top` in px. `pointer-events: none` on media during drag.

**Snap**: Calculates target corner, animates with `cubic-bezier(.4,0,.2,1)`. Uses `paddingTop` for top corners, `padding` for bottom.

## License

MIT

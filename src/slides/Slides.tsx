import { Fragment, useEffect, useState, type ReactNode } from 'react'
import slidesData from '../data/slides.json'

type Block =
  | { type: 'lead'; text: string }
  | { type: 'p'; text: string; className?: string }
  | { type: 'ul'; items: string[] }
  | { type: 'code'; lines: string[] }
  | { type: 'flow'; steps: { label: string; note?: string }[] }
  | { type: 'table'; rows: { header: string; text: string }[] }
  | { type: 'image'; src: string; alt: string }

interface Slide {
  title: string
  blocks: Block[]
}

const slides = slidesData as Slide[]

const Code = ({ children }: { children: string }) => <pre className="code">{children}</pre>

// Inline markup: **bold**, *italic*, `code`, [link](href)
const INLINE = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/

function Inline({ text }: { text: string }) {
  return (
    <>
      {text.split(INLINE).map((part, i) => {
        if (i % 2 === 0) return part
        if (part.startsWith('**')) return <b key={i}>{part.slice(2, -2)}</b>
        if (part.startsWith('`')) return <code key={i}>{part.slice(1, -1)}</code>
        if (part.startsWith('*')) return <i key={i}>{part.slice(1, -1)}</i>
        const [, label, href] = part.match(/^\[(.+)\]\((.+)\)$/)!
        return <a key={i} href={href}>{label}</a>
      })}
    </>
  )
}

function renderBlock(block: Block, key: number): ReactNode {
  switch (block.type) {
    case 'lead':
      return <p key={key} className="lead"><Inline text={block.text} /></p>
    case 'p':
      return <p key={key} className={block.className}><Inline text={block.text} /></p>
    case 'ul':
      return <ul key={key}>{block.items.map((item, i) => <li key={i}><Inline text={item} /></li>)}</ul>
    case 'code':
      return <Code key={key}>{block.lines.join('\n')}</Code>
    case 'flow':
      return (
        <div key={key} className="flow">
          {block.steps.map((step, i) => (
            <Fragment key={i}>
              {i > 0 && <span>→</span>}
              <div>{step.label}{step.note && <small>{step.note}</small>}</div>
            </Fragment>
          ))}
        </div>
      )
    case 'image':
      return <img key={key} src={import.meta.env.BASE_URL + block.src.replace(/^\//, '')} alt={block.alt} />
    case 'table':
      return (
        <table key={key}>
          <tbody>
            {block.rows.map((row, i) => (
              <tr key={i}><th>{row.header}</th><td><Inline text={row.text} /></td></tr>
            ))}
          </tbody>
        </table>
      )
  }
}

const styles = `
.deck { position: fixed; inset: 0; background: #0a1628; color: #e0f0ff; font-family: system-ui, sans-serif;
  display: flex; flex-direction: column; justify-content: center; padding: 0 8vw; box-sizing: border-box; }
.deck h1 { font-size: clamp(28px, 4vw, 52px); margin: 0 0 4vh; letter-spacing: 1px; }
.deck .content { font-size: clamp(16px, 2vw, 26px); line-height: 1.5; max-width: 1100px; }
.deck ul { padding-left: 1.2em; } .deck li { margin-bottom: 0.6em; }
.deck code { background: #11263f; padding: 1px 6px; border-radius: 4px; color: #8fd0ff; }
.deck a { color: #8fd0ff; }
.deck img { display: block; max-width: 100%; max-height: 40vh; margin: 0 0 3vh; border-radius: 8px; border: 1px solid #1a3a5c; }
.deck .content.split { max-width: none; display: grid; grid-template-columns: 1fr 1fr; gap: 4vw; align-items: center; }
.deck .media { justify-self: end; }
.deck .media img { max-height: 60vh; margin: 0; }
.deck .muted { color: #6a9dc0; font-size: 0.8em; }
.deck .lead { font-size: 1.4em; }
.deck .code { background: #07101d; border: 1px solid #1a3a5c; border-radius: 8px; padding: 16px 20px;
  font-family: ui-monospace, monospace; font-size: 0.7em; line-height: 1.45; overflow-x: auto; color: #cfe8ff; }
.deck table { border-collapse: collapse; font-size: 0.85em; }
.deck th { text-align: left; color: #8fd0ff; padding: 8px 24px 8px 0; white-space: nowrap; vertical-align: top; }
.deck td { padding: 8px 0; }
.deck .flow { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; margin-bottom: 4vh; font-size: 0.8em; }
.deck .flow div { background: #11263f; border: 1px solid #1a3a5c; border-radius: 8px; padding: 12px 16px; text-align: center; }
.deck .flow small { display: block; color: #6a9dc0; font-size: 0.7em; margin-top: 4px; }
.deck .footer { position: absolute; bottom: 16px; left: 0; right: 0; display: flex; justify-content: center; gap: 16px;
  align-items: center; font-size: 13px; color: #6a9dc0; }
.deck .footer button { background: none; border: 1px solid #1a3a5c; color: #8fd0ff; border-radius: 6px; padding: 4px 12px; cursor: pointer; }
.deck .bar { position: absolute; top: 0; left: 0; height: 3px; background: #4aa3e0; transition: width .2s; }
`

function indexFromHash(): number {
  const n = Number(window.location.hash.split('/')[2])
  return Number.isInteger(n) ? Math.min(Math.max(n - 1, 0), slides.length - 1) : 0
}

export default function Slides() {
  const [index, setIndex] = useState(indexFromHash)

  const go = (i: number) => {
    const next = Math.min(Math.max(i, 0), slides.length - 1)
    setIndex(next)
    window.history.replaceState(null, '', `#/slides/${next + 1}`)
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (['ArrowRight', 'PageDown', ' '].includes(e.key)) go(index + 1)
      else if (['ArrowLeft', 'PageUp'].includes(e.key)) go(index - 1)
      else if (e.key === 'Home') go(0)
      else if (e.key === 'End') go(slides.length - 1)
      else if (e.key === 'f') document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const slide = slides[index]
  const hasImage = slide.blocks.some(block => block.type === 'image')

  return (
    <div className="deck">
      <style>{styles}</style>
      <div className="bar" style={{ width: `${((index + 1) / slides.length) * 100}%` }} />
      {!hasImage && <h1>{slide.title}</h1>}
      <div className={hasImage ? 'content split' : 'content'}>
        <div>
          {hasImage && <h1>{slide.title}</h1>}
          {slide.blocks.map((block, i) => block.type !== 'image' && renderBlock(block, i))}
        </div>
        {hasImage && <div className="media">{slide.blocks.map((block, i) => block.type === 'image' && renderBlock(block, i))}</div>}
      </div>
      <div className="footer">
        <button onClick={() => go(index - 1)} disabled={index === 0}>←</button>
        <span>{index + 1} / {slides.length}</span>
        <button onClick={() => go(index + 1)} disabled={index === slides.length - 1}>→</button>
      </div>
    </div>
  )
}

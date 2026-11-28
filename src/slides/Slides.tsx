import { useEffect, useState, type ReactNode } from 'react'

interface Slide {
  title: string
  body: ReactNode
}

const Code = ({ children }: { children: string }) => <pre className="code">{children}</pre>

const slides: Slide[] = [
  {
    title: 'Canal Flow Visualizer',
    body: (
      <>
        <p className="lead">Animated Dutch waterways in the browser with WebGL</p>
        <p className="muted">React · TypeScript · Vite · React Three Fiber · Three.js</p>
        <p className="muted">Arrow keys or click to navigate · F for fullscreen · <a href="#/">back to the app</a></p>
      </>
    ),
  },
  {
    title: 'What is WebGL?',
    body: (
      <ul>
        <li>A JavaScript API for drawing on the <b>GPU</b>, straight from a <code>&lt;canvas&gt;</code></li>
        <li>Based on OpenGL ES; built into every modern browser, no plugins</li>
        <li>You do not draw shapes: you send <b>buffers of numbers</b> and <b>small programs</b> (shaders)</li>
        <li>The GPU runs those programs on thousands of vertices and pixels in parallel</li>
      </ul>
    ),
  },
  {
    title: 'The rendering pipeline',
    body: (
      <>
        <div className="flow">
          <div>Vertices<small>positions, UVs</small></div>
          <span>→</span>
          <div>Vertex shader<small>runs per vertex</small></div>
          <span>→</span>
          <div>Rasterizer<small>triangles → pixels</small></div>
          <span>→</span>
          <div>Fragment shader<small>runs per pixel</small></div>
          <span>→</span>
          <div>Screen</div>
        </div>
        <p>Shaders are written in <b>GLSL</b>. <b>Uniforms</b> are values set from JavaScript (for example <code>time</code>); <b>varyings</b> pass data from vertex to fragment shader.</p>
      </>
    ),
  },
  {
    title: 'Why not raw WebGL?',
    body: (
      <>
        <p>Raw WebGL is powerful but verbose. Drawing one triangle needs:</p>
        <ul>
          <li>Compiling and linking shader programs by hand</li>
          <li>Creating, binding and filling buffers and attributes</li>
          <li>Writing your own matrices, camera, resize and render loop</li>
        </ul>
        <p>A library handles this plumbing, so we can focus on the map and the shader.</p>
      </>
    ),
  },
  {
    title: 'Why this setup?',
    body: (
      <table>
        <tbody>
          <tr><th>Three.js</th><td>The standard WebGL library: geometry, cameras, textures, <code>ShaderMaterial</code></td></tr>
          <tr><th>React Three Fiber</th><td>Describe the scene as React components; mouse events, <code>useFrame</code> loop and resize are built in</td></tr>
          <tr><th>drei</th><td>Ready-made helpers, such as <code>OrbitControls</code> for pan and zoom</td></tr>
          <tr><th>TypeScript</th><td>Typed uniforms, props and GeoJSON data catch mistakes early</td></tr>
          <tr><th>Vite</th><td>Instant dev server; a small plugin lets us import <code>.geojson</code> directly</td></tr>
          <tr><th>Custom GLSL</th><td>Full control over the water look, and the main WebGL learning goal</td></tr>
        </tbody>
      </table>
    ),
  },
  {
    title: 'Build, step 1: the data',
    body: (
      <>
        <ul>
          <li>Rijkswaterstaat <i>Vaargeulen West-Nederland Zuid</i>: 45 polygons, 20 named waterways</li>
          <li>Downloaded as GeoJSON in <b>RD New</b> (EPSG:28992): flat, in metres</li>
          <li><code>utils/waterways.ts</code> loads it and adds color, flow speed and legend</li>
        </ul>
        <p className="muted">Flow speed and direction are placeholders: the dataset has no flow information.</p>
      </>
    ),
  },
  {
    title: 'Build, step 2: coordinates',
    body: (
      <>
        <p>RD New is already flat (x = east, y = north), so no projection maths is needed. We only recenter and scale: <b>1 scene unit = 1 km</b>.</p>
        <Code>{`export function rdToLocal(x, y, centerX, centerY) {
  return [(x - centerX) / 1000, (y - centerY) / 1000]
}`}</Code>
        <p className="muted"><code>utils/projection.ts</code></p>
      </>
    ),
  },
  {
    title: 'Build, step 3: polygons to triangles',
    body: (
      <>
        <p>The GPU only draws triangles. <code>ShapeGeometry</code> triangulates each polygon, including holes (islands), and sets every vertex's UV to its own XY position.</p>
        <Code>{`const shape = new THREE.Shape(toVectors(outer))
shape.holes = holes.map(r => new THREE.Path(toVectors(r)))

return new THREE.ShapeGeometry(shapes)`}</Code>
        <p className="muted"><code>utils/polygonToGeometry.ts</code></p>
      </>
    ),
  },
  {
    title: 'Build, step 4: the vertex shader',
    body: (
      <>
        <p>Minimal: pass the UV on and move the vertex into clip space.</p>
        <Code>{`varying vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix
              * vec4(position, 1.0);
}`}</Code>
        <p className="muted"><code>shaders/water.ts</code></p>
      </>
    ),
  },
  {
    title: 'Build, step 5: the fragment shader',
    body: (
      <>
        <p>Every pixel measures its distance along the flow direction, shifted by <code>time</code>, then feeds it to sine waves.</p>
        <Code>{`float along = dot(vUv, flowDir);
float flowU = along - time * flowSpeed * 0.25;

float wave1 = sin(flowU * 18.0 + time * 1.8) * 0.5 + 0.5;
float wave2 = sin(flowU * 11.0 - time * 1.2 + 2.1) * 0.5 + 0.5;
float pattern = wave1 * 0.5 + wave2 * 0.3 + ripple * 0.2;

col = mix(deepColor, shallowColor, pattern);`}</Code>
        <p className="muted">Bigger <code>flowSpeed</code> means the pattern moves faster downstream.</p>
      </>
    ),
  },
  {
    title: 'Build, step 6: mesh and animation',
    body: (
      <>
        <p><code>CanalMesh</code> combines geometry and <code>ShaderMaterial</code>. One <code>useFrame</code> callback advances the <code>time</code> uniform every frame.</p>
        <Code>{`useFrame((_, delta) => {
  u.time.value += delta      // no React re-render
  u.highlight.value = selected ? 1 : 0
  u.dim.value = dimmed ? 1 : 0
})`}</Code>
        <p className="muted"><code>CanalLayer</code> renders one <code>CanalMesh</code> per waterway.</p>
      </>
    ),
  },
  {
    title: 'Build, step 7: scene and basemap',
    body: (
      <ul>
        <li><code>Scene.tsx</code>: R3F <code>Canvas</code>, a perspective camera looking straight down, pan/zoom controls (rotation off)</li>
        <li><code>BaseMap.tsx</code>: PDOK WMTS tiles in the same RD New grid, drawn as textured planes under the water</li>
        <li>Because the tile grid and the data share one coordinate system, they line up without conversion</li>
      </ul>
    ),
  },
  {
    title: 'Build, step 8: interaction',
    body: (
      <ul>
        <li>Click a mesh (R3F raycasting) or a legend entry to select a waterway</li>
        <li>Selection state lives in <code>App.tsx</code> and flows down as props</li>
        <li>The selected waterway brightens, the others fade, and a panel shows class, CEMT class and area</li>
      </ul>
    ),
  },
  {
    title: 'Pipeline in one picture',
    body: (
      <Code>{`vaargeulen.geojson   (polygons, RD New metres)
   ↓  rdToLocal()
scene XY             (1 unit = 1 km)
   ↓  ShapeGeometry
triangles + UVs
   ↓  ShaderMaterial + time uniform
animated water       (PDOK tiles underneath)
   ↓  useFrame, 60 times per second
screen`}</Code>
    ),
  },
  {
    title: 'Next steps',
    body: (
      <ul>
        <li>Replace placeholder flow with real flow or water-level data</li>
        <li>Use a flow-direction field instead of one direction per waterway</li>
        <li>Dynamic tile loading for zooming in further</li>
      </ul>
    ),
  },
]

const styles = `
.deck { position: fixed; inset: 0; background: #0a1628; color: #e0f0ff; font-family: system-ui, sans-serif;
  display: flex; flex-direction: column; justify-content: center; padding: 0 8vw; box-sizing: border-box; }
.deck h1 { font-size: clamp(28px, 4vw, 52px); margin: 0 0 4vh; letter-spacing: 1px; }
.deck .content { font-size: clamp(16px, 2vw, 26px); line-height: 1.5; max-width: 1100px; }
.deck ul { padding-left: 1.2em; } .deck li { margin-bottom: 0.6em; }
.deck code { background: #11263f; padding: 1px 6px; border-radius: 4px; color: #8fd0ff; }
.deck a { color: #8fd0ff; }
.deck .muted { color: #6a9dc0; font-size: 0.8em; }
.deck .lead { font-size: 1.4em; }
.deck .code { background: #07101d; border: 1px solid #1a3a5c; border-radius: 8px; padding: 16px 20px;
  font-family: ui-monospace, monospace; font-size: 0.7em; line-height: 1.45; overflow-x: auto; color: #cfe8ff; }
.deck table { border-collapse: collapse; font-size: 0.85em; }
.deck th { text-align: left; color: #8fd0ff; padding: 8px 24px 8px 0; white-space: nowrap; vertical-align: top; }
.deck td { padding: 8px 0; }
.deck .flow { display: flex; align-items: center; gap: 12px; margin-bottom: 4vh; font-size: 0.8em; }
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

  return (
    <div className="deck">
      <style>{styles}</style>
      <div className="bar" style={{ width: `${((index + 1) / slides.length) * 100}%` }} />
      <h1>{slide.title}</h1>
      <div className="content">{slide.body}</div>
      <div className="footer">
        <button onClick={() => go(index - 1)} disabled={index === 0}>←</button>
        <span>{index + 1} / {slides.length}</span>
        <button onClick={() => go(index + 1)} disabled={index === slides.length - 1}>→</button>
      </div>
    </div>
  )
}

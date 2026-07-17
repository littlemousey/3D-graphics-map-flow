/**
 * Water shader pair for canal visualization.
 *
 * The vertex shader is intentionally minimal — it just passes the UV
 * coordinates to the fragment shader and positions the vertex in clip space.
 *
 * The fragment shader does all the visual work: it uses the UV.x coordinate
 * (which runs 0→1 along the canal) combined with a `time` uniform to shift
 * the wave pattern every frame, creating the illusion of flowing water.
 */

export const waterVertexShader = /* glsl */ `
  // vUv is a "varying" — a value passed FROM the vertex shader TO the fragment
  // shader. Every fragment between two vertices gets an interpolated value.
  varying vec2 vUv;

  void main() {
    vUv = uv;

    // Standard Three.js transform:
    // projectionMatrix × modelViewMatrix × position → clip space
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

export const waterFragmentShader = /* glsl */ `
  // Uniforms are values set from JavaScript, constant for the whole draw call.
  uniform float time;       // seconds since start — drives animation
  uniform vec3  waterColor; // base color of this canal
  uniform float flowSpeed;  // how fast this canal flows

  // Received from the vertex shader (interpolated across the surface)
  varying vec2 vUv;

  void main() {
    // --- Flow animation ---
    // Shift U backward over time so the pattern appears to move "downstream".
    // Higher flowSpeed → pattern moves faster.
    float flowU = vUv.x - time * flowSpeed * 0.25;

    // --- Wave layers ---
    // Two sine waves at different frequencies and speeds create a richer look
    // than a single wave. Both run along the flow (U) direction.
    float wave1 = sin(flowU * 18.0 + time * 1.8) * 0.5 + 0.5;
    float wave2 = sin(flowU * 11.0 - time * 1.2 + 2.1) * 0.5 + 0.5;

    // A slower ripple that runs across the canal (V direction)
    float ripple = sin(vUv.y * 6.0 + flowU * 4.0 + time * 0.8) * 0.5 + 0.5;

    // Blend the three patterns together
    float pattern = wave1 * 0.5 + wave2 * 0.3 + ripple * 0.2;

    // --- Edge shading ---
    // abs(vUv.y * 2.0 - 1.0) is 0 at center, 1 at edges.
    // This darkens the canal banks slightly, giving depth.
    float edgeFactor = 1.0 - pow(abs(vUv.y * 2.0 - 1.0), 2.5) * 0.35;

    // --- Color mixing ---
    // Deep color (darker), shallow/crest color (brighter)
    vec3 deepColor    = waterColor * 0.65;
    vec3 shallowColor = waterColor + vec3(0.08, 0.14, 0.08);

    vec3 col = mix(deepColor, shallowColor, pattern) * edgeFactor;

    // --- Highlight streak ---
    // Rare bright flashes that travel along the canal — sun reflection effect.
    float highlight = pow(max(0.0, sin(flowU * 40.0 + time * 5.0)), 12.0) * 0.4;
    col += vec3(highlight * (1.0 - abs(vUv.y * 2.0 - 1.0)));

    gl_FragColor = vec4(col, 0.92);
  }
`

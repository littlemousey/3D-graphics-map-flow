/**
 * Water shader pair for canal visualization.
 *
 * The vertex shader is intentionally minimal — it just passes the UV
 * coordinates to the fragment shader and positions the vertex in clip space.
 *
 * The fragment shader does all the visual work: it treats vUv as scene XY
 * (km), projects it onto the `flowDir` uniform, and shifts the wave pattern
 * with a `time` uniform every frame, creating the illusion of flowing water.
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
  uniform vec2  flowDir;    // unit vector the water flows along (scene XY)
  uniform float highlight;  // 1 when this waterway is selected
  uniform float dim;        // 1 when another waterway is selected

  // Received from the vertex shader (interpolated across the surface)
  varying vec2 vUv;

  void main() {
    // --- Flow animation ---
    // Distance along the flow direction, shifted over time so the pattern
    // appears to move "downstream". Higher flowSpeed → pattern moves faster.
    vec2 across = vec2(-flowDir.y, flowDir.x);
    float along = dot(vUv, flowDir);
    float flowU = along - time * flowSpeed * 0.25;

    // --- Wave layers ---
    // Two sine waves at different frequencies and speeds create a richer look
    // than a single wave. Both run along the flow (U) direction.
    float wave1 = sin(flowU * 18.0 + time * 1.8) * 0.5 + 0.5;
    float wave2 = sin(flowU * 11.0 - time * 1.2 + 2.1) * 0.5 + 0.5;

    // A slower ripple that runs across the flow
    float ripple = sin(dot(vUv, across) * 6.0 + flowU * 4.0 + time * 0.8) * 0.5 + 0.5;

    // Blend the three patterns together
    float pattern = wave1 * 0.5 + wave2 * 0.3 + ripple * 0.2;

    // --- Color mixing ---
    // Deep color (darker), shallow/crest color (brighter)
    vec3 deepColor    = waterColor * 0.65;
    vec3 shallowColor = waterColor + vec3(0.08, 0.14, 0.08);

    vec3 col = mix(deepColor, shallowColor, pattern);

    // --- Highlight streak ---
    // Rare bright flashes that travel along the flow — sun reflection effect.
    float highlight = pow(max(0.0, sin(flowU * 40.0 + time * 5.0)), 12.0) * 0.4;
    col += vec3(highlight);

    col = mix(col, vec3(1.0), highlight * 0.35);

    gl_FragColor = vec4(col, mix(0.92, 0.35, dim));
  }
`

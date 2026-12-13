import { DOMAIN_CLUSTER_LIST } from './constellationLayout';

export interface ConstellationShaderCamera {
  camX: number;
  camY: number;
  zoom: number;
  tiltX: number;
  tiltY: number;
  timeSec: number;
  reducedMotion: boolean;
}

const VERTEX_SHADER = `
  attribute vec2 a_pos;
  varying vec2 v_uv;
  void main() {
    v_uv = a_pos * 0.5 + 0.5;
    gl_Position = vec4(a_pos, 0.0, 1.0);
  }
`;

/**
 * Deep Museum Planetarium Sky Shader:
 * - Midnight indigo-obsidian celestial dome with subtle warm brass horizon vignette
 * - Five domain star-cluster nebulae projected directly from live camera coordinates
 * - Three parallax layers of crisp background micro-stars (analytic hash, zero textures)
 * - Ultra-clean, restrained astronomical clarity (never noisy particle soup!)
 */
const FRAGMENT_SHADER = `
  precision highp float;
  varying vec2 v_uv;

  uniform vec2 u_res;
  uniform vec2 u_cam;
  uniform float u_zoom;
  uniform vec2 u_tilt;
  uniform float u_time;
  uniform float u_motion;
  uniform vec4 u_clusters[5];
  uniform vec3 u_colors[5];
  uniform float u_activity[5];

  float hash21(vec2 p) {
    p = fract(p * vec2(234.34, 435.345));
    p += dot(p, p + 34.23);
    return fract(p.x * p.y);
  }

  float starField(vec2 uv, float scale, float density, float parallax, float seedOffset) {
    vec2 shifted = uv * scale + u_cam * parallax * 0.0018 + u_tilt * parallax * 0.12 + seedOffset;
    vec2 gv = fract(shifted) - 0.5;
    vec2 id = floor(shifted);
    float rnd = hash21(id);
    if (rnd < density) return 0.0;
    vec2 off = vec2(hash21(id + 11.7) - 0.5, hash21(id + 27.3) - 0.5) * 0.68;
    float d = length(gv - off);
    float twinkle = 0.72 + 0.28 * sin(u_time * (0.9 + fract(rnd * 19.3) * 1.6) * u_motion + rnd * 62.83);
    float core = smoothstep(0.085, 0.0, d);
    return core * core * twinkle * (0.35 + 0.65 * fract(rnd * 73.1));
  }

  void main() {
    vec2 fragPx = vec2(v_uv.x * u_res.x, (1.0 - v_uv.y) * u_res.y);
    vec2 centered = (fragPx - u_res * 0.5);
    float minDim = max(1.0, min(u_res.x, u_res.y));
    vec2 aspectUv = centered / minDim;

    // World coordinate matching our 2D observatory projection
    vec2 world = centered / max(0.2, u_zoom) + u_cam;

    // Deep midnight observatory dome gradient
    float radial = length(aspectUv);
    vec3 skyTop = vec3(0.036, 0.052, 0.095);
    vec3 skyMid = vec3(0.056, 0.078, 0.132);
    vec3 skyEdge = vec3(0.028, 0.036, 0.064);
    vec3 col = mix(skyMid, skyTop, smoothstep(0.0, 0.75, v_uv.y));
    col = mix(col, skyEdge, smoothstep(0.35, 1.05, radial));

    // Faint galactic milky-way diagonal ribbon across the observatory
    float diag = dot(aspectUv + u_cam * 0.00018, normalize(vec2(0.55, 0.83)));
    float band = exp(-diag * diag * 7.5) * 0.055;
    col += vec3(0.45, 0.54, 0.78) * band;

    // Five domain star-cluster nebulae (brighten subtly as the player discovers stars in each cluster)
    for (int i = 0; i < 5; i++) {
      vec2 cPos = u_clusters[i].xy;
      float cRad = u_clusters[i].z;
      vec2 delta = (world - cPos) / vec2(cRad * 1.28, cRad * 0.96);
      float d2 = dot(delta, delta);
      float breath = 1.0 + 0.045 * sin(u_time * 0.42 * u_motion + float(i) * 1.4);
      float nebula = exp(-d2 * 1.42) * breath;
      float innerCore = exp(-d2 * 4.4) * 0.35;
      float boost = 0.11 + u_activity[i] * 0.17;
      col += u_colors[i] * (nebula + innerCore) * boost;
    }

    // Three delicate parallax background dust-star layers
    float sFar  = starField(aspectUv, 34.0, 0.915, 0.18, 1.7);
    float sMid  = starField(aspectUv, 22.0, 0.942, 0.34, 9.3);
    float sNear = starField(aspectUv, 14.0, 0.965, 0.55, 21.1);
    col += vec3(0.76, 0.84, 0.98) * sFar * 0.42;
    col += vec3(0.95, 0.89, 0.76) * sMid * 0.52;
    col += vec3(0.86, 0.94, 1.00) * sNear * 0.45;

    // Gentle warm brass astrolabe rim vignette
    float rim = smoothstep(0.62, 1.18, radial);
    col = mix(col, vec3(0.022, 0.026, 0.042), rim * 0.58);

    gl_FragColor = vec4(col, 1.0);
  }
`;

function compileShader(gl: WebGLRenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export class ConstellationSkyWebGL {
  private gl: WebGLRenderingContext;
  private program: WebGLProgram;
  private buffer: WebGLBuffer;
  private uniforms: {
    res: WebGLUniformLocation | null;
    cam: WebGLUniformLocation | null;
    zoom: WebGLUniformLocation | null;
    tilt: WebGLUniformLocation | null;
    time: WebGLUniformLocation | null;
    motion: WebGLUniformLocation | null;
    clusters: WebGLUniformLocation | null;
    colors: WebGLUniformLocation | null;
    activity: WebGLUniformLocation | null;
  };
  private clusterVec = new Float32Array(20);
  private colorVec = new Float32Array(15);

  private constructor(gl: WebGLRenderingContext, program: WebGLProgram, buffer: WebGLBuffer) {
    this.gl = gl;
    this.program = program;
    this.buffer = buffer;

    DOMAIN_CLUSTER_LIST.forEach((c, idx) => {
      this.clusterVec[idx * 4 + 0] = c.cx;
      this.clusterVec[idx * 4 + 1] = c.cy;
      this.clusterVec[idx * 4 + 2] = c.radius;
      this.clusterVec[idx * 4 + 3] = 0;

      this.colorVec[idx * 3 + 0] = c.rgb[0];
      this.colorVec[idx * 3 + 1] = c.rgb[1];
      this.colorVec[idx * 3 + 2] = c.rgb[2];
    });

    this.uniforms = {
      res: gl.getUniformLocation(program, 'u_res'),
      cam: gl.getUniformLocation(program, 'u_cam'),
      zoom: gl.getUniformLocation(program, 'u_zoom'),
      tilt: gl.getUniformLocation(program, 'u_tilt'),
      time: gl.getUniformLocation(program, 'u_time'),
      motion: gl.getUniformLocation(program, 'u_motion'),
      clusters: gl.getUniformLocation(program, 'u_clusters[0]'),
      colors: gl.getUniformLocation(program, 'u_colors[0]'),
      activity: gl.getUniformLocation(program, 'u_activity[0]'),
    };
  }

  public static create(canvas: HTMLCanvasElement): ConstellationSkyWebGL | null {
    let gl: WebGLRenderingContext | null = null;
    try {
      gl = canvas.getContext('webgl', {
        alpha: false,
        antialias: false,
        depth: false,
        stencil: false,
        powerPreference: 'low-power',
      });
    } catch {
      return null;
    }
    if (!gl) return null;

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vs || !fs) {
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
      return null;
    }

    const program = gl.createProgram();
    if (!program) {
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      return null;
    }
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      return null;
    }

    const buffer = gl.createBuffer();
    if (!buffer) {
      gl.deleteProgram(program);
      return null;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW,
    );

    return new ConstellationSkyWebGL(gl, program, buffer);
  }

  public render(
    width: number,
    height: number,
    camera: ConstellationShaderCamera,
    domainActivity: Float32Array,
  ): void {
    const gl = this.gl;
    if (gl.isContextLost()) return;

    gl.viewport(0, 0, width, height);
    gl.useProgram(this.program);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    const posLoc = gl.getAttribLocation(this.program, 'a_pos');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    gl.uniform2f(this.uniforms.res, width, height);
    gl.uniform2f(this.uniforms.cam, camera.camX, camera.camY);
    gl.uniform1f(this.uniforms.zoom, camera.zoom);
    gl.uniform2f(this.uniforms.tilt, camera.tiltX, camera.tiltY);
    gl.uniform1f(this.uniforms.time, camera.timeSec);
    gl.uniform1f(this.uniforms.motion, camera.reducedMotion ? 0.0 : 1.0);
    gl.uniform4fv(this.uniforms.clusters, this.clusterVec);
    gl.uniform3fv(this.uniforms.colors, this.colorVec);
    gl.uniform1fv(this.uniforms.activity, domainActivity);

    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  public dispose(): void {
    const gl = this.gl;
    try {
      gl.deleteBuffer(this.buffer);
      gl.deleteProgram(this.program);
    } catch {
      // ignore on context loss
    }
  }
}

export function detectLowPowerDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const cores = navigator.hardwareConcurrency;
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  if (typeof cores === 'number' && cores <= 2) return true;
  if (typeof mem === 'number' && mem <= 2) return true;
  return false;
}

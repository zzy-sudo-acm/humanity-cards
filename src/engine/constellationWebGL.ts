import { DOMAIN_CLUSTER_LIST } from './constellationLayout';

export interface ConstellationShaderCamera {
  camX: number;
  camY: number;
  zoom: number;
  tiltX: number;
  tiltY: number;
  timeSec: number;
  reducedMotion: boolean;
  /** 0.0 = Cluster Atlas mode, 1.0 = Chronological Epoch Orrery mode */
  orreryBlend: number;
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
 * Royal Lapis-Obsidian & Golden Milky-Way Planetarium Sky Shader:
 * - Rich sapphire-to-velvet-indigo celestial vault with warm antique-brass horizon vignette
 * - Layered organic FBM golden-amber + sapphire galactic dust nebula ribbon
 * - Smoothly crossfades between 5 domain cluster nebulae (Cluster Atlas) and concentric
 *   golden chronological halo waves (Epoch Orrery) via u_orreryBlend
 * - Four crisp parallax background starfields with jewel temperature tinting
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
  uniform float u_orreryBlend;
  uniform vec4 u_clusters[5];
  uniform vec3 u_colors[5];
  uniform float u_activity[5];

  float hash21(vec2 p) {
    p = fract(p * vec2(234.34, 435.345));
    p += dot(p, p + 34.23);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash21(i + vec2(0.0, 0.0)), hash21(i + vec2(1.0, 0.0)), u.x),
      mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = rot * p * 2.02;
      a *= 0.5;
    }
    return v;
  }

  float starField(vec2 uv, float scale, float density, float parallax, float seedOffset) {
    vec2 shifted = uv * scale + u_cam * parallax * 0.0017 + u_tilt * parallax * 0.11 + seedOffset;
    vec2 gv = fract(shifted) - 0.5;
    vec2 id = floor(shifted);
    float rnd = hash21(id);
    if (rnd < density) return 0.0;
    vec2 off = vec2(hash21(id + 11.7) - 0.5, hash21(id + 27.3) - 0.5) * 0.68;
    float d = length(gv - off);
    float twinkle = 0.68 + 0.32 * sin(u_time * (1.0 + fract(rnd * 19.3) * 1.8) * u_motion + rnd * 62.83);
    float core = smoothstep(0.088, 0.0, d);
    return core * core * twinkle * (0.38 + 0.62 * fract(rnd * 73.1));
  }

  void main() {
    vec2 fragPx = vec2(v_uv.x * u_res.x, (1.0 - v_uv.y) * u_res.y);
    vec2 centered = fragPx - u_res * 0.5;
    float minDim = max(1.0, min(u_res.x, u_res.y));
    vec2 aspectUv = centered / minDim;

    // World coordinates aligned with the 2D celestial overlay
    vec2 world = centered / max(0.2, u_zoom) + u_cam;
    float radial = length(aspectUv);

    // 1. Royal lapis-indigo observatory dome base
    vec3 zenith = vec3(0.028, 0.042, 0.086);
    vec3 heart  = vec3(0.058, 0.082, 0.150);
    vec3 abyss  = vec3(0.022, 0.028, 0.056);
    vec3 col = mix(heart, zenith, smoothstep(0.0, 0.85, v_uv.y));
    col = mix(col, abyss, smoothstep(0.32, 1.08, radial));

    // 2. Organic Milky-Way Golden-Sapphire Nebula Band
    vec2 nebCoord = aspectUv * 2.2 + u_cam * 0.00024 + vec2(u_time * 0.006 * u_motion, 0.0);
    float cloud = fbm(nebCoord);
    float cloudFine = fbm(nebCoord * 2.3 + vec2(3.7, -2.1));
    float diag = dot(aspectUv + u_cam * 0.00016, normalize(vec2(0.58, 0.81)));
    float ribbon = exp(-diag * diag * 5.2);
    vec3 sapphireMist = vec3(0.24, 0.42, 0.78) * ribbon * (0.14 + 0.22 * cloud);
    vec3 goldDust = vec3(0.86, 0.67, 0.34) * ribbon * smoothstep(0.42, 0.82, cloudFine) * 0.14;
    col += sapphireMist + goldDust;

    // 3A. Five Domain Star-Cluster Nebulae (Cluster Atlas Mode)
    float clusterWeight = 1.0 - u_orreryBlend;
    if (clusterWeight > 0.01) {
      for (int i = 0; i < 5; i++) {
        vec2 cPos = u_clusters[i].xy;
        float cRad = u_clusters[i].z;
        vec2 delta = (world - cPos) / vec2(cRad * 1.24, cRad * 0.94);
        float d2 = dot(delta, delta);
        float swirl = 0.86 + 0.28 * cloudFine;
        float breath = 1.0 + 0.05 * sin(u_time * 0.48 * u_motion + float(i) * 1.4);
        float nebula = exp(-d2 * 1.38) * breath * swirl;
        float coreGlow = exp(-d2 * 4.8) * 0.34;
        float boost = (0.13 + u_activity[i] * 0.21) * clusterWeight;
        col += u_colors[i] * (nebula + coreGlow) * boost;
      }
    }

    // 3B. Chronological Golden Orrery Aura (Epoch Timeline Mode)
    if (u_orreryBlend > 0.01) {
      vec2 ell = vec2(world.x / 1.24, world.y / 0.86);
      float r = length(ell);
      float sunCore = exp(-(r * r) / (130.0 * 130.0)) * 0.26;
      float ringWave = 0.5 + 0.5 * cos((r - 145.0) * 0.052);
      float ringGlow = exp(-abs(r - 330.0) * 0.0038) * (0.08 + 0.07 * ringWave);
      col += (vec3(0.95, 0.76, 0.38) * sunCore + vec3(0.45, 0.64, 0.95) * ringGlow) * u_orreryBlend;
    }

    // 4. Four-Layer Jewelled Background Starfield
    float sFar   = starField(aspectUv, 42.0, 0.915, 0.14, 1.7);
    float sMid   = starField(aspectUv, 26.0, 0.940, 0.28, 9.3);
    float sWarm  = starField(aspectUv, 18.0, 0.962, 0.44, 15.6);
    float sNear  = starField(aspectUv, 12.0, 0.974, 0.62, 23.4);
    col += vec3(0.74, 0.84, 1.00) * sFar * 0.44;
    col += vec3(0.98, 0.91, 0.76) * sMid * 0.58;
    col += vec3(1.00, 0.84, 0.58) * sWarm * 0.52;
    col += vec3(0.88, 0.96, 1.00) * sNear * 0.50;

    // 5. Antique Brass Astrolabe Rim Vignette
    float rim = smoothstep(0.62, 1.22, radial);
    col = mix(col, vec3(0.026, 0.024, 0.036), rim * 0.55);
    col += vec3(0.32, 0.24, 0.10) * smoothstep(0.85, 1.18, radial) * 0.12;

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
  private posLoc: number;
  private lastW = -1;
  private lastH = -1;
  private uniforms: {
    res: WebGLUniformLocation | null;
    cam: WebGLUniformLocation | null;
    zoom: WebGLUniformLocation | null;
    tilt: WebGLUniformLocation | null;
    time: WebGLUniformLocation | null;
    motion: WebGLUniformLocation | null;
    orreryBlend: WebGLUniformLocation | null;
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
    this.posLoc = gl.getAttribLocation(program, 'a_pos');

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
      orreryBlend: gl.getUniformLocation(program, 'u_orreryBlend'),
      clusters: gl.getUniformLocation(program, 'u_clusters[0]'),
      colors: gl.getUniformLocation(program, 'u_colors[0]'),
      activity: gl.getUniformLocation(program, 'u_activity[0]'),
    };

    // Bind vertex buffer, attribute pointer, and static uniforms once at initialization.
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    if (this.posLoc >= 0) {
      gl.enableVertexAttribArray(this.posLoc);
      gl.vertexAttribPointer(this.posLoc, 2, gl.FLOAT, false, 0, 0);
    }
    gl.uniform4fv(this.uniforms.clusters, this.clusterVec);
    gl.uniform3fv(this.uniforms.colors, this.colorVec);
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

    if (width !== this.lastW || height !== this.lastH) {
      this.lastW = width;
      this.lastH = height;
      gl.viewport(0, 0, width, height);
      gl.uniform2f(this.uniforms.res, width, height);
    }

    gl.uniform2f(this.uniforms.cam, camera.camX, camera.camY);
    gl.uniform1f(this.uniforms.zoom, camera.zoom);
    gl.uniform2f(this.uniforms.tilt, camera.tiltX, camera.tiltY);
    gl.uniform1f(this.uniforms.time, camera.timeSec);
    gl.uniform1f(this.uniforms.motion, camera.reducedMotion ? 0.0 : 1.0);
    gl.uniform1f(this.uniforms.orreryBlend, camera.orreryBlend);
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

export interface GlitchParams {
  threshold: number;
  aberration: number;
  scanlines: number;
}

const VERT_SRC = `#version 300 es
precision highp float;
const vec2 POS[3] = vec2[3](vec2(-1.0, -1.0), vec2(3.0, -1.0), vec2(-1.0, 3.0));
out vec2 v_uv;
void main() {
  vec2 p = POS[gl_VertexID];
  v_uv = p * 0.5 + 0.5;
  gl_Position = vec4(p, 0.0, 1.0);
}
`;

const FRAG_SRC = `#version 300 es
precision highp float;
uniform sampler2D u_tex;
uniform float u_threshold;
uniform float u_aberration;
uniform float u_scanlines;
in vec2 v_uv;
out vec4 fragColor;

void main() {
  vec2 uv = vec2(v_uv.x, 1.0 - v_uv.y);
  vec4 base = texture(u_tex, uv);
  float luma = dot(base.rgb, vec3(0.299, 0.587, 0.114));

  float shift = luma > u_threshold ? (luma - u_threshold) * 0.25 : 0.0;
  vec2 displaced = vec2(fract(uv.x + shift), uv.y);

  float r = texture(u_tex, displaced + vec2(u_aberration, 0.0)).r;
  float g = texture(u_tex, displaced).g;
  float b = texture(u_tex, displaced - vec2(u_aberration, 0.0)).b;

  vec3 col = vec3(r, g, b);
  float scan = 1.0 - u_scanlines * (0.5 + 0.5 * sin(uv.y * 540.0));
  fragColor = vec4(col * scan, 1.0);
}
`;

export class GlitchPipeline {
  private gl: WebGL2RenderingContext;
  private program: WebGLProgram;
  private texture: WebGLTexture;
  private vao: WebGLVertexArrayObject;

  constructor(canvas: HTMLCanvasElement) {
    const gl = canvas.getContext("webgl2", { preserveDrawingBuffer: true });
    if (!gl) throw new Error("WebGL2 not supported");
    this.gl = gl;

    const vs = this.compile(gl.VERTEX_SHADER, VERT_SRC);
    const fs = this.compile(gl.FRAGMENT_SHADER, FRAG_SRC);
    const prog = gl.createProgram()!;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    this.program = prog;

    this.vao = gl.createVertexArray()!;
    this.texture = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, this.texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  }

  private compile(type: number, src: string): WebGLShader {
    const s = this.gl.createShader(type)!;
    this.gl.shaderSource(s, src);
    this.gl.compileShader(s);
    if (!this.gl.getShaderParameter(s, this.gl.COMPILE_STATUS)) {
      throw new Error(this.gl.getShaderInfoLog(s) ?? "Shader error");
    }
    return s;
  }

  uploadImage(source: TexImageSource): void {
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, this.texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  }

  render(params: GlitchParams): void {
    const gl = this.gl;
    gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);
    gl.useProgram(this.program);
    gl.bindVertexArray(this.vao);
    gl.uniform1f(gl.getUniformLocation(this.program, "u_threshold"), params.threshold);
    gl.uniform1f(gl.getUniformLocation(this.program, "u_aberration"), params.aberration);
    gl.uniform1f(gl.getUniformLocation(this.program, "u_scanlines"), params.scanlines);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}

import { PRELUDE, RESOLVE, TRACER } from './glsl.js';

const VERTEX = `#version 300 es
void main() {
  gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0, 1);
}`;

const sub = (a, b) => a.map((v, i) => v - b[i]);
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const scale = (a, s) => a.map((v) => v * s);
const norm = (a) => scale(a, 1 / Math.hypot(...a));

/** Turns `{ p, at, w, h }` into the half-extent vectors the shader expects. */
function orient({ p, at = [0, 0, 0], w = 1, h = 1 }) {
  const n = norm(sub(at, p));
  const u = norm(cross(Math.abs(n[1]) > 0.98 ? [1, 0, 0] : [0, 1, 0], n));
  return { u: scale(u, w / 2), v: scale(cross(n, u), h / 2) };
}

export class Tracer {
  constructor() {
    this.canvas = document.createElement('canvas');
    const gl = this.canvas.getContext('webgl2', {
      alpha: false,
      antialias: false,
      preserveDrawingBuffer: true,
    });
    if (!gl?.getExtension('EXT_color_buffer_float')) {
      throw new Error('This renderer needs WebGL2 with floating point render targets.');
    }
    this.gl = gl;
    this.resolve = this.program(RESOLVE);
  }

  program(fragment) {
    const { gl } = this;
    const program = gl.createProgram();
    for (const [type, source] of [
      [gl.VERTEX_SHADER, VERTEX],
      [gl.FRAGMENT_SHADER, fragment],
    ]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        const log = gl.getShaderInfoLog(shader) ?? '';
        const lines = source.split('\n');
        const at = [...log.matchAll(/ERROR: \d+:(\d+)/g)].slice(0, 3).map((m) => {
          const n = Number(m[1]);
          return `${n}: ${lines[n - 1]}`;
        });
        throw new Error(`${log.slice(0, 500)}\n${at.join('\n')}`);
      }
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(program) ?? 'Link failed');
    }
    return program;
  }

  target(w, h) {
    const { gl } = this;
    const texture = gl.createTexture();
    // Unit 0 belongs to the accumulation buffer, so scene textures on units 1 to 3 stay bound.
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, w, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    return { texture, fbo };
  }

  upload(source) {
    const { gl } = this;
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return texture;
  }

  /** Path traces a scene and returns the canvas holding the tone-mapped frame. */
  async render(scene, width, height, spp) {
    const { gl } = this;
    this.canvas.width = width;
    this.canvas.height = height;
    const spf = scene.spf ?? 2;
    const program = this.program(
      `${PRELUDE}\n#define SPF ${spf}\n${scene.glsl}\n${scene.glsl.includes('vec3 sky(') ? '' : 'vec3 sky(vec3 rd) { return vec3(0); }'}\n${TRACER}`,
    );
    gl.useProgram(program);
    const at = (name) => gl.getUniformLocation(program, name);
    const { pos, at: look, fov = 35, aperture = 0, focus, shift = [0, 0], roll = 0 } = scene.cam;
    const textures = (scene.tex ?? []).map((draw) => {
      const [w, h] = draw.size ?? [1024, 1024];
      const canvas = new OffscreenCanvas(w, h);
      draw(canvas.getContext('2d'), w, h);
      return this.upload(canvas);
    });

    gl.uniform2f(at('uRes'), width, height);
    gl.uniform2f(at('uShift'), ...shift);
    gl.uniform1f(at('uRoll'), roll);
    gl.uniform1i(at('uSeed'), scene.seed ?? 1);
    gl.uniform3f(at('uCam'), ...pos);
    gl.uniform3f(at('uAt'), ...look);
    gl.uniform1f(at('uFov'), fov);
    gl.uniform1f(at('uAperture'), aperture);
    gl.uniform1f(at('uFocus'), focus ?? Math.hypot(...sub(look, pos)));
    gl.uniform1f(at('uClamp'), scene.clamp ?? 12);
    gl.uniform1f(at('uFog'), scene.fog ?? 0);
    gl.uniform3f(at('uFogCol'), ...(scene.fogColor ?? [0.95, 0.95, 0.95]));
    const sun = scene.sun;
    gl.uniform1f(at('uSunSize'), sun ? (sun.size ?? 0.02) : 0);
    gl.uniform3f(at('uSunDir'), ...norm(sun?.dir ?? [0, 1, 0]));
    gl.uniform3f(at('uSunCol'), ...(sun?.e ?? [0, 0, 0]));
    const lights = scene.lights ?? [];
    gl.uniform1i(at('uNL'), lights.length);
    lights.forEach((light, i) => {
      const { u, v } = orient(light);
      gl.uniform4f(at(`uLP[${i}]`), ...light.p, light.show ? 1 : 0);
      gl.uniform3f(at(`uLU[${i}]`), ...u);
      gl.uniform3f(at(`uLV[${i}]`), ...v);
      gl.uniform3f(at(`uLE[${i}]`), ...light.e);
      const cone = light.cone;
      gl.uniform2f(
        at(`uLC[${i}]`),
        cone ? Math.cos((cone * Math.PI) / 180) : 0,
        cone ? Math.cos((cone * (light.soft ?? 0.6) * Math.PI) / 180) : 0,
      );
    });
    ['uPrev', 'uTex0', 'uTex1', 'uTex2'].forEach((name, unit) => gl.uniform1i(at(name), unit));
    textures.forEach((texture, i) => {
      gl.activeTexture(gl.TEXTURE1 + i);
      gl.bindTexture(gl.TEXTURE_2D, texture);
    });

    const targets = [this.target(width, height), this.target(width, height)];
    const frames = Math.max(1, Math.ceil(spp / spf));
    const pixel = new Float32Array(4);
    gl.viewport(0, 0, width, height);
    for (let frame = 0; frame < frames; frame++) {
      const [read, write] = [targets[frame & 1], targets[(frame + 1) & 1]];
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, read.texture);
      gl.bindFramebuffer(gl.FRAMEBUFFER, write.fbo);
      gl.uniform1i(at('uFrame'), frame);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      // A one pixel read keeps the queue short, so the driver never sees one long job.
      if (frame % 4 === 3) {
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, pixel);
        await new Promise((done) => setTimeout(done, 0));
      }
    }

    const { exposure = 1, sat = 1, contrast = 0, tint = [1, 1, 1] } = scene.look ?? {};
    gl.useProgram(this.resolve);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, targets[frames & 1].texture);
    const on = (name) => gl.getUniformLocation(this.resolve, name);
    gl.uniform1i(on('uAcc'), 0);
    gl.uniform1f(on('uScale'), exposure / (frames * spf));
    gl.uniform1f(on('uSat'), sat);
    gl.uniform1f(on('uContrast'), contrast);
    gl.uniform3f(on('uTint'), ...tint);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    for (const { texture, fbo } of targets) {
      gl.deleteTexture(texture);
      gl.deleteFramebuffer(fbo);
    }
    textures.forEach((texture) => gl.deleteTexture(texture));
    gl.deleteProgram(program);
    return this.canvas;
  }
}

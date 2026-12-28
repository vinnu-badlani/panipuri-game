import { useEffect, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import {
  DepthTexture, HalfFloatType, LinearFilter, Matrix4, Mesh, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial,
  UnsignedIntType, Vector2, Vector3, Vector4, WebGLRenderTarget, type PerspectiveCamera, type Texture, type IUniform,
} from 'three';
import { juice } from '../juice.ts';
import { view, reducedMotion } from '../camera.ts';
import { PUDDLES } from '../layout.ts';
import type { TierConfig } from '../quality.ts';

const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const DEPTH = /* glsl */ `
  uniform sampler2D tDepth; uniform mat4 proj, invProj; varying vec2 vUv;
  vec3 viewPos(vec2 uv){ vec4 p = invProj * vec4(vec3(uv, texture2D(tDepth, uv).x) * 2.0 - 1.0, 1.0); return p.xyz / p.w; }
`;

/** Screen-space ambient occlusion from depth alone, at half resolution. */
const AO = DEPTH + /* glsl */ `
  uniform vec2 texel;
  void main(){
    vec3 p = viewPos(vUv);
    if (-p.z > 24.0) { gl_FragColor = vec4(1.0); return; }
    vec3 dx = viewPos(vUv + vec2(texel.x, 0.0)) - p, dx2 = p - viewPos(vUv - vec2(texel.x, 0.0));
    vec3 dy = viewPos(vUv + vec2(0.0, texel.y)) - p, dy2 = p - viewPos(vUv - vec2(0.0, texel.y));
    if (abs(dx2.z) < abs(dx.z)) dx = dx2;
    if (abs(dy2.z) < abs(dy.z)) dy = dy2;
    vec3 n = normalize(cross(dx, dy));
    float noise = fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(0.0671, 0.00584))));
    const float R = 0.24;
    float rad = R * proj[1][1] / -p.z * 0.5, occ = 0.0;
    for (int i = 0; i < 10; i++) {
      float t = (float(i) + 0.5) / 10.0, a = float(i) * 2.39996 + noise * 6.2831;
      vec2 o = vec2(cos(a) * texel.x / texel.y, sin(a)) * rad * t;
      vec3 d = viewPos(vUv + o) - p;
      float l = length(d) + 1e-4;
      occ += max(0.0, dot(n, d / l) - 0.12) * (1.0 - smoothstep(R * 0.6, R * 1.6, l));
    }
    gl_FragColor = vec4(vec3(clamp(1.0 - occ * 0.26, 0.0, 1.0)), 1.0);
  }
`;

/** Screen-space reflections, marched only for the steel counter and the wet patches on the street. */
const SSR = DEPTH + /* glsl */ `
  uniform sampler2D tColor; uniform mat4 camWorld, viewMat; uniform vec4 puddles[4];
  void main(){
    gl_FragColor = vec4(0.0);
    vec3 p = viewPos(vUv);
    if (-p.z > 16.0) return;
    vec3 w = (camWorld * vec4(p, 1.0)).xyz;
    float k = 0.0;
    if (abs(w.y - 1.0) < 0.012 && abs(w.x) < 1.42 && abs(w.z) < 0.78) k = 0.5;
    else if (w.y < 0.03) for (int i = 0; i < 4; i++) {
      vec4 q = puddles[i];
      k = max(k, 0.9 * (1.0 - smoothstep(0.7, 1.0, length((w.xz - q.xy) / q.zw))));
    }
    if (k <= 0.0) return;
    vec3 n = normalize((viewMat * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
    vec3 dir = reflect(normalize(p), n);
    vec3 ray = p + n * 0.012; float stride = 0.035;
    for (int i = 0; i < 26; i++) {
      ray += dir * stride; stride *= 1.14;
      vec4 c = proj * vec4(ray, 1.0);
      vec2 uv = c.xy / c.w * 0.5 + 0.5;
      if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return;
      float diff = viewPos(uv).z - ray.z;
      if (diff > 0.0 && diff < stride * 2.0 + 0.05) {
        float fres = 0.35 + 0.65 * pow(1.0 - clamp(dot(-normalize(p), n), 0.0, 1.0), 2.0);
        float edge = smoothstep(0.0, 0.08, uv.x) * smoothstep(1.0, 0.92, uv.x) * smoothstep(1.0, 0.92, uv.y);
        gl_FragColor = vec4(min(texture2D(tColor, uv).rgb, vec3(3.0)), k * fres * edge);
        return;
      }
    }
  }
`;

const DOWN = /* glsl */ `
  uniform sampler2D tColor; uniform vec2 texel; uniform float threshold; varying vec2 vUv;
  void main(){
    vec3 c = (texture2D(tColor, vUv + texel * vec2(-1.0, -1.0)).rgb + texture2D(tColor, vUv + texel * vec2(1.0, -1.0)).rgb
            + texture2D(tColor, vUv + texel * vec2(-1.0, 1.0)).rgb + texture2D(tColor, vUv + texel).rgb) * 0.25;
    if (threshold > 0.0) { float l = max(c.r, max(c.g, c.b)); c = min(c * max(0.0, l - threshold) / max(l, 1e-4), vec3(6.0)); }
    gl_FragColor = vec4(c, 1.0);
  }
`;
const UP = /* glsl */ `
  uniform sampler2D tColor, tBase; uniform vec2 texel; varying vec2 vUv;
  void main(){
    vec3 c = texture2D(tColor, vUv).rgb * 4.0;
    c += (texture2D(tColor, vUv + vec2(texel.x, 0.0)).rgb + texture2D(tColor, vUv - vec2(texel.x, 0.0)).rgb + texture2D(tColor, vUv + vec2(0.0, texel.y)).rgb + texture2D(tColor, vUv - vec2(0.0, texel.y)).rgb) * 2.0;
    c += texture2D(tColor, vUv + texel).rgb + texture2D(tColor, vUv - texel).rgb + texture2D(tColor, vUv + vec2(texel.x, -texel.y)).rgb + texture2D(tColor, vUv + vec2(-texel.x, texel.y)).rgb;
    gl_FragColor = vec4(c / 16.0 + texture2D(tBase, vUv).rgb, 1.0);
  }
`;

/** Puts it together: occlusion, reflections, depth of field, bloom, ACES tone mapping and the colour grade. */
const COMPOSITE = DEPTH + /* glsl */ `
  uniform sampler2D tColor, tAO, tSSR, tBloom, tSoft; uniform vec2 texel;
  uniform float useAO, useSSR, useDof, useBloom, focus, exposure, flash, time, grain; uniform vec3 flashColor;
  vec3 aces(vec3 c){
    const mat3 i = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777);
    const mat3 o = mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602);
    c = i * (c * exposure / 0.6);
    c = (c * (c + 0.0245786) - 0.000090537) / (c * (0.983729 * c + 0.4329510) + 0.238081);
    return clamp(o * c, 0.0, 1.0);
  }
  void main(){
    vec3 col = texture2D(tColor, vUv).rgb;
    if (useAO > 0.5) {
      vec2 t = texel * 2.0;
      float ao = (texture2D(tAO, vUv + t * vec2(-0.5, -0.5)).r + texture2D(tAO, vUv + t * vec2(0.5, -0.5)).r + texture2D(tAO, vUv + t * vec2(-0.5, 0.5)).r + texture2D(tAO, vUv + t * vec2(0.5, 0.5)).r) * 0.25;
      col *= mix(1.0, ao, 0.9 * (1.0 - smoothstep(1.0, 2.5, dot(col, vec3(0.333)))));
    }
    if (useSSR > 0.5) { vec4 r = texture2D(tSSR, vUv); col = mix(col, r.rgb, r.a * 0.6); }
    if (useDof > 0.5) {
      float d = -viewPos(vUv).z;
      float coc = max(smoothstep(focus + 1.6, focus + 7.0, d), smoothstep(focus - 1.8, focus - 3.4, d));
      col = mix(col, texture2D(tSoft, vUv).rgb, coc * 0.92);
    }
    if (useBloom > 0.5) col += texture2D(tBloom, vUv).rgb * 0.11;
    col += flashColor * flash * 0.35;
    col = aces(col);
    col = pow(col, vec3(1.0 / 2.2));
    // Grade: cool teal in the shadows, warm marigold in the highlights, a touch more saturation.
    float l = dot(col, vec3(0.299, 0.587, 0.114));
    col += mix(vec3(-0.012, 0.008, 0.022), vec3(0.022, 0.006, -0.022), smoothstep(0.15, 0.85, l));
    col = mix(vec3(l), col, 1.16);
    col = mix(col, col * col * (3.0 - 2.0 * col), 0.3);
    vec2 v = vUv - 0.5;
    col *= 1.0 - dot(v, v) * 0.34;
    col += (fract(sin(dot(gl_FragCoord.xy + time, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * grain;
    gl_FragColor = vec4(col, 1.0);
  }
`;

const u = (v: unknown = null): IUniform => ({ value: v });
const pass = (fragmentShader: string, uniforms: Record<string, IUniform>) =>
  new ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms, depthTest: false, depthWrite: false });

function build(cfg: TierConfig) {
  const rt = (samples = 0, depth = false) => {
    const t = new WebGLRenderTarget(1, 1, { type: HalfFloatType, minFilter: LinearFilter, magFilter: LinearFilter, samples, depthBuffer: depth });
    if (depth) t.depthTexture = new DepthTexture(1, 1, UnsignedIntType);
    return t;
  };
  const scene = rt(cfg.samples, true), ao = rt(), ssr = rt();
  const down = Array.from({ length: cfg.bloom }, () => rt()), up = Array.from({ length: Math.max(0, cfg.bloom - 1) }, () => rt());
  const soft = [rt(), rt()];
  const proj = u(new Matrix4()), invProj = u(new Matrix4()), tDepth = u(scene.depthTexture), texel = u(new Vector2());
  const mAO = pass(AO, { tDepth, proj, invProj, texel: u(new Vector2()) });
  const mSSR = pass(SSR, { tDepth, proj, invProj, tColor: u(scene.texture), camWorld: u(new Matrix4()), viewMat: u(new Matrix4()), puddles: u(PUDDLES.map((p) => new Vector4(...p))) });
  const mDown = pass(DOWN, { tColor: u(), texel: u(new Vector2()), threshold: u(0) });
  const mUp = pass(UP, { tColor: u(), tBase: u(), texel: u(new Vector2()) });
  const mOut = pass(COMPOSITE, {
    tColor: u(scene.texture), tDepth, proj, invProj, texel, tAO: u(ao.texture), tSSR: u(ssr.texture), tBloom: u(), tSoft: u(soft[1].texture),
    useAO: u(+cfg.ao), useSSR: u(+cfg.ssr), useDof: u(+cfg.dof), useBloom: u(+(cfg.bloom > 1)), focus: u(5), exposure: u(0.96),
    flash: u(0), flashColor: u(new Vector3()), time: u(0), grain: u(reducedMotion() ? 0 : 0.018),
  });
  const quad = new Mesh(new PlaneGeometry(2, 2), mOut);
  quad.frustumCulled = false;
  const stage = new Scene().add(quad), cam = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const all = [scene, ao, ssr, ...down, ...up, ...soft];
  return { scene, ao, ssr, down, up, soft, mAO, mSSR, mDown, mUp, mOut, quad, stage, cam, w: 0, h: 0, all, mats: [mAO, mSSR, mDown, mUp, mOut] };
}

export function PostFX({ cfg }: { cfg: TierConfig }) {
  const { gl } = useThree();
  const p = useMemo(() => build(cfg), [cfg]);
  const buf = useMemo(() => new Vector2(), []);
  const focusAt = useMemo(() => new Vector3(), []);
  useEffect(() => () => { p.all.forEach((t) => t.dispose()); p.mats.forEach((m) => m.dispose()); p.quad.geometry.dispose(); }, [p]);

  // A positive priority takes rendering over from React Three Fiber.
  useFrame(({ scene, camera, clock }, dt) => {
    gl.getDrawingBufferSize(buf);
    if (buf.x !== p.w || buf.y !== p.h) {
      p.w = buf.x; p.h = buf.y;
      p.scene.setSize(buf.x, buf.y);
      const half = [Math.max(1, buf.x >> 1), Math.max(1, buf.y >> 1)] as const;
      p.ao.setSize(...half); p.ssr.setSize(...half);
      p.down.forEach((t, i) => t.setSize(Math.max(1, buf.x >> (i + 1)), Math.max(1, buf.y >> (i + 1))));
      p.up.forEach((t, i) => t.setSize(Math.max(1, buf.x >> (i + 1)), Math.max(1, buf.y >> (i + 1))));
      p.soft[0].setSize(...half); p.soft[1].setSize(Math.max(1, buf.x >> 2), Math.max(1, buf.y >> 2));
      (p.mOut.uniforms.texel.value as Vector2).set(1 / buf.x, 1 / buf.y);
      (p.mAO.uniforms.texel.value as Vector2).set(2 / buf.x, 2 / buf.y);
    }
    juice.stop = Math.max(0, juice.stop - dt);
    juice.flash = Math.max(0, juice.flash - dt * 3.2);

    gl.setRenderTarget(p.scene);
    gl.render(scene, camera);

    const cam = camera as PerspectiveCamera;
    (p.mOut.uniforms.proj.value as Matrix4).copy(cam.projectionMatrix);
    (p.mOut.uniforms.invProj.value as Matrix4).copy(cam.projectionMatrixInverse);
    const draw = (m: ShaderMaterial, target: WebGLRenderTarget | null) => { p.quad.material = m; gl.setRenderTarget(target); gl.render(p.stage, p.cam); };
    const downsample = (src: Texture, w: number, h: number, target: WebGLRenderTarget, threshold: number) => {
      p.mDown.uniforms.tColor.value = src; (p.mDown.uniforms.texel.value as Vector2).set(0.5 / w, 0.5 / h);
      p.mDown.uniforms.threshold.value = threshold; draw(p.mDown, target);
    };
    if (cfg.ao) draw(p.mAO, p.ao);
    if (cfg.ssr) {
      (p.mSSR.uniforms.camWorld.value as Matrix4).copy(cam.matrixWorld);
      (p.mSSR.uniforms.viewMat.value as Matrix4).copy(cam.matrixWorldInverse);
      draw(p.mSSR, p.ssr);
    }
    if (cfg.bloom > 1) {
      let src = p.scene.texture, w = p.w, h = p.h;
      p.down.forEach((t, i) => { downsample(src, w, h, t, i === 0 ? 1.55 : 0); src = t.texture; w = t.width; h = t.height; });
      let low = p.down[p.down.length - 1];
      for (let i = p.up.length - 1; i >= 0; i--) {
        p.mUp.uniforms.tColor.value = low.texture; p.mUp.uniforms.tBase.value = p.down[i].texture;
        (p.mUp.uniforms.texel.value as Vector2).set(1 / low.width, 1 / low.height);
        draw(p.mUp, p.up[i]); low = p.up[i];
      }
      p.mOut.uniforms.tBloom.value = low.texture;
    }
    if (cfg.dof) {
      downsample(p.scene.texture, p.w, p.h, p.soft[0], 0);
      downsample(p.soft[0].texture, p.soft[0].width, p.soft[0].height, p.soft[1], 0);
      // Behind the counter the puri and the first customer stay sharp; on the menu, the stall does.
      focusAt.set(0, 1.3, -0.5 * view.k);
      p.mOut.uniforms.focus.value = cam.position.distanceTo(focusAt) + 0.4;
    }
    p.mOut.uniforms.flash.value = juice.flash;
    (p.mOut.uniforms.flashColor.value as Vector3).set(...juice.flashColor);
    p.mOut.uniforms.time.value = clock.elapsedTime % 10;
    draw(p.mOut, null);
  }, 1);
  return null;
}

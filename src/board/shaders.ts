export const PIN_VS = `#version 300 es
layout(location=0) in vec4 aPos;    // xy in pin radii, z = fraction of height, w = offset in radii
layout(location=1) in vec4 aNormal; // xyz, w = 1 on the cap
layout(location=2) in vec4 aPin;    // base x, base y, lift, height (px)
layout(location=3) in vec4 aLook;   // radius (px), height 0..1, light 0..1, hero->emblem mix
uniform vec2 uView;
uniform mat3 uRot;
uniform float uTan;
uniform vec3 uCap, uGround, uHeroBase, uHeroTop, uEmBase, uEmTop;
uniform float uDark;
out vec3 vColor;

const vec3 L = normalize(vec3(-0.52, -0.62, 0.6));

void main() {
  float r = aLook.x, h01 = clamp(aLook.y, 0.0, 1.15), light = aLook.z;
  // A flush pin has no shaft worth rasterising.
  float girth = aNormal.w < 0.5 && h01 < 0.02 ? 0.0 : r;
  vec3 local = vec3(aPos.xy * girth, aPos.z * aPin.w + aPos.w * r + aPin.z);
  vec3 p = uRot * local;
  vec2 s = aPin.xy + p.xy;
  gl_Position = vec4(s.x / uView.x * 2.0 - 1.0, 1.0 - s.y / uView.y * 2.0,
                     -(aPin.y * uTan + p.z) / 6000.0, 1.0);
  if (r < 0.05) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);

  vec3 n = normalize(uRot * aNormal.xyz);
  float flatDot = dot(uRot * vec3(0.0, 0.0, 1.0), L);
  float diff = dot(n, L) - flatDot;
  vec3 base = mix(uHeroBase, uEmBase, aLook.w);
  vec3 top = mix(uHeroTop, uEmTop, aLook.w);
  float raised = smoothstep(0.03, 0.34, h01);
  vec3 shadeTint = mix(vec3(0.60, 0.66, 0.76), vec3(0.34, 0.37, 0.45), uDark);

  // Flush pins sit close to the ground colour; they brighten as they rise.
  vec3 cap = mix(uGround, uCap, mix(mix(0.3, 0.66, uDark), 1.0, smoothstep(0.02, 0.5, h01)));
  float gloss = mix(0.25, 1.0, raised);
  vec3 c;
  if (aNormal.w > 0.5) {
    float tint = smoothstep(0.02, 0.92, h01) * mix(0.8, 0.97, uDark);
    vec3 tone = mix(base, top, smoothstep(0.1, 0.95, h01));
    c = mix(cap, mix(tone, top, uDark * 0.6), tint);
    c *= 1.0 + diff * mix(0.20, 0.30, uDark) * mix(0.55, 1.0, raised);
    c += pow(max(dot(n, normalize(L + vec3(0.0, 0.0, 1.0))), 0.0), 40.0) * mix(0.10, 0.07, uDark) * gloss;
    c = mix(c * shadeTint, c, light);
  } else {
    float along = clamp(aPos.z, 0.0, 1.0);
    vec3 silver = cap * mix(vec3(0.90, 0.91, 0.93), vec3(0.78), uDark);
    vec3 colour = mix(base, top, along * along);
    c = mix(silver, colour, raised);
    c *= 0.90 + 0.34 * dot(n, L);
    c *= mix(1.0, mix(0.76, 1.08, along), raised);
    c += pow(max(dot(n, normalize(L + vec3(0.0, 0.0, 1.0))), 0.0), 18.0) * 0.16 * raised;
    c = mix(c * shadeTint, c, mix(1.0, light, 0.55));
  }
  vColor = c;
}`;

export const PIN_FS = `#version 300 es
precision highp float;
in vec3 vColor;
out vec4 o;
void main() { o = vec4(vColor, 1.0); }`;

export const SHADOW_VS = `#version 300 es
layout(location=0) in vec2 aCorner;
layout(location=2) in vec4 aPin;
layout(location=3) in vec4 aLook;
uniform vec2 uView;
uniform float uDark;
out vec2 vAt;
out float vAlpha;
void main() {
  float r = aLook.x, h01 = clamp(aLook.y, 0.0, 1.0);
  float drop = aPin.w * 0.42 + aPin.z * 0.5;
  float size = r * (1.55 + h01 * 1.1) + aPin.z * 0.06;
  vec2 s = aPin.xy + vec2(0.62, 0.55) * (drop + r * 0.35) + aCorner * vec2(size, size * 0.82);
  gl_Position = vec4(s.x / uView.x * 2.0 - 1.0, 1.0 - s.y / uView.y * 2.0, 0.0, 1.0);
  if (r < 0.05) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  vAt = aCorner;
  vAlpha = (0.024 + 0.12 * h01) * mix(1.0, 1.9, uDark) / (1.0 + aPin.z * 0.02);
}`;

export const SHADOW_FS = `#version 300 es
precision highp float;
in vec2 vAt;
in float vAlpha;
uniform float uDark;
out vec4 o;
void main() {
  float f = max(0.0, 1.0 - dot(vAt, vAt));
  float a = f * f * vAlpha;
  o = vec4(mix(vec3(0.13, 0.18, 0.27), vec3(0.0), uDark) * a, a);
}`;

// Call from a fragment shader in uniform control flow.
// src is premultiplied. p is layer-local in points. grad is the luminance
// difference across +/- one point on each axis, computed on straight RGB.
fn dbLuma(c: vec3f) -> f32 {
  return dot(c, vec3f(0.2126, 0.7152, 0.0722));
}
fn dbNoise(p: vec2f) -> f32 {
  let q = fract(vec3f(p.xyx) * 0.1031);
  let r = q + dot(q, q.yzx + 33.33);
  return fract((r.x + r.y) * r.z);
}
fn dbStroke(phase: f32, coverage: f32) -> f32 {
  let d = abs(fract(phase) - 0.5);
  let aa = max(0.001, 0.5 * fwidth(phase));
  let w = 0.5 * clamp(coverage, 0.0, 1.0);
  let line = 1.0 - smoothstep(w-aa, w+aa, d);
  return mix(line * smoothstep(0.0, aa, w), 2.0*w, smoothstep(0.16, 0.32, aa));
}
// plate = pitch, weight, flow, guilloche; surface = grain, wear
// key = source hue degrees, tolerance degrees, feather degrees, accent amount
fn dbPrint(src: vec4f, p: vec2f, grad: vec2f, ink: vec3f, paper: vec3f,
           dye: vec3f, plate: vec4f, surface: vec2f, key: vec4f) -> vec4f {
  let c = clamp(src.rgb / max(src.a, 0.00001), vec3f(0), vec3f(1));
  let y = dbLuma(c);
  let dark = 1.0 - smoothstep(0.02, 0.98, y);
  let q = p / max(plate.x, 0.5);
  let bend = plate.z * (0.65*sin(q.x*0.19) + 1.3*y);
  let a = dbStroke(q.y + 0.34*q.x + bend, plate.y*(0.05+0.84*dark));
  let b = dbStroke(q.x - 0.58*q.y - bend, plate.y*0.72*smoothstep(0.3,1.0,dark));
  let u = q.x*0.075;
  let v = q.y*0.29;
  let loops = max(dbStroke(v+1.6*sin(u),0.065),dbStroke(v-1.6*sin(u+0.35),0.065));
  let edge = 0.52*smoothstep(0.06,0.6,length(grad));
  let net = plate.w*loops*(1.0-dark);
  let marks = 1.0-(1.0-a)*(1.0-b)*(1.0-net)*(1.0-edge)*(1.0-0.42*dark);
  let grain = dbNoise(floor(p));
  let density = marks*(1.0-0.56*step(1.0-surface.y,grain));
  let chroma = max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b));
  let h = degrees(atan2(1.73205*(c.g-c.b),2.0*c.r-c.g-c.b+0.000001));
  let dist = abs(fract((h-key.x)/360.0+0.5)-0.5)*360.0;
  let mask = key.w*smoothstep(0.04,0.19,chroma)*
      (1.0-smoothstep(key.y,key.y+max(key.z,0.01),dist));
  let color = mix(paper, mix(ink,dye,mask), density) + vec3f(surface.x*(grain-0.5));
  return vec4f(clamp(color,vec3f(0),vec3f(1))*src.a,src.a);
}

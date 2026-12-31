/* Shared aurora background for the mockups. */
(function(){
  var c=document.createElement('canvas'); c.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:0;pointer-events:none';
  document.body.prepend(c);
  var gl=c.getContext('webgl',{antialias:false,alpha:false,powerPreference:'low-power'}); if(!gl){c.remove();return;}
  var V='attribute vec2 p;void main(){gl_Position=vec4(p,0.0,1.0);}';
  var F=`
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 uRes; uniform float uTime; uniform vec2 uMouse; uniform float uScroll;

float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++){ v += a * noise(p); p *= 2.0; a *= 0.5; } return v; }

void main(){
  vec2 frag = gl_FragCoord.xy / uRes;
  float asp = uRes.x / uRes.y;
  vec2 uv = vec2(frag.x * asp, frag.y);
  float t = uTime;

  vec3 sky = mix(vec3(0.016, 0.022, 0.06), vec3(0.03, 0.05, 0.12), pow(1.0 - frag.y, 1.6));
  sky += vec3(0.0, 0.045, 0.05) * smoothstep(0.4, 0.0, frag.y);

  vec2 g = uv * 80.0; vec2 id = floor(g); vec2 f = fract(g) - 0.5;
  float h = hash(id);
  float star = step(0.986, h) * smoothstep(0.26, 0.0, length(f + (vec2(hash(id + 3.1), hash(id + 7.7)) - 0.5) * 0.5));
  star *= 0.55 + 0.45 * sin(t * (0.8 + h * 3.0) + h * 40.0);
  sky += vec3(0.78, 0.88, 1.0) * star;

  vec3 aur = vec3(0.0);
  for (int i = 0; i < 3; i++){
    float fi = float(i);
    float x = uv.x * 1.25 + fi * 2.7 + (uMouse.x - 0.5) * 0.55;
    float drift = t * (0.045 + fi * 0.018);
    float base = 0.60 + fi * 0.07 + (fbm(vec2(x * 0.9 + drift, fi * 3.0)) - 0.5) * 0.44 - uScroll * 0.4 + (uMouse.y - 0.5) * 0.06;
    float d = frag.y - base;
    float rays = fbm(vec2(x * 13.0 + fi * 7.0, t * 0.07));
    float curtain = smoothstep(-0.012, 0.02, d) * exp(-max(d, 0.0) * (3.0 + fi));
    curtain += exp(d * 22.0) * step(d, 0.0) * 0.1;
    float inten = curtain * (0.3 + 1.0 * rays);
    vec3 c = mix(vec3(0.22, 1.0, 0.62), vec3(0.16, 0.78, 0.95), smoothstep(0.0, 0.25, d));
    c = mix(c, vec3(0.62, 0.42, 1.0), smoothstep(0.12, 0.6, d) * (0.55 + 0.2 * fi));
    aur += c * inten * (0.58 - fi * 0.11);
  }
  float calm = mix(1.0, 0.5, clamp(uScroll, 0.0, 1.0));
  vec3 col = sky + aur * calm * 0.95;
  col *= 1.0 - 0.28 * pow(length(frag - 0.5) * 1.15, 2.0);
  gl_FragColor = vec4(col, 1.0);
}`;
  function sh(t,s){var o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);return o;}
  var pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,V));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,F));gl.linkProgram(pr);gl.useProgram(pr);
  var b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  var l=gl.getAttribLocation(pr,'p');gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,2,gl.FLOAT,false,0,0);
  var uR=gl.getUniformLocation(pr,'uRes'),uT=gl.getUniformLocation(pr,'uTime'),uM=gl.getUniformLocation(pr,'uMouse'),uS=gl.getUniformLocation(pr,'uScroll');
  var mx=.5,my=.5,tx=.5,ty=.5,t0=performance.now();
  function size(){var k=innerWidth<700?.4:.5;c.width=Math.round(innerWidth*k);c.height=Math.round(innerHeight*k);gl.viewport(0,0,c.width,c.height);}
  size();addEventListener('resize',size);
  addEventListener('pointermove',function(e){tx=e.clientX/innerWidth;ty=1-e.clientY/innerHeight;});
  (function loop(){mx+=(tx-mx)*.04;my+=(ty-my)*.04;gl.uniform2f(uR,c.width,c.height);gl.uniform1f(uT,(performance.now()-t0)/1000);gl.uniform2f(uM,mx,my);gl.uniform1f(uS,Math.min(1,scrollY/(innerHeight*2.5)));gl.drawArrays(gl.TRIANGLES,0,3);requestAnimationFrame(loop);})();
})();

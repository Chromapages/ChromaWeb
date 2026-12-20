export function createTunnel(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl2", {alpha: true, antialias: true, preserveDrawingBuffer: false});
  if (!gl) return null;
  const p = gl.createProgram();
  if (!p) return null;
  const shader = (kind: number, src: string) => {
    const s = gl.createShader(kind);
    if (!s) throw Error("No shader");
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "Shader error");
    gl.attachShader(p, s);
    gl.deleteShader(s);
  };
  shader(
    gl.VERTEX_SHADER,
    `#version 300 es
 precision highp float;
 layout(location=0) in vec4 data;
 layout(location=1) in vec4 prop;
 uniform vec4 pose; uniform vec2 dims;
 out vec3 N,P; out vec4 coords;
 mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
 void main(){
float id=27.-float(gl_InstanceID), t=id/27., f=t-.5;
 float depth=pose.z;
 float a=.15+1.53*t+depth*.57;
 vec3 q=data.xyz;
 vec3 n=prop.xyz;
 float curve=.10*sin(q.y*2.2+t*1.7+depth*2.)+.045*sin(q.x*3.-t*5.);
 q.xy*=1.+curve;
 q.xy=rot(a)*q.xy;n.xy=rot(a)*n.xy;
 q.xz=rot(.16+pose.x*.13-depth*.10)*q.xz;n.xz=rot(.16+pose.x*.13-depth*.10)*n.xz;
 q.yz=rot(-.13+pose.y*.09)*q.yz;n.yz=rot(-.13+pose.y*.09)*n.yz;
 q.z+=t*2.36;
 P=q;N=n;coords=vec4(data.w,prop.w,t,id);
 float w=1.46-q.z*.39-depth*.61;
 vec2 scale=vec2(1.06,1.56);
 scale.y*=clamp(pose.w/1.6,.88,1.18);
 q.xy+=vec2(.10*sin(4.*t+depth*2.)-.035,.09*cos(4.*t+depth*3.))*(.3+t);
 gl_Position=vec4(q.xy*scale*dims,-q.z*.035,w);}`,
  );
  shader(
    gl.FRAGMENT_SHADER,
    `#version 300 es
 precision highp float;
 in vec3 N,P;in vec4 coords;
 uniform float shade;uniform vec4 pose;
 out vec4 frag;
 float stripe(float a,float d,float k){return exp(-pow(abs(a-d)*k,2.));}
 vec3 hue(float h){return .54+.46*cos(6.283185*(vec3(h)+vec3(0.,.666667,.333333)));}
 void main(){
 vec3 n=normalize(N),v=normalize(vec3(0.,0.,8.)-P),r=reflect(-v,n);
 float t=coords.z,uv=coords.x,ed=coords.y;
 float g=dot(P,vec3(.92,-.53,.43))+.68*t+.18*uv+pose.x*.17;
 float bend=sin(g*3.8+.9)+.4*cos(P.y*7.+t*4.);
 float h=.599+.064*P.y+.036*P.x+.032*bend+.065*(t-.55)+.05*r.x;
 float phi=dot(r,vec3(1.1,.47,.24))+.46*g+.17*sin(g*4.);
 float a=phi*3.-t*2.1+.43*P.y;
 float value=.57+.26*sin(a)+.12*cos(g*8.+r.y)+.075*sin(22.*g+t*15.);
 float rim=pow(1.-abs(dot(n,v)),2.);
 float sh=clamp(.15+.9*t+.35*ed,.0,1.);
 vec3 base=pow(hue(h+shade),vec3(2.5))*vec3(.99,1.,1.1);
 vec3 c=base*value+vec3(.018,.038,.135);
 c*=.51+sh*.63;
 c+=hue(h+.065+shade)*(.27*stripe(a,3.1,1.8)+.23*rim+.15*ed);
 c+=vec3(.63,.91,1.)*(.48*stripe(phi,.64,7.)+.64*stripe(phi,-.62,9.)+.38*stripe(phi,-1.12,14.)+.37*stripe(a,1.64,4.));
 float white=.91*stripe(g+.2*r.z,1.31,7.)+.69*stripe(g,-.51,11.)+.44*stripe(g,2.14,12.);
 float edge=pow(abs(uv*2.-1.),8.);
 c+=white*(.39+.62*ed)*vec3(.85,.94,1.);
 c+=edge*(.28+.28*sin(4.*g+r.z))*(.22+ed)*vec3(.67,.87,.99);
 c+=.17*stripe(g+.18*bend,1.88,6.)*hue(h+.24+shade);
 c+=.65*max(0.,sin(phi*7.+.9))*pow(1.-abs(n.z),4.);
 c*=mix(.6,1.,smoothstep(.01,.95,t)+ed*.53);
 c+=vec3(.55,.79,1.)*ed*.32;
 c=clamp(c,0.,1.);
 frag=vec4(c*(.24+.76*smoothstep(.0,.65,t)),1.);
 }`,
  );
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p) ?? "Link error");
  gl.useProgram(p);
  const vertices: number[] = [],
    index: number[] = [],
    steps = 16,
    rad = 0.015;
  const profile: number[][] = [];
  for (let k = 0; k < 4; k++)
    for (let j = 0; j <= 3; j++) {
      const a = ((k + j / 3) * Math.PI) / 2,
        co = Math.cos(a),
        si = Math.sin(a);
      profile.push([
        (k === 0 || k === 3 ? 1 - rad : 0.684 + rad) + rad * co,
        (k <= 1 ? 0.022 - rad : -0.022 + rad) + rad * si,
        co,
        si,
        Math.abs(co * si) * 2,
      ]);
    }
  const rows = profile.length;
  for (let side = 0; side < 4; side++)
    for (let j = 0; j <= steps; j++) {
      const a = ((side + j / steps) * Math.PI) / 2,
        c = Math.cos(a),
        s = Math.sin(a),
        sx = side === 0 || side === 3 ? 1 : -1,
        sy = side <= 1 ? 1 : -1;
      for (const [d, z, co, si, ed] of profile) {
        const r = 0.21 + (d - 1) * 0.32;
        vertices.push(sx * (d - r) + r * c, sy * (d - r) + r * s, z, (d - 0.684) / 0.316, c * co, s * co, si, ed);
      }
    }
  for (let i = 0; i < 4 * (steps + 1); i++)
    for (let j = 0; j < rows; j++) {
      const a = i * rows,
        b = ((i + 1) % (4 * (steps + 1))) * rows,
        k = (j + 1) % rows;
      index.push(a + j, b + j, a + k, a + k, b + j, b + k);
    }
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);
  for (let i = 0; i < 2; i++) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16);
  }
  const elements = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, elements);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(index), gl.STATIC_DRAW);
  gl.enable(gl.DEPTH_TEST);
  gl.clearColor(0, 0, 0, 0);
  const dim = gl.getUniformLocation(p, "dims"),
    pose = gl.getUniformLocation(p, "pose"),
    ch = gl.getUniformLocation(p, "shade");
  return {
    dispose() {
      gl.deleteBuffer(buf);
      gl.deleteBuffer(elements);
      gl.useProgram(null);
      gl.deleteProgram(p);
    },
    draw(lift: number, shade: number) {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (!width || !height) return false;
      const aspect = width / height;
      // Limit the decorative layer to CSS resolution and cap large viewports at one megapixel.
      const scale = Math.min(1, Math.sqrt(1_000_000 / (width * height)));
      const renderWidth = Math.round(width * scale);
      const renderHeight = Math.round(height * scale);
      if (canvas.width !== renderWidth || canvas.height !== renderHeight) {
        canvas.width = renderWidth;
        canvas.height = renderHeight;
        gl.viewport(0, 0, renderWidth, renderHeight);
      }
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform4f(pose, 0, 0, lift, aspect);

      gl.uniform2f(dim, 1, 1);
      gl.uniform1f(ch, shade);
      gl.drawElementsInstanced(gl.TRIANGLES, index.length, gl.UNSIGNED_SHORT, 0, 28);
      return !gl.isContextLost();
    },
  };
}

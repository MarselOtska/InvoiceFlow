import { useEffect, useRef } from "react";

// Fine engraved lines on the backing paper. Draw only when an input changes.
export function SecurityPrint() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const host = canvas.parentElement!;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    if (motion.matches) return;
    const gl = canvas.getContext("webgl2", {
      alpha: true,
      premultipliedAlpha: false,
      antialias: false,
      depth: false,
    });
    if (!gl) return;
    const program = gl.createProgram();
    if (!program) return;
    function attach(kind: number, source: string) {
      const shader = gl!.createShader(kind);
      if (!shader) return false;
      gl!.shaderSource(shader, source);
      gl!.compileShader(shader);
      const valid = gl!.getShaderParameter(shader, gl!.COMPILE_STATUS);
      if (valid) gl!.attachShader(program!, shader);
      gl!.deleteShader(shader);
      return valid;
    }
    const vertex = attach(
      gl.VERTEX_SHADER,
      `#version 300 es
 void main(){
 vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
 gl_Position=vec4(p*2.-1.,0.,1.);}`,
    );
    const fragment = attach(
      gl.FRAGMENT_SHADER,
      `#version 300 es
 precision highp float;
 uniform vec2 size, cursor;
 out vec4 color;
 void main(){
 vec2 uv=gl_FragCoord.xy/size;
 vec2 d=uv-cursor;
 uv+=d*.34*exp(-16.*dot(d,d));
 float y=uv.y+.12*sin(5.*uv.x+1.4*uv.y)+.035*sin(11.*uv.x-4.*uv.y);
 float wave=y*84.;
 float line=1.-smoothstep(.014,.014+fwidth(wave),abs(fract(wave)-.5));
 float band=1.-smoothstep(.025,.205,abs(y-.46));
 color=vec4(.08,.27,.68,line*band*.36);
 }`,
    );
    gl.linkProgram(program);
    if (
      !vertex ||
      !fragment ||
      !gl.getProgramParameter(program, gl.LINK_STATUS)
    ) {
      gl.deleteProgram(program);
      return;
    }
    gl.useProgram(program);
    const size = gl.getUniformLocation(program, "size"),
      pointer = gl.getUniformLocation(program, "cursor");
    let frame = 0,
      x = -1,
      y = -1;
    function draw() {
      frame = 0;
      const scale = Math.min(devicePixelRatio, 2);
      const w = Math.round(host.clientWidth * scale),
        h = Math.round(host.clientHeight * scale);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl!.viewport(0, 0, w, h);
      gl!.uniform2f(size, w, h);
      gl!.uniform2f(pointer, x, y);
      gl!.drawArrays(gl!.TRIANGLES, 0, 3);
    }
    function queue() {
      if (!frame) frame = requestAnimationFrame(draw);
    }
    function move(e: PointerEvent) {
      if (motion.matches || e.pointerType !== "mouse") return;
      const r = host.getBoundingClientRect();
      x = (e.clientX - r.left) / r.width;
      y = 1 - (e.clientY - r.top) / r.height;
      host.style.setProperty("--tilt", (x - 0.5) * 8 + "deg");
      host.style.setProperty("--lift", (y - 0.5) * 10 + "px");
      queue();
    }
    function reset() {
      x = y = -1;
      host.style.removeProperty("--tilt");
      host.style.removeProperty("--lift");
      queue();
    }
    const resize = new ResizeObserver(queue);
    resize.observe(host);
    host.addEventListener("pointermove", move);
    host.addEventListener("pointerleave", reset);
    motion.addEventListener("change", reset);
    return () => {
      resize.disconnect();
      cancelAnimationFrame(frame);
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerleave", reset);
      motion.removeEventListener("change", reset);
      gl.deleteProgram(program);
    };
  }, []);
  return <canvas aria-hidden="true" ref={ref} className="engraving" />;
}

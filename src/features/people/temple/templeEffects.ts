// Una sola chiamata WebGL per i sei fari. Ogni istanza usa la stessa
// sagoma e applica inclinazione, rotazione e posizione nel viewBox.
const vertex = `#version 300 es
uniform vec4 frame;
uniform vec4 cone;
uniform vec4 lamps[6];
out vec2 uv;
void main() {
  uv = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  vec4 lamp = lamps[gl_InstanceID];
  vec2 p = cone.xy + uv * cone.zw;
  p.x += lamp.w * p.y;
  float c = cos(lamp.z), s = sin(lamp.z);
  p = mat2(c, s, -s, c) * p + lamp.xy;
  gl_Position = vec4(((p - frame.xy) / frame.zw * 2.0 - 1.0) * vec2(1,-1), 0, 1);
}`;

const fragment = `#version 300 es
precision highp float;
uniform sampler2D beam;
in vec2 uv;
out vec4 color;
void main() {
  color = texture(beam, uv);
}`;

function link(gl: WebGL2RenderingContext) {
  const program = gl.createProgram()!;
  try {
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? "WebGL 2");
    return program;
  } catch (error) {
    gl.deleteProgram(program);
    throw error;
  }
}

// Copia una volta i tracciati e il gradiente vettoriali alla densità
// dello schermo, includendo un margine trasparente per i bordi.
export async function lightSource(front: SVGSVGElement, pixelRatio: number) {
  const cone = front.querySelector<SVGGElement>(".gym-cone")!;
  const bounds = cone.getBBox();
  const shape = cone.cloneNode(true) as SVGGElement;
  shape.removeAttribute("class");
  const svg = document.createElementNS(front.namespaceURI, "svg");
  const box = [bounds.x - 1, bounds.y - 1, bounds.width + 2, bounds.height + 2];
  svg.setAttribute("viewBox", box.join(" "));
  const density = front.getScreenCTM()!.a * pixelRatio;
  const scale = Math.ceil(2 * density);
  svg.setAttribute("width", String(box[2] * scale));
  svg.setAttribute("height", String(box[3] * scale));
  svg.append(front.querySelector("#gym-cone")!.cloneNode(true), shape);
  const beam = new Image();
  beam.src = "data:image/svg+xml," + encodeURIComponent(new XMLSerializer().serializeToString(svg));
  await beam.decode();
  return { beam, box };
}

export function createEffects(gl: WebGL2RenderingContext, front: SVGSVGElement) {
  const lamps = [...front.querySelectorAll<SVGGElement>(".gym-cone")];
  if (lamps.length !== 6) throw new Error("Disposizione dei fari non compatibile");
  const frame = front.viewBox.baseVal;
  const transforms = new Float32Array(4 * lamps.length);
  const styles = lamps.map((node, i) => {
    const list = (node.parentNode as SVGGElement).transform.baseVal;
    const position = list.getItem(0).matrix;
    transforms.set([position.e, position.f, list.getItem(1).angle * Math.PI / 180], 4 * i);
    return node.classList.contains("gym-sweep") ? getComputedStyle(node) : null;
  });
  const program = link(gl);
  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const lampLocation = uniform("lamps[0]");
  const texture = gl.createTexture();
  gl.useProgram(program);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.uniform1i(uniform("beam"), 0);
  gl.uniform4f(uniform("frame"), frame.x, frame.y, frame.width, frame.height);

  return {
    upload({ beam, box }: Awaited<ReturnType<typeof lightSource>>) {
      gl.uniform4fv(uniform("cone"), box);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, beam);
      gl.generateMipmap(gl.TEXTURE_2D);
      if (gl.getError() !== gl.NO_ERROR) throw new Error("Texture non disponibile");
    },
    draw() {
      // Lo stesso orologio CSS mantiene fase, ritardi e preferenze di movimento.
      for (let i = 0; i < styles.length; i++) {
        const transform = styles[i]?.transform;
        transforms[i * 4 + 3] = transform && transform !== "none" ? new DOMMatrixReadOnly(transform).c : 0;
      }
      gl.uniform4fv(lampLocation, transforms);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, lamps.length);
    },
    dispose() {
      gl.useProgram(null);
      gl.deleteTexture(texture);
      gl.deleteProgram(program);
    },
  };
}

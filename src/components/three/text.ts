import { CanvasTexture, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } from "three";

const FONT = '"Space Grotesk Variable", ui-sans-serif, sans-serif';
const PIXELS = 72; // per scene unit

/**
 * A line of text on a plane. It is drawn in white, so that the material's colour is the text's
 * colour and can change without drawing again.
 */
export function textPlane(
  width: number,
  height: number,
  parts: { left?: string; right?: string; center?: string },
  /** Text height as a share of the plane's height. */
  share = 0.62,
): Mesh<PlaneGeometry, MeshBasicMaterial> & { userData: { free: () => void } } {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * PIXELS);
  canvas.height = Math.round(height * PIXELS);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  const font = `700 ${Math.round(canvas.height * share)}px ${FONT}`;
  const draw = () => {
    const pen = canvas.getContext("2d");
    if (!pen) return;
    pen.clearRect(0, 0, canvas.width, canvas.height);
    pen.fillStyle = "#fff";
    pen.font = font;
    pen.textBaseline = "middle";
    const y = canvas.height * 0.53;
    const room = canvas.width - (parts.right ? pen.measureText(parts.right).width * 1.25 : 0);
    const cut = (text: string) => {
      let out = text;
      while (out.length > 2 && pen.measureText(out).width > room) out = `${out.slice(0, -2)}…`;
      return out;
    };
    if (parts.left) pen.fillText(cut(parts.left), 0, y);
    pen.textAlign = "right";
    if (parts.right) pen.fillText(parts.right, canvas.width, y);
    pen.textAlign = "center";
    if (parts.center) pen.fillText(cut(parts.center), canvas.width / 2, y);
    pen.textAlign = "left";
    texture.needsUpdate = true;
  };
  draw();
  // The web font may still be on its way.
  void document.fonts?.load(font, "Aa1").then(draw, () => {});
  const mesh = new Mesh(
    new PlaneGeometry(width, height),
    new MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }),
  );
  mesh.userData["free"] = () => {
    texture.dispose();
    mesh.material.dispose();
    mesh.geometry.dispose();
  };
  return mesh as Mesh<PlaneGeometry, MeshBasicMaterial> & { userData: { free: () => void } };
}

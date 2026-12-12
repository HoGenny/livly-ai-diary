/**
 * 가장자리가 몽글몽글한 타원 경로 (털·구름·나뭇잎 덩어리용).
 * n개의 점을 타원 위에 놓고, 점 사이를 바깥으로 부푼 곡선으로 잇는다.
 */
export function fluffy(cx: number, cy: number, rx: number, ry: number, n = 16, amp = 4, rot = 0): string {
  const pts: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const a = rot + (i / n) * Math.PI * 2;
    pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
  }
  const r = (v: number) => Math.round(v * 10) / 10;
  let d = `M${r(pts[0][0])} ${r(pts[0][1])}`;
  for (let i = 0; i < n; i++) {
    const a = rot + ((i + 0.5) / n) * Math.PI * 2;
    const cxp = cx + Math.cos(a) * (rx + amp * 2);
    const cyp = cy + Math.sin(a) * (ry + amp * 2);
    const [x, y] = pts[(i + 1) % n];
    d += ` Q${r(cxp)} ${r(cyp)} ${r(x)} ${r(y)}`;
  }
  return d + " Z";
}

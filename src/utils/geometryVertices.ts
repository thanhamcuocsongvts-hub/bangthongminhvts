import { GeometryAuxiliary, StrokePoint, StrokeVertex, WhiteboardTool } from '../types';

/**
 * Computes default geometry vertices from 2 bounding points (p1, p2)
 */
export function computeDefaultVertices(
  tool: WhiteboardTool,
  points: StrokePoint[]
): StrokeVertex[] {
  if (!points || points.length < 2) return [];
  const p1 = points[0];
  const p2 = points[points.length - 1];

  switch (tool) {
    case 'line':
    case 'dashed_line':
      return [
        { name: 'A', x: p1.x, y: p1.y, role: 'endpoint' },
        { name: 'B', x: p2.x, y: p2.y, role: 'endpoint' },
      ];

    case 'arrow':
    case 'dashed_arrow':
      return [
        { name: 'Gốc', x: p1.x, y: p1.y, role: 'endpoint' },
        { name: 'Ngọn', x: p2.x, y: p2.y, role: 'apex' },
      ];

    case 'rectangle':
    case 'rect': {
      const minX = Math.min(p1.x, p2.x);
      const maxX = Math.max(p1.x, p2.x);
      const minY = Math.min(p1.y, p2.y);
      const maxY = Math.max(p1.y, p2.y);
      return [
        { name: 'A', x: minX, y: minY, role: 'top' },
        { name: 'B', x: maxX, y: minY, role: 'top' },
        { name: 'C', x: maxX, y: maxY, role: 'base' },
        { name: 'D', x: minX, y: maxY, role: 'base' },
      ];
    }

    case 'quadrilateral': {
      const minX = Math.min(p1.x, p2.x);
      const maxX = Math.max(p1.x, p2.x);
      const minY = Math.min(p1.y, p2.y);
      const maxY = Math.max(p1.y, p2.y);
      const w = Math.max(76, maxX - minX);
      const h = Math.max(58, maxY - minY);
      return [
        { name: 'A', x: minX + w * 0.14, y: minY + h * 0.08, role: 'top' },
        { name: 'B', x: minX + w * 0.88, y: minY, role: 'top' },
        { name: 'C', x: minX + w, y: minY + h * 0.88, role: 'base' },
        { name: 'D', x: minX, y: minY + h, role: 'base' },
      ];
    }

    case 'square': {
      const side = Math.max(48, Math.max(Math.abs(p2.x - p1.x), Math.abs(p2.y - p1.y)));
      const minX = p1.x <= p2.x ? p1.x : p1.x - side;
      const minY = p1.y <= p2.y ? p1.y : p1.y - side;
      return [
        { name: 'A', x: minX, y: minY, role: 'top' },
        { name: 'B', x: minX + side, y: minY, role: 'top' },
        { name: 'C', x: minX + side, y: minY + side, role: 'base' },
        { name: 'D', x: minX, y: minY + side, role: 'base' },
      ];
    }

    case 'triangle': {
      const minX = Math.min(p1.x, p2.x);
      const maxX = Math.max(p1.x, p2.x);
      const minY = Math.min(p1.y, p2.y);
      const maxY = Math.max(p1.y, p2.y);
      const w = Math.max(60, maxX - minX);
      const h = Math.max(50, maxY - minY);
      return [
        { name: 'A', x: minX + w * 0.36, y: minY, role: 'apex' },
        { name: 'B', x: minX, y: minY + h, role: 'base' },
        { name: 'C', x: minX + w, y: minY + h, role: 'base' },
      ];
    }

    case 'right_triangle': {
      const minX = Math.min(p1.x, p2.x);
      const maxX = Math.max(p1.x, p2.x);
      const minY = Math.min(p1.y, p2.y);
      const maxY = Math.max(p1.y, p2.y);
      const w = Math.max(60, maxX - minX);
      const h = Math.max(55, maxY - minY);
      // Right angle at B (bottom-left)
      return [
        { name: 'A', x: minX, y: minY, role: 'apex' },
        { name: 'B', x: minX, y: minY + h, role: 'base' },
        { name: 'C', x: minX + w, y: minY + h, role: 'base' },
      ];
    }

    case 'equilateral_triangle': {
      const minX = Math.min(p1.x, p2.x);
      const maxX = Math.max(p1.x, p2.x);
      const minY = Math.min(p1.y, p2.y);
      const maxY = Math.max(p1.y, p2.y);
      const side = Math.max(64, Math.max(maxX - minX, (maxY - minY) / (Math.sqrt(3) / 2)));
      const h = side * (Math.sqrt(3) / 2);
      const cx = (minX + maxX) / 2;
      const cy = (minY + maxY) / 2;
      const topY = cy - h / 2;
      const botY = cy + h / 2;
      return [
        { name: 'A', x: cx, y: topY, role: 'apex' },
        { name: 'B', x: cx - side / 2, y: botY, role: 'base' },
        { name: 'C', x: cx + side / 2, y: botY, role: 'base' },
      ];
    }

    case 'isosceles_triangle': {
      const minX = Math.min(p1.x, p2.x);
      const maxX = Math.max(p1.x, p2.x);
      const minY = Math.min(p1.y, p2.y);
      const maxY = Math.max(p1.y, p2.y);
      const w = Math.max(58, maxX - minX);
      const h = Math.max(64, maxY - minY);
      const cx = minX + w / 2;
      return [
        { name: 'A', x: cx, y: minY, role: 'apex' },
        { name: 'B', x: minX, y: minY + h, role: 'base' },
        { name: 'C', x: minX + w, y: minY + h, role: 'base' },
      ];
    }

    case 'parallelogram': {
      const minX = Math.min(p1.x, p2.x);
      const maxX = Math.max(p1.x, p2.x);
      const minY = Math.min(p1.y, p2.y);
      const maxY = Math.max(p1.y, p2.y);
      const w = Math.max(75, maxX - minX);
      const h = Math.max(48, maxY - minY);
      const skew = Math.min(w * 0.24, 48);
      return [
        { name: 'A', x: minX + skew, y: minY, role: 'top' },
        { name: 'B', x: minX + w, y: minY, role: 'top' },
        { name: 'C', x: minX + w - skew, y: minY + h, role: 'base' },
        { name: 'D', x: minX, y: minY + h, role: 'base' },
      ];
    }

    case 'rhombus': {
      const minX = Math.min(p1.x, p2.x);
      const maxX = Math.max(p1.x, p2.x);
      const minY = Math.min(p1.y, p2.y);
      const maxY = Math.max(p1.y, p2.y);
      const w = Math.max(68, maxX - minX);
      const h = Math.max(68, maxY - minY);
      const cx = minX + w / 2;
      const cy = minY + h / 2;
      return [
        { name: 'A', x: cx, y: cy - h / 2, role: 'apex' },
        { name: 'B', x: cx + w / 2, y: cy, role: 'control' },
        { name: 'C', x: cx, y: cy + h / 2, role: 'base' },
        { name: 'D', x: cx - w / 2, y: cy, role: 'control' },
      ];
    }

    case 'trapezoid': {
      const minX = Math.min(p1.x, p2.x);
      const maxX = Math.max(p1.x, p2.x);
      const minY = Math.min(p1.y, p2.y);
      const maxY = Math.max(p1.y, p2.y);
      const w = Math.max(80, maxX - minX);
      const h = Math.max(50, maxY - minY);
      return [
        { name: 'A', x: minX + w * 0.18, y: minY, role: 'top' },
        { name: 'B', x: minX + w * 0.72, y: minY, role: 'top' },
        { name: 'C', x: minX + w, y: minY + h, role: 'base' },
        { name: 'D', x: minX, y: minY + h, role: 'base' },
      ];
    }

    case 'prism_tri': {
      const minX = Math.min(p1.x, p2.x);
      const maxX = Math.max(p1.x, p2.x);
      const minY = Math.min(p1.y, p2.y);
      const maxY = Math.max(p1.y, p2.y);
      const w = Math.max(68, maxX - minX);
      const h = Math.max(80, maxY - minY);
      const baseDepth = Math.min(h * 0.26, 38);
      // Top triangle A'B'C', Bottom triangle ABC (A hidden at back)
      const Ax = minX + w * 0.36;
      const Ay = minY + h - baseDepth;
      const Bx = minX;
      const By = minY + h;
      const Cx = minX + w;
      const Cy = minY + h - baseDepth * 0.25;
      const dy = -(h - baseDepth);
      return [
        { name: 'A', x: Ax, y: Ay, role: 'base' },
        { name: 'B', x: Bx, y: By, role: 'base' },
        { name: 'C', x: Cx, y: Cy, role: 'base' },
        { name: "A'", x: Ax, y: Ay + dy, role: 'top' },
        { name: "B'", x: Bx, y: By + dy, role: 'top' },
        { name: "C'", x: Cx, y: Cy + dy, role: 'top' },
      ];
    }

    case 'cuboid':
    case 'cube': {
      const w = Math.max(40, Math.abs(p2.x - p1.x));
      const h = Math.max(30, Math.abs(p2.y - p1.y));
      const x = Math.min(p1.x, p2.x);
      const y = Math.min(p1.y, p2.y) + h * 0.25;
      const fh = h * 0.75;
      const dx = Math.min(w * 0.35, 65);
      const dy = -Math.min(h * 0.3, 50);

      // Front face: A (bottom-left), B (bottom-right), C (top-right), D (top-left)
      // Rear face: A', B', C', D'
      return [
        { name: 'A', x: x, y: y + fh, role: 'base' },
        { name: 'B', x: x + w, y: y + fh, role: 'base' },
        { name: 'C', x: x + w, y: y, role: 'top' },
        { name: 'D', x: x, y: y, role: 'top' },
        { name: "A'", x: x + dx, y: y + fh + dy, role: 'control' },
        { name: "B'", x: x + w + dx, y: y + fh + dy, role: 'control' },
        { name: "C'", x: x + w + dx, y: y + dy, role: 'control' },
        { name: "D'", x: x + dx, y: y + dy, role: 'control' },
      ];
    }

    case 'pyramid_tri': {
      // 3D Triangular Pyramid S.ABC
      const w = Math.max(50, Math.abs(p2.x - p1.x));
      const h = Math.max(50, Math.abs(p2.y - p1.y));
      const topX = (p1.x + p2.x) / 2;
      const topY = Math.min(p1.y, p2.y);
      const bottomY = Math.max(p1.y, p2.y);

      return [
        { name: 'S', x: topX, y: topY, role: 'apex' },
        { name: 'A', x: topX - w * 0.15, y: bottomY - h * 0.28, role: 'base' },
        { name: 'B', x: topX - w * 0.46, y: bottomY, role: 'base' },
        { name: 'C', x: topX + w * 0.44, y: bottomY - h * 0.06, role: 'base' },
      ];
    }

    case 'pyramid_quad': {
      // 3D Parallelogram Pyramid S.ABCD
      const w = Math.max(60, Math.abs(p2.x - p1.x));
      const h = Math.max(50, Math.abs(p2.y - p1.y));
      const topX = (p1.x + p2.x) / 2 - w * 0.08;
      const topY = Math.min(p1.y, p2.y);
      const bottomY = Math.max(p1.y, p2.y);

      return [
        { name: 'S', x: topX, y: topY, role: 'apex' },
        { name: 'A', x: topX - w * 0.3, y: bottomY - h * 0.28, role: 'base' },
        { name: 'B', x: topX - w * 0.46, y: bottomY, role: 'base' },
        { name: 'C', x: topX + w * 0.24, y: bottomY, role: 'base' },
        { name: 'D', x: topX + w * 0.4, y: bottomY - h * 0.28, role: 'base' },
      ];
    }

    case 'cone': {
      // 3D Cone (Apex S, Base center O, Base right point R)
      const topY = Math.min(p1.y, p2.y);
      const bottomY = Math.max(p1.y, p2.y);
      const cx = (p1.x + p2.x) / 2;
      const rx = Math.max(18, Math.abs(p2.x - p1.x) / 2);
      const ry = Math.max(6, Math.min(rx * 0.35, 45));

      return [
        { name: 'S (Đỉnh)', x: cx, y: topY, role: 'apex' },
        { name: 'O (Tâm đáy)', x: cx, y: bottomY, role: 'base' },
        { name: 'R (Bán kính)', x: cx + rx, y: bottomY, role: 'radius' },
        { name: 'r_y', x: cx, y: bottomY + ry, role: 'control' },
      ];
    }

    case 'cylinder':
    case 'revolution_cylinder': {
      // 3D Cylinder (Top center O', Bottom center O, Radius R)
      const topY = Math.min(p1.y, p2.y);
      const bottomY = Math.max(p1.y, p2.y);
      const cx = (p1.x + p2.x) / 2;
      const rx = Math.max(18, Math.abs(p2.x - p1.x) / 2);
      const ry = Math.max(6, Math.min(rx * 0.32, 42));

      return [
        { name: "O' (Đáy trên)", x: cx, y: topY, role: 'top' },
        { name: 'O (Đáy dưới)', x: cx, y: bottomY, role: 'base' },
        { name: 'R (Bán kính)', x: cx + rx, y: bottomY, role: 'radius' },
        { name: 'r_y', x: cx, y: bottomY + ry, role: 'control' },
      ];
    }

    case 'sphere': {
      const cx = (p1.x + p2.x) / 2;
      const cy = (p1.y + p2.y) / 2;
      const r = Math.max(16, Math.sqrt(Math.pow(p2.x - p1.x, 2) + Math.pow(p2.y - p1.y, 2)) / 2);
      return [
        { name: 'O (Tâm)', x: cx, y: cy, role: 'base' },
        { name: 'R (Bán kính)', x: cx + r, y: cy, role: 'radius' },
      ];
    }

    case 'circle': {
      const radius = Math.max(8, Math.hypot(p2.x - p1.x, p2.y - p1.y));
      return [
        { name: 'O (Tâm)', x: p1.x, y: p1.y, role: 'base' },
        { name: 'R (Bán kính)', x: p1.x + radius, y: p1.y, role: 'radius' },
        { name: 'Đỉnh trên', x: p1.x, y: p1.y - radius, role: 'top' },
      ];
    }

    case 'ellipse': {
      const cx = (p1.x + p2.x) / 2;
      const cy = (p1.y + p2.y) / 2;
      const rx = Math.max(8, Math.abs(p2.x - p1.x) / 2);
      const ry = Math.max(8, Math.abs(p2.y - p1.y) / 2);
      return [
        { name: 'O (Tâm)', x: cx, y: cy, role: 'base' },
        { name: 'Rx (Trục lớn)', x: cx + rx, y: cy, role: 'radius' },
        { name: 'Ry (Trục bé)', x: cx, y: cy + ry, role: 'radius' },
        { name: 'Đỉnh trên', x: cx, y: cy - ry, role: 'top' },
      ];
    }

    default:
      return [];
  }
}

/**
 * Updates vertex positions while preserving parallel geometric properties & shape integrity
 */
export function updateVertexWithConstraints(
  tool: WhiteboardTool,
  currentVertices: StrokeVertex[],
  draggedIdx: number,
  newX: number,
  newY: number
): StrokeVertex[] {
  if (!currentVertices || currentVertices.length === 0) return currentVertices;
  const verts = currentVertices.map((v) => ({ ...v }));
  const target = verts[draggedIdx];
  if (!target) return currentVertices;

  const dx = newX - target.x;
  const dy = newY - target.y;

  switch (tool) {
    case 'line':
    case 'dashed_line':
    case 'arrow':
    case 'dashed_arrow':
      // Move only the dragged endpoint
      verts[draggedIdx] = { ...target, x: newX, y: newY };
      return verts;

    case 'rectangle':
    case 'rect': {
      // Vertices: A(0), B(1), C(2), D(3)
      // Moving any vertex keeps opposite sides parallel and rectangular
      if (draggedIdx === 0) {
        // A moved
        verts[0].x = newX;
        verts[0].y = newY;
        verts[1].y = newY; // B.y = A.y
        verts[3].x = newX; // D.x = A.x
      } else if (draggedIdx === 1) {
        // B moved
        verts[1].x = newX;
        verts[1].y = newY;
        verts[0].y = newY; // A.y = B.y
        verts[2].x = newX; // C.x = B.x
      } else if (draggedIdx === 2) {
        // C moved
        verts[2].x = newX;
        verts[2].y = newY;
        verts[3].y = newY; // D.y = C.y
        verts[1].x = newX; // B.x = C.x
      } else if (draggedIdx === 3) {
        // D moved
        verts[3].x = newX;
        verts[3].y = newY;
        verts[2].y = newY; // C.y = D.y
        verts[0].x = newX; // A.x = D.x
      }
      return verts;
    }

    case 'square': {
      // Preserve square side lengths opposite the anchor corner
      const anchorIdx = (draggedIdx + 2) % 4;
      const anchor = verts[anchorIdx];
      const rawDx = newX - anchor.x;
      const rawDy = newY - anchor.y;
      const side = Math.max(24, Math.max(Math.abs(rawDx), Math.abs(rawDy)));
      const sx = rawDx >= 0 ? 1 : -1;
      const sy = rawDy >= 0 ? 1 : -1;
      const cx = anchor.x + sx * side;
      const cy = anchor.y + sy * side;
      const minX = Math.min(anchor.x, cx);
      const maxX = Math.max(anchor.x, cx);
      const minY = Math.min(anchor.y, cy);
      const maxY = Math.max(anchor.y, cy);
      verts[0].x = minX; verts[0].y = minY;
      verts[1].x = maxX; verts[1].y = minY;
      verts[2].x = maxX; verts[2].y = maxY;
      verts[3].x = minX; verts[3].y = maxY;
      return verts;
    }

    case 'triangle': {
      verts[draggedIdx] = { ...target, x: newX, y: newY };
      return verts;
    }

    case 'right_triangle': {
      // A(0) top, B(1) right-angle corner, C(2) right
      if (draggedIdx === 0) {
        verts[0].x = verts[1].x;
        verts[0].y = newY;
      } else if (draggedIdx === 2) {
        verts[2].x = newX;
        verts[2].y = verts[1].y;
      } else if (draggedIdx === 1) {
        verts[1].x = newX;
        verts[1].y = newY;
        verts[0].x = newX;
        verts[2].y = newY;
      }
      return verts;
    }

    case 'equilateral_triangle': {
      // Keep equilateral proportion centered on base midpoint or apex
      if (draggedIdx === 0) {
        const midX = (verts[1].x + verts[2].x) / 2;
        const baseY = (verts[1].y + verts[2].y) / 2;
        const h = Math.max(24, Math.abs(baseY - newY));
        const halfBase = h / Math.sqrt(3);
        verts[0].x = midX;
        verts[0].y = newY <= baseY ? baseY - h : baseY + h;
        verts[1].x = midX - halfBase;
        verts[1].y = baseY;
        verts[2].x = midX + halfBase;
        verts[2].y = baseY;
      } else {
        const midX = (verts[1].x + verts[2].x) / 2;
        const baseY = verts[1].y;
        const halfBase = Math.max(20, Math.abs(newX - midX));
        const h = halfBase * Math.sqrt(3);
        const dirY = verts[0].y <= baseY ? -1 : 1;
        verts[1].x = midX - halfBase;
        verts[1].y = baseY;
        verts[2].x = midX + halfBase;
        verts[2].y = baseY;
        verts[0].x = midX;
        verts[0].y = baseY + dirY * h;
      }
      return verts;
    }

    case 'isosceles_triangle': {
      if (draggedIdx === 0) {
        verts[0].x = (verts[1].x + verts[2].x) / 2;
        verts[0].y = newY;
      } else {
        const midX = (verts[1].x + verts[2].x) / 2;
        const halfBase = Math.max(16, Math.abs(newX - midX));
        verts[1].x = midX - halfBase;
        verts[2].x = midX + halfBase;
        verts[1].y = newY;
        verts[2].y = newY;
        verts[0].x = midX;
      }
      return verts;
    }

    case 'parallelogram': {
      // A(0), B(1), C(2), D(3): AB = DC
      if (draggedIdx === 0) {
        verts[0].x = newX; verts[0].y = newY;
        verts[1].x += dx; verts[1].y += dy;
      } else if (draggedIdx === 1) {
        verts[1].x = newX; verts[1].y = newY;
        verts[2].x = verts[3].x + (verts[1].x - verts[0].x);
        verts[2].y = verts[3].y + (verts[1].y - verts[0].y);
      } else if (draggedIdx === 2) {
        verts[2].x = newX; verts[2].y = newY;
        verts[1].x = verts[0].x + (verts[2].x - verts[3].x);
        verts[1].y = verts[0].y + (verts[2].y - verts[3].y);
      } else if (draggedIdx === 3) {
        verts[3].x = newX; verts[3].y = newY;
        verts[2].x = verts[1].x + (verts[3].x - verts[0].x);
        verts[2].y = verts[1].y + (verts[3].y - verts[0].y);
      }
      return verts;
    }

    case 'rhombus': {
      const cx = (verts[0].x + verts[2].x) / 2;
      const cy = (verts[1].y + verts[3].y) / 2;
      if (draggedIdx === 0 || draggedIdx === 2) {
        const halfV = Math.max(16, Math.abs(newY - cy));
        verts[0] = { ...verts[0], x: cx, y: cy - halfV };
        verts[2] = { ...verts[2], x: cx, y: cy + halfV };
      } else {
        const halfH = Math.max(16, Math.abs(newX - cx));
        verts[1] = { ...verts[1], x: cx + halfH, y: cy };
        verts[3] = { ...verts[3], x: cx - halfH, y: cy };
      }
      return verts;
    }

    case 'trapezoid': {
      // Parallel horizontal bases AB // DC
      verts[draggedIdx].x = newX;
      if (draggedIdx === 0) verts[1].y = newY;
      if (draggedIdx === 1) verts[0].y = newY;
      if (draggedIdx === 2) verts[3].y = newY;
      if (draggedIdx === 3) verts[2].y = newY;
      verts[draggedIdx].y = newY;
      return verts;
    }

    case 'prism_tri': {
      // A(0), B(1), C(2) bottom; A'(3), B'(4), C'(5) top
      if (draggedIdx < 3) {
        const vAApx = verts[3].x - verts[0].x;
        const vAApy = verts[3].y - verts[0].y;
        verts[draggedIdx].x = newX;
        verts[draggedIdx].y = newY;
        verts[draggedIdx + 3].x = newX + vAApx;
        verts[draggedIdx + 3].y = newY + vAApy;
      } else {
        const baseIdx = draggedIdx - 3;
        const shiftX = newX - verts[baseIdx].x;
        const shiftY = newY - verts[baseIdx].y;
        for (let i = 0; i < 3; i++) {
          verts[i + 3].x = verts[i].x + shiftX;
          verts[i + 3].y = verts[i].y + shiftY;
        }
      }
      return verts;
    }

    case 'cuboid':
    case 'cube': {
      // 8 Vertices:
      // Front: A(0), B(1), C(2), D(3)
      // Rear: A'(4), B'(5), C'(6), D'(7)
      // Parallel constraint:
      // Vector AB = B - A, Vector AD = D - A, Vector AA' = A' - A
      // DC = AB => C = D + (B - A)
      // All rear vertices: X' = X + (A' - A)
      if (draggedIdx === 0) {
        // A moved: translate whole box or front face
        const shiftX = dx;
        const shiftY = dy;
        return verts.map((v) => ({ ...v, x: v.x + shiftX, y: v.y + shiftY }));
      } else if (draggedIdx === 1) {
        // B moved: changes width vector AB
        verts[1].x = newX;
        verts[1].y = newY;
        const vABx = verts[1].x - verts[0].x;
        const vABy = verts[1].y - verts[0].y;
        // C = D + vAB
        verts[2].x = verts[3].x + vABx;
        verts[2].y = verts[3].y + vABy;
        // Rear points update by depth vector AA'
        const vAApx = verts[4].x - verts[0].x;
        const vAApy = verts[4].y - verts[0].y;
        verts[5].x = verts[1].x + vAApx;
        verts[5].y = verts[1].y + vAApy;
        verts[6].x = verts[2].x + vAApx;
        verts[6].y = verts[2].y + vAApy;
      } else if (draggedIdx === 3) {
        // D moved: changes height vector AD
        verts[3].x = newX;
        verts[3].y = newY;
        const vADx = verts[3].x - verts[0].x;
        const vADy = verts[3].y - verts[0].y;
        // C = B + vAD
        verts[2].x = verts[1].x + vADx;
        verts[2].y = verts[1].y + vADy;
        // Rear points update
        const vAApx = verts[4].x - verts[0].x;
        const vAApy = verts[4].y - verts[0].y;
        verts[7].x = verts[3].x + vAApx;
        verts[7].y = verts[3].y + vAApy;
        verts[6].x = verts[2].x + vAApx;
        verts[6].y = verts[2].y + vAApy;
      } else if (draggedIdx === 2) {
        // C moved: stretches both width and height
        verts[2].x = newX;
        verts[2].y = newY;
        verts[1].x = newX; // Keep vertical alignment
        verts[3].y = newY; // Keep horizontal alignment
        const vAApx = verts[4].x - verts[0].x;
        const vAApy = verts[4].y - verts[0].y;
        verts[5].x = verts[1].x + vAApx;
        verts[5].y = verts[1].y + vAApy;
        verts[6].x = verts[2].x + vAApx;
        verts[6].y = verts[2].y + vAApy;
        verts[7].x = verts[3].x + vAApx;
        verts[7].y = verts[3].y + vAApy;
      } else if (draggedIdx >= 4) {
        // Any rear vertex moved: changes depth vector AA' while preserving parallel sides!
        const refIndex = draggedIdx - 4; // Corresponding front vertex (0,1,2,3)
        const frontRef = verts[refIndex];
        const newAApx = newX - frontRef.x;
        const newAApy = newY - frontRef.y;

        // Apply new AA' depth vector to all rear vertices (A', B', C', D')
        verts[4].x = verts[0].x + newAApx;
        verts[4].y = verts[0].y + newAApy;
        verts[5].x = verts[1].x + newAApx;
        verts[5].y = verts[1].y + newAApy;
        verts[6].x = verts[2].x + newAApx;
        verts[6].y = verts[2].y + newAApy;
        verts[7].x = verts[3].x + newAApx;
        verts[7].y = verts[3].y + newAApy;
      }
      return verts;
    }

    case 'pyramid_tri': {
      // S(0), A(1), B(2), C(3)
      if (draggedIdx === 0) {
        // Apex S moves freely (height and tilt)
        verts[0].x = newX;
        verts[0].y = newY;
      } else {
        // Base vertex moves
        verts[draggedIdx].x = newX;
        verts[draggedIdx].y = newY;
      }
      return verts;
    }

    case 'pyramid_quad': {
      // S(0), A(1), B(2), C(3), D(4)
      // Parallelogram base constraint: AB = DC, AD = BC
      // C = B + (D - A)
      if (draggedIdx === 0) {
        // Apex S moves freely
        verts[0].x = newX;
        verts[0].y = newY;
      } else if (draggedIdx === 1) {
        // A moved: shifts entire base
        const shiftX = dx;
        const shiftY = dy;
        for (let i = 1; i <= 4; i++) {
          verts[i].x += shiftX;
          verts[i].y += shiftY;
        }
      } else if (draggedIdx === 2) {
        // B moved: updates C = B + (D - A)
        verts[2].x = newX;
        verts[2].y = newY;
        verts[3].x = verts[2].x + (verts[4].x - verts[1].x);
        verts[3].y = verts[2].y + (verts[4].y - verts[1].y);
      } else if (draggedIdx === 4) {
        // D moved: updates C = D + (B - A)
        verts[4].x = newX;
        verts[4].y = newY;
        verts[3].x = verts[4].x + (verts[2].x - verts[1].x);
        verts[3].y = verts[4].y + (verts[2].y - verts[1].y);
      } else if (draggedIdx === 3) {
        // C moved: adjusts B and D symmetrically
        verts[3].x = newX;
        verts[3].y = newY;
      }
      return verts;
    }

    case 'cone': {
      // S(0), O(1), R(2), r_y(3)
      if (draggedIdx === 0) {
        // S apex moved
        verts[0].x = newX;
        verts[0].y = newY;
      } else if (draggedIdx === 1) {
        // O center moved: shifts base
        const shiftX = dx;
        const shiftY = dy;
        verts[1].x += shiftX;
        verts[1].y += shiftY;
        verts[2].x += shiftX;
        verts[2].y += shiftY;
        verts[3].x += shiftX;
        verts[3].y += shiftY;
      } else if (draggedIdx === 2) {
        // Radius R moved
        const rx = Math.max(12, Math.abs(newX - verts[1].x));
        verts[2].x = verts[1].x + rx;
        verts[2].y = verts[1].y;
      } else if (draggedIdx === 3) {
        // Ry control moved
        const ry = Math.max(4, Math.abs(newY - verts[1].y));
        verts[3].x = verts[1].x;
        verts[3].y = verts[1].y + ry;
      }
      return verts;
    }

    case 'cylinder':
    case 'revolution_cylinder': {
      // O'(0), O(1), R(2), r_y(3)
      if (draggedIdx === 0) {
        // Top center O' moved (changes height and tilt vector OO')
        verts[0].x = newX;
        verts[0].y = newY;
      } else if (draggedIdx === 1) {
        // Bottom center O moved: shifts base
        const shiftX = dx;
        const shiftY = dy;
        verts[1].x += shiftX;
        verts[1].y += shiftY;
        verts[2].x += shiftX;
        verts[2].y += shiftY;
        verts[3].x += shiftX;
        verts[3].y += shiftY;
      } else if (draggedIdx === 2) {
        // Radius R moved: scales radius symmetrically
        const rx = Math.max(12, Math.abs(newX - verts[1].x));
        verts[2].x = verts[1].x + rx;
      } else if (draggedIdx === 3) {
        // Ry control moved
        const ry = Math.max(4, Math.abs(newY - verts[1].y));
        verts[3].y = verts[1].y + ry;
      }
      return verts;
    }

    case 'sphere': {
      // O(0), R(1)
      if (draggedIdx === 0) {
        const shiftX = dx;
        const shiftY = dy;
        verts[0].x += shiftX;
        verts[0].y += shiftY;
        verts[1].x += shiftX;
        verts[1].y += shiftY;
      } else {
        const r = Math.max(12, Math.sqrt(Math.pow(newX - verts[0].x, 2) + Math.pow(newY - verts[0].y, 2)));
        verts[1].x = verts[0].x + r;
        verts[1].y = verts[0].y;
      }
      return verts;
    }

    case 'circle': {
      if (draggedIdx === 0) {
        // Dragging center O: smoothly shifts center and all perimeter handles
        const shiftX = dx;
        const shiftY = dy;
        verts.forEach((v) => {
          v.x += shiftX;
          v.y += shiftY;
        });
      } else {
        // Dragging perimeter handle: update radius smoothly in all directions
        const O = verts[0];
        const newRadius = Math.max(8, Math.hypot(newX - O.x, newY - O.y));
        if (verts[1]) {
          verts[1].x = O.x + newRadius;
          verts[1].y = O.y;
        }
        if (verts[2]) {
          verts[2].x = O.x;
          verts[2].y = O.y - newRadius;
        }
      }
      return verts;
    }

    case 'ellipse': {
      if (draggedIdx === 0) {
        // Center O: shifts all handles
        const shiftX = dx;
        const shiftY = dy;
        verts.forEach((v) => {
          v.x += shiftX;
          v.y += shiftY;
        });
      } else if (draggedIdx === 1) {
        // Horizontal radius Rx
        const rx = Math.max(8, Math.abs(newX - verts[0].x));
        verts[1].x = verts[0].x + rx;
        verts[1].y = verts[0].y;
      } else if (draggedIdx === 2) {
        // Vertical radius Ry (bottom)
        const ry = Math.max(8, Math.abs(newY - verts[0].y));
        verts[2].x = verts[0].x;
        verts[2].y = verts[0].y + ry;
        if (verts[3]) {
          verts[3].x = verts[0].x;
          verts[3].y = verts[0].y - ry;
        }
      } else if (draggedIdx === 3) {
        // Vertical radius Ry (top)
        const ry = Math.max(8, Math.abs(newY - verts[0].y));
        verts[3].x = verts[0].x;
        verts[3].y = verts[0].y - ry;
        if (verts[2]) {
          verts[2].x = verts[0].x;
          verts[2].y = verts[0].y + ry;
        }
      }
      return verts;
    }

    default:
      verts[draggedIdx] = { ...target, x: newX, y: newY };
      return verts;
  }
}

export interface ShapeRenderOptions {
  showVertexLabels?: boolean;
  auxiliaries?: GeometryAuxiliary[];
  labelColor?: string;
}

function cleanVertexDisplayName(name: string): string {
  const trimmed = (name || '').trim();
  if (!trimmed) return '';
  if (trimmed === 'r_y' || trimmed === 'Đỉnh trên' || trimmed.startsWith('Rx') || trimmed.startsWith('Ry')) {
    return '';
  }
  const paren = trimmed.match(/^([A-Za-z0-9'₀-₉]+)\s*\(/);
  if (paren) return paren[1];
  return trimmed;
}

function drawOutwardPointLabel(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  cx: number,
  cy: number,
  label: string,
  color: string,
  offsetDist: number = 17
) {
  if (!label) return;
  const vx = px - cx;
  const vy = py - cy;
  const dist = Math.hypot(vx, vy) || 1;
  const ox = dist < 4 ? 10 : (vx / dist) * offsetDist;
  const oy = dist < 4 ? -12 : (vy / dist) * offsetDist;

  ctx.save();
  ctx.font = 'bold 15px "Cambria", "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.85)';
  ctx.strokeText(label, px + ox, py + oy);
  ctx.fillStyle = color;
  ctx.fillText(label, px + ox, py + oy);
  ctx.restore();
}

function drawRightAngleMarker(
  ctx: CanvasRenderingContext2D,
  corner: { x: number; y: number },
  leg1Target: { x: number; y: number },
  leg2Target: { x: number; y: number },
  color: string,
  sizePx: number = 11
) {
  const v1x = leg1Target.x - corner.x;
  const v1y = leg1Target.y - corner.y;
  const l1 = Math.hypot(v1x, v1y) || 1;
  const v2x = leg2Target.x - corner.x;
  const v2y = leg2Target.y - corner.y;
  const l2 = Math.hypot(v2x, v2y) || 1;
  const mk = Math.max(7, Math.min(sizePx, Math.min(l1, l2) * 0.25));
  const u1x = (v1x / l1) * mk;
  const u1y = (v1y / l1) * mk;
  const u2x = (v2x / l2) * mk;
  const u2y = (v2y / l2) * mk;

  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.4;
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(corner.x + u1x, corner.y + u1y);
  ctx.lineTo(corner.x + u1x + u2x, corner.y + u1y + u2y);
  ctx.lineTo(corner.x + u2x, corner.y + u2y);
  ctx.stroke();
  ctx.restore();
}

function drawMidpointTicks(
  ctx: CanvasRenderingContext2D,
  A: { x: number; y: number },
  M: { x: number; y: number },
  B: { x: number; y: number },
  color: string
) {
  const drawTickOnSegment = (p1: { x: number; y: number }, p2: { x: number; y: number }) => {
    const mx = (p1.x + p2.x) / 2;
    const my = (p1.y + p2.y) / 2;
    const len = Math.hypot(p2.x - p1.x, p2.y - p1.y) || 1;
    const nx = (-(p2.y - p1.y) / len) * 4.5;
    const ny = ((p2.x - p1.x) / len) * 4.5;
    ctx.moveTo(mx - nx, my - ny);
    ctx.lineTo(mx + nx, my + ny);
  };
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5;
  ctx.setLineDash([]);
  ctx.beginPath();
  drawTickOnSegment(A, M);
  drawTickOnSegment(M, B);
  ctx.stroke();
  ctx.restore();
}

function drawAuxPointDot(
  ctx: CanvasRenderingContext2D,
  pt: { x: number; y: number },
  color: string
) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.arc(pt.x, pt.y, 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawGeometryAuxiliaries(
  ctx: CanvasRenderingContext2D,
  tool: WhiteboardTool,
  vertices: StrokeVertex[],
  auxiliaries: GeometryAuxiliary[],
  baseColor: string,
  baseSize: number,
  centroidX: number,
  centroidY: number
) {
  const namedPoints = new Map<string, { x: number; y: number }>();
  vertices.forEach((v) => {
    const clean = cleanVertexDisplayName(v.name);
    if (clean) namedPoints.set(clean.toUpperCase(), { x: v.x, y: v.y });
    if (v.name) namedPoints.set(v.name.trim().toUpperCase(), { x: v.x, y: v.y });
  });

  const resolvePt = (name?: string, fallbackIdx?: number): { x: number; y: number } | null => {
    if (name) {
      const found = namedPoints.get(name.trim().toUpperCase());
      if (found) return found;
    }
    if (fallbackIdx !== undefined && vertices[fallbackIdx]) {
      return { x: vertices[fallbackIdx].x, y: vertices[fallbackIdx].y };
    }
    return null;
  };

  for (const aux of auxiliaries) {
    const auxColor = aux.color || '#facc15';
    const lineColor = aux.color || '#38bdf8';

    if (aux.type === 'altitude') {
      const P = resolvePt(aux.from, 0);
      const A = resolvePt(aux.edgeStart, 1);
      const B = resolvePt(aux.edgeEnd, 2);
      if (P && A && B) {
        const abx = B.x - A.x;
        const aby = B.y - A.y;
        const abLenSq = abx * abx + aby * aby || 1;
        const t = ((P.x - A.x) * abx + (P.y - A.y) * aby) / abLenSq;
        const H = { x: A.x + t * abx, y: A.y + t * aby };

        if (aux.label) {
          namedPoints.set(aux.label.trim().toUpperCase(), H);
        }

        // Extend base line lightly if altitude foot lies outside segment [A, B]
        if (t < 0 || t > 1) {
          const anchor = t < 0 ? A : B;
          ctx.save();
          ctx.strokeStyle = baseColor;
          ctx.lineWidth = Math.max(1.2, baseSize * 0.65);
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(anchor.x, anchor.y);
          ctx.lineTo(H.x, H.y);
          ctx.stroke();
          ctx.restore();
        }

        ctx.save();
        ctx.strokeStyle = lineColor;
        ctx.lineWidth = Math.max(1.6, baseSize * 0.8);
        if (aux.dashed) ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(P.x, P.y);
        ctx.lineTo(H.x, H.y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        const refOnLine = Math.hypot(A.x - H.x, A.y - H.y) > 8 ? A : B;
        drawRightAngleMarker(ctx, H, P, refOnLine, auxColor, 11);
        drawAuxPointDot(ctx, H, auxColor);
        drawOutwardPointLabel(ctx, H.x, H.y, P.x, P.y, aux.label || 'H', auxColor, 15);
      }
    } else if (aux.type === 'midpoint' || aux.type === 'median') {
      const A = resolvePt(aux.edgeStart, 1);
      const B = resolvePt(aux.edgeEnd, 2);
      const P = aux.type === 'median' ? resolvePt(aux.from, 0) : null;
      if (A && B) {
        const M = { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 };
        if (aux.label) {
          namedPoints.set(aux.label.trim().toUpperCase(), M);
        }
        if (P) {
          ctx.save();
          ctx.strokeStyle = lineColor;
          ctx.lineWidth = Math.max(1.6, baseSize * 0.8);
          if (aux.dashed) ctx.setLineDash([6, 4]);
          ctx.beginPath();
          ctx.moveTo(P.x, P.y);
          ctx.lineTo(M.x, M.y);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        }
        drawMidpointTicks(ctx, A, M, B, auxColor);
        drawAuxPointDot(ctx, M, auxColor);
        drawOutwardPointLabel(ctx, M.x, M.y, centroidX, centroidY, aux.label || 'M', auxColor, 15);
      }
    } else if (aux.type === 'angle_bisector') {
      const P = resolvePt(aux.from, 0);
      const A = resolvePt(aux.edgeStart, 1);
      const B = resolvePt(aux.edgeEnd, 2);
      if (P && A && B) {
        const dPA = Math.hypot(A.x - P.x, A.y - P.y) || 1;
        const dPB = Math.hypot(B.x - P.x, B.y - P.y) || 1;
        const D = {
          x: (dPB * A.x + dPA * B.x) / (dPA + dPB),
          y: (dPB * A.y + dPA * B.y) / (dPA + dPB),
        };
        if (aux.label) {
          namedPoints.set(aux.label.trim().toUpperCase(), D);
        }
        ctx.save();
        ctx.strokeStyle = lineColor;
        ctx.lineWidth = Math.max(1.6, baseSize * 0.8);
        if (aux.dashed) ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(P.x, P.y);
        ctx.lineTo(D.x, D.y);
        ctx.stroke();
        ctx.setLineDash([]);

        // Two equal-angle arc marks at vertex P
        const angA = Math.atan2(A.y - P.y, A.x - P.x);
        const angD = Math.atan2(D.y - P.y, D.x - P.x);
        const angB = Math.atan2(B.y - P.y, B.x - P.x);
        const normalizeArc = (a1: number, a2: number) => {
          let diff = a2 - a1;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          ctx.beginPath();
          ctx.arc(P.x, P.y, 18, a1, a1 + diff, diff < 0);
          ctx.stroke();
        };
        ctx.strokeStyle = auxColor;
        ctx.lineWidth = 1.3;
        normalizeArc(angA, angD);
        ctx.beginPath();
        let diff2 = angB - angD;
        while (diff2 > Math.PI) diff2 -= Math.PI * 2;
        while (diff2 < -Math.PI) diff2 += Math.PI * 2;
        ctx.arc(P.x, P.y, 21, angD, angD + diff2, diff2 < 0);
        ctx.stroke();
        ctx.restore();

        drawAuxPointDot(ctx, D, auxColor);
        drawOutwardPointLabel(ctx, D.x, D.y, P.x, P.y, aux.label || 'D', auxColor, 15);
      }
    } else if (aux.type === 'centroid') {
      const p0 = resolvePt(aux.from, 0);
      const p1 = resolvePt(aux.edgeStart, 1);
      const p2 = resolvePt(aux.edgeEnd, 2);
      if (p0 && p1 && p2) {
        const G = { x: (p0.x + p1.x + p2.x) / 3, y: (p0.y + p1.y + p2.y) / 3 };
        if (aux.label) namedPoints.set(aux.label.trim().toUpperCase(), G);
        const mid12 = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };
        const mid02 = { x: (p0.x + p2.x) / 2, y: (p0.y + p2.y) / 2 };
        ctx.save();
        ctx.strokeStyle = lineColor;
        ctx.globalAlpha = 0.7;
        ctx.lineWidth = 1.2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y); ctx.lineTo(mid12.x, mid12.y);
        ctx.moveTo(p1.x, p1.y); ctx.lineTo(mid02.x, mid02.y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
        drawAuxPointDot(ctx, G, auxColor);
        drawOutwardPointLabel(ctx, G.x, G.y, G.x - 10, G.y + 10, aux.label || 'G', auxColor, 14);
      }
    } else if (aux.type === 'segment') {
      const P1 = resolvePt(aux.from);
      const P2 = resolvePt(aux.to);
      if (P1 && P2) {
        ctx.save();
        ctx.strokeStyle = lineColor;
        ctx.lineWidth = Math.max(1.6, baseSize * 0.8);
        if (aux.dashed) ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(P1.x, P1.y);
        ctx.lineTo(P2.x, P2.y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }
    } else if (aux.type === 'right_angle') {
      const C = resolvePt(aux.at || aux.from, 0);
      const P1 = resolvePt(aux.edgeStart || aux.from, 1);
      const P2 = resolvePt(aux.edgeEnd || aux.to, 2);
      if (C && P1 && P2) {
        drawRightAngleMarker(ctx, C, P1, P2, auxColor, 12);
      }
    } else if (tool === 'circle' && vertices.length >= 2) {
      const O = vertices[0];
      const Rpt = vertices[1];
      const radius = Math.max(8, Math.hypot(Rpt.x - O.x, Rpt.y - O.y));
      if (aux.type === 'diameter') {
        const A = { x: O.x - radius, y: O.y };
        const B = { x: O.x + radius, y: O.y };
        ctx.save();
        ctx.strokeStyle = lineColor;
        ctx.lineWidth = Math.max(1.5, baseSize * 0.75);
        ctx.beginPath();
        ctx.moveTo(A.x, A.y);
        ctx.lineTo(B.x, B.y);
        ctx.stroke();
        ctx.restore();
        drawAuxPointDot(ctx, A, auxColor);
        drawAuxPointDot(ctx, B, auxColor);
        drawOutwardPointLabel(ctx, A.x, A.y, O.x, O.y, aux.edgeStart || 'A', auxColor, 14);
        drawOutwardPointLabel(ctx, B.x, B.y, O.x, O.y, aux.edgeEnd || 'B', auxColor, 14);
      } else if (aux.type === 'circle_radius') {
        const ang = -Math.PI / 5;
        const M = { x: O.x + radius * Math.cos(ang), y: O.y + radius * Math.sin(ang) };
        ctx.save();
        ctx.strokeStyle = lineColor;
        ctx.lineWidth = Math.max(1.5, baseSize * 0.75);
        ctx.beginPath();
        ctx.moveTo(O.x, O.y);
        ctx.lineTo(M.x, M.y);
        ctx.stroke();
        ctx.restore();
        drawAuxPointDot(ctx, O, auxColor);
        drawAuxPointDot(ctx, M, auxColor);
        if (aux.label) {
          drawOutwardPointLabel(ctx, M.x, M.y, O.x, O.y, aux.label, auxColor, 14);
        }
      } else if (aux.type === 'tangent') {
        const T = { x: O.x + radius, y: O.y };
        ctx.save();
        ctx.strokeStyle = lineColor;
        ctx.lineWidth = Math.max(1.6, baseSize * 0.75);
        ctx.beginPath();
        ctx.moveTo(O.x, O.y);
        ctx.lineTo(T.x, T.y);
        ctx.moveTo(T.x, T.y - radius * 0.85);
        ctx.lineTo(T.x, T.y + radius * 0.85);
        ctx.stroke();
        ctx.restore();
        drawRightAngleMarker(ctx, T, O, { x: T.x, y: T.y - 30 }, auxColor, 11);
        drawAuxPointDot(ctx, T, auxColor);
        drawOutwardPointLabel(ctx, T.x, T.y, O.x, O.y, aux.label || 'M', auxColor, 15);
      }
    }
  }
}

/**
 * Draws shape using dynamic custom vertices (maintaining strict geometric laws & dashed lines)
 */
export function drawShapeWithVertices(
  ctx: CanvasRenderingContext2D,
  tool: WhiteboardTool,
  vertices: StrokeVertex[],
  color: string,
  size: number,
  renderOpts?: ShapeRenderOptions
) {
  if (!vertices || vertices.length === 0) return;

  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = size;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.shadowColor = color;
  ctx.shadowBlur = 1;

  switch (tool) {
    case 'line':
      if (vertices.length >= 2) {
        ctx.beginPath();
        ctx.moveTo(vertices[0].x, vertices[0].y);
        ctx.lineTo(vertices[1].x, vertices[1].y);
        ctx.stroke();
      }
      break;

    case 'dashed_line':
      if (vertices.length >= 2) {
        ctx.beginPath();
        ctx.setLineDash([12, 8]);
        ctx.moveTo(vertices[0].x, vertices[0].y);
        ctx.lineTo(vertices[1].x, vertices[1].y);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      break;

    case 'arrow':
    case 'dashed_arrow':
      if (vertices.length >= 2) {
        const p1 = vertices[0];
        const p2 = vertices[1];
        const headLength = Math.max(14, size * 3.2);
        const dx = p2.x - p1.x;
        const dy = p2.y - p1.y;
        const angle = Math.atan2(dy, dx);

        ctx.beginPath();
        if (tool === 'dashed_arrow') ctx.setLineDash([10, 6]);
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
        if (tool === 'dashed_arrow') ctx.setLineDash([]);

        ctx.beginPath();
        ctx.moveTo(p2.x, p2.y);
        ctx.lineTo(p2.x - headLength * Math.cos(angle - Math.PI / 6), p2.y - headLength * Math.sin(angle - Math.PI / 6));
        ctx.moveTo(p2.x, p2.y);
        ctx.lineTo(p2.x - headLength * Math.cos(angle + Math.PI / 6), p2.y - headLength * Math.sin(angle + Math.PI / 6));
        ctx.stroke();
      }
      break;

    case 'rectangle':
    case 'rect':
    case 'quadrilateral':
      if (vertices.length >= 4) {
        ctx.beginPath();
        ctx.moveTo(vertices[0].x, vertices[0].y);
        ctx.lineTo(vertices[1].x, vertices[1].y);
        ctx.lineTo(vertices[2].x, vertices[2].y);
        ctx.lineTo(vertices[3].x, vertices[3].y);
        ctx.closePath();
        ctx.stroke();
      }
      break;

    case 'square':
      if (vertices.length >= 4) {
        const [A, B, C, D] = vertices;
        ctx.beginPath();
        ctx.moveTo(A.x, A.y);
        ctx.lineTo(B.x, B.y);
        ctx.lineTo(C.x, C.y);
        ctx.lineTo(D.x, D.y);
        ctx.closePath();
        ctx.stroke();

        // Right-angle marker at A (top-left)
        const sideLen = Math.hypot(B.x - A.x, B.y - A.y);
        const mk = Math.max(8, Math.min(16, sideLen * 0.16));
        ctx.save();
        ctx.lineWidth = Math.max(1.2, size * 0.6);
        ctx.beginPath();
        ctx.moveTo(A.x + mk, A.y);
        ctx.lineTo(A.x + mk, A.y + mk);
        ctx.lineTo(A.x, A.y + mk);
        ctx.stroke();
        ctx.restore();
      }
      break;

    case 'triangle':
      if (vertices.length >= 3) {
        const [A, B, C] = vertices;
        ctx.beginPath();
        ctx.moveTo(A.x, A.y);
        ctx.lineTo(B.x, B.y);
        ctx.lineTo(C.x, C.y);
        ctx.closePath();
        ctx.stroke();
      }
      break;

    case 'right_triangle':
      if (vertices.length >= 3) {
        const [A, B, C] = vertices;
        ctx.beginPath();
        ctx.moveTo(A.x, A.y);
        ctx.lineTo(B.x, B.y);
        ctx.lineTo(C.x, C.y);
        ctx.closePath();
        ctx.stroke();

        // Crisp textbook right-angle symbol at vertex B
        const vBAx = A.x - B.x;
        const vBAy = A.y - B.y;
        const lenBA = Math.hypot(vBAx, vBAy) || 1;
        const vBCx = C.x - B.x;
        const vBCy = C.y - B.y;
        const lenBC = Math.hypot(vBCx, vBCy) || 1;
        const mk = Math.max(9, Math.min(18, Math.min(lenBA, lenBC) * 0.22));
        const uAx = (vBAx / lenBA) * mk;
        const uAy = (vBAy / lenBA) * mk;
        const uCx = (vBCx / lenBC) * mk;
        const uCy = (vBCy / lenBC) * mk;

        ctx.save();
        ctx.lineWidth = Math.max(1.3, size * 0.62);
        ctx.beginPath();
        ctx.moveTo(B.x + uAx, B.y + uAy);
        ctx.lineTo(B.x + uAx + uCx, B.y + uAy + uCy);
        ctx.lineTo(B.x + uCx, B.y + uCy);
        ctx.stroke();
        ctx.restore();
      }
      break;

    case 'equilateral_triangle':
      if (vertices.length >= 3) {
        const [A, B, C] = vertices;
        ctx.beginPath();
        ctx.moveTo(A.x, A.y);
        ctx.lineTo(B.x, B.y);
        ctx.lineTo(C.x, C.y);
        ctx.closePath();
        ctx.stroke();

        // Equal-side tick marks on all 3 edges
        const drawSingleTick = (p1: StrokeVertex, p2: StrokeVertex) => {
          const mx = (p1.x + p2.x) / 2;
          const my = (p1.y + p2.y) / 2;
          const len = Math.hypot(p2.x - p1.x, p2.y - p1.y) || 1;
          const nx = (-(p2.y - p1.y) / len) * 5;
          const ny = ((p2.x - p1.x) / len) * 5;
          ctx.moveTo(mx - nx, my - ny);
          ctx.lineTo(mx + nx, my + ny);
        };
        ctx.save();
        ctx.lineWidth = Math.max(1.2, size * 0.6);
        ctx.beginPath();
        drawSingleTick(A, B);
        drawSingleTick(B, C);
        drawSingleTick(C, A);
        ctx.stroke();
        ctx.restore();
      }
      break;

    case 'isosceles_triangle':
      if (vertices.length >= 3) {
        const [A, B, C] = vertices;
        ctx.beginPath();
        ctx.moveTo(A.x, A.y);
        ctx.lineTo(B.x, B.y);
        ctx.lineTo(C.x, C.y);
        ctx.closePath();
        ctx.stroke();

        // Equal tick marks on legs AB and AC
        const drawLegTick = (p1: StrokeVertex, p2: StrokeVertex) => {
          const mx = (p1.x + p2.x) / 2;
          const my = (p1.y + p2.y) / 2;
          const len = Math.hypot(p2.x - p1.x, p2.y - p1.y) || 1;
          const nx = (-(p2.y - p1.y) / len) * 5;
          const ny = ((p2.x - p1.x) / len) * 5;
          ctx.moveTo(mx - nx, my - ny);
          ctx.lineTo(mx + nx, my + ny);
        };
        ctx.save();
        ctx.lineWidth = Math.max(1.2, size * 0.6);
        ctx.beginPath();
        drawLegTick(A, B);
        drawLegTick(A, C);
        ctx.stroke();
        ctx.restore();
      }
      break;

    case 'parallelogram':
    case 'trapezoid':
      if (vertices.length >= 4) {
        const [A, B, C, D] = vertices;
        ctx.beginPath();
        ctx.moveTo(A.x, A.y);
        ctx.lineTo(B.x, B.y);
        ctx.lineTo(C.x, C.y);
        ctx.lineTo(D.x, D.y);
        ctx.closePath();
        ctx.stroke();
      }
      break;

    case 'rhombus':
      if (vertices.length >= 4) {
        const [A, B, C, D] = vertices;
        ctx.beginPath();
        ctx.moveTo(A.x, A.y);
        ctx.lineTo(B.x, B.y);
        ctx.lineTo(C.x, C.y);
        ctx.lineTo(D.x, D.y);
        ctx.closePath();
        ctx.stroke();

        // Subtle dashed perpendicular diagonals AC & BD
        ctx.save();
        ctx.lineWidth = Math.max(1, size * 0.5);
        ctx.globalAlpha = 0.6;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(A.x, A.y); ctx.lineTo(C.x, C.y);
        ctx.moveTo(D.x, D.y); ctx.lineTo(B.x, B.y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }
      break;

    case 'prism_tri':
      if (vertices.length >= 6) {
        const [A, B, C, Ap, Bp, Cp] = vertices;
        // Top triangle A'B'C' (all visible)
        ctx.beginPath();
        ctx.moveTo(Ap.x, Ap.y);
        ctx.lineTo(Bp.x, Bp.y);
        ctx.lineTo(Cp.x, Cp.y);
        ctx.closePath();
        // Visible side edges BB', CC' and front bottom BC
        ctx.moveTo(B.x, B.y); ctx.lineTo(Bp.x, Bp.y);
        ctx.moveTo(C.x, C.y); ctx.lineTo(Cp.x, Cp.y);
        ctx.moveTo(B.x, B.y); ctx.lineTo(C.x, C.y);
        ctx.stroke();

        // Hidden back edges AA', AB, AC (dashed)
        ctx.beginPath();
        ctx.setLineDash([6, 5]);
        ctx.moveTo(A.x, A.y); ctx.lineTo(Ap.x, Ap.y);
        ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y);
        ctx.moveTo(A.x, A.y); ctx.lineTo(C.x, C.y);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      break;

    case 'cuboid':
    case 'cube':
      if (vertices.length >= 8) {
        const [A, B, C, D, Ap, Bp, Cp, Dp] = vertices;

        // Front Face: A-B-C-D (solid)
        ctx.beginPath();
        ctx.moveTo(A.x, A.y);
        ctx.lineTo(B.x, B.y);
        ctx.lineTo(C.x, C.y);
        ctx.lineTo(D.x, D.y);
        ctx.closePath();
        ctx.stroke();

        // Visible Connecting Edges & Top/Right rear edges (solid)
        ctx.beginPath();
        ctx.moveTo(D.x, D.y); ctx.lineTo(Dp.x, Dp.y);
        ctx.moveTo(C.x, C.y); ctx.lineTo(Cp.x, Cp.y);
        ctx.moveTo(B.x, B.y); ctx.lineTo(Bp.x, Bp.y);
        ctx.moveTo(Dp.x, Dp.y); ctx.lineTo(Cp.x, Cp.y);
        ctx.moveTo(Cp.x, Cp.y); ctx.lineTo(Bp.x, Bp.y);
        ctx.stroke();

        // Hidden Edges: A -> A', A' -> D', A' -> B' (dashed)
        ctx.beginPath();
        ctx.setLineDash([6, 5]);
        ctx.moveTo(A.x, A.y); ctx.lineTo(Ap.x, Ap.y);
        ctx.moveTo(Ap.x, Ap.y); ctx.lineTo(Dp.x, Dp.y);
        ctx.moveTo(Ap.x, Ap.y); ctx.lineTo(Bp.x, Bp.y);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      break;

    case 'pyramid_tri':
      if (vertices.length >= 4) {
        const [S, A, B, C] = vertices;

        // Visible edges: SB, SC, BC
        ctx.beginPath();
        ctx.moveTo(S.x, S.y); ctx.lineTo(B.x, B.y);
        ctx.moveTo(S.x, S.y); ctx.lineTo(C.x, C.y);
        ctx.moveTo(B.x, B.y); ctx.lineTo(C.x, C.y);
        ctx.stroke();

        // Hidden edges: SA, AB, AC
        ctx.beginPath();
        ctx.setLineDash([6, 5]);
        ctx.moveTo(S.x, S.y); ctx.lineTo(A.x, A.y);
        ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y);
        ctx.moveTo(A.x, A.y); ctx.lineTo(C.x, C.y);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      break;

    case 'pyramid_quad':
      if (vertices.length >= 5) {
        const [S, A, B, C, D] = vertices;

        // Visible edges: SB, SC, SD, BC, CD
        ctx.beginPath();
        ctx.moveTo(S.x, S.y); ctx.lineTo(B.x, B.y);
        ctx.moveTo(S.x, S.y); ctx.lineTo(C.x, C.y);
        ctx.moveTo(S.x, S.y); ctx.lineTo(D.x, D.y);
        ctx.moveTo(B.x, B.y); ctx.lineTo(C.x, C.y);
        ctx.moveTo(C.x, C.y); ctx.lineTo(D.x, D.y);
        ctx.stroke();

        // Hidden edges: SA, AB, AD
        ctx.beginPath();
        ctx.setLineDash([6, 5]);
        ctx.moveTo(S.x, S.y); ctx.lineTo(A.x, A.y);
        ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y);
        ctx.moveTo(A.x, A.y); ctx.lineTo(D.x, D.y);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      break;

    case 'cone':
      if (vertices.length >= 4) {
        const [S, O, R, Ry] = vertices;
        const rx = Math.max(12, Math.abs(R.x - O.x));
        const ry = Math.max(4, Math.abs(Ry.y - O.y));

        // Side generator lines
        ctx.beginPath();
        ctx.moveTo(S.x, S.y); ctx.lineTo(O.x - rx, O.y);
        ctx.moveTo(S.x, S.y); ctx.lineTo(O.x + rx, O.y);
        ctx.stroke();

        // Front half ellipse (solid)
        ctx.beginPath();
        ctx.ellipse(O.x, O.y, rx, ry, 0, 0, Math.PI);
        ctx.stroke();

        // Back half ellipse + height axis + radius (dashed)
        ctx.beginPath();
        ctx.setLineDash([6, 5]);
        ctx.ellipse(O.x, O.y, rx, ry, 0, Math.PI, 2 * Math.PI);
        ctx.moveTo(S.x, S.y); ctx.lineTo(O.x, O.y); // Height SO
        ctx.moveTo(O.x, O.y); ctx.lineTo(O.x + rx, O.y); // Radius R
        ctx.stroke();
        ctx.setLineDash([]);
      }
      break;

    case 'cylinder':
    case 'revolution_cylinder':
      if (vertices.length >= 4) {
        const [Op, O, R, Ry] = vertices;
        const rx = Math.max(12, Math.abs(R.x - O.x));
        const ry = Math.max(4, Math.abs(Ry.y - O.y));

        // Top full ellipse (solid)
        ctx.beginPath();
        ctx.ellipse(Op.x, Op.y, rx, ry, 0, 0, 2 * Math.PI);
        ctx.stroke();

        // Lateral generator lines (solid)
        ctx.beginPath();
        ctx.moveTo(Op.x - rx, Op.y); ctx.lineTo(O.x - rx, O.y);
        ctx.moveTo(Op.x + rx, Op.y); ctx.lineTo(O.x + rx, O.y);
        ctx.stroke();

        // Bottom front arc (solid)
        ctx.beginPath();
        ctx.ellipse(O.x, O.y, rx, ry, 0, 0, Math.PI);
        ctx.stroke();

        // Bottom back arc + axis OO' + radius (dashed)
        ctx.beginPath();
        ctx.setLineDash([6, 5]);
        ctx.ellipse(O.x, O.y, rx, ry, 0, Math.PI, 2 * Math.PI);
        ctx.moveTo(Op.x, Op.y); ctx.lineTo(O.x, O.y); // Axis OO'
        ctx.moveTo(O.x, O.y); ctx.lineTo(O.x + rx, O.y); // Radius
        ctx.stroke();
        ctx.setLineDash([]);
      }
      break;

    case 'sphere':
      if (vertices.length >= 2) {
        const [O, R] = vertices;
        const r = Math.max(12, Math.abs(R.x - O.x));
        const ry = Math.max(4, r * 0.32);

        // Outer circle (solid)
        ctx.beginPath();
        ctx.arc(O.x, O.y, r, 0, 2 * Math.PI);
        ctx.stroke();

        // Front equator (solid)
        ctx.beginPath();
        ctx.ellipse(O.x, O.y, r, ry, 0, 0, Math.PI);
        ctx.stroke();

        // Back equator + vertical axis (dashed)
        ctx.beginPath();
        ctx.setLineDash([6, 5]);
        ctx.ellipse(O.x, O.y, r, ry, 0, Math.PI, 2 * Math.PI);
        ctx.moveTo(O.x, O.y - r); ctx.lineTo(O.x, O.y + r);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      break;

    case 'circle':
      if (vertices.length >= 2) {
        const [O, R] = vertices;
        if (Number.isFinite(O.x) && Number.isFinite(O.y) && Number.isFinite(R.x) && Number.isFinite(R.y)) {
          const rawDist = Math.hypot(R.x - O.x, R.y - O.y);
          const radius = Math.max(4, Number.isFinite(rawDist) ? rawDist : 20);
          ctx.beginPath();
          ctx.arc(O.x, O.y, radius, 0, 2 * Math.PI);
          ctx.stroke();
        }
      }
      break;

    case 'ellipse':
      if (vertices.length >= 3) {
        const [O, Rx, Ry] = vertices;
        if (Number.isFinite(O.x) && Number.isFinite(O.y)) {
          const diffRx = Number.isFinite(Rx.x) ? Math.abs(Rx.x - O.x) : 30;
          const diffRy = Number.isFinite(Ry.y) ? Math.abs(Ry.y - O.y) : 20;
          const rx = Math.max(4, Number.isFinite(diffRx) && diffRx > 0 ? diffRx : 30);
          const ry = Math.max(4, Number.isFinite(diffRy) && diffRy > 0 ? diffRy : 20);
          ctx.beginPath();
          ctx.ellipse(O.x, O.y, rx, ry, 0, 0, 2 * Math.PI);
          ctx.stroke();
        }
      }
      break;

    default:
      break;
  }

  // Compute centroid for outward vertex labels & auxiliary elements
  const visibleVerts = vertices.filter((v) => cleanVertexDisplayName(v.name).length > 0);
  const cx =
    visibleVerts.length > 0
      ? visibleVerts.reduce((acc, v) => acc + v.x, 0) / visibleVerts.length
      : vertices[0]?.x || 0;
  const cy =
    visibleVerts.length > 0
      ? visibleVerts.reduce((acc, v) => acc + v.y, 0) / visibleVerts.length
      : vertices[0]?.y || 0;

  // Render dynamic geometric auxiliaries (altitude, midpoint, median, angle_bisector, centroid, etc.)
  if (renderOpts?.auxiliaries && renderOpts.auxiliaries.length > 0) {
    drawGeometryAuxiliaries(ctx, tool, vertices, renderOpts.auxiliaries, color, size, cx, cy);
  }

  // Render crisp textbook vertex labels (A, B, C, D, S, O...) when enabled
  if (renderOpts?.showVertexLabels) {
    const labelColor = renderOpts.labelColor || '#facc15';
    const isCenterOnly = tool === 'circle' || tool === 'sphere' || tool === 'ellipse';
    vertices.forEach((v, idx) => {
      const displayName = cleanVertexDisplayName(v.name);
      if (!displayName) return;
      if (isCenterOnly && idx > 0 && displayName === 'R') return;
      if (tool === 'cone' && displayName === 'R') return;
      if ((tool === 'cylinder' || tool === 'revolution_cylinder') && displayName === 'R') return;

      if (isCenterOnly && idx === 0) {
        drawAuxPointDot(ctx, v, labelColor);
        drawOutwardPointLabel(ctx, v.x, v.y, v.x + 10, v.y - 10, displayName, labelColor, 14);
      } else {
        drawOutwardPointLabel(ctx, v.x, v.y, cx, cy, displayName, labelColor, 16);
      }
    });
  }
}

/**
 * Automated layout quality checker for SVG Chen ER and Schema diagrams.
 * Enforces:
 *  - Page boundary clearance (>= 10px margin)
 *  - Minimum font size (>= 12px in 1123x794 A4 landscape = >= 9pt print)
 *  - Node-to-node separation (>= 12px; >= 6px for tight attribute clusters)
 *  - Zero connector-through-unrelated-node intersections
 *  - Zero label-to-label overlaps
 *  - Reports edge-to-edge crossing counts
 */

function rectsOverlap(a, b, pad = 12) {
  return !(
    a.x + a.w + pad <= b.x ||
    b.x + b.w + pad <= a.x ||
    a.y + a.h + pad <= b.y ||
    b.y + b.h + pad <= a.y
  );
}

function segIntersectsRect(p1, p2, r, inset = 2) {
  const rx1 = r.x + inset;
  const ry1 = r.y + inset;
  const rx2 = r.x + r.w - inset;
  const ry2 = r.y + r.h - inset;
  if (rx1 >= rx2 || ry1 >= ry2) return false;

  let t0 = 0;
  let t1 = 1;
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const checks = [
    [-dx, p1.x - rx1],
    [dx, rx2 - p1.x],
    [-dy, p1.y - ry1],
    [dy, ry2 - p1.y],
  ];
  for (const [p, q] of checks) {
    if (p === 0) {
      if (q < 0) return false;
    } else {
      const t = q / p;
      if (p < 0) {
        if (t > t1) return false;
        if (t > t0) t0 = t;
      } else {
        if (t < t0) return false;
        if (t < t1) t1 = t;
      }
    }
  }
  return t0 <= t1;
}

function ccw(A, B, C) {
  return (C.y - A.y) * (B.x - A.x) > (B.y - A.y) * (C.x - A.x);
}

function segsCross(a1, a2, b1, b2) {
  const same = (p, q) => Math.hypot(p.x - q.x, p.y - q.y) < 3;
  if (same(a1, b1) || same(a1, b2) || same(a2, b1) || same(a2, b2)) return false;
  return ccw(a1, b1, b2) !== ccw(a2, b1, b2) && ccw(a1, a2, b1) !== ccw(a1, a2, b2);
}

export function checkDiagramLayout({ name, width, height, margin = 10, nodes = [], edges = [], labels = [], minFontPx = 12 }) {
  const errors = [];

  for (const n of nodes) {
    if (n.x < margin || n.y < margin || n.x + n.w > width - margin || n.y + n.h > height - margin) {
      errors.push(`CLIP: node "${n.id}" (${n.x},${n.y},${n.w}x${n.h}) exceeds ${width}x${height}`);
    }
  }
  for (const l of labels) {
    if (l.fontSize < minFontPx) {
      errors.push(`FONT: label "${l.text}" is ${l.fontSize}px < ${minFontPx}px`);
    }
    if (l.x < margin || l.y < margin || l.x + l.w > width - margin || l.y + l.h > height - margin) {
      errors.push(`CLIP: label "${l.text}" exceeds bounds`);
    }
  }

  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      const pad = nodes[i].allowTight || nodes[j].allowTight ? 6 : 12;
      if (rectsOverlap(nodes[i], nodes[j], pad)) {
        errors.push(`OVERLAP: "${nodes[i].id}" & "${nodes[j].id}" (<${pad}px)`);
      }
    }
  }

  for (const e of edges) {
    const segs = [];
    for (let k = 0; k < e.points.length - 1; k++) {
      segs.push([e.points[k], e.points[k + 1]]);
    }
    for (const n of nodes) {
      if (n.id === e.fromId || n.id === e.toId) continue;
      for (const [p1, p2] of segs) {
        if (segIntersectsRect(p1, p2, n, 1)) {
          errors.push(`THROUGH_NODE: edge "${e.id}" passes through "${n.id}"`);
          break;
        }
      }
    }
  }

  for (let i = 0; i < labels.length; i++) {
    for (let j = i + 1; j < labels.length; j++) {
      if (rectsOverlap(labels[i], labels[j], 2)) {
        errors.push(`LABEL_OVERLAP: "${labels[i].text}" & "${labels[j].text}"`);
      }
    }
  }

  let crossings = 0;
  const allSegs = [];
  for (const e of edges) {
    for (let k = 0; k < e.points.length - 1; k++) {
      allSegs.push({ edgeId: e.id, p1: e.points[k], p2: e.points[k + 1] });
    }
  }
  for (let i = 0; i < allSegs.length; i++) {
    for (let j = i + 1; j < allSegs.length; j++) {
      if (allSegs[i].edgeId === allSegs[j].edgeId) continue;
      if (segsCross(allSegs[i].p1, allSegs[i].p2, allSegs[j].p1, allSegs[j].p2)) {
        crossings++;
      }
    }
  }

  return { name, ok: errors.length === 0, errors, crossings };
}

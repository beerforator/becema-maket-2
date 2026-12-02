import React, { useEffect, useRef } from "react";

const clamp = (value) => Math.max(0, Math.min(1, value));

// Follow the top and bottom alpha envelopes to retain one complete outer contour.
function traceStrokes(pixels, width, height) {
  const top = [],
    bottom = [];
  for (let x = 0; x < width; x++) {
    let first = -1,
      last = -1;
    for (let y = 0; y < height; y++) {
      if (pixels[(y * width + x) * 4 + 3] > 150) {
        if (first === -1) first = y;
        last = y;
      }
    }
    if (first !== -1) {
      top.push([x, first]);
      bottom.push([x, last]);
    }
  }
  if (!top.length) return [];
  const contour = [...top, ...bottom.reverse(), top[0]];
  return [{ points: simplify(contour), delay: 0 }];
}

// Remove nearly collinear contour points without changing the vehicle silhouette.
function simplify(points) {
  if (points.length < 3) return points;
  const first = points[0],
    last = points[points.length - 1];
  const dx = last[0] - first[0],
    dy = last[1] - first[1];
  const length = dx * dx + dy * dy;
  let farthest = 0,
    split = 0;
  for (let i = 1; i < points.length - 1; i++) {
    const t = length
      ? clamp(
          ((points[i][0] - first[0]) * dx + (points[i][1] - first[1]) * dy) /
            length,
        )
      : 0;
    const distance = Math.hypot(
      points[i][0] - first[0] - t * dx,
      points[i][1] - first[1] - t * dy,
    );
    if (distance > farthest) {
      farthest = distance;
      split = i;
    }
  }
  if (farthest <= 1.6) return [first, last];
  return [
    ...simplify(points.slice(0, split + 1)).slice(0, -1),
    ...simplify(points.slice(split)),
  ];
}

// A small, deliberate set of construction lines, independent of photo texture.
function constructionStrokes(view, width) {
  const lines =
    view === "angle"
      ? [
          [
            [425, 77],
            [901, 111],
            [941, 125],
          ],
          [
            [429, 225],
            [948, 231],
          ],
          [
            [89, 108],
            [204, 106],
            [198, 175],
            [78, 180],
            [89, 108],
          ],
          [
            [224, 106],
            [290, 90],
            [319, 92],
            [319, 161],
            [218, 179],
            [224, 106],
          ],
          [
            [211, 189],
            [318, 172],
            [321, 244],
            [282, 278],
            [214, 279],
            [211, 189],
          ],
          [
            [78, 209],
            [198, 215],
          ],
          [
            [77, 229],
            [195, 234],
          ],
          [
            [361, 276],
            [416, 258],
            [525, 257],
          ],
          [
            [602, 252],
            [737, 251],
            [737, 306],
            [602, 312],
            [602, 252],
          ],
          [
            [322, 321],
            [343, 256],
            [397, 243],
          ],
          [
            [416, 128],
            [417, 211],
            [444, 236],
          ],
        ]
      : [
          [
            [282, 67],
            [942, 68],
          ],
          [
            [281, 230],
            [952, 229],
          ],
          [
            [38, 113],
            [69, 111],
            [67, 172],
            [33, 172],
            [38, 113],
          ],
          [
            [89, 105],
            [156, 103],
            [155, 171],
            [86, 175],
            [89, 105],
          ],
          [
            [83, 180],
            [166, 178],
            [165, 219],
            [130, 230],
            [83, 231],
            [83, 180],
          ],
          [
            [32, 206],
            [63, 206],
          ],
          [
            [267, 234],
            [945, 234],
          ],
          [
            [498, 235],
            [651, 235],
            [651, 282],
            [498, 282],
            [498, 235],
          ],
          [
            [195, 240],
            [210, 223],
            [268, 223],
          ],
        ];
  const wheels =
    view === "angle"
      ? [
          [333, 338, 42, 57],
          [515, 333, 34, 48],
          [835, 317, 27, 43],
          [883, 310, 25, 41],
          [931, 302, 22, 39],
        ]
      : [
          [166, 277, 43, 51],
          [420, 277, 40, 49],
          [766, 277, 40, 49],
          [854, 277, 40, 49],
          [942, 277, 40, 49],
        ];
  const ellipse = (cx, cy, rx, ry, start = 0, end = Math.PI * 2) => {
    const points = [];
    for (let step = 0; step <= 48; step++) {
      const angle = start + (step / 48) * (end - start);
      points.push([cx + Math.cos(angle) * rx, cy + Math.sin(angle) * ry]);
    }
    return points;
  };
  // Tyre, rim and hub are separate complete curves, readable at small sizes.
  for (const [cx, cy, rx, ry] of wheels) {
    for (const size of [1, 0.69, 0.23]) {
      lines.push(ellipse(cx, cy, rx * size, ry * size));
    }
    lines.push([
      [cx - rx * 0.12, cy - ry * 0.12],
      [cx + rx * 0.12, cy + ry * 0.12],
    ]);
  }
  if (view === "profile") {
    // Tank end caps, shell seams, manholes and the chassis beneath the barrel.
    lines.push(
      ellipse(282, 148, 15, 80, -Math.PI / 2, Math.PI / 2),
      ellipse(947, 148, 16, 80, -Math.PI / 2, Math.PI / 2),
      [
        [301, 76],
        [927, 76],
      ],
      [
        [300, 219],
        [928, 219],
      ],
      [
        [432, 76],
        [436, 109],
        [438, 149],
        [436, 190],
        [432, 219],
      ],
      [
        [640, 76],
        [644, 109],
        [646, 149],
        [644, 190],
        [640, 219],
      ],
      [
        [841, 76],
        [845, 109],
        [847, 149],
        [845, 190],
        [841, 219],
      ],
      [
        [274, 239],
        [947, 239],
        [947, 247],
        [664, 247],
      ],
      [
        [452, 244],
        [490, 244],
      ],
      [
        [303, 233],
        [303, 254],
        [329, 254],
        [329, 233],
      ],
      [
        [674, 233],
        [674, 253],
        [700, 253],
        [700, 233],
      ],
      [
        [692, 272],
        [692, 249],
        [971, 249],
        [971, 271],
      ],
      [
        [272, 252],
        [368, 252],
        [368, 280],
        [272, 280],
        [272, 252],
      ],
      [
        [184, 210],
        [211, 210],
        [226, 228],
      ],
      [
        [24, 186],
        [64, 186],
        [64, 198],
        [24, 198],
      ],
      [
        [24, 222],
        [63, 222],
      ],
      [
        [20, 239],
        [64, 239],
      ],
      [
        [86, 194],
        [105, 194],
      ],
      [
        [98, 223],
        [154, 223],
      ],
    );
    for (const x of [446, 646, 846]) {
      lines.push(
        [
          [x - 17, 66],
          [x - 17, 57],
          [x + 17, 57],
          [x + 17, 66],
        ],
        ellipse(x, 57, 18, 3),
      );
    }
  } else {
    lines.push(
      ellipse(449, 156, 40, 84, -Math.PI / 2, Math.PI / 2),
      ellipse(947, 176, 22, 60, -Math.PI / 2, Math.PI / 2),
      [
        [478, 85],
        [923, 119],
      ],
      [
        [484, 227],
        [938, 237],
      ],
      [
        [586, 94],
        [597, 124],
        [601, 160],
        [599, 195],
        [588, 228],
      ],
      [
        [744, 106],
        [753, 137],
        [758, 169],
        [756, 202],
        [748, 231],
      ],
      [
        [885, 117],
        [893, 145],
        [896, 177],
        [894, 208],
        [888, 235],
      ],
      [
        [430, 243],
        [946, 248],
      ],
      [
        [421, 249],
        [585, 253],
        [585, 280],
        [559, 288],
      ],
      [
        [770, 290],
        [770, 263],
        [946, 245],
        [964, 256],
      ],
      [
        [592, 311],
        [752, 305],
      ],
      [
        [669, 255],
        [669, 302],
      ],
      [
        [611, 266],
        [627, 266],
      ],
      [
        [687, 264],
        [703, 264],
      ],
      [
        [77, 194],
        [197, 199],
      ],
      [
        [75, 251],
        [195, 258],
      ],
      [
        [70, 271],
        [197, 276],
      ],
      [
        [68, 294],
        [192, 300],
      ],
      [
        [80, 300],
        [101, 302],
        [101, 313],
        [80, 312],
        [80, 300],
      ],
      [
        [176, 303],
        [198, 306],
        [198, 319],
        [176, 317],
        [176, 303],
      ],
      [
        [235, 195],
        [250, 193],
      ],
      [
        [221, 268],
        [270, 266],
      ],
    );
    for (const [x, y] of [
      [536, 88],
      [697, 99],
      [842, 110],
    ]) {
      lines.push(
        [
          [x - 12, y],
          [x - 12, y - 9],
          [x + 12, y - 8],
          [x + 12, y + 1],
        ],
        ellipse(x, y - 9, 13, 4),
      );
    }
  }
  return lines.map((points, index) => ({
    points: points.map(([x, y]) => [(x * width) / 1000, (y * width) / 1000]),
    delay: (index % 5) * 0.065,
  }));
}

export default function Drawing({ src, view, progress, onReady }) {
  const canvasRef = useRef(null);
  const strokesRef = useRef([]);
  useEffect(() => {
    let active = true;
    const image = new Image();
    image.onload = () => {
      if (!active) return;
      const canvas = canvasRef.current;
      canvas.width = 900;
      canvas.height = Math.round((image.height / image.width) * canvas.width);
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      strokesRef.current = [
        ...traceStrokes(
          ctx.getImageData(0, 0, canvas.width, canvas.height).data,
          canvas.width,
          canvas.height,
        ),
        ...constructionStrokes(view, canvas.width),
      ];
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      onReady();
    };
    image.src = src;
    return () => {
      active = false;
    };
  }, [src, view, onReady]);
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const displayWidth = Math.max(200, canvas.getBoundingClientRect().width);
    ctx.lineWidth = Math.max(1.05, (canvas.width / displayWidth) * 0.85);
    ctx.lineCap = "round";
    for (const { points, delay } of strokesRef.current) {
      const amount = clamp((progress - delay) / 0.57);
      if (!amount) continue;
      const end = amount * (points.length - 1);
      const whole = Math.floor(end);
      ctx.beginPath();
      ctx.moveTo(...points[0]);
      for (let i = 1; i <= whole; i++) ctx.lineTo(...points[i]);
      if (whole < points.length - 1) {
        const a = points[whole],
          b = points[whole + 1],
          fraction = end - whole;
        ctx.lineTo(
          a[0] + (b[0] - a[0]) * fraction,
          a[1] + (b[1] - a[1]) * fraction,
        );
      }
      ctx.strokeStyle = amount < 1 ? "#edf7ff" : "#b8ccdbe0";
      ctx.stroke();
    }
  }, [progress]);
  return <canvas ref={canvasRef} className="drawing" aria-hidden="true" />;
}

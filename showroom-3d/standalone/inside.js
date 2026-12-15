(function () {
  "use strict";

  var root = document.getElementById("inside");
  if (!root) return;
  var screen = root.querySelector(".screen");
  var stage = root.querySelector(".inside-stage");
  var titles = root.querySelectorAll("h2 span");
  var list = stage.querySelector("ul");
  var labels = stage.querySelectorAll("li");
  var svg = stage.querySelector("svg");
  var lines = svg.querySelectorAll("path");
  var photo = stage.querySelector("img");
  var canvas = stage.querySelector("canvas");
  var ctx = canvas.getContext("2d");
  var source = document.createElement("canvas");
  var snapshot = document.createElement("canvas");
  var buffer = snapshot.getContext("2d");
  var relief, failed = false, frame = 0, progress = 0;
  var w, h, size, ratio, layout, scale, left, top;
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

  // Coordinates in a 600-unit copy of the studio photograph, from top left.
  // Each entry gives the pivot, height and elliptical paths for an even-odd mask.
  var rim = [345, 300, 194.4, 236.4];
  var flange = [351, 296, 101, 118];
  var cap = [357, 295, 66, 78];
  // Projected bolt circle. The far nuts show only their outer edges.
  var nuts = [
    [353, 203, 15, 14], [401, 222, 13, 14], [428, 267, 6, 15],
    [428, 322, 6, 15], [404, 370, 13, 15], [356, 388, 16, 15],
    [308, 368, 16, 16], [279, 323, 17, 16], [279, 267, 17, 16],
    [307, 220, 16, 15]
  ];
  var parts = [
    [351, 296, 236, [flange, cap].concat(nuts)],
    [300, 300, 600, [rim]],
    [345, 300, 473, [rim, flange]],
    [354, 296, 215, nuts],
    [357, 295, 156, [cap]]
  ];

  // For each part: destination center, height, label center, leader endpoint
  // in the photograph. Both layouts follow the list's reading order.
  var wide = [
    [905, 171, 174, 862, 25, 306, 199],
    [213, 283, 410, 148, 25, 264, 45],
    [612, 283, 410, 558, 25, 329, 79],
    [905, 386, 146, 856, 500, 356, 388],
    [1100, 266, 138, 1080, 111, 371, 239]
  ];
  var narrow = [
    [69, 351, 131, 66, 460, 328, 395],
    [99, 161, 188, 68, 31, 258, 51],
    [292, 161, 190, 263, 31, 329, 79],
    [202, 351, 112, 184, 460, 356, 388],
    [320, 351, 101, 318, 460, 380, 351]
  ];

  function ease(a, b, p) {
    var t = Math.max(0, Math.min(1, (p - a) / (b - a)));
    return t * t * (3 - 2 * t);
  }

  function refresh() {
    if (!frame) frame = window.requestAnimationFrame(render);
  }

  function resize() {
    w = stage.clientWidth;
    h = stage.clientHeight;
    ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    size = Math.min(w * 0.96, h * 0.88);
    layout = w / h >= 1.48 ? wide : narrow;
    var width = layout === wide ? 1200 : 380;
    var height = layout === wide ? 520 : 490;
    scale = Math.min(w / width, h / height);
    left = (w - width * scale) / 2;
    top = (h - height * scale) / 2;
    refresh();
  }

  function artwork(spread) {
    if (!failed && !relief && window.THREE_NS && window.WheelRelief) {
      try {
        relief = window.WheelRelief.create(window.THREE_NS, source, refresh);
      } catch (error) {
        failed = true;
      }
    }
    if (relief) {
      var side = Math.ceil(Math.max(size, 540 * scale));
      if (side !== artwork.side) {
        relief.resize(side, side);
        artwork.side = side;
      }
      // Stay at the rest eye so the mask edges track the photo exactly.
      // The shared shader sweeps its specular strip across the normal map.
      relief.clear();
      if (relief.draw({x: 0, y: 0, size: side}, "silencer", null,
          [1, 0.99, 0.98], 0, 0, reduced.matches ? 4 : 1 + progress * 7)) {
        if (!spread) return source;
        // Read the WebGL framebuffer once for all five masked draws.
        if (snapshot.width !== source.width) {
          snapshot.width = source.width;
          snapshot.height = source.height;
        }
        buffer.globalCompositeOperation = "copy";
        buffer.drawImage(source, 0, 0);
        return snapshot;
      }
    }
    return photo.naturalWidth ? photo : null;
  }

  function ellipse(e) {
    ctx.moveTo(e[0] + e[2], e[1]);
    ctx.ellipse(e[0], e[1], e[2], e[3], 0, 0, 2 * Math.PI);
  }

  function part(i, art, spread) {
    var item = parts[i], dest = layout[i];
    var start = size / 600;
    var zoom = start + (scale * dest[2] / item[2] - start) * spread;
    var x = w / 2 + (item[0] - 300) * start;
    var y = h * 0.46 + (item[1] - 300) * start;
    x += (left + dest[0] * scale - x) * spread;
    y += (top + dest[1] * scale - y) * spread;

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(zoom, zoom);
    ctx.translate(-item[0], -item[1]);
    ctx.beginPath();
    if (i === 1) ctx.rect(0, 0, 600, 596);
    item[3].forEach(ellipse);

    // Give the exposed metal edges a shaded return behind the lit face.
    if (i !== 1) {
      var edge = ctx.createLinearGradient(0, item[1] - item[2] / 2, 0, item[1] + item[2] / 2);
      edge.addColorStop(0, "#818997");
      edge.addColorStop(0.32, "#343943");
      edge.addColorStop(0.6, "#555c66");
      edge.addColorStop(1, "#111318");
      ctx.fillStyle = edge;
      ctx.save();
      var depth = (i === 3 ? 7 : 16) * spread;
      for (var d = 0; d < depth; d += 1) {
        ctx.translate(-1, 0.2);
        ctx.fill("evenodd");
      }
      ctx.restore();
    }
    ctx.clip("evenodd");
    ctx.drawImage(art, 0, 0, 600, 600);
    ctx.restore();

    var lx = left + dest[3] * scale, ly = top + dest[4] * scale;
    var ex = x + (dest[5] - item[0]) * zoom;
    var ey = y + (dest[6] - item[1]) * zoom;
    var dir = ey > ly ? 1 : -1;
    labels[i].style.left = lx + "px";
    labels[i].style.top = ly + "px";
    lines[i].setAttribute("d", "M" + lx + " " + (ly + dir * 13) +
      " V" + (ly + (ey - ly) * 0.55) + " L" + ex + " " + ey);
  }

  function render() {
    frame = 0;
    if (!w || !h) return;
    var p = progress;
    var beat = p < 0.2 ? 0 : p < 0.68 ? 1 : 2;
    var spread = reduced.matches ? (beat === 1 ? 1 : 0) :
      ease(0.18, 0.44, p) * (1 - ease(0.68, 0.92, p));
    var art = artwork(spread);
    var i;
    for (i = 0; i < titles.length; i++) titles[i].hidden = i !== beat;
    screen.classList.toggle("is-closed", p >= 0.92);
    stage.classList.toggle("is-spread", spread > 0.5);
    svg.style.opacity = ease(0.88, 1, spread);
    list.style.opacity = 1 - ease(0, 0.22, spread) + ease(0.88, 1, spread);
    if (!art) return;
    photo.style.visibility = "hidden";
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, w, h);
    if (!spread) {
      ctx.drawImage(art, 0, 0, art.naturalWidth || art.width, (art.naturalHeight || art.height) * 0.994,
        (w - size) / 2, h * 0.46 - size / 2, size, size * 0.994);
      return;
    }
    [1, 2, 0, 3, 4].forEach(function (index) {
      part(index, art, spread);
    });
  }

  window.InsideSection = {
    progress: function (p) {
      p = Math.max(0, Math.min(1, +p || 0));
      if (p === progress && (relief || failed || !window.THREE_NS)) return;
      progress = p;
      refresh();
    },
    resize: resize
  };
  photo.addEventListener("load", refresh);
  window.addEventListener("load", refresh);
  resize();
})();

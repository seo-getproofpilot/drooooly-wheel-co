(function () {
  "use strict";

  var root = document.getElementById("inside");
  if (!root) return;
  var screen = root.querySelector(".screen");
  var stage = root.querySelector(".inside-stage");
  var titles = root.querySelectorAll("h2 span");
  var list = stage.querySelector("ul");
  var labels = list.querySelectorAll("li");
  var svg = stage.querySelector("svg");
  var lines = svg.querySelectorAll("path");
  var dots = svg.querySelectorAll("circle");
  var contact = stage.querySelector(".inside-contact");
  var photo = stage.querySelector("img");
  var canvas = stage.querySelector("canvas");
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  var ctx, relief, frame = 0, progress = 0;
  var masks = [], mask = {value: null}, depth = {value: 0}, rubber = {value: false};
  var w, h, size, layout, scale, left, top;

  // Ellipses in a 600-unit square, measured from the top left of Silencer.
  // The cap projects slightly forward of the rim and foreshortens the far lugs.
  var rim = [345, 300, 194.4, 236.4];
  var flange = [351, 296, 101, 118];
  var cap = [357, 295, 66, 76];
  var nuts = [
    [353, 203, 15, 14], [401, 222, 13, 14], [428, 267, 6, 15],
    [428, 322, 6, 15], [404, 370, 13, 15], [356, 388, 16, 15],
    [308, 368, 16, 16], [279, 323, 17, 16], [279, 267, 17, 16],
    [307, 220, 16, 15]
  ];
  // Pivot, height, exposed edge depth, and even-odd mask in list order.
  var parts = [
    [351, 296, 236, 14, [flange, cap].concat(nuts)],
    [300, 300, 600, 24, [rim]],
    [345, 300, 473, 19, [rim, flange]],
    [354, 296, 215, 6, nuts],
    [357, 295, 152, 13, [cap]]
  ];

  // Part center and height, label center, then leader tip in photo coordinates.
  var wide = [
    [906, 168, 174, 862, 25, 312, 198],
    [213, 283, 396, 148, 25, 264, 45],
    [610, 283, 396, 558, 25, 329, 79],
    [905, 386, 146, 856, 500, 356, 388],
    [1100, 266, 138, 1080, 111, 371, 239]
  ];
  var narrow = [
    [69, 354, 124, 58, 460, 331, 396],
    [99, 161, 180, 68, 31, 258, 51],
    [292, 161, 180, 263, 31, 329, 79],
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

  function trace(context, i) {
    context.beginPath();
    if (i === 1) context.rect(0, 0, 600, 600);
    parts[i][4].forEach(function (e) {
      context.moveTo(e[0] + e[2], e[1]);
      context.ellipse(e[0], e[1], e[2], e[3], 0, 0, 2 * Math.PI);
    });
  }

  function texture(i) {
    if (!masks[i]) {
      var surface = document.createElement("canvas");
      surface.width = surface.height = 960;
      var brush = surface.getContext("2d");
      brush.scale(1.6, 1.6);
      trace(brush, i);
      brush.fill("evenodd");
      masks[i] = new window.THREE_NS.CanvasTexture(surface);
    }
    return masks[i];
  }

  // Extend only this instance's materials. Use the shader's own photo UVs
  // so each mask stays on the displaced surface as the view changes.
  function maskedThree(three) {
    var T = Object.create(three);
    Object.defineProperty(T, "ShaderMaterial", {value: function (options) {
      options.uniforms.insideMask = mask;
      options.uniforms.insideDepth = depth;
      options.uniforms.insideRubber = rubber;
      options.fragmentShader = [
        "uniform sampler2D insideMask;",
        "uniform float insideDepth;",
        "uniform bool insideRubber;",
        options.fragmentShader.replace(/void\s+main\s*\(\s*\)/, "void shadeWheel()"),
        "void main(){",
        "  if(insideDepth == 0.) { shadeWheel(); return; }",
        "  if(mirror && !insideRubber) discard;",
        "  vec2 uv0 = photoUV.xy / photoUV.z;",
        "  float front = texture2D(insideMask, uv0).a;",
        // Sample along the axle to reveal shaded side walls behind each face.
        "  vec2 stepUV = vec2(1., .14) * insideDepth;",
        "  float side = texture2D(insideMask, uv0 + stepUV).a;",
        "  side = max(side, texture2D(insideMask, uv0 + stepUV*.5).a);",
        "  if(max(front, side) < .01) discard;",
        "  shadeWheel();",
        "  vec3 lit = gl_FragColor.rgb;",
        "  float sheen = .5 + .5*cos(uv0.y*19. + .35);",
        "  vec3 edge = vec3(.54,.63,.76)*(.12+.32*sheen) + lit*.18;",
        "  gl_FragColor.rgb = mix(insideRubber ? edge*.19 : edge, lit, front);",
        "  gl_FragColor.a *= max(front, side);",
        // Keep the tire reflection clear of the second row on small screens.
        "  if(mirror) gl_FragColor.a *= 1. - smoothstep(.05,.23,uv0.y);",
        "}"
      ].join("\n");
      return new three.ShaderMaterial(options);
    }});
    return T;
  }

  function sizeFallback() {
    var ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  function setup() {
    if (relief || ctx || !window.THREE_NS || !window.WheelRelief) return;
    try {
      var T = maskedThree(window.THREE_NS);
      relief = window.WheelRelief.create(T, canvas, refresh);
      relief.resize(w, h);
    } catch (error) {
      // WebGL can leave a failed canvas unavailable to the 2D fallback.
      relief = null;
      var replacement = canvas.cloneNode(false);
      stage.replaceChild(replacement, canvas);
      canvas = replacement;
      ctx = canvas.getContext("2d");
      sizeFallback();
    }
  }

  function resize() {
    w = stage.clientWidth;
    h = stage.clientHeight;
    if (relief) relief.resize(w, h);
    if (ctx) sizeFallback();
    size = Math.min(w * 0.96, h * 0.88);
    layout = w / h >= 1.48 ? wide : narrow;
    var width = layout === wide ? 1200 : 380;
    var height = layout === wide ? 520 : 490;
    scale = Math.min(w / width, h / height);
    left = (w - width * scale) / 2;
    top = (h - height * scale) / 2;
    refresh();
  }

  function leader(i, tx, ty, zoom) {
    var dest = layout[i];
    var lx = left + dest[3] * scale, ly = top + dest[4] * scale;
    var ex = tx + dest[5] * zoom, ey = ty + dest[6] * zoom;
    var dir = ey > ly ? 1 : -1;
    var startY = ly + dir * Math.min(16, Math.abs(ey - ly) * 0.35);
    labels[i].style.left = lx + "px";
    labels[i].style.top = ly + "px";
    dots[i].setAttribute("cx", ex);
    dots[i].setAttribute("cy", ey);
    lines[i].setAttribute("d", "M" + lx + " " + startY +
      " V" + (startY + (ey - startY) * 0.45) + " L" + ex + " " + ey);
  }

  function part(i, spread) {
    var item = parts[i], dest = layout[i];
    var start = size / 600;
    var zoom = start + (scale * dest[2] / item[2] - start) * spread;
    var x = w / 2 + (item[0] - 300) * start;
    var y = h * 0.46 + (item[1] - 300) * start;
    x += (left + dest[0] * scale - x) * spread;
    y += (top + dest[1] * scale - y) * spread;
    var tx = x - item[0] * zoom, ty = y - item[1] * zoom;
    var side = zoom * 600;
    if (i === 1) {
      contact.style.width = side * 0.87 + "px";
      contact.style.height = side * 0.09 + "px";
      contact.style.left = x + "px";
      contact.style.top = ty + side * 0.994 + "px";
    }

    if (relief) {
      rubber.value = i === 1;
      depth.value = spread * item[3] / 600;
      mask.value = spread ? texture(i) : null;
      // draw() uses the bottom-left corner. Return to the rest eye for
      // the labelled hold so the leaders land exactly on the photo.
      var turn = reduced.matches ? 0 : Math.sin(Math.PI * spread);
      if (!relief.draw({x: tx, y: h - ty - side, size: side},
          "silencer", null, [1, 0.99, 0.98], turn * (0.13 - i * 0.045),
          turn * 0.035, reduced.matches ? 4 : 1 + progress * 7)) return false;
    } else if (ctx && photo.naturalWidth) {
      ctx.save();
      ctx.translate(tx, ty);
      ctx.scale(zoom, zoom);
      if (spread) {
        trace(ctx, i);
        ctx.clip("evenodd");
      }
      ctx.drawImage(photo, 0, 0, 600, 600);
      ctx.restore();
    } else {
      return false;
    }
    if (spread >= 0.88) leader(i, tx, ty, zoom);
    return true;
  }

  function render() {
    frame = 0;
    if (!w || !h) return;
    var p = progress;
    var beat = p < 0.2 ? 0 : p < 0.68 ? 1 : 2;
    var spread = reduced.matches ? (beat === 1 ? 1 : 0) :
      ease(0.18, 0.44, p) * (1 - ease(0.68, 0.92, p));
    var i;
    for (i = 0; i < titles.length; i++) titles[i].hidden = i !== beat;
    screen.classList.toggle("is-closed", p >= 0.92);
    setup();
    if (relief) relief.clear();
    if (ctx) ctx.clearRect(0, 0, w, h);
    var ready = part(1, spread);
    if (ready && spread) {
      part(2, spread);
      part(0, spread);
      part(3, spread);
      part(4, spread);
    }
    photo.style.visibility = ready ? "hidden" : "visible";
    stage.classList.toggle("is-spread", ready && spread > 0.5);
    svg.style.opacity = ready ? ease(0.88, 1, spread) : 0;
    list.style.opacity = ready ? 1 - ease(0, 0.22, spread) + ease(0.88, 1, spread) : 1;
  }

  window.InsideSection = {
    progress: function (p) {
      p = Math.max(0, Math.min(1, +p || 0));
      if (p === progress && (relief || ctx || !window.THREE_NS)) return;
      progress = p;
      refresh();
    },
    resize: resize
  };
  photo.addEventListener("load", refresh);
  window.addEventListener("load", refresh);
  resize();
})();

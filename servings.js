/* Mengen an die Personenzahl anpassen. Ohne JavaScript bleibt das Originalrezept stehen. */
(function () {
  "use strict";

  var WORDS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6 };
  var FRACTIONS = [[0, ""], [1 / 4, "¼"], [1 / 3, "⅓"], [1 / 2, "½"], [2 / 3, "⅔"], [3 / 4, "¾"], [1, ""]];

  function parse(part) {
    var word = WORDS[part.toLowerCase()];
    if (word) return word;
    var half = part.split("/");
    return half.length === 2 ? half[0] / half[1] : parseFloat(part);
  }

  /* Küchentauglich runden, nie auf 0 */
  function format(value, kind) {
    if (kind === "g") return String(value < 50 ? Math.max(1, Math.round(value)) : Math.round(value / 5) * 5);
    if (kind === "egg") return String(Math.max(1, Math.round(value)));
    if (value >= 10) return String(Math.round(value));
    var whole = Math.floor(value);
    var rest = value - whole;
    var best = FRACTIONS.reduce(function (a, b) {
      return Math.abs(b[0] - rest) < Math.abs(a[0] - rest) ? b : a;
    });
    if (best[0] === 1) whole += 1;
    if (!whole && !best[1]) return "¼";
    return (whole || "") + best[1];
  }

  function scale(text, factor, kind) {
    if (factor === 1) return text;
    var parts = text.split("-").map(function (part) {
      return format(parse(part) * factor, kind);
    });
    if (parts.length === 2 && parts[0] === parts[1]) parts.pop();
    return parts.join("-");
  }

  /* Mehrzahl, wenn die (letzte) Zahl grösser als 1 ist */
  function plural(shown) {
    var last = shown.split("-").pop();
    return !/^([¼⅓½⅔¾]|1)$/.test(last);
  }

  if (typeof module !== "undefined") {
    module.exports = { scale: scale, plural: plural };
    return;
  }

  var list = document.querySelector(".ingredients");
  var heading = list && list.querySelector("h2");
  var match = heading && heading.textContent.match(/\((\d+)(?:-(\d+))? servings?\)/);
  if (!match) return;

  var label = match[2] ? match[1] + "–" + match[2] : match[1];
  /* Bei "4-6" wird ab der Mitte gerechnet */
  var base = match[2] ? (Number(match[1]) + Number(match[2])) / 2 : Number(match[1]);
  var current = base;

  var amounts = Array.prototype.map.call(list.querySelectorAll(".q"), function (node) {
    return { node: node, original: node.textContent };
  });
  var units = Array.prototype.map.call(list.querySelectorAll(".u"), function (node) {
    return { node: node, original: node.textContent };
  });

  function element(tag, className, text) {
    var node = document.createElement(tag);
    node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  var control = element("div", "servings");
  var less = element("button", "", "−");
  var more = element("button", "", "+");
  var count = element("output", "");
  less.type = more.type = "button";
  less.setAttribute("aria-label", "Fewer servings");
  more.setAttribute("aria-label", "More servings");
  control.append(element("span", "", "Servings"), less, count, more);
  heading.textContent = "Ingredients:";
  heading.after(control);

  function render() {
    var factor = current / base;
    amounts.forEach(function (amount) {
      amount.node.textContent = scale(amount.original, factor, amount.node.dataset.kind || "");
    });
    units.forEach(function (unit) {
      if (factor === 1) {
        unit.node.textContent = unit.original;
        return;
      }
      /* Die zugehörige Zahl steht in derselben Zeile; data-n nennt die wievielte */
      var numbers = unit.node.closest("li").querySelectorAll(".q");
      var shown = numbers[Number(unit.node.dataset.n || 0)].textContent;
      unit.node.textContent = plural(shown) ? unit.node.dataset.p : unit.node.dataset.s;
    });
    count.textContent = current === base ? label : String(current);
    less.disabled = current <= 1;
    more.disabled = current >= 24;
  }

  less.addEventListener("click", function () {
    current = Math.max(1, Math.ceil(current) - 1);
    render();
  });
  more.addEventListener("click", function () {
    current = Math.min(24, Math.floor(current) + 1);
    render();
  });
  render();
})();

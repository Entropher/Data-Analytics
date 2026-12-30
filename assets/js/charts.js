// Charts for the case studies. No dependencies.
// Data comes from assets/data/, which each project's scripts export to.
(() => {
  const data = window.RECOVERY;
  const threshold = window.THRESHOLD;

  const NS = "http://www.w3.org/2000/svg";
  const el = (name, attrs = {}, text) => {
    const node = document.createElementNS(NS, name);
    Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, v));
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const countries = data?.recovery.map((r) => r.country).sort();
  const years = data?.series.Georgia.index.map((_, i) => data.startYear + i);

  const makeTooltip = (plot) => {
    const tip = document.createElement("div");
    tip.className = "tooltip";
    tip.hidden = true;
    plot.append(tip);
    return {
      show(x, y, value, label) {
        const strong = document.createElement("strong");
        strong.textContent = value;
        tip.replaceChildren(strong, label);
        tip.hidden = false;
        const max = plot.clientWidth - tip.offsetWidth;
        const left = Math.max(0, Math.min(x - tip.offsetWidth / 2, max));
        tip.style.transform = `translate(${left}px, ${y - tip.offsetHeight - 12}px)`;
      },
      hide() { tip.hidden = true; },
    };
  };

  // Redraw at the real pixel width so text never scales with the chart.
  const onResize = (plot, draw) => {
    let width = 0;
    new ResizeObserver(() => {
      if (plot.clientWidth === width) return;
      width = plot.clientWidth;
      draw();
    }).observe(plot);
  };

  const lineChart = (figure) => {
    const plot = figure.querySelector(".plot");
    const select = figure.querySelector("select");
    const tip = makeTooltip(plot);
    countries.forEach((c) => select.add(new Option(c, c, c === "Georgia", c === "Georgia")));

    const draw = () => {
      plot.querySelector("svg")?.remove();
      tip.hide();
      const W = plot.clientWidth;
      const H = W < 480 ? 300 : 360;
      const m = { top: 14, right: 46, bottom: 28, left: 34 };
      const x = (year) => m.left + ((year - years[0]) / (years.length - 1)) * (W - m.left - m.right);
      const y = (v) => H - m.bottom - (v / 275) * (H - m.top - m.bottom);
      const selected = select.value;
      const values = data.series[selected].index;
      const row = data.recovery.find((r) => r.country === selected);
      const summary = row.recoveryYear
        ? `${selected} fell to ${Math.round(row.troughIndex)} in ${row.troughYear} and regained its 1990 level in ${row.recoveryYear}.`
        : `${selected} fell to ${Math.round(row.troughIndex)} in ${row.troughYear} and had not regained its 1990 level by 2022.`;

      const svg = el("svg", {
        viewBox: `0 0 ${W} ${H}`, height: H, role: "img", tabindex: 0,
        "aria-label": `Line chart of GDP per capita, 1990 to 2022. ${summary} Use the left and right arrow keys to read each year.`,
      });
      [0, 50, 150, 200, 250].forEach((v) => {
        svg.append(el("line", { class: "grid", x1: m.left, x2: W - m.right, y1: y(v), y2: y(v) }));
      });
      [0, 50, 100, 150, 200, 250].forEach((v) => {
        svg.append(el("text", { x: m.left - 8, y: y(v) + 4, "text-anchor": "end" }, v));
      });
      [1990, 2000, 2010, 2022].forEach((v) => {
        svg.append(el("text", { x: x(v), y: H - 6, "text-anchor": "middle" }, v));
      });
      svg.append(el("line", { class: "ref", x1: m.left, x2: W - m.right, y1: y(100), y2: y(100) }));

      const path = (vals) => "M" + vals.map((v, i) => `${x(years[i]).toFixed(1)},${y(v).toFixed(1)}`).join("L");
      countries.filter((c) => c !== selected).forEach((c) => {
        svg.append(el("path", { class: "line", d: path(data.series[c].index) }));
      });
      svg.append(el("path", { class: "line on", d: path(values) }));

      const last = values[values.length - 1];
      svg.append(el("circle", { class: "dot", cx: x(2022), cy: y(last), r: 5 }));
      svg.append(el("text", { class: "strong", x: x(2022) + 10, y: y(last) + 4 }, Math.round(last)));

      const cross = el("line", { class: "cross", y1: m.top, y2: H - m.bottom, visibility: "hidden" });
      const dot = el("circle", { class: "dot", r: 5, visibility: "hidden" });
      svg.append(cross, dot);

      let current = values.length - 1;
      const showAt = (i) => {
        current = Math.max(0, Math.min(values.length - 1, i));
        const px = x(years[current]);
        const py = y(values[current]);
        cross.setAttribute("x1", px);
        cross.setAttribute("x2", px);
        dot.setAttribute("cx", px);
        dot.setAttribute("cy", py);
        cross.setAttribute("visibility", "visible");
        dot.setAttribute("visibility", "visible");
        const gdp = data.series[selected].gdp[current].toLocaleString("en-US");
        tip.show(px, py, values[current].toFixed(1), `${selected}, ${years[current]} ($${gdp})`);
      };
      const hide = () => {
        cross.setAttribute("visibility", "hidden");
        dot.setAttribute("visibility", "hidden");
        tip.hide();
      };
      const fromPointer = (e) => {
        const px = e.clientX - svg.getBoundingClientRect().left;
        showAt(Math.round(((px - m.left) / (W - m.left - m.right)) * (years.length - 1)));
      };
      svg.addEventListener("pointermove", fromPointer);
      svg.addEventListener("pointerdown", fromPointer);
      svg.addEventListener("pointerleave", hide);
      svg.addEventListener("focus", () => { if (svg.matches(":focus-visible")) showAt(current); });
      svg.addEventListener("blur", hide);
      svg.addEventListener("keydown", (e) => {
        const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
        if (!step) return;
        e.preventDefault();
        showAt(current + step);
      });
      plot.prepend(svg);
    };

    select.addEventListener("change", draw);
    onResize(plot, draw);
  };

  const barChart = (figure) => {
    const plot = figure.querySelector(".plot");
    const tip = makeTooltip(plot);
    const rows = [...data.recovery].sort(
      (a, b) => (a.yearsToRecover ?? 99) - (b.yearsToRecover ?? 99) || a.country.localeCompare(b.country),
    );

    onResize(plot, () => {
      plot.querySelector("svg")?.remove();
      tip.hide();
      const W = plot.clientWidth;
      const band = 28;
      const left = 104;
      const x = (v) => left + (v / 32) * (W - left - 40);
      const svg = el("svg", {
        viewBox: `0 0 ${W} ${rows.length * band}`, height: rows.length * band,
        role: "group", "aria-label": "Bar chart of years needed to regain the 1990 income level",
      });
      rows.forEach((r, i) => {
        const top = i * band;
        const mid = top + band / 2;
        const label = r.recoveryYear
          ? `${r.country}, regained in ${r.recoveryYear}`
          : `${r.country}, at ${Math.round(r.latestIndex)}% of 1990 in 2022`;
        const value = r.recoveryYear ? `${r.yearsToRecover} years` : "Not regained";
        const g = el("g", { class: "row", tabindex: 0, role: "img", "aria-label": `${label}: ${value}` });
        g.append(el("rect", { x: 0, y: top, width: W, height: band, fill: "transparent" }));
        g.append(el("text", { class: r.country === "Georgia" ? "strong" : "", x: left - 10, y: mid + 4, "text-anchor": "end" }, r.country));
        if (r.recoveryYear) {
          const w = x(r.yearsToRecover) - left;
          g.append(el("path", {
            class: r.country === "Georgia" ? "bar on" : "bar",
            d: `M${left},${mid - 8}h${w - 4}a4,4 0 0 1 4,4v8a4,4 0 0 1 -4,4h${4 - w}z`,
          }));
          g.append(el("text", { class: "strong", x: x(r.yearsToRecover) + 8, y: mid + 4 }, r.yearsToRecover));
        } else {
          g.append(el("text", { x: left + 2, y: mid + 4 }, "Not regained by 2022"));
        }
        const show = () => tip.show(r.recoveryYear ? x(r.yearsToRecover) : left + 70, mid, value, label);
        g.addEventListener("pointerenter", show);
        g.addEventListener("focus", show);
        g.addEventListener("pointerleave", tip.hide);
        g.addEventListener("blur", tip.hide);
        svg.append(g);
      });
      plot.prepend(svg);
    });
  };

  const table = (body) => {
    data.recovery.forEach((r) => {
      const tr = document.createElement("tr");
      const th = document.createElement("th");
      th.scope = "row";
      th.textContent = r.country;
      tr.append(th);
      [
        `${r.troughIndex.toFixed(0)} (${r.troughYear})`,
        r.recoveryYear ?? "Not by 2022",
        r.latestIndex.toFixed(0),
        `${r.basePct.toFixed(0)}%`,
        `${r.latestPct.toFixed(0)}%`,
      ].forEach((v) => { tr.insertCell().textContent = v; });
      body.append(tr);
    });
  };

  const percent = (v) => `${v < 0 ? "\u2212" : "+"}${Math.abs(100 * v).toFixed(1)}%`;

  const addTooltip = (node, tip, x, y, value, label) => {
    node.addEventListener("pointerenter", () => tip.show(x, y, value, label));
    node.addEventListener("focus", () => tip.show(x, y, value, label));
    node.addEventListener("pointerleave", tip.hide);
    node.addEventListener("blur", tip.hide);
  };

  // Relative change per metric with its 95% interval.
  const effectChart = (figure) => {
    const plot = figure.querySelector(".plot");
    const tip = makeTooltip(plot);
    onResize(plot, () => {
      plot.querySelector("svg")?.remove();
      tip.hide();
      const W = plot.clientWidth;
      const narrow = W < 560;
      const left = narrow ? 8 : 190;
      const right = 16;
      const band = narrow ? 80 : 52;
      const H = threshold.results.length * band + 30;
      const x = (v) => left + ((v + 0.12) / 0.2) * (W - left - right);
      const svg = el("svg", {
        viewBox: `0 0 ${W} ${H}`, height: H, role: "group",
        "aria-label": "Change with the lower threshold, by metric, with 95% confidence intervals",
      });
      (narrow ? [-0.1, -0.05, 0, 0.05] : [-0.12, -0.08, -0.04, 0, 0.04, 0.08]).forEach((v) => {
        svg.append(el("line", { class: v ? "grid" : "zero", x1: x(v), x2: x(v), y1: 0, y2: H - 26 }));
        svg.append(el("text", {
          x: x(v), y: H - 6, "text-anchor": "middle",
        }, v ? percent(v).replace(".0", "") : "0"));
      });
      threshold.results.forEach((r, i) => {
        const top = i * band;
        const mid = top + (narrow ? 56 : band / 2);
        const key = r.metric === "Gross profit per visitor";
        const range = `95% interval ${percent(r.ci_low)} to ${percent(r.ci_high)}`;
        const g = el("g", {
          class: "row", tabindex: 0, role: "img", "aria-label": `${r.metric}: ${percent(r.lift)}, ${range}`,
        });
        g.append(el("rect", { x: 0, y: top, width: W, height: band, fill: "transparent" }));
        g.append(el("text", {
          class: key ? "strong" : "", x: narrow ? left : left - 16, y: narrow ? top + 18 : mid + 4,
          "text-anchor": narrow ? "start" : "end",
        }, r.metric));
        g.append(el("line", {
          class: key ? "interval on" : "interval", x1: x(r.ci_low), x2: x(r.ci_high), y1: mid, y2: mid,
        }));
        g.append(el("circle", { class: key ? "dot" : "dot context", cx: x(r.lift), cy: mid, r: 6 }));
        g.append(el("text", { class: "strong", x: x(r.lift), y: mid - 11, "text-anchor": "middle" }, percent(r.lift)));
        addTooltip(g, tip, x(r.lift), mid - 14, percent(r.lift), range);
        svg.append(g);
      });
      plot.prepend(svg);
    });
  };

  // Orders by basket size in each arm, as paired columns.
  const basketChart = (figure) => {
    const plot = figure.querySelector(".plot");
    const tip = makeTooltip(plot);
    const arms = [["current", "\u20ac40 threshold"], ["lower", "\u20ac30 threshold"]];
    const bins = [...new Set(threshold.baskets.map((b) => b.from))].filter((f) => f >= 5);
    onResize(plot, () => {
      plot.querySelector("svg")?.remove();
      tip.hide();
      const W = plot.clientWidth;
      const H = 280;
      const m = { top: 20, right: 4, bottom: 28, left: 24 };
      const band = (W - m.left - m.right) / bins.length;
      const bar = Math.min(20, (band - 6) / 2);
      const y = (v) => H - m.bottom - (v / 9) * (H - m.top - m.bottom);
      const svg = el("svg", {
        viewBox: `0 0 ${W} ${H}`, height: H, role: "group",
        "aria-label": "Orders per 1,000 visitors by basket value, in each arm",
      });
      [0, 3, 6, 9].forEach((v) => {
        svg.append(el("line", { class: "grid", x1: m.left, x2: W - m.right, y1: y(v), y2: y(v) }));
        svg.append(el("text", { x: m.left - 8, y: y(v) + 4, "text-anchor": "end" }, v));
      });
      bins.forEach((from, i) => {
        const start = m.left + i * band;
        const mid = start + band / 2;
        if (from % 10 === 0) svg.append(el("text", { x: start, y: H - 6, "text-anchor": "middle" }, `\u20ac${from}`));
        const values = arms.map(([arm]) => threshold.baskets.find((b) => b.arm === arm && b.from === from).orders_per_1000);
        const text = `${values[0].toFixed(1)} at \u20ac40, ${values[1].toFixed(1)} at \u20ac30`;
        const label = `Baskets \u20ac${from} to \u20ac${from + 5}`;
        const g = el("g", { class: "row", tabindex: 0, role: "img", "aria-label": `${label}: ${text}` });
        g.append(el("rect", { x: start, y: m.top, width: band, height: H - m.top - m.bottom, fill: "transparent" }));
        values.forEach((v, k) => {
          const h = y(0) - y(v);
          const r = Math.min(3, h, bar / 2);
          const left = k ? mid + 1 : mid - 1 - bar;
          g.append(el("path", {
            class: k ? "bar on" : "bar",
            d: `M${left},${y(0)}v${-(h - r)}a${r},${r} 0 0 1 ${r},${-r}h${bar - 2 * r}a${r},${r} 0 0 1 ${r},${r}v${h - r}z`,
          }));
        });
        addTooltip(g, tip, mid, y(Math.max(...values)), text, label);
        svg.append(g);
      });
      plot.prepend(svg);
    });
  };

  const draw = (selector, render) => document.querySelectorAll(selector).forEach(render);
  if (data) {
    draw("[data-chart=index]", lineChart);
    draw("[data-chart=years]", barChart);
    draw("[data-table=recovery]", table);
  }
  if (threshold) {
    draw("[data-chart=effects]", effectChart);
    draw("[data-chart=baskets]", basketChart);
  }
})();

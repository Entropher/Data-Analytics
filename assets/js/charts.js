// Charts for the post-Soviet recovery case study. No dependencies.
// Data comes from assets/data/recovery.js, which dbt results are exported to.
(() => {
  const data = window.RECOVERY;
  if (!data) return;

  const NS = "http://www.w3.org/2000/svg";
  const el = (name, attrs = {}, text) => {
    const node = document.createElementNS(NS, name);
    Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, v));
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const countries = data.recovery.map((r) => r.country).sort();
  const years = data.series.Georgia.index.map((_, i) => data.startYear + i);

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

  document.querySelectorAll("[data-chart=index]").forEach(lineChart);
  document.querySelectorAll("[data-chart=years]").forEach(barChart);
  document.querySelectorAll("[data-table=recovery]").forEach(table);
})();

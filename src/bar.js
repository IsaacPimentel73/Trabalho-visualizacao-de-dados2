import * as d3 from 'd3';
import { axisLabel, chart, countryName, emptyChart, formatAxisValue, markColor, precise, units, wireMarks } from './chart-ui.js';

export function loadBarChart(data, view) {
    const { indicator, year, selection } = view;
    const { svg, width, height } = chart('#barChart', 335);
    if (data.length === 0) {
        emptyChart(svg, width, height, 'Sem dados para este ano.');
        return;
    }

    const margin = { left: Math.min(119, Math.round(width * 0.35)), right: 60, top: 10, bottom: 46 };
    const bottom = height - margin.bottom;
    const x = d3.scaleLinear().domain([0, d3.max(data, row => row.value) || 1])
        .range([margin.left, width - margin.right]);
    const y = d3.scaleBand().domain(data.map(row => row.iso_code)).range([margin.top, bottom]).padding(0.26);
    const tickCount = width < 360 ? 3 : 4;
    svg.append('g').attr('class', 'grid axis').attr('transform', `translate(0,${bottom})`)
        .call(d3.axisBottom(x).ticks(tickCount).tickSize(margin.top - bottom).tickFormat(''));
    svg.append('g').attr('class', 'axis').attr('transform', `translate(0,${bottom})`)
        .call(d3.axisBottom(x).ticks(tickCount).tickFormat(formatAxisValue));
    axisLabel(svg, (margin.left + width - margin.right) / 2, height - 5, `CO₂ (${units[indicator]})`);

    // Mantém todos os países do ranking visíveis e destaca os da comparação.
    const marks = svg.selectAll('.bar-mark').data(data).join('g');
    marks.append('rect').attr('x', 0).attr('y', row => y(row.iso_code))
        .attr('width', width).attr('height', y.bandwidth()).attr('fill', 'transparent');
    marks.append('rect').attr('class', 'mark-outline').attr('x', x(0)).attr('y', row => y(row.iso_code))
        .attr('width', row => Math.max(0, x(row.value) - x(0))).attr('height', y.bandwidth())
        .attr('rx', 3).attr('fill', row => markColor(selection, row.iso_code));
    const center = row => y(row.iso_code) + y.bandwidth() / 2;
    marks.append('text').attr('x', margin.left - 7).attr('y', center)
        .attr('dy', '0.32em').attr('text-anchor', 'end').attr('fill', '#27483f')
        .attr('font-weight', row => selection.has(row.iso_code) ? 700 : 400)
        .text(row => countryName(row.country, row.iso_code))
        .each(function (row) {
            if (this.getComputedTextLength() > margin.left - 9) {
                this.textContent = row.iso_code;
            }
        });
    marks.append('text').attr('x', row => x(row.value) + 6).attr('y', center)
        .attr('dy', '0.32em').attr('fill', '#27483f').text(row => formatAxisValue(row.value));
    const ranks = new Map(data.map((row, index) => [row.iso_code, index + 1]));
    wireMarks(marks, view, row =>
        `${ranks.get(row.iso_code)}º · ${countryName(row.country, row.iso_code)} · ${year}\n${precise.format(row.value)} ${units[indicator]}`);
}

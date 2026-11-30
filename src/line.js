import * as d3 from 'd3';
import { axisLabel, chart, countryName, emptyChart, formatAxisValue, hideTooltip, precise, timeTooltip, units } from './chart-ui.js';

export function loadChart(data, { indicator, start, end, year, selection, onYear }) {
    const { svg, width, height } = chart('#lineChart', 280);
    const valid = data.filter(row => Number.isFinite(row.value));
    if (!valid.length) {
        emptyChart(svg, width, height, selection.size ? 'Sem dados no período.' : 'Selecione países para comparar.');
        return;
    }

    const margin = { left: 50, right: 26, top: 35, bottom: 35 };
    const bottom = height - margin.bottom;
    const x = d3.scaleLinear()
        .domain(start === end ? [start - 0.5, end + 0.5] : [start, end])
        .range([margin.left, width - margin.right]);
    const y = d3.scaleLinear().domain([0, d3.max(valid, row => row.value) || 1])
        .nice().range([bottom, margin.top]);
    const xTicks = start === end ? [start] : [...new Set([
        start, ...x.ticks(Math.max(2, Math.floor(width / 100)))
            .filter(tick => Number.isInteger(tick) && tick - start >= 45 * (end - start) / width
                && end - tick >= 45 * (end - start) / width), end,
    ])];
    svg.append('g').attr('class', 'grid axis').attr('transform', `translate(${margin.left},0)`)
        .call(d3.axisLeft(y).ticks(5).tickSize(margin.left + margin.right - width).tickFormat(''));
    svg.append('g').attr('class', 'axis').attr('transform', `translate(${margin.left},0)`)
        .call(d3.axisLeft(y).ticks(5).tickFormat(formatAxisValue));
    svg.append('g').attr('class', 'axis').attr('transform', `translate(0,${bottom})`)
        .call(d3.axisBottom(x).tickValues(xTicks).tickFormat(d3.format('d')));
    axisLabel(svg, margin.left, 17, `CO₂ (${units[indicator]})`).attr('text-anchor', 'start');

    // Preenche anos ausentes para evitar ligar observações através de lacunas.
    const byCountry = d3.group(data, row => row.iso_code);
    const series = Array.from(byCountry, ([iso, rows]) => {
        const byYear = new Map(rows.map(row => [row.year, row]));
        return { iso, rows: d3.range(start, end + 1).map(yr => byYear.get(yr) ?? { year: yr, value: null }) };
    });
    const line = d3.line().defined(row => Number.isFinite(row.value))
        .x(row => x(row.year)).y(row => y(row.value));
    svg.selectAll('.country-line').data(series).join('path')
        .attr('class', 'country-line').attr('d', item => line(item.rows))
        .attr('fill', 'none').attr('stroke', item => selection.get(item.iso)).attr('stroke-width', 2.3);

    // Uma linha de referência liga o recorte anual à trajetória de cada país.
    svg.append('line').attr('class', 'reference-year').attr('data-year', year)
        .attr('x1', x(year)).attr('x2', x(year)).attr('y1', margin.top).attr('y2', bottom)
        .attr('stroke', '#567469').attr('stroke-dasharray', '4 4');
    axisLabel(svg, x(year), 17, year).attr('text-anchor', year === start ? 'start' : year === end ? 'end' : 'middle')
        .attr('y', 31);
    // Um ponto também torna visível uma observação isolada entre duas lacunas.
    const dots = valid.filter(row => {
        const rows = series.find(item => item.iso === row.iso_code).rows;
        const index = row.year - start;
        return row.year === year || (!Number.isFinite(rows[index - 1]?.value) && !Number.isFinite(rows[index + 1]?.value));
    });
    svg.selectAll('.reference-point').data(dots).join('circle')
        .attr('class', 'reference-point').attr('cx', row => x(row.year)).attr('cy', row => y(row.value))
        .attr('r', 4).attr('fill', row => selection.get(row.iso_code))
        .attr('stroke', 'white').attr('stroke-width', 1.4);

    const hovered = svg.append('line').attr('stroke', '#789288').attr('stroke-opacity', 0)
        .attr('y1', margin.top).attr('y2', bottom);
    const byYear = d3.group(valid, row => row.year);
    const pointerYear = event => Math.max(start, Math.min(end, Math.round(x.invert(d3.pointer(event, svg.node())[0]))));
    svg.append('rect').attr('class', 'year-target')
        .attr('x', margin.left).attr('y', margin.top).attr('width', width - margin.left - margin.right)
        .attr('height', bottom - margin.top).attr('fill', 'transparent')
        .on('pointermove', event => {
            const yr = pointerYear(event);
            hovered.attr('x1', x(yr)).attr('x2', x(yr)).attr('stroke-opacity', yr === year ? 0 : 0.6);
            const values = (byYear.get(yr) ?? []).map(row =>
                `${countryName(row.country, row.iso_code)} · ${precise.format(row.value)} ${units[indicator]}`);
            timeTooltip(event, [yr, ...(values.length ? values : ['Sem observações neste ano.'])]);
        })
        .on('pointerleave', () => {
            hovered.attr('stroke-opacity', 0);
            hideTooltip();
        })
        .on('click', event => onYear(pointerYear(event)));
}

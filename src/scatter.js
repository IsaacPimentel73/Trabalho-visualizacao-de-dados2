import * as d3 from 'd3';
import { attributeNames, axisLabel, chart, countryName, emptyChart, formatAxisValue, markColor, precise, units, wireMarks } from './chart-ui.js';

function decades(scale, limit) {
    const ticks = scale.ticks().filter(value => Math.abs(Math.log10(value) - Math.round(Math.log10(value))) < 1e-8);
    const step = Math.max(1, Math.ceil(ticks.length / limit));
    return ticks.filter((_, index) => index % step === 0);
}

export function loadScatterChart(data, view) {
    const { attribute, indicator, year, selection } = view;
    const { svg, width, height } = chart('#scatterChart', 335);
    if (data.length === 0) {
        emptyChart(svg, width, height, 'Sem valores positivos para os dois eixos.');
        return;
    }

    const margin = { left: 53, right: 26, top: 28, bottom: 46 };
    const bottom = height - margin.bottom;
    const right = width - margin.right;

    // A consulta garante entradas positivas. A escala logarítmica reduz a
    // sobreposição causada pelas diferenças de ordem de grandeza.
    const domain = key => {
        const [min, max] = d3.extent(data, row => row[key]);
        return [min / 1.12, max * 1.12];
    };
    const x = d3.scaleLog().domain(domain('x')).nice().range([margin.left, right]);
    const y = d3.scaleLog().domain(domain('y')).nice().range([bottom, margin.top]);
    const xTicks = decades(x, Math.max(3, Math.floor(width / 72)));
    const yTicks = decades(y, 6);
    svg.append('g').attr('class', 'grid axis').attr('transform', `translate(${margin.left},0)`)
        .call(d3.axisLeft(y).tickValues(yTicks).tickSize(margin.left - right).tickFormat(''));
    svg.append('g').attr('class', 'grid axis').attr('transform', `translate(0,${bottom})`)
        .call(d3.axisBottom(x).tickValues(xTicks).tickSize(margin.top - bottom).tickFormat(''));
    svg.append('g').attr('class', 'axis').attr('transform', `translate(${margin.left},0)`)
        .call(d3.axisLeft(y).tickValues(yTicks).tickFormat(formatAxisValue));
    svg.append('g').attr('class', 'axis').attr('transform', `translate(0,${bottom})`)
        .call(d3.axisBottom(x).tickValues(xTicks).tickFormat(formatAxisValue));
    axisLabel(svg, margin.left, 15, `CO₂ (${units[indicator]})`).attr('text-anchor', 'start');
    axisLabel(svg, (margin.left + right) / 2, height - 5,
        attribute === 'gdp' ? 'PIB (dólares internacionais de 2011)' : 'População (habitantes)');

    const marks = svg.selectAll('.scatter-mark').data(data).join('g')
        .attr('transform', row => `translate(${x(row.x)},${y(row.y)})`);
    marks.append('circle').attr('r', 8).attr('fill', 'transparent');
    marks.append('circle').attr('class', 'mark-outline')
        .attr('r', row => selection.has(row.iso_code) ? 6 : 4)
        .attr('fill', row => markColor(selection, row.iso_code))
        .attr('fill-opacity', row => selection.has(row.iso_code) ? 1 : 0.84)
        .attr('stroke', '#fff').attr('stroke-width', 1);
    marks.filter(row => selection.has(row.iso_code)).raise();
    wireMarks(marks, view, row =>
        `${countryName(row.country, row.iso_code)} · ${year}\n${attributeNames[attribute]}: ${precise.format(row.x)}\nCO₂: ${precise.format(row.y)} ${units[indicator]}`);
}

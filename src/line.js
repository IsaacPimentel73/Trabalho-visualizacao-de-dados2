import * as d3 from 'd3';

export function loadChart(data, indicator = 'co2', margens = { left: 80, right: 160, top: 40, bottom: 70 }) {
    const svg = d3.select('#lineChart');

    if (svg.empty()) {
        return;
    }

    svg.selectAll('*').remove();
    d3.select('#lineTooltip').remove();

    const width = Number(svg.attr('width')) - margens.left - margens.right;
    const height = Number(svg.attr('height')) - margens.top - margens.bottom;

    // Agrupa os dados por país
    const series = d3.group(data, d => d.country);

    const validData = data.filter(d => d.value !== null && Number.isFinite(d.value));

    if (validData.length === 0) {
        svg.append('text')
            .attr('x', 20)
            .attr('y', 30)
            .text('Não há dados disponíveis para o período selecionado.');

        return;
    }

    const group = svg.append('g')
        .attr('transform', `translate(${margens.left}, ${margens.top})`);

    // ---- Escalas

    const yearExtent = d3.extent(data, d => d.year);

    const mapX = d3.scaleLinear()
        .domain(yearExtent)
        .range([0, width]);

    const mapY = d3.scaleLinear()
        .domain([0, d3.max(validData, d => d.value)])
        .nice()
        .range([height, 0]);

    // Escala de cores dos países
    const mapC = d3.scaleOrdinal()
        .domain(Array.from(series.keys()))
        .range([
            '#59a14f',
            '#f28e2b',
            '#4e79a7',
            '#e15759',
            '#b07aa1',
            '#76b7b2',
            '#edc949',
            '#9c755f',
            '#ff9da7',
            '#bab0ab'
        ]);

    // ---- Eixos

    const xAxis = d3.axisBottom(mapX)
        .ticks(10)
        .tickFormat(d3.format('d'));

    group.append('g')
        .attr('transform', `translate(0, ${height})`)
        .call(xAxis);

    const yAxis = d3.axisLeft(mapY);

    group.append('g')
        .call(yAxis);

    // Define a unidade do eixo Y
    const labelY = indicator === 'co2'
        ? 'Emissões de CO₂ (milhões de toneladas)'
        : 'Emissões de CO₂ per capita (toneladas)';

    group.append('text')
        .attr('x', width / 2)
        .attr('y', height + 35)
        .attr('text-anchor', 'middle')
        .text('Ano');

    group.append('text')
        .attr('transform', 'rotate(-90)')
        .attr('x', -height / 2)
        .attr('y', -60)
        .attr('text-anchor', 'middle')
        .text(labelY);

    // ---- Linhas

    // Interrompe a linha nos valores ausentes
    const line = d3.line()
        .defined(d => d.value !== null && Number.isFinite(d.value))
        .x(d => mapX(d.year))
        .y(d => mapY(d.value));

    group.selectAll('.country-line')
        .data(Array.from(series))
        .join('path')
        .attr('class', 'country-line')
        .attr('fill', 'none')
        .attr('stroke', d => mapC(d[0]))
        .attr('stroke-width', 2)
        .attr('d', d => line(d[1]));

    // ---- Legenda

    const legend = group.selectAll('.legend')
        .data(Array.from(series.keys()))
        .join('g')
        .attr('class', 'legend')
        .attr('transform', (d, i) => `translate(${width + 20}, ${i * 25})`);

    legend.append('line')
        .attr('x1', 0)
        .attr('x2', 20)
        .attr('stroke', d => mapC(d))
        .attr('stroke-width', 3);

    legend.append('text')
        .attr('x', 28)
        .attr('y', 4)
        .attr('font-size', 12)
        .text(d => d);

    // ---- Tooltip

    const tooltip = d3.select('body')
        .append('div')
        .attr('id', 'lineTooltip')
        .style('position', 'absolute')
        .style('background', 'white')
        .style('border', '1px solid #ccc')
        .style('border-radius', '5px')
        .style('padding', '10px')
        .style('font-size', '14px')
        .style('pointer-events', 'none')
        .style('opacity', 0);

    const unit = indicator === 'co2'
        ? 'milhões de toneladas'
        : 'toneladas por habitante';

    // Pontos invisíveis para o tooltip
    group.selectAll('.data-point')
        .data(validData)
        .join('circle')
        .attr('class', 'data-point')
        .attr('cx', d => mapX(d.year))
        .attr('cy', d => mapY(d.value))
        .attr('r', 7)
        .attr('fill', d => mapC(d.country))
        .attr('fill-opacity', 0)
        .style('cursor', 'pointer')
        .on('mouseenter', function (event, d) {
            d3.select(this)
                .attr('fill-opacity', 1);

            tooltip.html(`
                <strong>${d.country}</strong><br>
                Ano: ${d.year}<br>
                Emissões: ${d.value.toLocaleString('pt-BR', {
                    maximumFractionDigits: 2
                })} ${unit}
            `)
                .style('opacity', 1)
                .style('left', `${event.pageX + 15}px`)
                .style('top', `${event.pageY + 15}px`);
        })
        .on('mousemove', function (event) {
            tooltip
                .style('left', `${event.pageX + 15}px`)
                .style('top', `${event.pageY + 15}px`);
        })
        .on('mouseleave', function () {
            d3.select(this)
                .attr('fill-opacity', 0);

            tooltip.style('opacity', 0);
        });
}

export function clearChart() {
    d3.select('#lineChart').selectAll('*').remove();
    d3.select('#lineTooltip').remove();
}
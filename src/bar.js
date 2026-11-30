
import * as d3 from 'd3';

export function loadBarChart(data, indicator = 'co2', year = null) {

    const svg = d3.select('#barChart');

    if (svg.empty()) {
        throw new Error('Elemento #barChart não encontrado.');
    }

    // Limpa o desenho anterior e os tooltips antigos.
    svg.selectAll('*').remove();
    d3.selectAll('.bar-tooltip').remove();

    const width = Number(svg.attr('width')) || 1000;
    const height = Number(svg.attr('height')) || 450;

    const margin = {
        top: 35,
        right: 125,
        bottom: 75,
        left: 185
    };

    // Prepara os dados recebidos do DuckDB.
    const chartData = (data || [])
        .map(d => ({
            country: String(d.country),
            iso_code: d.iso_code,
            value: Number(d.value)
        }))
        .filter(d =>
            Number.isFinite(d.value) && d.value >= 0
        )
        .sort((a, b) => b.value - a.value)
        .slice(0, 10);

    // Exibe uma mensagem quando não há dados.
    if (chartData.length === 0) {
        svg.append('text')
            .attr('x', width / 2)
            .attr('y', height / 2)
            .attr('text-anchor', 'middle')
            .text('Nenhum dado disponível.');
        return;
    }

    // Define o nome e a unidade do indicador.
    const isPerCapita = indicator === 'co2_per_capita';

    const indicatorLabel = isPerCapita
        ? 'Emissões de CO₂ por pessoa'
        : 'Emissões totais de CO₂';

    const unit = isPerCapita
        ? 't/pessoa'
        : 'Mt';

    // Identificação do ano e do ranking.
    svg.append('text')
        .attr('x', margin.left)
        .attr('y', 20)
        .attr('fill', '#64748b')
        .style('font-size', '12px')
        .text(
        `Ano: ${year ?? 'não informado'} | Ranking dos 10 maiores emissores`
    );

    // Formatação dos valores.
    const formatValue = new Intl.NumberFormat('pt-BR', {
        maximumFractionDigits: 2
    });

    const formatAxis = d3.format('~s');

    // Escala horizontal.
    const maxValue = d3.max(chartData, d => d.value) || 1;

    const x = d3.scaleLinear()
        .domain([0, maxValue * 1.16])
        .nice()
        .range([margin.left, width - margin.right]);

    // Escala vertical.
    const y = d3.scaleBand()
        .domain(chartData.map(d => d.country))
        .range([margin.top, height - margin.bottom])
        .padding(0.28);

    // Eixo horizontal.
    const xAxis = d3.axisBottom(x)
        .ticks(6)
        .tickFormat(formatAxis);

    svg.append('g')
        .attr(
            'transform',
            `translate(0,${height - margin.bottom})`
        )
        .call(xAxis);

    // Linhas de referência do eixo horizontal.
    svg.append('g')
        .attr('class', 'bar-grid')
        .attr(
            'transform',
            `translate(0,${height - margin.bottom})`
        )
        .call(
            d3.axisBottom(x)
                .ticks(6)
                .tickSize(-(height - margin.top - margin.bottom))
                .tickFormat('')
        )
        .call(g => g.select('.domain').remove())
        .call(g => g.selectAll('line')
            .attr('stroke', '#e5eaf0')
            .attr('stroke-dasharray', '3,3'));

    // Eixo vertical.
    svg.append('g')
        .attr('transform', `translate(${margin.left},0)`)
        .call(d3.axisLeft(y));

    // Nome do eixo horizontal.
    svg.append('text')
        .attr('x', (margin.left + width - margin.right) / 2)
        .attr('y', height - 25)
        .attr('text-anchor', 'middle')
        .attr('fill', '#475569')
        .style('font-size', '13px')
        .text(`${indicatorLabel} (${unit})`);

    // Tooltip.
    const tooltip = d3.select('body')
        .append('div')
        .attr('class', 'bar-tooltip')
        .style('position', 'absolute')
        .style('background', '#ffffff')
        .style('color', '#172b4d')
        .style('padding', '10px')
        .style('border', '1px solid #cccccc')
        .style('border-radius', '5px')
        .style('font-size', '13px')
        .style('line-height', '1.5')
        .style('pointer-events', 'none')
        .style('opacity', 0);

    // Desenha as barras.
    svg.selectAll('.bar')
        .data(chartData)
        .join('rect')
        .attr('class', 'bar')
        .attr('x', x(0))
        .attr('y', d => y(d.country))
        .attr('width', d => Math.max(0, x(d.value) - x(0)))
        .attr('height', y.bandwidth())
        .attr('rx', 4)
        .attr('fill', (d, i) =>
            i === 0 ? '#D69E36' : '#477DAA'
        )
        .attr('aria-label', d =>
            `${d.country}: ${formatValue.format(d.value)} ${unit}`
        )
        .style('cursor', 'pointer')
        .on('mouseenter', function(event, d) {

            d3.select(this)
                .attr('fill', '#E68632')
                .attr('stroke', '#B85C17')
                .attr('stroke-width', 1.5);

            const position = chartData.indexOf(d) + 1;

            tooltip
                .style('opacity', 1)
                .html(`
                    <strong>${position}º lugar — ${d.country}</strong><br>
                    Ano: ${year ?? 'não informado'}<br>
                    ${indicatorLabel}: ${formatValue.format(d.value)} ${unit}
                `);
        })
        .on('mousemove', function(event) {
            tooltip
                .style('left', `${event.pageX + 14}px`)
                .style('top', `${event.pageY - 35}px`);
        })
        .on('mouseleave', function(event, d) {

            const position = chartData.indexOf(d);

            d3.select(this)
                .attr('fill', position === 0 ? '#D69E36' : '#477DAA')
                .attr('stroke', 'none');

            tooltip.style('opacity', 0);
        });

    // Valores posicionados ao final de cada barra.
    svg.selectAll('.bar-value')
        .data(chartData)
        .join('text')
        .attr('class', 'bar-value')
        .attr('x', d => x(d.value) + 8)
        .attr('y', d => y(d.country) + y.bandwidth() / 2)
        .attr('dy', '0.35em')
        .attr('fill', '#334155')
        .style('font-size', '12px')
        .style('font-weight', '600')
        .text(d => formatValue.format(d.value));

}

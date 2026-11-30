
import * as d3 from 'd3';

export function loadScatterChart(
    data,
    attribute = 'gdp',
    indicator = 'co2',
    year = null
) {
    const svg = d3.select('#scatterChart');

    if (svg.empty()) {
        throw new Error('Elemento #scatterChart não encontrado.');
    }

    // Limpa o gráfico anterior.
    svg.selectAll('*').remove();
    d3.selectAll('.scatter-tooltip').remove();

    const width = Number(svg.attr('width')) || 1000;
    const height = Number(svg.attr('height')) || 450;

    const margin = {
        top: 35,
        right: 65,
        bottom: 90,
        left: 115
    };

    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    // Prepara e valida os dados.
    const chartData = (data || [])
        .map(d => ({
            country: String(d.country),
            iso_code: d.iso_code,
            x: Number(d.x),
            y: Number(d.y)
        }))
        .filter(d =>
            Number.isFinite(d.x) &&
            Number.isFinite(d.y) &&
            d.x > 0 &&
            d.y > 0
        );

    if (chartData.length === 0) {
        svg.append('text')
            .attr('x', width / 2)
            .attr('y', height / 2)
            .attr('text-anchor', 'middle')
            .text('Nenhum dado disponível para este ano.');

        return;
    }

    // Identifica as variáveis utilizadas.
    const xLabel = attribute === 'population'
        ? 'População (habitantes)'
        : 'PIB (dólares internacionais de 2011)';

    const yLabel = indicator === 'co2_per_capita'
        ? 'Emissões de CO₂ (t/pessoa)'
        : 'Emissões de CO₂ (Mt)';

    // Identificação do ano analisado.
    svg.append('text')
        .attr('x', margin.left)
        .attr('y', 20)
        .attr('fill', '#64748b')
        .style('font-size', '12px')
        .style('font-weight', '600')
        .text(
            `Ano observado: ${year ?? 'não informado'} | Cada ponto representa um país`
        );

    // Formatação numérica.
    const compactFormat = new Intl.NumberFormat('pt-BR', {
        notation: 'compact',
        maximumFractionDigits: 1
    });

    const preciseFormat = new Intl.NumberFormat('pt-BR', {
        maximumFractionDigits: 2
    });

    // Calcula os limites das escalas.
    function expandDomain(extent) {
        const [min, max] = extent;

        if (min === max) {
            return [min / 1.2, max * 1.2];
        }

        return [min / 1.12, max * 1.12];
    }

    // Escala logarítmica horizontal.
    const x = d3.scaleLog()
        .domain(expandDomain(d3.extent(chartData, d => d.x)))
        .range([margin.left, width - margin.right])
        .nice();

    // Escala logarítmica vertical.
    const y = d3.scaleLog()
        .domain(expandDomain(d3.extent(chartData, d => d.y)))
        .range([height - margin.bottom, margin.top])
        .nice();

    // Grade horizontal.
    const yGrid = svg.append('g')
        .attr('class', 'scatter-grid')
        .attr('transform', `translate(${margin.left},0)`)
        .call(
            d3.axisLeft(y)
                .ticks(6)
                .tickSize(-innerWidth)
                .tickFormat(() => '')
        );

    yGrid.select('.domain').remove();

    yGrid.selectAll('line')
        .attr('stroke', '#e2e8f0')
        .attr('stroke-dasharray', '4,4');

    // Grade vertical.
    const xGrid = svg.append('g')
        .attr('class', 'scatter-grid')
        .attr('transform', `translate(0,${height - margin.bottom})`)
        .call(
            d3.axisBottom(x)
                .ticks(6)
                .tickSize(-innerHeight)
                .tickFormat(() => '')
        );

    xGrid.select('.domain').remove();

    xGrid.selectAll('line')
        .attr('stroke', '#e2e8f0')
        .attr('stroke-dasharray', '4,4');

    // Eixo X.
    const xAxis = d3.axisBottom(x)
        .ticks(6)
        .tickFormat(d => compactFormat.format(d));

    svg.append('g')
        .attr('transform', `translate(0,${height - margin.bottom})`)
        .call(xAxis);

    // Eixo Y.
    const yAxis = d3.axisLeft(y)
        .ticks(6)
        .tickFormat(d => compactFormat.format(d));

    svg.append('g')
        .attr('transform', `translate(${margin.left},0)`)
        .call(yAxis);

    // Rótulo do eixo X.
    svg.append('text')
        .attr('x', (margin.left + width - margin.right) / 2)
        .attr('y', height - 25)
        .attr('text-anchor', 'middle')
        .attr('fill', '#334155')
        .style('font-size', '13px')
        .style('font-weight', '600')
        .text(`${xLabel} — escala logarítmica`);

    // Rótulo do eixo Y.
    svg.append('text')
        .attr('transform', 'rotate(-90)')
        .attr('x', -height / 2)
        .attr('y', 27)
        .attr('text-anchor', 'middle')
        .attr('fill', '#334155')
        .style('font-size', '13px')
        .style('font-weight', '600')
        .text(`${yLabel} — escala logarítmica`);

    // Tooltip.
    const tooltip = d3.select('body')
        .append('div')
        .attr('class', 'scatter-tooltip')
        .style('position', 'absolute')
        .style('background', '#ffffff')
        .style('color', '#172b4d')
        .style('padding', '10px')
        .style('border', '1px solid #cccccc')
        .style('border-radius', '5px')
        .style('font-size', '13px')
        .style('line-height', '1.5')
        .style('white-space', 'pre-line')
        .style('pointer-events', 'none')
        .style('opacity', 0);

    // Desenha os pontos dos países.
    svg.selectAll('.scatter-point')
        .data(chartData)
        .join('circle')
        .attr('class', 'scatter-point')
        .attr('cx', d => x(d.x))
        .attr('cy', d => y(d.y))
        .attr('r', 5)
        .attr('fill', '#477DAA')
        .attr('stroke', '#ffffff')
        .attr('stroke-width', 1.2)
        .attr('opacity', 0.78)
        .style('cursor', 'pointer')
        .attr('aria-label', d =>
            `${d.country}: ${preciseFormat.format(d.x)}; ${preciseFormat.format(d.y)}`
        )

        // Destaca o ponto selecionado.
        .on('mouseenter', function(event, d) {

            d3.select(this)
                .raise()
                .attr('r', 9)
                .attr('fill', '#D69E36')
                .attr('stroke', '#9b6b16')
                .attr('stroke-width', 2)
                .attr('opacity', 1);

            const tooltipLines = [
                d.country,
                `Código ISO: ${d.iso_code}`,
                `Ano observado: ${year ?? 'não informado'}`,
                `${xLabel}: ${preciseFormat.format(d.x)}`,
                `${yLabel}: ${preciseFormat.format(d.y)}`
            ]

            tooltip
                .style('opacity', 1)
                .text(tooltipLines.join('\n'));
        })

        // Acompanha o movimento do mouse.
        .on('mousemove', function(event) {
            tooltip
                .style('left', `${event.pageX + 14}px`)
                .style('top', `${event.pageY - 35}px`);
        })

        // Restaura a aparência do ponto.
        .on('mouseleave', function() {

            d3.select(this)
                .attr('r', 5)
                .attr('fill', '#477DAA')
                .attr('stroke', '#ffffff')
                .attr('stroke-width', 1.2)
                .attr('opacity', 0.78);

            tooltip.style('opacity', 0);
        });
}

import * as d3 from 'd3';

const fallbackColor = '#708980';
export const palette = ['#087653', '#a64513', '#3154a5', '#972b69', '#674499'];
export const indicatorNames = { co2: 'Emissões totais', co2_per_capita: 'Emissões por habitante' };
export const units = { co2: 'Mt', co2_per_capita: 't/hab.' };
export const attributeNames = { gdp: 'PIB', population: 'População' };
export const precise = new Intl.NumberFormat('pt-BR', { maximumSignificantDigits: 7 });
const compact = new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 1 });
const scientific = new Intl.NumberFormat('pt-BR', { notation: 'scientific', maximumSignificantDigits: 2 });

export function formatAxisValue(value) {
    const magnitude = Math.abs(value);
    if (magnitude > 0 && magnitude < 0.001) return scientific.format(value);
    if (magnitude < 1) return precise.format(value);
    return compact.format(value);
}

export function countryName(country, iso) {
    // Traduz os nomes mais frequentes e mantém os demais como estão no CSV.
    return ({
        BRA: 'Brasil', USA: 'Estados Unidos', CHN: 'China', IND: 'Índia',
        RUS: 'Rússia', JPN: 'Japão', DEU: 'Alemanha', IRN: 'Irã',
        KOR: 'Coreia do Sul', SAU: 'Arábia Saudita', CAN: 'Canadá',
        MEX: 'México', FRA: 'França', GBR: 'Reino Unido', ESP: 'Espanha',
        ITA: 'Itália', IDN: 'Indonésia', ZAF: 'África do Sul', TUR: 'Turquia',
        ARE: 'Emirados Árabes Unidos', KWT: 'Kuwait', QAT: 'Catar',
        BHR: 'Bahrein', OMN: 'Omã', BRN: 'Brunei', AUS: 'Austrália',
    })[iso] ?? country;
}

export function chart(id, height) {
    const svg = d3.select(id);
    const width = Math.max(240, Math.round(svg.node().getBoundingClientRect().width));
    svg.selectAll('*').remove();
    svg.attr('viewBox', `0 0 ${width} ${height}`);
    return { svg, width, height };
}

export function emptyChart(svg, width, height, message) {
    svg.append('text').attr('x', width / 2).attr('y', height / 2)
        .attr('text-anchor', 'middle').attr('fill', '#4e655e').text(message);
}

export function axisLabel(svg, x, y, text) {
    return svg.append('text').attr('class', 'axis-label').attr('x', x).attr('y', y)
        .attr('text-anchor', 'middle').text(text);
}

export function markColor(selection, iso) {
    return selection.get(iso) ?? fallbackColor;
}

export function hideTooltip() {
    d3.select('.chart-tooltip').remove();
}

function showTooltip(event, label) {
    const tooltip = d3.select(document.body).selectAll('.chart-tooltip').data([null])
        .join('div').attr('class', 'chart-tooltip').attr('aria-hidden', 'true').text(label);
    const fromPointer = event.type.startsWith('pointer');
    const mark = event.currentTarget.getBoundingClientRect();
    const left = fromPointer ? event.clientX : mark.left + mark.width / 2;
    const top = fromPointer ? event.clientY : mark.top;
    const box = tooltip.node().getBoundingClientRect();
    tooltip.style('left', `${Math.max(8, Math.min(left + 12, window.innerWidth - box.width - 8))}px`)
        .style('top', `${Math.max(8, Math.min(top + 12, window.innerHeight - box.height - 8))}px`);
}

// Cada gráfico ocupa uma parada de Tab. As setas percorrem suas marcas.
export function wireMarks(marks, { selection, onCountry, focusedCountry }, describe) {
    const nodes = marks.nodes();
    const entry = nodes.find(node => node.__data__.iso_code === focusedCountry) ?? nodes[0];
    marks.attr('class', 'chart-mark')
        .attr('data-country', d => d.iso_code)
        .attr('role', 'button')
        .attr('aria-label', describe)
        .attr('aria-pressed', d => selection.has(d.iso_code))
        .attr('tabindex', function () { return this === entry ? 0 : -1; })
        .on('click', (_, d) => onCountry(d.iso_code))
        .on('focus', function (event, d) {
            marks.attr('tabindex', -1);
            this.setAttribute('tabindex', '0');
            showTooltip(event, describe(d));
        })
        .on('blur pointerleave', hideTooltip)
        .on('pointerenter pointermove', (event, d) => showTooltip(event, describe(d)))
        .on('keydown', function (event, d) {
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                onCountry(d.iso_code);
            }
            const movement = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[event.key];
            if (movement) {
                event.preventDefault();
                nodes[(nodes.indexOf(this) + movement + nodes.length) % nodes.length].focus();
            }
        });
    if (focusedCountry) {
        entry?.focus({ preventScroll: true });
    }
}

export function timeTooltip(event, lines) {
    showTooltip(event, lines.join('\n'));
}

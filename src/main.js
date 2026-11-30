import './styles.css';
import { CO2 } from './co2.js';
import { loadChart } from './line.js';
import { loadBarChart } from './bar.js';
import { loadScatterChart } from './scatter.js';
import { attributeNames, countryName, hideTooltip, indicatorNames, palette, units } from './chart-ui.js';

const db = new CO2();
const byId = id => document.getElementById(id);
const number = new Intl.NumberFormat('pt-BR');
const order = new Intl.Collator('pt-BR');
const countryNames = new Map();
const defaultCountries = ['BRA', 'CHN', 'USA'];
const fields = {
    indicator: byId('indicator'), start: byId('start-year'), end: byId('end-year'),
    year: byId('year'), attribute: byId('attribute'),
};
const analysis = byId('analysis');
const status = byId('status');
const charts = byId('charts');
const context = byId('context');
const country = byId('country');
const chips = byId('country-list');
const previous = byId('previous-year');
const next = byId('next-year');
let defaults;
let state;
let yearOptions;
let revision = 0;
let displayed;
let resizeFrame;

function setOptions(select, options) {
    select.replaceChildren(...options.map(([value, label]) => new Option(label, value)));
}

function showStatus(message, visible = false) {
    status.classList.toggle('sr-only', !visible);
    status.textContent = message;
}

function createChip(iso, color) {
    const item = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.iso = iso;
    button.setAttribute('aria-label', `Remover ${countryNames.get(iso)} da comparação`);
    const swatch = document.createElement('span');
    swatch.className = 'country-swatch';
    swatch.style.backgroundColor = color;
    swatch.setAttribute('aria-hidden', 'true');
    const cross = document.createElement('span');
    cross.textContent = '×';
    cross.setAttribute('aria-hidden', 'true');
    button.append(swatch, countryNames.get(iso), cross);
    button.addEventListener('click', () => {
        const index = [...chips.children].indexOf(item);
        toggleCountry(iso);
        const target = chips.children[Math.min(index, chips.children.length - 1)]?.firstElementChild ?? country;
        target.focus();
    });
    item.append(button);
    return item;
}

function syncControls() {
    const available = yearOptions.filter(([year]) => year >= state.start && year <= state.end);
    setOptions(fields.year, available);
    for (const [key, input] of Object.entries(fields)) {
        input.value = state[key];
    }
    previous.disabled = state.year === state.start;
    next.disabled = state.year === state.end;
    country.value = '';
    for (const option of country.options) {
        option.disabled = state.selection.has(option.value);
    }
    byId('selection-count').textContent = `${state.selection.size}/${palette.length}`;
    byId('clear').disabled = state.selection.size === 0;

    const focusedIso = document.activeElement?.dataset.iso;
    chips.replaceChildren(...[...state.selection].map(([iso, color]) => createChip(iso, color)));
    if (focusedIso) {
        chips.querySelector(`[data-iso="${focusedIso}"]`)?.focus({ preventScroll: true });
    }
}

function toggleCountry(iso) {
    const selection = new Map(state.selection);
    if (selection.has(iso)) {
        selection.delete(iso);
    } else {
        const color = palette.find(item => ![...selection.values()].includes(item));
        if (!color) {
            country.value = '';
            showStatus('Já há cinco países em comparação. Remova um país para incluir outro.', true);
            return;
        }
        selection.set(iso, color);
    }
    update({ selection }, `${countryNames.get(iso)} ${selection.has(iso) ? 'incluído' : 'removido'} da comparação.`);
}

// Uma alteração usa o mesmo estado de filtros nas três consultas. O intervalo
// sempre contém o ano de referência, inclusive depois de editar uma ponta.
function update(change, message) {
    state = { ...state, ...change };
    if ('start' in change && state.start > state.end) {
        state.end = state.start;
    }
    if ('end' in change && state.end < state.start) {
        state.start = state.end;
    }
    state.year = Math.max(state.start, Math.min(state.end, state.year));
    syncControls();
    refresh(message);
}

function render(result) {
    const { snapshot, line, bar, scatter } = result;
    const active = document.activeElement;
    const base = { ...snapshot, onCountry: toggleCountry, onYear: year => update({ year }) };
    hideTooltip();
    loadChart(line, base);
    loadBarChart(bar, { ...base, focusedCountry: active?.closest('#barChart') ? active.dataset.country : null });
    loadScatterChart(scatter, { ...base, focusedCountry: active?.closest('#scatterChart') ? active.dataset.country : null });
}

function updateNotes({ snapshot, line, bar, scatter }) {
    const { year, start, end, indicator, attribute, selection } = snapshot;
    context.textContent = `${indicatorNames[indicator]} (${units[indicator]}) · Série ${start}–${end} · Ano de referência ${year}`;
    const observed = new Set(line.filter(row => Number.isFinite(row.value)).map(row => row.iso_code));
    const missingSeries = [...selection.keys()].filter(iso => !observed.has(iso)).map(iso => countryNames.get(iso));
    byId('line-note').textContent = missingSeries.length
        ? `Sem registros no período: ${missingSeries.join(', ')}.` : '';
    const highlighted = bar.filter(row => selection.has(row.iso_code)).length;
    byId('bar-note').textContent = `${year} · ${bar.length} no ranking · ${highlighted} em comparação`;
    const shown = new Set(scatter.map(row => row.iso_code));
    const missing = [...selection.keys()].filter(iso => !shown.has(iso)).map(iso => countryNames.get(iso));
    const scatterSummary = `${year} · ${attributeNames[attribute]} · ${number.format(scatter.length)} países exibidos`;
    byId('scatter-note').textContent = missing.length
        ? `${scatterSummary}. Fora da dispersão: ${missing.join(', ')}.` : scatterSummary;
}

async function refresh(message = '') {
    const request = ++revision;
    const snapshot = state;
    const { selection, start, end, year, indicator, attribute } = snapshot;
    analysis.setAttribute('aria-busy', 'true');
    showStatus('Atualizando visualizações…', true);
    try {
        const [line, bar, scatter] = await Promise.all([
            db.getLineData([...selection.keys()], start, end, indicator),
            db.getBarData(year, indicator),
            db.getScatterData(year, attribute, indicator),
        ]);
        // Descarta respostas antigas se o usuário mudar novamente os filtros.
        if (request !== revision) return;
        const result = { snapshot, line, bar, scatter };
        charts.hidden = false;
        context.hidden = false;
        updateNotes(result);
        render(result);
        displayed = result;
        showStatus(`${message} Ano ${year}. ${selection.size} países em comparação. ${scatter.length} países na dispersão.`.trim());
    } catch (error) {
        if (request !== revision) return;
        console.error('Erro ao consultar os dados:', error);
        displayed = undefined;
        charts.hidden = true;
        context.hidden = true;
        showStatus('Não foi possível atualizar as visualizações. Altere os filtros ou restaure a visão inicial.', true);
    } finally {
        if (request === revision) analysis.setAttribute('aria-busy', 'false');
    }
}

function bindControls() {
    for (const [key, input] of Object.entries(fields)) {
        input.addEventListener('change', () => {
            const value = input.value;
            update({ [key]: ['start', 'end', 'year'].includes(key) ? Number(value) : value });
        });
    }
    previous.addEventListener('click', () => update({ year: state.year - 1 }));
    next.addEventListener('click', () => update({ year: state.year + 1 }));
    country.addEventListener('change', () => {
        if (country.value) toggleCountry(country.value);
    });
    byId('clear').addEventListener('click', () => {
        update({ selection: new Map() }, 'Comparação limpa.');
        country.focus();
    });
    byId('reset').addEventListener('click', () => update(defaults, 'Filtros restaurados.'));
    let lastWidth;
    const observer = new ResizeObserver(([entry]) => {
        const width = Math.round(entry.contentRect.width);
        if (width === lastWidth) return;
        lastWidth = width;
        cancelAnimationFrame(resizeFrame);
        resizeFrame = requestAnimationFrame(() => {
            if (displayed) render(displayed);
        });
    });
    observer.observe(charts);
}

async function main() {
    await db.init();
    await db.loadData();
    await db.prepareData();
    const [rows, [years]] = await Promise.all([db.getCountries(), db.getYears()]);
    const min = years?.min_year;
    const max = years?.max_year;
    if (!Number.isInteger(min) || !Number.isInteger(max)) throw new Error('O CSV não contém anos com emissões.');

    for (const row of rows) {
        countryNames.set(row.iso_code, countryName(row.country, row.iso_code));
    }
    const options = [...countryNames].sort((a, b) => order.compare(a[1], b[1]));
    setOptions(country, [['', 'Adicionar país…'], ...options]);
    yearOptions = Array.from({ length: max - min + 1 }, (_, index) => [min + index, min + index]);
    setOptions(fields.start, yearOptions);
    setOptions(fields.end, yearOptions);
    const start = Math.min(max, Math.max(min, 2000));
    defaults = {
        start, end: max, year: Math.min(max, Math.max(start, 2020)),
        indicator: 'co2', attribute: 'gdp',
        selection: new Map(defaultCountries.filter(iso => countryNames.has(iso)).map((iso, index) => [iso, palette[index]])),
    };
    state = defaults;
    bindControls();
    byId('controls').disabled = false;
    byId('reset').disabled = false;
    syncControls();
    await refresh();
}

main().catch(error => {
    analysis.setAttribute('aria-busy', 'false');
    showStatus('Não foi possível carregar os dados. Confira se o CSV está disponível e recarregue a página.', true);
    console.error('Erro ao iniciar o painel:', error);
});

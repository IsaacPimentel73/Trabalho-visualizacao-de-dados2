
import { CO2 } from './co2.js';
import { loadChart } from './line.js';
import { loadBarChart } from './bar.js';
import { loadScatterChart } from './scatter.js';

async function main() {
    const co2 = new CO2();

    await co2.init();
    await co2.loadData();
    await co2.prepareData();

    // Gráfico de linhas
    const countries = ['Brazil', 'China', 'United States'];
    const startYear = 2000;
    const endYear = 2020;
    const indicator = 'co2_per_capita';

    const data = await co2.getLineData(
        countries,
        startYear,
        endYear,
        indicator
    );

    loadChart(data, indicator);

    // Gráfico de barras
    const barYear = 2020;
    const barIndicator = 'co2';

    const barData = await co2.getBarData(
        barYear,
        barIndicator,
        10
    );

    loadBarChart(barData, barIndicator, barYear);

    // Gráfico de dispersão
    const scatterYear = 2020;

    const scatterData = await co2.getScatterData(
        scatterYear,
        'gdp',
        'co2'
    );

    loadScatterChart(
        scatterData,
        'gdp',
        'co2',
        scatterYear
    );
}

window.onload = async () => {
    try {
        await main();
    } catch (error) {
        console.error('Erro ao carregar o painel:', error);
    }
};

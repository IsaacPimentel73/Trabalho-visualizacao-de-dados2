import { CO2 } from './co2.js';
import { loadChart } from './line.js';

async function main() {
    const co2 = new CO2();
    await co2.init();
    await co2.loadData();
    await co2.prepareData();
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
}
window.onload = async () => {
    await main();
};
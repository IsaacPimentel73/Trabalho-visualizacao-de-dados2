import { loadDb } from './config.js';

export class CO2 {

    async init() {
        this.db = await loadDb();
        this.conn = await this.db.connect();
        this.table = 'emissoes';
    }

    // Carrega o CSV de emissões de CO2 e cria a tabela utilizada nas consultas.
    async loadData() {
        const response = await fetch('./emissoes_co2.csv');

        if (!response.ok) {
            throw new Error('Erro ao carregar o CSV.');
        }

        const buffer = new Uint8Array(await response.arrayBuffer());

        await this.db.registerFileBuffer('co2.csv', buffer);

        await this.conn.query(`
            CREATE OR REPLACE TABLE ${this.table} AS
            SELECT *
            FROM read_csv_auto('co2.csv');
        `);
    }

    // Padroniza os atributos numéricos e seleciona os países pelo código ISO.
    async prepareData() {
        await this.conn.query(`
            CREATE OR REPLACE VIEW emissoes_tratadas AS
            SELECT
                country,
                iso_code,
                CAST(year AS INTEGER) AS year,
                CAST(co2 AS DOUBLE) AS co2,
                CAST(co2_per_capita AS DOUBLE) AS co2_per_capita,
                CAST(population AS DOUBLE) AS population,
                CAST(gdp AS DOUBLE) AS gdp,
                CAST(coal_co2 AS DOUBLE) AS coal_co2,
                CAST(oil_co2 AS DOUBLE) AS oil_co2,
                CAST(gas_co2 AS DOUBLE) AS gas_co2
            FROM ${this.table}
            WHERE LENGTH(iso_code) = 3;
        `);
    }

    // Converte os resultados das consultas em objetos JavaScript para os gráficos do D3.
    async query(sql) {
        const result = await this.conn.query(sql);

        return result.toArray().map(row => row.toJSON());
    }

    // Lista os países com dados de emissões para os filtros da interface.
    async getCountries() {
        return await this.query(`
            SELECT DISTINCT country, iso_code
            FROM emissoes_tratadas
            WHERE co2 IS NOT NULL
            ORDER BY country;
        `);
    }

    // Identifica o período coberto pelos dados de emissões.
    async getYears() {
        return await this.query(`
            SELECT
                MIN(year) AS min_year,
                MAX(year) AS max_year
            FROM emissoes_tratadas
            WHERE co2 IS NOT NULL;
        `);
    }

    // Seleciona as emissões dos países e do período escolhido para o gráfico de linhas.
    async getLineData(countries, startYear, endYear,
                      indicator = 'co2') {

        if (!['co2', 'co2_per_capita'].includes(indicator)) {
            throw new Error('Indicador inválido.');
        }

        if (countries.length === 0) {
            return [];
        }

        const selected = countries.map(
            country => `'${country.replace(/'/g, "''")}'`
        ).join(', ');

        return await this.query(`
            SELECT
                country,
                iso_code,
                year,
                ${indicator} AS value
            FROM emissoes_tratadas
            WHERE country IN (${selected})
                AND year BETWEEN ${Number(startYear)}
                             AND ${Number(endYear)}
            ORDER BY country, year;
        `);
    }

    // Ordena os países pelas emissões do ano selecionado para o gráfico de barras.
    async getBarData(year, indicator = 'co2', limit = 10) {

        if (!['co2', 'co2_per_capita'].includes(indicator)) {
            throw new Error('Indicador inválido.');
        }

        return await this.query(`
            SELECT
                country,
                iso_code,
                ${indicator} AS value
            FROM emissoes_tratadas
            WHERE year = ${Number(year)}
                AND ${indicator} IS NOT NULL
            ORDER BY value DESC
            LIMIT ${Number(limit)};
        `);
    }

    // Seleciona as emissões de carvão, petróleo e gás para comparar suas contribuições.
    async getEmissionSources(year) {
        return await this.query(`
            SELECT
                country,
                iso_code,
                coal_co2,
                oil_co2,
                gas_co2
            FROM emissoes_tratadas
            WHERE year = ${Number(year)}
                AND (
                    coal_co2 IS NOT NULL
                    OR oil_co2 IS NOT NULL
                    OR gas_co2 IS NOT NULL
                )
            ORDER BY country;
        `);
    }

    // Relaciona as emissões com o PIB ou a população para o gráfico de dispersão.
    async getScatterData(year, attribute = 'gdp',
                         indicator = 'co2') {

        if (!['gdp', 'population'].includes(attribute)) {
            throw new Error('Atributo inválido.');
        }

        if (!['co2', 'co2_per_capita'].includes(indicator)) {
            throw new Error('Indicador inválido.');
        }

        return await this.query(`
            SELECT
                country,
                iso_code,
                ${attribute} AS x,
                ${indicator} AS y
            FROM emissoes_tratadas
            WHERE year = ${Number(year)}
                AND ${attribute} IS NOT NULL
                AND ${indicator} IS NOT NULL
            ORDER BY country;
        `);
    }

    // Verifica o tratamento dos dados utilizando as emissões brasileiras a partir de 2000.
    async test() {
        return await this.query(`
            SELECT *
            FROM emissoes_tratadas
            WHERE country = 'Brazil'
                AND year >= 2000
                AND co2 IS NOT NULL
            ORDER BY year
            LIMIT 10;
        `);
    }
}
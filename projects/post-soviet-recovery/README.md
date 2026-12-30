# How long did post-Soviet economies take to recover?

A dbt project on PostgreSQL covering GDP per capita in 15 post-Soviet countries from 1990 to 2022, with Germany as the benchmark.

## Findings

- Georgia fell furthest, to 29% of its 1990 level in 1994, and regained that level in 2012, after 22 years.
- Recovery took between 11 years (Estonia) and 31 years (Tajikistan). Moldova and Kyrgyzstan had not recovered by 2022. Ukraine recovered in 2007 but was below its 1990 level again in 2022.
- Five of the 15 were closer to Germany's income level in 2022 than in 1990.
- There is no clear sign of convergence within the group. The slope of 1995 to 2022 growth on log initial income is -0.24 with a standard error of 0.66.

| Start year | Slope | Standard error | R² |
|---|---|---|---|
| 1995 | -0.24 | 0.66 | 0.01 |
| 2000 | -0.42 | 0.59 | 0.04 |
| 2005 | -0.60 | 0.59 | 0.07 |

## Models

| Model | Grain | Purpose |
|---|---|---|
| `stg_gdp_per_capita` | country, year | GDP divided by population |
| `fct_country_year` | country, year | Index (1990 = 100) and share of Germany's level |
| `fct_recovery` | country | Trough, recovery year and position in 2022 |
| `fct_convergence` | one row | Growth regression with standard error |

## Run it

You need Python and a PostgreSQL database. Set `PGHOST`, `PGPORT`, `PGUSER`, `PGPASSWORD` and `PGDATABASE`, then run these from this folder:

```bash
pip install -r requirements.txt
dbt build --profiles-dir profiles
```

To test another start year for the regression:

```bash
dbt run -s fct_convergence --profiles-dir profiles --vars '{convergence_start: 2000}'
```

`scripts/extract.py` rebuilds the seed from the source. `scripts/export_site_data.py` updates the data behind the site's charts.

## Data and limits

GDP is from the Maddison Project Database 2023 (Bolt and van Zanden), in international dollars at 2011 prices. Population is from Our World in Data. Both were taken from the [OWID CO2 dataset](https://github.com/owid/co2-data), published under CC BY 4.0.

Estimates for 1990 are uncertain because Soviet output was measured under planned prices. GDP per capita is not household income. The regression has 15 observations and is descriptive, not causal.

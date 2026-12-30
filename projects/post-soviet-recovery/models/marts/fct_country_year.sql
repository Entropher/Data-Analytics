-- One row per country and year: level, index against 1990, and level
-- relative to the benchmark country in the same year.
with base as (

    select country, gdp_per_capita as base_gdp_per_capita
    from {{ ref('stg_gdp_per_capita') }}
    where year = {{ var('base_year') }}

),

benchmark as (

    select year, gdp_per_capita as benchmark_gdp_per_capita
    from {{ ref('stg_gdp_per_capita') }}
    where is_benchmark

)

select
    g.country,
    g.year,
    g.is_benchmark,
    g.gdp_per_capita,
    100 * g.gdp_per_capita / b.base_gdp_per_capita       as index_base_100,
    100 * g.gdp_per_capita / k.benchmark_gdp_per_capita  as pct_of_benchmark
from {{ ref('stg_gdp_per_capita') }} as g
inner join base as b using (country)
inner join benchmark as k using (year)

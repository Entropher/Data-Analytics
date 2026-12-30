select
    country,
    year,
    gdp,
    population,
    gdp / population                            as gdp_per_capita,
    country = '{{ var("benchmark_country") }}'  as is_benchmark
from {{ ref('maddison_gdp') }}

-- Unconditional beta convergence across the 15 countries.
-- Annualised log growth is regressed on log initial income. A negative slope
-- means poorer countries grew faster.
with bounds as (

    select
        {{ var('convergence_start') }}::int as start_year,
        max(year)                           as end_year
    from {{ ref('fct_country_year') }}

),

growth as (

    select
        s.country,
        ln(s.gdp_per_capita)::float8 as log_initial_income,
        (100 * (ln(e.gdp_per_capita) - ln(s.gdp_per_capita))
            / (b.end_year - b.start_year))::float8 as annual_growth_pct
    from bounds as b
    inner join {{ ref('fct_country_year') }} as s on s.year = b.start_year
    inner join {{ ref('fct_country_year') }} as e
        on e.year = b.end_year and e.country = s.country
    where not s.is_benchmark

),

fit as (

    select
        count(*)                                           as n_countries,
        regr_slope(annual_growth_pct, log_initial_income)  as beta,
        regr_r2(annual_growth_pct, log_initial_income)     as r_squared,
        regr_sxx(annual_growth_pct, log_initial_income)    as sxx,
        regr_syy(annual_growth_pct, log_initial_income)    as syy
    from growth

)

select
    n_countries,
    beta,
    sqrt((1 - r_squared) * syy / (n_countries - 2) / sxx)         as standard_error,
    beta / sqrt((1 - r_squared) * syy / (n_countries - 2) / sxx)  as t_statistic,
    r_squared
from fit

-- One row per post-Soviet country: how deep the fall was, when it bottomed
-- out, and when income per person first got back to its 1990 level.
with ranked as (

    select
        *,
        row_number() over (partition by country order by index_base_100, year) as depth_rank,
        max(year) over ()                                                      as last_year
    from {{ ref('fct_country_year') }}
    where not is_benchmark

),

trough as (

    select country, year as trough_year, index_base_100 as trough_index
    from ranked
    where depth_rank = 1

),

recovered as (

    -- Count from the trough, so a brief gain before the fall is not a recovery.
    select r.country, min(r.year) as recovery_year
    from ranked as r
    inner join trough as t using (country)
    where r.year > t.trough_year
      and r.index_base_100 >= 100
    group by r.country

),

latest as (

    select
        country,
        gdp_per_capita   as latest_gdp_per_capita,
        index_base_100   as latest_index,
        pct_of_benchmark as latest_pct_of_benchmark
    from ranked
    where year = last_year

),

base as (

    select country, pct_of_benchmark as base_pct_of_benchmark
    from ranked
    where year = {{ var('base_year') }}

)

select
    t.country,
    t.trough_year,
    t.trough_index,
    r.recovery_year,
    r.recovery_year - {{ var('base_year') }}  as years_to_recover,
    l.latest_gdp_per_capita,
    l.latest_index,
    l.latest_index >= 100                     as above_base_in_latest_year,
    b.base_pct_of_benchmark,
    l.latest_pct_of_benchmark
from trough as t
inner join latest as l using (country)
inner join base as b using (country)
left join recovered as r using (country)

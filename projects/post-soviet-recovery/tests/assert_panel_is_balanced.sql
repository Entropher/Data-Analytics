-- Every country needs all 33 years, or trough and recovery dates are unreliable.
select country, count(*) as years
from {{ ref('fct_country_year') }}
group by country
having count(*) <> 33

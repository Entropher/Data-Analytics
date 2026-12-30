select country, year
from {{ ref('fct_country_year') }}
group by country, year
having count(*) > 1

select *
from {{ ref('fct_recovery') }}
where recovery_year <= trough_year
   or trough_index > 100

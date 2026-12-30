# Simulated shop. Every number here is an assumption, not company data.
params <- list(
  current_threshold = 40,    # minimum basket for the free daily item
  lower_threshold   = 30,    # what Marketing would like to try
  basket_median     = 34,    # basket a visitor has in mind, log-normal
  basket_sdlog      = 0.55,
  base_conversion   = 0.05,  # purchase rate without a free item
  gift_uplift       = 0.20,  # relative rise in purchase rate when it applies
  topup_reach       = 10,    # baskets this far below the threshold may top up
  topup_max         = 0.35,  # share topping up when just below the threshold
  gross_margin      = 0.32,
  fulfilment_cost   = 3.0,   # per order
  gift_cost         = 3.0    # per free item
)

# One row per visitor, with the outcomes a real test would log.
simulate_visitors <- function(n, threshold, p = params) {
  basket <- rlnorm(n, log(p$basket_median), p$basket_sdlog)
  gap    <- threshold - basket

  tops_up <- gap > 0 & gap <= p$topup_reach &
    runif(n) < p$topup_max * (1 - gap / p$topup_reach)
  value <- ifelse(tops_up, threshold + rexp(n, 1 / 2), basket)
  gift  <- value >= threshold

  ordered <- runif(n) < p$base_conversion * (1 + p$gift_uplift * gift)

  data.frame(
    ordered      = as.integer(ordered),
    order_value  = ordered * value,
    gift         = as.integer(ordered & gift),
    gross_profit = ordered * (p$gross_margin * value - p$fulfilment_cost - p$gift_cost * gift)
  )
}

simulate_test <- function(n_per_arm, p = params) {
  rbind(
    cbind(arm = "current", simulate_visitors(n_per_arm, p$current_threshold, p)),
    cbind(arm = "lower",   simulate_visitors(n_per_arm, p$lower_threshold, p))
  )
}

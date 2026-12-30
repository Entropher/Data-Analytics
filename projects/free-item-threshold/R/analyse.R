# Every metric is a ratio of two per-visitor means, because visitors are what
# the test randomises. For per-visitor metrics the denominator is 1.
metrics <- list(
  orders_per_visitor = list(label = "Orders per visitor",       num = "ordered",      den = NULL),
  order_value        = list(label = "Average order value",      num = "order_value",  den = "ordered"),
  profit_per_order   = list(label = "Gross profit per order",   num = "gross_profit", den = "ordered"),
  profit_per_visitor = list(label = "Gross profit per visitor", num = "gross_profit", den = NULL)
)

# Ratio of means and its delta-method standard error.
ratio_estimate <- function(num, den = rep(1, length(num))) {
  ratio <- mean(num) / mean(den)
  list(value = ratio, se = sd(num - ratio * den) / (mean(den) * sqrt(length(num))))
}

# Relative change of `treated` against `control`, with a confidence interval
# built on the log scale.
relative_lift <- function(control, treated, metric, level = 0.95) {
  est <- lapply(list(control, treated), function(d) {
    den <- if (is.null(metric$den)) rep(1, nrow(d)) else d[[metric$den]]
    ratio_estimate(d[[metric$num]], den)
  })
  log_lift <- log(est[[2]]$value / est[[1]]$value)
  se <- sqrt((est[[1]]$se / est[[1]]$value)^2 + (est[[2]]$se / est[[2]]$value)^2)
  z  <- qnorm(1 - (1 - level) / 2)

  data.frame(
    metric  = metric$label,
    current = est[[1]]$value,
    lower   = est[[2]]$value,
    lift    = exp(log_lift) - 1,
    ci_low  = exp(log_lift - z * se) - 1,
    ci_high = exp(log_lift + z * se) - 1
  )
}

analyse_test <- function(data) {
  arms <- split(data, data$arm)
  do.call(rbind, lapply(metrics, function(m) relative_lift(arms$current, arms$lower, m)))
}

# Visitors per arm to detect a relative change `mde` in a per-visitor metric.
visitors_needed <- function(x, mde, power = 0.8, alpha = 0.05) {
  cv <- sd(x) / mean(x)
  ceiling(2 * ((qnorm(1 - alpha / 2) + qnorm(power)) * cv / mde)^2)
}

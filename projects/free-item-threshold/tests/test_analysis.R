library(testthat)
root <- if (dir.exists("R")) "." else ".."
source(file.path(root, "R/simulate.R"))
source(file.path(root, "R/analyse.R"))
set.seed(1)

test_that("free items only go to orders at or above the threshold", {
  d <- simulate_visitors(50000, 40)
  expect_true(all(d$order_value[d$gift == 1] >= 40))
  expect_true(all(d$order_value[d$gift == 0] < 40))
  expect_true(all(d$gross_profit[d$ordered == 0] == 0))
})

test_that("gross profit follows the cost assumptions", {
  d <- subset(simulate_visitors(50000, 40), ordered == 1)
  expected <- with(params, gross_margin * d$order_value - fulfilment_cost - gift_cost * d$gift)
  expect_equal(d$gross_profit, expected)
})

test_that("standard error matches the textbook formula for a plain mean", {
  x <- rnorm(1000, 10)
  expect_equal(ratio_estimate(x)$se, sd(x) / sqrt(1000))
})

test_that("delta-method standard error matches a bootstrap", {
  d <- simulate_visitors(20000, 40)
  boot <- replicate(400, {
    s <- d[sample(nrow(d), replace = TRUE), ]
    mean(s$gross_profit) / mean(s$ordered)
  })
  expect_equal(ratio_estimate(d$gross_profit, d$ordered)$se, sd(boot), tolerance = 0.15)
})

test_that("identical arms give no lift", {
  d <- simulate_visitors(20000, 40)
  expect_equal(relative_lift(d, d, metrics$profit_per_visitor)$lift, 0)
})

test_that("an A/A test is significant about 5% of the time", {
  hits <- replicate(600, {
    r <- relative_lift(simulate_visitors(20000, 40), simulate_visitors(20000, 40),
                       metrics$profit_per_visitor)
    r$ci_low > 0 | r$ci_high < 0
  })
  expect_gt(mean(hits), 0.02)
  expect_lt(mean(hits), 0.08)
})

test_that("sample size agrees with power.t.test", {
  x <- rnorm(1e5, 10, 5)
  reference <- power.t.test(delta = 0.05 * mean(x), sd = sd(x), power = 0.8)$n
  expect_equal(visitors_needed(x, 0.05), reference, tolerance = 0.01)
})

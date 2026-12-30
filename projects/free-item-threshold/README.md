# Should a shop lower the threshold for a free item?

An A/B test in R, from sample size to recommendation. **The shop and all of its data are simulated. No company data was used.**

## Question

A shop gives a free daily item with baskets of €40 or more. Marketing wants to try €30. The deciding metric, set before the test, is gross profit per visitor.

## Results

| Metric | €40 (current) | €30 | Change | 95% interval |
|---|---|---|---|---|
| Orders per visitor | 5.40% | 5.57% | +3.2% | +0.9% to +5.4% |
| Average order value | €41.49 | €41.05 | -1.1% | -2.4% to +0.2% |
| Gross profit per order | €8.89 | €8.12 | -8.7% | -10.3% to -7.0% |
| Gross profit per visitor | €0.480 | €0.452 | -5.8% | -8.4% to -3.1% |

**Recommendation:** keep €40. The lower threshold would break even if the free item cost about €1.40 instead of €3.00.

Across 500 repeats of the same test, judging on orders picks the losing option 95% of the time. Judging on gross profit per visitor never does, and it detects the loss in 91% of tests.

## Files

- `R/simulate.R`: the assumptions and the simulated visitors
- `R/analyse.R`: metrics, delta-method intervals and sample size
- `run.R`: plans the test, runs it, repeats it and writes `output/`
- `tests/`: checks against known formulas, a bootstrap and an A/A test

## Run it

You need R 4.1 or later. Run these from this folder:

```bash
Rscript -e 'install.packages(c("dplyr", "jsonlite", "testthat"))'
```

```bash
Rscript run.R
```

```bash
Rscript -e 'testthat::test_dir("tests")'
```

`run.R` takes about a minute on four cores and also updates the data behind the site's charts.

## Limits

The effects follow from the assumptions in `R/simulate.R`, so the numbers do not transfer to a real shop. Visitors are independent and appear once. The test does not measure repeat purchases.

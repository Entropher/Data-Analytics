"""Download the OWID CO2 file and keep the GDP and population rows we need.

Writes seeds/maddison_gdp.csv. Standard library only.
"""
import csv
import io
import urllib.request
from pathlib import Path

URL = "https://raw.githubusercontent.com/owid/co2-data/master/owid-co2-data.csv"
OUT = Path(__file__).resolve().parents[1] / "seeds" / "maddison_gdp.csv"
FIRST_YEAR, LAST_YEAR = 1990, 2022
COUNTRIES = {
    "Armenia", "Azerbaijan", "Belarus", "Estonia", "Georgia", "Kazakhstan",
    "Kyrgyzstan", "Latvia", "Lithuania", "Moldova", "Russia", "Tajikistan",
    "Turkmenistan", "Ukraine", "Uzbekistan",
    "Germany",  # benchmark
}


def main() -> None:
    with urllib.request.urlopen(URL) as response:
        text = response.read().decode("utf-8")

    rows = [
        (r["country"], int(r["year"]), int(float(r["gdp"])), int(float(r["population"])))
        for r in csv.DictReader(io.StringIO(text))
        if r["country"] in COUNTRIES
        and FIRST_YEAR <= int(r["year"]) <= LAST_YEAR
        and r["gdp"]
        and r["population"]
    ]
    rows.sort()

    with OUT.open("w", newline="", encoding="utf-8") as f:
        writer = csv.writer(f, lineterminator="\n")
        writer.writerow(["country", "year", "gdp", "population"])
        writer.writerows(rows)
    print(f"{len(rows)} rows written to {OUT}")


if __name__ == "__main__":
    main()

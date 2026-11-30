# Data files

- `startups_2026-10.csv`, `startups_2026-11.csv`: researched startups for `make load-startups` (the Nov file has its own columns; the loader reads both). Rows with no website are not loaded.
- `geocode_cache.json`: cached OpenStreetMap Nominatim answers for the loader.
- `neighbourhoods.csv` (city,name,lat,lng): neighbourhood centres for `make assign-neighbourhoods`. **Approximate, entered by hand** (about 1 km accuracy, enough for a coarse pin; not an OpenStreetMap export). Chennai, Hyderabad and Bengaluru, the areas named in the research file plus the main ones of each city. To replace it with an OpenStreetMap export (ODbL, `place=suburb|neighbourhood|quarter`), keep the same columns.
- Rows in `startups_2026-11.csv` with no address and no neighbourhood take the area of the incubator campus that lists them (`CAMPUS_AREA` in `apps/startups/load.py`; `details.area_basis` = "incubator listing"). Y Combinator rows have no campus and get no pin.

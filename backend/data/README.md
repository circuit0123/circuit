# Data files

- `startups_2026-10.csv`, `startups_2026-11.csv`: researched startups for `make load-startups` (the Nov file has its own columns; the loader reads both). Rows with no website are not loaded.
- `geocode_cache.json`: cached OpenStreetMap Nominatim answers for the loader.
- `neighbourhoods.csv` (city,name,lat,lng): neighbourhood centres for `make assign-neighbourhoods`. Source: OpenStreetMap contributors, ODbL (https://www.openstreetmap.org/copyright), `place=suburb|neighbourhood|quarter` nodes inside Chennai, Bengaluru and Hyderabad. Not committed until reviewed.

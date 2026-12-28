# Planet X Observatory · 192-object preview

Run `npm install`, `node test.cjs` and `npm run build`. Serve the generated public directory for local visual checks. Vercel also deploys the functions in api. The preview uses the original eight source fragments unmodified. The build stops on a missing integration point. Use the preview URL for guest requests.

## Reference data

- The states directory contains geometric Sun-centred planet and parent-centred satellite vectors from [JPL Horizons](https://ssd.jpl.nasa.gov/horizons/). The file name is the target ID. Positions and velocities are AU and AU/day in J2000 ecliptic axes. Sample zero is 2461375.5 JD TDB. Steps are days. Cubic Hermite interpolation ends at 2461496.5 JD. Do not extrapolate. The API uses the same axes and requests geometric vectors for one date. For UTC dates earlier than 2017 or after 2027 its TT conversion is approximate.
- Catalogue reference vectors were obtained independently at 2461401.5 TDB. Moon states in the snapshot are the difference between the two heliocentric states. The renderer maps X,Y,Z to X,Z,-Y. The projected compressed radius is never used for measurements.
- [Astronomy Engine](https://github.com/cosinekitty/astronomy) supplies continuous planet and selected moon positions outside the sampled interval and pole models. [Satellite elements](https://ssd.jpl.nasa.gov/sats/elem/) are mean elements. Satellite phases can drift substantially. [Small-body elements](https://ssd-api.jpl.nasa.gov/doc/sbdb.html) use a two-body model with their individual epochs. Use the JPL check for a selected state. A frozen target may use a modeled parent. The displayed orbit guides are illustrative. Surface features are procedural and do not encode measured longitudes.
- [NASA Exoplanet Archive](https://exoplanetarchive.ipac.caltech.edu/) composite parameters supply host distances and orbital properties. [HYG v4.1](https://github.com/astronexus/HYG-Database) by David Nash supplies J2000 sky records. The adapted HYG records in catalog.json are provided under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Changes include row and column selection, renamed identifiers and coordinate conversion. Sky illustrations use a fixed display shell. These are not simultaneous measured 3D positions.

## Preview boundaries

SpaceMind uses guest authentication. The relay checks matching origins on the deployment, preview branch and designated release hostname. Testing the release hostname in `node sm-test.cjs` uses a simulated request and mocked network. Run this alongside `node test.cjs`. No production update is required.

Ask uses the research service. Evidence and gap cards use catalogue data, suggested questions and filtered literature searches. They do not establish research novelty. Solar activity and MAST have read-only fallback requests when the upstream aggregator fails.

## Mission trajectories

Run `node mission-test.cjs` as well as `node test.cjs`. The mission tables use JPL Horizons geometric vectors in ecliptic J2000, AU and AU/day. Each table includes its own start JD TDB and step in days. The independent check rows use three additional epochs starting at 2026-12-27 11:01:30 TDB, spaced 30 minutes apart. The checks measure interpolation error relative to Horizons, not prediction accuracy.

- SPHEREx (-163182), Hubble (-48) and ISS (-125544) use Earth-centred samples every three minutes from December 27 to December 30, 2026.
- Webb (-170) uses Earth-relative offsets, with a path drawn in a rotating Sun–Earth frame. Voyager 1 (-31) uses an open Sun-centred trajectory. Both tables cover December 1, 2026 to June 1, 2027 with daily samples.
- Outside the bundled interval, the mission endpoint requests one TDB day from Horizons. Missing states hide the model. A single position request or the snapshot can also pin a position. The display exaggerates near-Earth distances, object sizes and attitudes. Mission coordinates, speeds and comparisons use physical units. JPL predictions can change after manoeuvres.

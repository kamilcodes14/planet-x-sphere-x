# Planet X Observatory · 192-object preview

Run `npm install`, `node test.cjs` and `npm run build`. Serve the generated public directory for local visual checks. Vercel also deploys the two functions in api. The preview uses the original eight source fragments unmodified. The build stops on a missing integration point. Use the preview URL for guest requests.

## Reference data

- The states directory contains geometric Sun-centred planet and parent-centred satellite vectors from [JPL Horizons](https://ssd.jpl.nasa.gov/horizons/). The file name is the target ID. Positions and velocities are AU and AU/day in J2000 ecliptic axes. Sample zero is 2461375.5 JD TDB. Steps are days. Cubic Hermite interpolation ends at 2461496.5 JD. Do not extrapolate. The API uses the same axes and requests geometric vectors for one date. For UTC dates earlier than 2017 or after 2027 its TT conversion is approximate.
- Catalogue reference vectors were obtained independently at 2461401.5 TDB. Moon states in the snapshot are the difference between the two heliocentric states. The renderer maps X,Y,Z to X,Z,-Y. The projected compressed radius is never used for measurements.
- [Astronomy Engine](https://github.com/cosinekitty/astronomy) supplies continuous planet and selected moon positions outside the sampled interval and pole models. [Satellite elements](https://ssd.jpl.nasa.gov/sats/elem/) are mean elements. Satellite phases can drift substantially. [Small-body elements](https://ssd-api.jpl.nasa.gov/doc/sbdb.html) use a two-body model with their individual epochs. Use the JPL check for a selected state. A frozen target may use a modeled parent. The displayed orbit guides are illustrative. Surface features are procedural and do not encode measured longitudes.
- [NASA Exoplanet Archive](https://exoplanetarchive.ipac.caltech.edu/) composite parameters supply host distances and orbital properties. [HYG v4.1](https://github.com/astronexus/HYG-Database) by David Nash supplies J2000 sky records. The adapted HYG records in catalog.json are provided under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Changes include row and column selection, renamed identifiers and coordinate conversion. Sky illustrations use a fixed display shell. These are not simultaneous measured 3D positions.

## Preview boundaries

SpaceMind uses guest authentication. The relay checks matching origins on the deployment, preview branch and designated release hostname. Testing the release hostname in `node sm-test.cjs` uses a simulated request and mocked network. Run this alongside `node test.cjs`. No production update is required.

Ask uses the research service. Evidence and gap cards use catalogue data, suggested questions and filtered literature searches. They do not establish research novelty. Solar activity and MAST have read-only fallback requests when the upstream aggregator fails.

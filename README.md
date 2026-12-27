# Planet X Observatory preview

Run `npm install`, `node test.cjs` and `npm run build`. Serve the generated public directory for local visual checks. Vercel also deploys the two functions in api. The preview uses the original eight source fragments unmodified. The build stops on a missing integration point. Use the preview URL for guest requests.

## Reference data

- The states directory contains geometric Sun-centred planet and parent-centred satellite vectors from [JPL Horizons](https://ssd.jpl.nasa.gov/horizons/). The file name is the target ID. Positions and velocities are AU and AU/day in J2000 ecliptic axes. Sample zero is 2461375.5 JD TDB. Steps are days. Cubic Hermite interpolation ends at 2461496.5 JD. Do not extrapolate. The API uses the same axes and requests geometric vectors for one date. For UTC dates earlier than 2017 or after 2027 its TT conversion is approximate.
- Catalogue reference vectors were obtained independently at 2461401.5 TDB. Moon states in the snapshot are the difference between the two heliocentric states. The renderer maps X,Y,Z to X,Z,-Y. The projected compressed radius is never used for measurements.
- [Astronomy Engine](https://github.com/cosinekitty/astronomy) supplies continuous planet and selected moon positions outside the sampled interval and pole models. [Satellite elements](https://ssd.jpl.nasa.gov/sats/elem/) are mean elements. Satellite phases can drift substantially. [Small-body elements](https://ssd-api.jpl.nasa.gov/doc/sbdb.html) use a two-body model with their individual epochs. Use the JPL check for a selected state. A frozen target may use a modeled parent. The displayed orbit guides are illustrative. Surface features are procedural and do not encode measured longitudes.
- [NASA Exoplanet Archive](https://exoplanetarchive.ipac.caltech.edu/) composite parameters supply host distances and orbital properties. [HYG v4.1](https://github.com/astronexus/HYG-Database) by David Nash and [OpenNGC](https://github.com/mattiaverga/OpenNGC) by Mattia Verga supply J2000 sky records. Their adapted subsets in catalog.json are provided under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Changes include row and column selection, renamed identifiers and coordinate conversion. Sky illustrations use a fixed display shell. These are not simultaneous measured 3D positions.
- The lab is an isolated ellipse with a separate weak-field precession estimate. It does not integrate perturbations or predict the existence of a planet.

## Preview boundaries

Guest auth and research use the existing SpaceMind backend. Only guest-authenticated calls to the three named functions are accepted from the deployment and branch origins. No service-role credentials are needed. The workspace opens independently. Evidence and gap actions send contextual research prompts. Upstream timeouts and unavailable dates are reported. No main branch merge or production deployment is required.

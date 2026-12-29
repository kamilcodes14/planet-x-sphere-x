# Planet X Observatory · 192-object preview

Run `npm install`, `node test.cjs` and `npm run build`. Serve the generated public directory for local visual checks. Vercel also deploys the functions in api. The preview uses the original eight source fragments unmodified. The build stops on a missing integration point. Use the preview URL for guest requests.

## Reference data

- The states directory contains geometric Sun-centred planet and parent-centred satellite vectors from [JPL Horizons](https://ssd.jpl.nasa.gov/horizons/). The file name is the target ID. Positions and velocities are AU and AU/day in J2000 ecliptic axes. Sample zero is 2461375.5 JD TDB. Steps are days. Cubic Hermite interpolation ends at 2461496.5 JD. Do not extrapolate. The API uses the same axes and requests geometric vectors for one date. For UTC dates earlier than 2017 or after 2027 its TT conversion is approximate.
- Run `node science-test.cjs`, `node mission-test.cjs` and `node sm-test.cjs` as well. The snapshot represents 2461401.5 JD TDB. Matching a stored epoch checks consistency, not prediction accuracy.
- The horizons directory contains gzip-compressed JSON encoded as base64. Tables use JPL geometric vectors, J2000 ecliptic axes, AU and AU/day. They include the first JD and step in days. Parent-relative data for 31 moons span 20 Dec 2026 through 21 Jan 2027. Heliocentric daily samples for 56 small bodies span 1 Dec 2026 through 1 Apr 2027. Asteroids use numbered designations with semicolons. Comets use DES with CAP and NOFRAG. The selected target can request a fresh window from api/vector.js. Objects without coverage are hidden unless Astronomy Engine provides a fallback.
- The [NASA Exoplanet Archive](https://exoplanetarchive.ipac.caltech.edu/) composite table supplies periods, semi-major axes and optional eccentricities, inclinations, arguments and epochs. The model approximates conjunction for missing periastron dates. Unknown inclinations use 90°, missing eccentricities use zero and missing epochs use an illustrative phase. Nodes, system orientations and visual scales are illustrative. The Kepler-16 marker is the binary barycentre.
- Stars use [HYG v4.1](https://github.com/astronexus/HYG-Database) by David Nash under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), with selected fields, converted coordinates and linear proper motion. Deneb and Alnitak list alternative published distances. Six extended targets use [OpenNGC](https://github.com/mattiaverga/OpenNGC) coordinates and NASA distance estimates. The generic black hole, generic pulsar and hypothetical Planet X have no assigned measured coordinates.

## Preview boundaries

SpaceMind uses guest authentication. The relay checks matching origins on the deployment, preview branch and designated release hostname. Testing the release hostname in `node sm-test.cjs` uses a simulated request and mocked network. Run this alongside `node test.cjs`. No production update is required.

Ask uses the research service. Evidence and gap cards use catalogue data, suggested questions and filtered literature searches. They do not establish research novelty. Solar activity and MAST have read-only fallback requests when the upstream aggregator fails.

## Mission trajectories

Run `node mission-test.cjs` as well as `node test.cjs`. The mission tables use JPL Horizons geometric vectors in ecliptic J2000, AU and AU/day. Each table includes its own start JD TDB and step in days. The independent check rows use three additional epochs starting at 2026-12-27 11:01:30 TDB, spaced 30 minutes apart. The checks measure interpolation error relative to Horizons, not prediction accuracy.

- SPHEREx (-163182), Hubble (-48) and ISS (-125544) use Earth-centred samples every three minutes from December 27 to December 30, 2026.
- Webb (-170) uses Earth-relative offsets, with a path drawn in a rotating Sun–Earth frame. Voyager 1 (-31) uses an open Sun-centred trajectory. Both tables cover December 1, 2026 to June 1, 2027 with daily samples.
- Outside the bundled interval, the mission endpoint requests one TDB day from Horizons. Missing states hide the model. A single position request or the snapshot can also pin a position. The display exaggerates near-Earth distances, object sizes and attitudes. Mission coordinates, speeds and comparisons use physical units. JPL predictions can change after manoeuvres.

## In-scene experiments

Open `/#gravity` or press Gravity to launch a massless probe tangentially around the rendered Earth. The trajectory uses Earth-local distances, a spherical radius of 6,371 km and a two-body velocity Verlet integrator with four-second steps. The path ends at the interpolated surface crossing or after three simulated hours. Drag, perturbations and oblateness are excluded. The blue line shows the prediction and the gold trail shows elapsed motion. A 2,000 km initial altitude separates the track from the illustrated atmosphere.

Open `/#photon` or press Photon for fixed-epoch light travel. Use the close button or Escape to return to the solar view. The lightweight /explore.html page retains the 2D versions for browsers without WebGL. Run `node explore-test.cjs` for orbital energy, impact, circular orbit and other experiment checks.

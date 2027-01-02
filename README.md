# Planet X Observatory · 196-object preview

Run `npm install`, `node test.cjs` and `npm run build`. Serve the generated public directory for local visual checks. Vercel also deploys the functions in api. The preview uses the original eight source fragments unmodified. The build stops on a missing integration point. Use the preview URL for guest requests.

## Reference data

- The states directory contains geometric Sun-centred planet and parent-centred satellite vectors from [JPL Horizons](https://ssd.jpl.nasa.gov/horizons/). The file name is the target ID. Positions and velocities are AU and AU/day in J2000 ecliptic axes. Sample zero is 2461375.5 JD TDB. Steps are days. Cubic Hermite interpolation ends at 2461496.5 JD. Do not extrapolate. The API uses the same axes and requests geometric vectors for one date. The clock uses leap seconds from 1972, assumes no new leap second through 2027 and uses a ΔT model outside that interval. TDB is approximated with TT. See [physical data and assumptions](CATALOGUE.md).
- Run `node orbits-test.cjs`, `node science-test.cjs`, `node mission-test.cjs` and `node sm-test.cjs` as well. The snapshot represents 2461401.5 JD TDB. Matching a stored epoch checks consistency, not prediction accuracy.
- The horizons directory contains gzip-compressed JSON encoded as base64. Tables use JPL geometric vectors, J2000 ecliptic axes, AU and AU/day. They include the first JD and step in days. Parent-relative data for 31 moons span 20 Dec 2026 through 21 Jan 2027. Heliocentric daily samples for 56 small bodies span 1 Dec 2026 through 1 Apr 2027. Asteroids use numbered designations with semicolons. Comets use DES with CAP and NOFRAG. The selected target can request a fresh window from api/vector.js. Objects without coverage are hidden unless Astronomy Engine provides a fallback.
- The [NASA Exoplanet Archive](https://exoplanetarchive.ipac.caltech.edu/) composite table supplies periods, semi-major axes and optional eccentricities, inclinations, arguments and epochs. The model approximates conjunction for missing periastron dates. Unknown inclinations use 90°, missing eccentricities use zero and missing epochs use an illustrative phase. Nodes, system orientations and visual scales are illustrative. The Kepler-16 marker is the binary barycentre.
- Stars use [HYG v4.1](https://github.com/astronexus/HYG-Database) by David Nash under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), with selected fields, converted coordinates and linear proper motion. Deneb and Alnitak list alternative published distances. Ten extended targets use [OpenNGC](https://github.com/mattiaverga/OpenNGC) coordinates and distance estimates described in [the sky catalogue notes](GALAXIES.md). The generic pulsar and hypothetical Planet X have no assigned measured coordinates.

## Preview boundaries

SpaceMind uses guest authentication. The relay checks matching origins on the deployment, preview branch and designated release hostname. Testing the release hostname in `node sm-test.cjs` uses a simulated request and mocked network. Run this alongside `node test.cjs`. No production update is required.

SpaceMind uses local calculations for known quantities and cites curated sources for selected topics. Open-ended questions go to the guest research service. A title match is a relevance check only. Generated answers can contain errors. Evidence and gap cards use catalogue data, suggested questions and filtered literature searches. They do not establish research novelty. Solar activity and MAST have read-only fallback requests when the upstream aggregator fails.

## Mission trajectories

Run `node mission-test.cjs` as well as `node test.cjs`. The mission tables use JPL Horizons geometric vectors in ecliptic J2000, AU and AU/day. Each table includes its own start JD TDB and step in days. The independent check rows use three additional epochs starting at 2026-12-27 11:01:30 TDB, spaced 30 minutes apart. The checks measure interpolation error relative to Horizons, not prediction accuracy.

- SPHEREx (-163182), Hubble (-48) and ISS (-125544) use Earth-centred samples every three minutes from December 27 to December 30, 2026.
- Webb (-170) uses Earth-relative offsets, with a path drawn in a rotating Sun–Earth frame. Voyager 1 (-31) uses an open Sun-centred trajectory. Both tables cover December 1, 2026 to June 1, 2027 with daily samples.
- Outside the bundled interval, the mission endpoint requests one TDB day from Horizons. Missing states hide the model. A single position request or the snapshot can also pin a position. The display exaggerates near-Earth distances, object sizes and attitudes. Mission coordinates, speeds and comparisons use physical units. JPL predictions can change after manoeuvres.

## In-scene experiments

Open `/#gravity` or press Gravity to launch a massless probe tangentially around the rendered Earth. The trajectory uses Earth-local distances, a spherical radius of 6,371 km and a two-body velocity Verlet integrator with four-second steps. The path ends at the interpolated surface crossing or after three simulated hours. Drag, perturbations and oblateness are excluded. The blue line shows the prediction and the gold trail shows elapsed motion. A 2,000 km initial altitude separates the track from the illustrated atmosphere.

Open `/#photon` or press Photon for fixed-epoch light travel. Use the close button or Escape to return to the solar view. The lightweight /explore.html page retains the 2D versions for browsers without WebGL. Run `node explore-test.cjs` for orbital energy, impact, circular orbit and other experiment checks.

## Continuous universe preview

The home page opens the full 196-object observatory. Select **3D flight** to start from the selected destination, its parent planet when available, or the Solar System overview. **×** returns to your existing observatory session. **Telescope** returns to the selected deep-sky image. The standalone viewer also opens at `/universe.html#earth`.

The observatory and flight viewer share surface maps for the Sun, the eight planets and the Moon. In the observatory the original surfaces remain visible until the new maps load. Planet X uses the original illustrative artwork and has no measured location in the flight model.

**Start journey** takes one camera from Earth past Saturn, out through the Solar System to Sirius, Orion, the Milky Way, Andromeda and Whirlpool. Pause or resume along the way. **Destinations** opens 28 locations, including `#blackhole`. Select the name of a nebula or galaxy for front, tilt and side views. Drag to orbit and scroll or pinch to zoom. Free flight uses WASD, Q and E, or the on-screen arrows. Press R to recenter.

The viewer uses heliocentric coordinates in light-years and camera-relative rendering. Opening flight in the observatory captures its selected time, physical vectors and pole orientations. Planetary orbits are instantaneous two-body approximations. The standalone viewer uses JD 2461401.5 TDB. Stellar and deep-sky positions use the project’s catalogue. Sun placement follows the measured distance to Sagittarius A*, but the external Milky Way and the three-dimensional depths of nebulae and galaxies are reconstructions. The simulation accelerates travel, adjusts exposure, illuminates planets from the Sun and reduces detail in motion. See [sky credits](universe/SKY.md) and [planet credits](universe/PLANETS.md). Run `node universe-test.cjs` to exercise the camera and coordinate transforms. Run `node observatory-test.cjs` to check texture loading, lighting and links from the catalogue to the flight viewer.

## Deep-sky flight

The separate nine-object viewer remains available at `/flight.html#whirlpool`. Choosing **Explore 3D** in the observatory opens the continuous viewer at the selected object. In the continuous viewer, select **Destinations** to switch objects or select the current name to change the viewing angle. Drag to orbit and scroll or pinch to zoom. **Fly inside** switches to free flight. Drag to look, use WASD to move, E or Q to rise or descend, and Shift for extra speed. On a touchscreen, hold the arrow controls. Escape or **Exit flight** returns to the exterior.

Flight requires WebGL 2. A ray marcher integrates light and dust absorption through a 3D volume. The telescope images constrain colour and projected structure. The model estimates depth, with a warped disc and companion for M51, an inclined dust ring for M104, a shell for the Crab and bipolar lobes for the Red Spider. Stellar positions inside each object and the scale of the flight are illustrative. **Telescope** returns to the higher-resolution image.

The new galaxies are [Pinwheel, Triangulum, NGC 1300 and Sombrero](GALAXIES.md). Their telescope views are at `/#pinwheel`, `/#triangulum`, `/#ngc1300` and `/#sombrero`. Andromeda keeps its existing model. Run `node flight-test.cjs` to check the nine destinations, volume bounds and camera poses.

## Galactic Centre

Open `/#blackhole` to orbit Sagittarius A*. **Data** shows the [J2000 coordinates](https://doi.org/10.1086/424960), [distance of 8,277 pc and mass of 4.297 million Suns](https://doi.org/10.1051/0004-6361/202142465). The overview uses the same logarithmic distance scale as the other catalogue objects. The close view traces light paths around a non-rotating black hole. Its bright accretion disc, background stars, visual size and animation speed are illustrative. Run `node black-hole-test.cjs` to check the coordinates, mass and camera framing.

## Deep-sky images

Open `/#whirlpool`, `/#orion`, `/#crab`, `/#redspider` or `/#trifid` in the observatory. Use the arrows to switch objects, + or pinch to zoom, and drag to pan. Select the zoom value to fit the object again. The Data button opens the coordinates and image credit. Andromeda retains its interactive star model.

These are 2D telescope composites projected at the catalogue directions. Colours reflect the processing and filters of the published images. Apparent sizes, camera angles, background stars and depth are illustrative. The renderer softens the image edges and limits bloom. The small images in `deep-sky/preview` load first. Focusing a target requests its detailed JPEG locally. The original procedural models remain available if the files cannot load.

| Target | Telescope image and credit |
| --- | --- |
| [Whirlpool and NGC 5195](https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-51/) | Hubble · NASA, ESA, S. Beckwith (STScI) and the Hubble Heritage Team (STScI/AURA) |
| [Crab](https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-1/) | Hubble · NASA, ESA, J. Hester and A. Loll (Arizona State University) |
| [Orion](https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-42/) | Hubble · NASA, ESA, M. Robberto (Space Telescope Science Institute/ESA) and the Hubble Space Telescope Orion Treasury Project Team. [Detailed mosaic via Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Orion_Nebula_-_Hubble_2006_mosaic_18000.jpg) |
| [Red Spider](https://science.nasa.gov/missions/hubble/hubble-spins-a-web-into-a-giant-red-spider-nebula/) | Hubble · ESA/Garrelt Mellema (Leiden University, the Netherlands) |
| [Trifid](https://www.eso.org/public/images/eso0930a/) | MPG/ESO 2.2-metre telescope · ESO under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |

See [NASA media guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media/), [ESA/Hubble image use](https://esahubble.org/copyright/) and [ESO image use](https://www.eso.org/public/outreach/copyright/).

### Close views

The 2K map stays in place while visible tiles load at higher magnification. Tiles are JPEG encodings of the same registered observation at up to 8,192 pixels across. They are released when they move out of view. The detailed source files are [Whirlpool](https://commons.wikimedia.org/wiki/File:Messier51_sRGB.jpg), [Orion](https://commons.wikimedia.org/wiki/File:Orion_Nebula_-_Hubble_2006_mosaic_18000.jpg), [Crab](https://commons.wikimedia.org/wiki/File:Crab_Nebula.jpg), [Red Spider](https://commons.wikimedia.org/wiki/File:NGC6537.jpg) and [Trifid](https://cdn.eso.org/images/large/eso0930a.jpg). Run `node deep-sky-test.cjs` to check the asset sets, camera framing and texture lifecycle.

## Field expeditions

Choose an object in **Bodies** to inspect it. The small data card offers an optional visit, probe, docking or flyby for supported destinations. **More data** expands the full readings. The same choice is available in 3D flight after you select a destination. A direct expedition link or a confirmed transfer starts the arrival. Direct entry points include `/#expedition-moon`, `/#expedition-mars` and `/#expedition-jupiter`. The destination menu includes 60 targets and five Mars landing sites. The 40 exoplanet views are artistic interpretations. Planet X is hypothetical. X returns to the observatory. The field guide retains access to the original landers and Jupiter escape.

Drag to look, move with WASD or the touch stick, and press E to use equipment. The map (M) supports quick travel in Explore and waypoints in Survival. The mission log (L) records progress per site in browser storage. SpaceMind offers local mission guidance and the observatory's research service. Online research requires the hosted app.

Run `npm run build` followed by `node expeditions-test.cjs` and `node sm-test.cjs`. See [terrain and mission assumptions](expeditions/TERRAIN.md) for data sources, scientific models and limits.

## SpaceMind companion

Open the blue orb in the observatory, 3D flight or an expedition. Asking about the view uses the selected catalogue object, flight target, or an identifiable crew member or landmark near the reticle. General answers about craters and storms describe the object's features. They cannot identify arbitrary pixels or provide live weather.

- **Ask** supports speech on compatible browsers, including an optional hands-free conversation. The browser may process speech online. Stop ends listening and playback. Close the panel to stop hands-free mode. The transcript of a research question goes to the same guest service as a typed question. English, Hindi and Hinglish are available for voice and selected answers. Some controls, explanations and citations remain in English.
- **Compare** plots two reference values and lets you vary height in units of each object's radius. The gravity and escape estimates use a spherical model. Use **Technical** for more detail.
- **Journal** stores favourite targets, saved replies and notes in this browser on this site. You can delete individual entries or clear notes and favourites. Kestrel survey records have their own deletion control in the mission archive. These records are separate from the standalone SpaceMind workspace.
- **Live data** keeps the original science feeds. The **Tools** menu in the observatory contains the clock, photon and gravity experiments.

## Flying Kestrel

Planetary arrivals begin with a countdown on the flight deck. Choose **Hold orbit** to explore the ship, **Begin descent** to leave immediately or **Flight plan → Manual landing** to pilot a landing yourself. Giant planets and exoplanets have orbital rendezvous instead of a surface landing. Press C or use the camera button to cycle through the cockpit, passenger and exterior views on crewed flights. Use WASD or touch steering for horizontal control and hold Space or the thrust control to brake. Keep the landing point within 1.8 m of the centre and touch down below 2.4 m/s vertically and 1.25 m/s horizontally. The flight plan also includes a controller fault drill. **Skip** takes you to the destination.

Watch the crew descend the ramp. The camera follows the last astronaut into walking mode. Choose **Join crew** to start exploring sooner. Outside a base, switch between **Helmet** and **Follow** with V. Select a crew member for a briefing. Outside a base, choose **Follow me**, **Wait here** or **Resume duties**. On returning, choose **Kestrel → Rooms → Flight deck → Lift off**. Use **Archive** to check samples and flight history. Venus is robotic. For Earth and Venus, open the flight plan to dock with the original orbital station. Select a destination at the upper left or return to 3D flight through the guide.

Choosing another planet from the destination menu launches Kestrel from the pad. The flight accelerates through space and blends into the next arrival. Destinations without a route in the 3D atlas use a direct transition. Under **Close flybys**, visit **Saturn’s rings** or **Main asteroid belt**. Fly with WASD and adjust your height with Q and E. Use **Next flyby** to move between Ceres, Pallas and Vesta.

At the Moon base, survey the shadowed ground and analyse the sample before opening the ice processing vault. On Mars, set the grow lights and run the oxygen generator. On Jupiter’s observation deck, choose the spectrometer to explore a storm by pressure. Titan and Europa have remote camera controls.

Press P to ask SpaceMind about your view. **Review my discoveries** recalls results stored on this browser and preview domain. **Speak guidance** enables narrated flight events and answers. **Ask by voice** listens for one question and needs a supported browser and microphone permission. The browser may use an online speech service. The app stores no audio in the mission archive. You can always type.

Run `node kestrel-test.cjs` after the build to exercise all nine descent profiles and manual flight safety cases. Run `node arrivals-test.cjs` to check arrival types, crew movement down the ramp and automatic transitions.

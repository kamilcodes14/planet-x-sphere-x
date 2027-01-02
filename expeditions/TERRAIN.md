# Planet X / Sphere X · Expedition terrain

The Moon and Mars landscapes use regional elevations from spacecraft laser altimeters. The bases, equipment and field activities are fictional. A site marker identifies the centre of a terrain sample. It does not identify a surveyed landing zone, an actual installation or the location of an individual rock or ice deposit.

## Site coordinates and data

Coordinates use north-positive latitude and east-positive longitude. The links open the NASA Planetary Data System (PDS) product labels. Each label describes the corresponding image file, projection, scaling and data credits.

| Region | Latitude | Longitude | Elevation product |
|---|---:|---:|---|
| Moon · Shackleton region | 89.70° S | 0° E | [LDEM_875S_20M](https://imbrium.mit.edu/DATA/LOLA_GDR/POLAR/IMG/LDEM_875S_20M.LBL) |
| Mars · Jezero Crater | 18.44° N | 77.45° E | [MEGT44N000HB](https://pds-geosciences.wustl.edu/mgs/mgs-m-mola-5-megdr-l3-v1/mgsl_300x/meg128/megt44n000hb.lbl) |
| Mars · Olympus Mons | 18.65° N | 226.20° E | [MEGT44N180HB](https://pds-geosciences.wustl.edu/mgs/mgs-m-mola-5-megdr-l3-v1/mgsl_300x/meg128/megt44n180hb.lbl) |
| Mars · Valles Marineris | 13.90° S | 300.80° E | [MEGT00N270HB](https://pds-geosciences.wustl.edu/mgs/mgs-m-mola-5-megdr-l3-v1/mgsl_300x/meg128/megt00n270hb.lbl) |
| Mars · Gale Crater | 4.59° S | 137.44° E | [MEGT00N090HB](https://pds-geosciences.wustl.edu/mgs/mgs-m-mola-5-megdr-l3-v1/mgsl_300x/meg128/megt00n090hb.lbl) |
| Mars · North polar cap | 87.00° N | 0° E | [MEGT_N_128_1](https://pds-geosciences.wustl.edu/mgs/mgs-m-mola-5-megdr-l3-v1/mgsl_300x/polar/megt_n_128_1.lbl) |

**Moon.** The Lunar Orbiter Laser Altimeter (LOLA) aboard NASA's Lunar Reconnaissance Orbiter supplied the south polar grid (LRO-L-LOLA-4-GDR-V1.0). The 257 × 257 sample crop covers about 5.1 km on each side. The polar stereographic map has a nominal spacing of 20 m. Multiplying a signed sample by 0.5 gives height in metres above a reference sphere of radius 1,737,400 m.

**Mars.** The Mars Orbiter Laser Altimeter (MOLA) aboard NASA's Mars Global Surveyor supplied the Mission Experiment Gridded Data Records (MGS-M-MOLA-5-MEGDR-L3-V1.0). Heights are in metres relative to the Martian areoid, a gravitational reference surface. Each crop has 119 × 119 samples. The four low-latitude grids have 128 samples per degree, about 463 m north to south and slightly less east to west. The north polar stereographic grid uses 460 m spacing. Its original unsigned samples convert to metres by multiplying by 0.25 and subtracting 8,000.

## How to interpret the view

- Grid spacing describes the published map. Gaps between laser tracks can contain interpolated elevations. The nominal spacing and stored height increments do not establish the accuracy at a particular point.
- The landscape uses a local tangent plane with east along +X, north along −Z and up along +Y. It interpolates between adjacent samples, subtracts the elevation at the site centre and approximates the drop from planetary curvature. The base footprint is levelled. Beyond each crop the grid holds the nearest edge values.
- Close-up ridges, craters, rocks, grain, frost, dust and some distant relief are generated for exploration. The terrain on Mercury, Titan, Europa, Enceladus and Pluto is illustrative. Readings and weather in an exercise are simulated.
- [Astronomy Engine](https://github.com/cosinekitty/astronomy) supplies body orientations and positions for the Sun as seen from the Moon, Mars, Mercury and Pluto, and Earth as seen from the Moon. The scene may choose a nearby UTC time to favour daylight and, on the Moon, a visible illuminated portion of Earth. The sky uses that time throughout the visit. Altitudes refer to the geometric horizon. A ridge may still block the view.
- Phobos and Deimos use a limited [JPL Horizons](https://ssd.jpl.nasa.gov/horizons/) series for targets 401 and 402 relative to Mars. The series spans 20 December 2026 through 21 January 2027 at 00:00 TDB, sampled every 18 minutes and 60 minutes respectively. The app uses four neighbouring positions for interpolation, accounts for the observer's position on Mars and hides the moons outside this interval or below the horizon. Their small apparent sizes can make them hard to see.
- On [Europa](https://science.nasa.gov/jupiter/jupiter-moons/europa/europa-facts/) and [Enceladus](https://science.nasa.gov/saturn/moons/enceladus/), the direction and apparent size of the parent planet assume synchronous rotation, a circular equatorial orbit and no axial tilt relative to the orbit. The light direction and the features facing the observer are illustrative. Titan's haze obscures Saturn.
- Background stars, textures, apparent brightness, atmospheric scattering and shadows are visual approximations. The scenes do not predict eclipses, local visibility or safe routes.

See also [planetary imagery and credits](./PLANETS.md).

## Instruments and training

The four giant-planet descents use idealized dry adiabatic profiles with temperature proportional to pressure raised to 2/7. The reference temperatures at 1 bar are 165 K on Jupiter, 135 K on Saturn, 76 K on Uranus and 72 K on Neptune. These are rounded values. The profiles omit clouds, condensation, variable heat capacities and radiative layers. Wind changes and all failure thresholds are scripted. For comparison, the [Galileo probe](https://science.nasa.gov/mission/galileo/) transmitted real measurements during its descent into Jupiter.

Titan’s track measures horizontal travel. The Europa depth scale starts at the hypothetical ice–ocean boundary. The airlocks, habitats, exterior work platforms, vehicles, oxygen production, radiation shielding, biological experiments and supply limits are fictional training scenarios. [MOXIE](https://doi.org/10.1126/sciadv.abp8636) demonstrated oxygen production from Martian atmospheric carbon dioxide.

The stellar graphs show Planck radiance per unit wavelength at representative effective temperatures. The solar approach uses inverse-square flux relative to the start at 45 solar radii. The timing exercise uses the Schwarzschild solution for a stationary clock outside a nonrotating black hole. Sagittarius A* may rotate. The visual scale, approach rates and instrument colours are chosen for legibility.

## Kestrel flight

Kestrel 01 is a fictional vehicle. The orbital views are composed for visibility. Angular size, attitude, location above the destination and orbital paths are illustrative. The altitudes on the approach display describe the scenario. The program compresses deorbit, high-altitude entry, rendezvous, ascent and return to orbit. These are visual transitions, with no trajectory prediction or thermal analysis.

The automatic and manual terminal descent exercises use local metres, constant gravity and 0.01-second maximum time steps. Vertical acceleration combines thrust, gravity and quadratic drag. Atmospheric density, the ballistic coefficient and the parachute drag term are simplified. The fuel gauge tracks a 525 m/s manoeuvre allowance, not total rocket mass or a mission budget. The approach and ascent stages each start full. The backup controller, abort stage and rescue reset are training features.

- Lunar, Mercurian and icy moon approaches use powered braking. Pluto's thin atmosphere provides very little braking. Mars and Titan use parachutes before powered landing. The Earth vehicle uses powered terminal descent near a fictional coastal spaceport.
- The [Venus](https://science.nasa.gov/venus/venus-facts/) flight releases a one-way robotic probe. After the high-altitude chute sequence, a drag-limited fall ends in a crushable landing ring. The 737 K and 92 bar readings are representative conditions. The landscape near the Venera 13 site is a reconstruction.
- Jupiter, Saturn, Uranus and Neptune use remote instruments from orbital platforms. Stellar and black hole flybys are conceptual remote observations. The renderer does not evaluate radiation shielding, spacecraft survival or interstellar travel times.
- The archive stores completed observations by site and the last 60 events in this browser on this preview domain. The virtual samples are records. No real material is transported.

## Flight crew and arrival cameras

Planet selections in the catalogue, discovery list and 3D flight offer a visit. Only confirming a trip or opening a direct expedition link starts the arrival. The guided tour and manual flight controls keep their own cameras. **Hold orbit** stops the countdown. **Skip** takes you to the landing site or observatory. At a base you can select a crew member to locate an objective. **V** or the Helmet and Follow buttons change the outdoor walking camera.

The astronauts and station staff are fictional. Their movements are animated for the scale of the ramp and buildings. They do not simulate gait in reduced gravity, human radiation tolerance or the feasibility of a human mission. Walking on orbital decks assumes a fictional means of holding the crew to the floor. There are no established crewed bases on these other worlds.

Exoplanet visits use the discovery data in the observatory catalogue. Planet images are artistic interpretations, and the visible-light instrument exercise uses synthetic data. The appearance and spectra do not establish the presence of land, oceans or an atmosphere. See the [NASA Exoplanet Archive](https://exoplanetarchive.ipac.caltech.edu/) for measured parameters. The separate [Planet X](https://science.nasa.gov/solar-system/planet-x/) destination is hypothetical.

## Field experiments and rendering

The Moon vault models a hypothetical 300 g sample from one of three depth intervals. The amount collected is the assumed ice mass times the selected recovery fraction. Neutron suppression suggests hydrogen enrichment. It cannot determine the water yield at this site. The [LCROSS impact at Cabeus](https://science.nasa.gov/mission/lcross/) probed a different crater.

The Mars growth chamber integrates the selected photon flux over an Earth day to estimate the daily light integral. Crop performance also depends on factors such as temperature, nutrients and spectrum. The oxygen experiment uses the mass balance for 2 CO₂ → 2 CO + O₂. The simulated suit uses separate oxygen reserves.

Solar irradiance uses 1,361 W/m² at 1 AU and the inverse square of the approximate distance in AU. A moon shares its parent planet’s representative solar distance. Camera exposure adapts for visibility. The near-surface dust, heating effects, shadows, sky and crew motion illustrate the environment. They do not predict local weather, heat loads or safe operating conditions.

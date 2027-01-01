# Physical data and model limits

## Solar System

- [JPL planetary physical parameters](https://ssd.jpl.nasa.gov/planets/phys_par.html) supply mean radii, sidereal rotations and orbital periods. Retrograde rotations are marked separately. Gas giants have no solid surface at the quoted reference radius.
- Gravity at the mean radius uses GM/r² and escape speed uses √(2GM/r). The calculation assumes a spherical body and ignores rotation, topography, tides and atmospheres. GM is the value for the body itself from [JPL’s DE440 kernel](https://naif.jpl.nasa.gov/pub/naif/generic_kernels/pck/gm_de440.tpc). Pluto’s value excludes Charon. See also [JPL satellite parameters](https://ssd.jpl.nasa.gov/sats/phys_par/).
- The occultation measurement for Eris is 1,163 ± 6 km in radius ([Sicardy et al., 2011](https://doi.org/10.1038/nature10550)). [Planet X](https://science.nasa.gov/solar-system/planet-x/) is hypothetical. Its artwork and location have no observational status.
- [Horizons](https://ssd.jpl.nasa.gov/horizons/) geometric vectors are relative to the Sun or the named parent, in ecliptic J2000 coordinates. Positions may be predicted or interpolated. Astronomy Engine supplies calculated fallback positions for supported bodies. No light-time correction is applied to these vectors.
- The integrated flight freezes the selected time. Orbit lines approximate instantaneous two-body paths. The Sun direction controls illumination. Maps, cloud cover and brightness do not represent current weather or measured flux. The observatory uses compressed distances. The flight camera can move much faster than light for navigation.

## Beyond the Solar System

- Orion uses the [VLBA parallax for the Orion Nebula Cluster](https://arxiv.org/abs/0709.0485), 414 ± 7 pc. The nebula extends over a range of distances.
- Betelgeuse uses the [Joyce et al. 2020](https://arxiv.org/abs/2006.09837) stellar model, 168 pc (−15 / +27) and about 764 solar radii. The distance remains uncertain.
- For Sagittarius A* the [GRAVITY orbit fit](https://doi.org/10.1051/0004-6361/202142465) gives 8,277 pc and 4.297 million solar masses. We derive a Schwarzschild radius from 2GM/c². The model assumes zero spin and illustrates the surrounding gas.
- Galaxy and nebula depths are reconstructions. See the [sky sources](./SKY.md) and [galaxy data](./GALAXIES.md). Exoplanets use host coordinates and illustrative orbital orientations. The background stars include generated points.

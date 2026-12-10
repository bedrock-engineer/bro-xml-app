# Bedrock Geotechnical BRO/XML and GEF Viewer

Free, open-source web application for viewing and visualizing geotechnical BRO/XML and GEF files.

[![License](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](LICENSE)

[bro.bedrock.engineer](https://bro.bedrock.engineer) · [gef.bedrock.engineer](https://gef.bedrock.engineer)

## About

<a href="https://bedrock.engineer">
<img src="https://bedrock.engineer/Bedrock_TextRight.png" width="300px" alt="Bedrock Logo" />
</a>

This is a free web application by [Bedrock.engineer](https://bedrock.engineer) that provides a fast, modern interface for viewing and analyzing geotechnical data directly in your browser.
It reads BRO/XML files from the Dutch Basisregistratie Ondergrond and [GEF files](https://bedrock.engineer/docs/concepts/formats/gef/), and it can load registered BRO objects straight from the registry by their BRO ID or from the map.
You can export charts as SVG or PNG, an object's data as CSV, the locations of all loaded files as GeoJSON, and download the original XML or GEF file.

Uploaded files are processed entirely in the browser and are never sent to a server.

### Supported BRO types

- BHR-G (Geological boreholes)
- BHR-GT + BHR-GT-BMA (Geotechnical boreholes and geotechnical lab samples)
- CPT (Cone Penetration tests)
- GMW (Groundwater monitoring wells)
- GLD (Groundwater level data)

### Supported GEF types

- [GEF-CPT](https://bedrock.engineer/docs/concepts/formats/gef-cpt/) (Cone Penetration tests, including pre-excavation). GEF CPTs share the CPT charts with BRO CPTs, and show their dissipation tests when those files are loaded too.
- [GEF-BORE](https://bedrock.engineer/docs/concepts/formats/gef-bore/) (Borehole logs with NEN 5104 soil descriptions and samples)
- GEF-DISS (Dissipation tests)

### One app, two sites

The app was previously two separate viewers, one for BRO/XML and one for GEF. They are now a single app served on two domains, and both sites open every supported file type.
The request host only picks the branding and defaults: title and copy, sample files, which map layers start visible, and the analytics and SEO identity.
Hosts starting with `gef.` get the GEF site and every other host gets the BRO site. See [`app/site/site-config.ts`](app/site/site-config.ts).

## Technology Stack

- **Parsers**: [Bedrock.engineer BRO/XML parser](https://www.npmjs.com/package/@bedrock-engineer/bro-xml-parser) and [GEF parser](https://www.npmjs.com/package/@bedrock-engineer/gef-parser)
- **Framework**: [React Router](https://reactrouter.com/) with Server-Side Rendering
- **Build Tool**: [Vite](https://vite.dev/)
- **Language**: TypeScript (strict mode)
- **Styling**: [Tailwind CSS v4](https://tailwindcss.com/)
- **Visualization**: [Observable Plot](https://observablehq.com/plot/)
- **Maps**: [MapLibre GL JS](https://maplibre.org/) with [PMTiles](https://protomaps.com/docs/pmtiles)
- **UI Components**: [React Aria Components](https://react-spectrum.adobe.com/react-aria/)
- **Internationalization**: [i18next](https://www.i18next.com/) and [remix-i18next](https://github.com/sergiodxa/remix-i18next)

## Getting Started

### Prerequisites

- Node.js 20 or higher
- npm

### Local Development

```bash
git clone https://github.com/bedrock-engineer/bro-xml-app.git
cd bro-xml-app

npm install

npm run dev
```

The BRO site is available at `http://localhost:5173` and the GEF site at `http://gef.localhost:5173`.
Browsers resolve every `*.localhost` subdomain to your own machine, so no hosts file changes are needed.


## Contributing

Contributions are welcome. Please feel free to submit a Pull Request. For major changes, please open an issue first to discuss what you would like to change.

### Development Guidelines

1. Run `npm run typecheck`, `npm run lint`, and `npm run knip`, read the warnings and use your best judgement before committing
2. Follow the existing code style
3. Adding tests for new features, or tests for existing code for that matter, is encouraged

## License

This project is licensed under the Apache License 2.0 - see the [LICENSE](LICENSE) file for details.

## Support

- **Issues**: Report bugs or request features via [GitHub Issues](https://github.com/bedrock-engineer/bro-xml-app/issues)
- **Live App**: Try it at [bro.bedrock.engineer](https://bro.bedrock.engineer) or [gef.bedrock.engineer](https://gef.bedrock.engineer)

By [Bedrock.engineer](https://bedrock.engineer)

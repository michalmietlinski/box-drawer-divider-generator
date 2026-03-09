# Box Drawer Divider

Parametric box and drawer divider generator with CLI and web UI.

## Goal

Generate divider layouts or models (e.g. SVG, STL, or cut plans) from parametric input for organizing boxes and drawers.

## Installation

```bash
cd box-drawer-divider
npm install
```

## Usage

Generate from JSON input (CLI):

```bash
npm run generate -- --input examples/example.json --output output/divider.out
```

### Command options

- `--input <file>`  Input JSON with divider parameters (required)
- `--output <path>` Output file path (default: `output/divider.out`)
- `--name <text>`   Optional name/title for the output
- `--help`         Show help

## Web UI

- Open `web/index.html` in a browser, or serve the `web/` folder with a static server.
- Use the form to set parameters and generate output.
- Build for GitHub Pages: run `npm run build-web`, then deploy the `docs/` folder (Settings → Pages → source branch, folder `/docs`).

## Examples

See `examples/example.json` for a sample parameter file.

## Related generators

Other parametric STL generators (same pattern: CLI + web, GitHub Pages):

| Tool | GitHub | Live (GitHub Pages) |
|------|--------|---------------------|
| Hole Covers | [hole-generator](https://github.com/michalmietlinski/hole-generator) | [Hole Covers STL Generator](https://michalmietlinski.github.io/hole-generator/) |
| Adapter (vacuum/tool) | [adapter-generator](https://github.com/michalmietlinski/adapter-generator) | [adapter-generator](https://michalmietlinski.github.io/adapter-generator/) |
| Washer | [washer_generator](https://github.com/michalmietlinski/washer_generator) | [washer_generator](https://michalmietlinski.github.io/washer_generator/) |
| Braille labels | [braille-label-generator](https://github.com/michalmietlinski/braille-label-generator) | [Braille Label Generator](https://michalmietlinski.github.io/braille-label-generator/) |
| Plant cover | [plant-cover-generator](https://github.com/michalmietlinski/plant-cover-generator) | [plant-cover-generator](https://michalmietlinski.github.io/plant-cover-generator/) |

## License

MIT

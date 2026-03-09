import fs from "node:fs/promises";
import path from "node:path";
import { generate } from "../core/boxDrawer.js";

function printHelp() {
  console.log(`
Box Drawer Divider (Node CLI)

Usage:
  node src/cli/index.js --input examples/example.json --output output/divider.out [--name my_divider]

Required:
  --input <file>     Input JSON with divider parameters

Optional:
  --output <path>    Output file path (default: output/divider.out)
  --name <text>      Name/title for the output
  --help             Show help
`);
}

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (!token.startsWith("--")) continue;
    const key = token.slice(2);
    if (key === "help") {
      args.help = true;
      continue;
    }
    const value = argv[i + 1];
    if (value == null || value.startsWith("--")) {
      throw new Error(`Missing value for --${key}`);
    }
    args[key] = value;
    i += 1;
  }
  return args;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    printHelp();
    return;
  }

  if (!args.input) {
    throw new Error("Missing required --input <file>.");
  }

  const outputPath = args.output || path.join("output", "divider.stl");
  const inputRaw = await fs.readFile(args.input, "utf8");
  let params;
  try {
    params = JSON.parse(inputRaw);
  } catch {
    throw new Error(`Invalid JSON in ${args.input}`);
  }

  const { stl, meta } = generate(params, { name: args.name });
  await fs.mkdir(path.dirname(outputPath), { recursive: true });
  await fs.writeFile(outputPath, stl, "utf8");

  console.log("Output generated successfully.");
  console.log(`Path: ${outputPath}`);
  console.log(`meta:`, meta);
}

main().catch((error) => {
  console.error(`Error: ${error.message}`);
  process.exitCode = 1;
});

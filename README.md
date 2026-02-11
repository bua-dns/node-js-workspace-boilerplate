# My Project

> Brief description of what this project does.

## Prerequisites

- [Node.js](https://nodejs.org/) v20+

## Setup

```bash
# Install dependencies
npm install

# Create your .env file from the template
cp .env-template .env
# Then edit .env with your values
```

## Usage

```bash
npm start
```

## Project Structure

```
src/
  cli/          # CLI entry point
  config/       # Configuration (paths, env-based settings)
  core/         # Core business logic
  utils/        # Shared helpers (logger, etc.)
scripts/        # Dev/build utility scripts
input/          # Input files
results/        # Output / results
docs/           # Documentation
logs/           # Log files (gitignored)
jobs/           # Job state (gitignored)
```

## License

ISC

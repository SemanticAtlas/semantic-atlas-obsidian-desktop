# Semantic Atlas Desktop: main entry points. Run `just` to list them.

default:
    @just --list

# Install the dependencies from the lockfile
install:
    npm ci

build:
    npm run build

test:
    npm test

# Everything CI runs; run it before committing
check:
    npm run typecheck
    npm run lint
    npm test
    npm run build
    npm run test:community
    npm run check:community
    npm run check:reproducible
    npm run docs:llms

docs:
    npm run docs:llms

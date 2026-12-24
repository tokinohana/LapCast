.PHONY: check lint test tokens tokens-write format

check: lint test tokens

# Biome's check covers both formatting and lint.
lint: node_modules/.package-lock.json
	npx --no-install biome ci --error-on-warnings

test:
	node --test "web/test/**/*.test.js"

tokens:
	node scripts/generate-tokens.js --check

tokens-write:
	node scripts/generate-tokens.js

format: node_modules/.package-lock.json
	npx --no-install biome check --write

node_modules/.package-lock.json: package.json package-lock.json
	npm ci
	@touch $@

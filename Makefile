.PHONY: check lint test tokens format

check: lint test tokens

# Biome's check covers both formatting and lint.
lint: node_modules/.package-lock.json
	npx --no-install biome ci --error-on-warnings

test:
	node --test "web/test/**/*.test.js"

# Passes only while no tokens exist. Once W4.1 adds them, the generator is required.
tokens:
	@if [ -e design/tokens.json ]; then \
		node scripts/generate-tokens.js --check; \
	else \
		echo "No design tokens yet (W4.1), nothing to compare"; \
	fi

format: node_modules/.package-lock.json
	npx --no-install biome check --write

node_modules/.package-lock.json: package.json package-lock.json
	npm ci
	@touch $@

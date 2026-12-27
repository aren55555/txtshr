mod brand
mod container
mod gallery
mod mobile

# List all available recipes
[private]
default:
    @just --list --list-submodules

biome := "@biomejs/biome@2.6.12"
golangci_lint := "github.com/golangci/golangci-lint/v2/cmd/golangci-lint@v2.15.0"

# Lint everything: Go (golangci-lint) and TypeScript/CSS (Biome)
lint: lint-go lint-ts

# Lint the Go CLI
lint-go:
    cd "{{justfile_directory()}}/cli" && go run {{golangci_lint}} run ./...

# Lint the TypeScript and CSS packages
lint-ts:
    cd "{{justfile_directory()}}" && bun x {{biome}} lint --error-on-warnings

# Apply Biome's safe autofixes
lint-fix:
    cd "{{justfile_directory()}}" && bun x {{biome}} lint --write

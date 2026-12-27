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

# Lint and check formatting against Google's Go and TypeScript style: golangci-lint and Biome
lint: lint-go lint-ts

# Lint the Go CLI
lint-go:
    cd "{{justfile_directory()}}/cli" && go run {{golangci_lint}} run ./...

# Lint the TypeScript and CSS packages
lint-ts:
    cd "{{justfile_directory()}}" && bun x {{biome}} check --error-on-warnings

# Format everything and apply safe autofixes
lint-fix:
    cd "{{justfile_directory()}}/cli" && go run {{golangci_lint}} fmt ./...
    cd "{{justfile_directory()}}" && bun x {{biome}} check --write

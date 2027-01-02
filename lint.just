biome := "@biomejs/biome@2.6.12"
golangci_lint := "github.com/golangci/golangci-lint/v2/cmd/golangci-lint@v2.15.0"

# List all available lint recipes
[private]
default:
    @just --justfile "{{source_file()}}" --list

# Lint and check formatting against Google's Go and TypeScript style: golangci-lint and Biome
all: go ts

# Lint the Go CLI
go:
    cd "{{justfile_directory()}}/cli" && go run {{golangci_lint}} run ./...

# Lint the TypeScript and CSS packages
ts:
    cd "{{justfile_directory()}}" && bun x {{biome}} check --error-on-warnings

# Format everything and apply safe autofixes
fix:
    cd "{{justfile_directory()}}/cli" && go run {{golangci_lint}} fmt ./...
    cd "{{justfile_directory()}}" && bun x {{biome}} check --write

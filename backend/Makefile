.PHONY: migrate-up migrate-down migrate-version run test build

migrate-up:
	go run ./cmd/migrate -dir=up

migrate-down:
	go run ./cmd/migrate -dir=down

migrate-version:
	go run ./cmd/migrate -dir=version

run:
	go run ./cmd/server

test:
	go test -v ./...

build:
	go build -o bin/server ./cmd/server
	go build -o bin/migrate ./cmd/migrate

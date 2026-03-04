.PHONY: docker-run docker-down docker-logs docker-clean claude-auth

# Build and start all services
docker-run:
	docker compose up -d --build

# Stop all services
docker-down:
	docker compose down

# Follow logs for all services
docker-logs:
	docker compose logs -f

# Stop all services and remove volumes (full reset)
docker-clean:
	docker compose down -v

# Run CLIProxyAPI OAuth login inside the running cliproxy container
claude-auth:
	docker compose exec cliproxy /CLIProxyAPI/CLIProxyAPI --claude-login -no-browser

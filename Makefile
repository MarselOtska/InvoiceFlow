build:
	cd apps/web && pnpm install --frozen-lockfile && pnpm build
	dotnet restore apps/api --locked-mode
	dotnet build apps/api --no-restore
run: build
	dotnet run --project apps/api --no-build --urls http://127.0.0.1:5086
check:
	python3 tests/story.py
	cd apps/web && pnpm format:check && pnpm test:e2e

# Flowboard

## Troubleshooting Port Conflicts
If you encounter port conflicts when running `docker-compose up -d` (e.g. `Bind for 0.0.0.0:5432 failed: port is already allocated`), this usually means another PostgreSQL or Redis instance is already running on your host machine.

Instead of permanently modifying the `docker-compose.yml` (which should remain standard with 5432/6379), you can override the ports locally:

1. Stop existing containers: `docker-compose down`
2. Change the host port mapping temporarily in your local environment, or stop your host's Postgres/Redis services.
For example, change `docker-compose.yml` temporarily to:
```yaml
ports:
  - '5433:5432' # Host port 5433 maps to container port 5432
```
And update `.env` to `localhost:5433`.
**Do not commit these non-standard port mappings to the repository.**

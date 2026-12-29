# Build and run the frontend container

Build with the public settings required by your deployment.

```sh
docker build --build-arg NEXT_PUBLIC_RECAPTCHA_SITE_KEY=your-public-site-key \
  --build-arg NEXT_PUBLIC_API_VERSION=v1 -t my-family-app-fe .
```

Supply the NestJS origin through `API_BASE_URL` at runtime. In production, serve the
frontend through HTTPS and set `ALLOWED_DOMAINS` to the frontend hostname.

```sh
docker run -e API_BASE_URL=https://api.example.com -e ALLOWED_DOMAINS=family.example.com \
  -p 3000:3000 my-family-app-fe
```

When NestJS runs on the Docker Desktop host, use
`API_BASE_URL=http://host.docker.internal:3001`.

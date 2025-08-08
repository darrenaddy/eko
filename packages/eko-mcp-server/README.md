# Eko MCP Server

This package provides a server that exposes the Eko framework over the Model Context Protocol (MCP). This allows any MCP-compatible client to interact with the agents and tools provided by the Eko framework.

## Configuration

The server requires API keys for the Large Language Models (LLMs) it uses. These can be configured using a `.env` file in the root of this package, or by setting environment variables.

Create a `.env` file in the `packages/eko-mcp-server` directory with the following content:

```
OPENAI_API_KEY=your_openai_api_key
ANTHROPIC_API_KEY=your_anthropic_api_key
```

You can also provide `OPENAI_BASE_URL` and `ANTHROPIC_BASE_URL` if you are using a proxy.

## Running Locally

To run the server locally, you first need to install the dependencies and build the project from the root of the repository.

```bash
# From the root of the repository
pnpm install
pnpm build
```

Then, you can start the server from the root of the repository:

```bash
pnpm --filter @eko-ai/eko-mcp-server start
```

The server will start on port 3000 by default.

## Running with Docker

A `Dockerfile` is provided to run the server in a container.

### Building the Docker image

To build the Docker image, run the following command from the root of the repository:

```bash
docker build -t eko-mcp-server -f packages/eko-mcp-server/Dockerfile .
```

### Running the Docker container

To run the Docker container, you need to pass the environment variables for the API keys.

```bash
docker run -p 3000:3000 \
  -e OPENAI_API_KEY=your_openai_api_key \
  -e ANTHROPIC_API_KEY=your_anthropic_api_key \
  eko-mcp-server
```

The server will be accessible on `http://localhost:3000`.

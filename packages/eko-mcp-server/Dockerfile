# Use a slim Node.js image as the base
FROM node:18-slim

# Set the working directory in the container
WORKDIR /app

# Copy all the repository files to the container
COPY . .

# Install pnpm
RUN npm install -g pnpm

# Install dependencies for all packages in the workspace
RUN pnpm install

# Build all the packages
RUN pnpm build

# Expose the port the server will run on
EXPOSE 3000

# The command to run the MCP server
CMD ["pnpm", "--filter", "@eko-ai/eko-mcp-server", "start"]

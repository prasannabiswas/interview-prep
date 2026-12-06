---
id: spring-ai-mcp
title: Another team's AI agent needs to call your Spring service, and your app should use a third-party MCP server. How do you build both sides with Spring AI, and keep them safe?
alsoAsked: What is the Model Context Protocol and how does Spring AI support it?
followUps:
  - q: Which transport would you choose, and why is SSE discouraged?
    a: >-
      STDIO for a local server that the client starts as a child process, such as a desktop tool. Streamable HTTP for a
      networked server: it uses POST and GET on one endpoint (`/mcp` by default) with optional SSE streaming, and a
      stateless variant suits horizontally scaled services. The older SSE transport is deprecated since Spring AI 2.0 in
      favour of `spring.ai.mcp.server.protocol=STREAMABLE`.
  - q: Why aren't MCP tools added to every `ChatClient` automatically?
    a: >-
      Listing tools eagerly would mean a network round trip to every connected server at startup. The client starter
      exposes a `SyncMcpToolCallbackProvider` (or `AsyncMcpToolCallbackProvider`) bean, and you pass it explicitly with
      `.defaultTools(...)` or `.tools(...)`, which also makes it obvious which clients can reach external tools.
  - q: What is the difference between `@McpTool` and `@Tool`?
    a: >-
      `@Tool` defines a tool for your own `ChatClient`. `@McpTool` exposes a method from an MCP server, with MCP extras
      such as a `title`, client hints like `readOnlyHint` and `destructiveHint`, and an optional output schema. An MCP
      server can also publish `@Tool` methods by exposing a `ToolCallbackProvider` bean built with
      `MethodToolCallbackProvider`.
difficulty: medium
tags: [agents, networking, security]
order: 13
answer: >-
  MCP is an open JSON-RPC protocol that lets AI applications discover and call tools, read resources and use prompt
  templates from servers, so one integration works with any MCP-capable client. For the server side I add
  `spring-ai-starter-mcp-server-webmvc`, set `spring.ai.mcp.server.protocol=STREAMABLE`, and annotate bean methods with
  `@McpTool` and `@McpToolParam`; auto-configuration generates the JSON schemas, and `@McpResource` and `@McpPrompt`
  cover the other capabilities. For the client side I add `spring-ai-starter-mcp-client`, configure connections under
  `spring.ai.mcp.client.stdio` or `spring.ai.mcp.client.streamable-http`, and pass the `SyncMcpToolCallbackProvider` to
  my `ChatClient` so remote tools sit next to local ones. On safety: the HTTP endpoint is unauthenticated by default and
  doesn't check the `Origin` header, so I put it behind Spring Security, for example with the community `mcp-security`
  module for OAuth 2 or API keys. I filter which remote tools enter the model's toolset with an `McpToolFilter`, require
  confirmation for destructive ones, and treat remote tool output as untrusted input.
---

### Definition

| MCP concept | Meaning | Spring AI |
| --- | --- | --- |
| Tools | Functions the model can call | `@McpTool`, or `ToolCallback` / `ToolCallbackProvider` beans |
| Resources | Data addressed by URI | `@McpResource` |
| Prompts | Reusable prompt templates | `@McpPrompt` |
| Client features | Sampling, elicitation, roots | Client-side annotated handlers; `McpSyncRequestContext` on the server |

Starters and transports:

| Side | Starter | Transport setting |
| --- | --- | --- |
| Server, STDIO | `spring-ai-starter-mcp-server` | `spring.ai.mcp.server.stdio=true` |
| Server, Servlet | `spring-ai-starter-mcp-server-webmvc` | `spring.ai.mcp.server.protocol=STREAMABLE`, `STATELESS`, `SSE` (deprecated) |
| Server, reactive | `spring-ai-starter-mcp-server-webflux` | Same values |
| Client | `spring-ai-starter-mcp-client` (STDIO, Streamable HTTP, SSE) or `-webflux` | `spring.ai.mcp.client.<transport>.connections.<name>` |

Spring AI 2.0 moved the MCP annotations and the WebMVC and WebFlux transports into Spring AI itself and ships MCP Java SDK 2.x, which validates tool arguments against the schema by default. 2.1 adds an opt-in `MODERN` protocol for the newer MCP 2026-07-28 revision.

### Example

The server, exposing shipment operations:

```java title="ShipmentMcpTools.java"
@Component
public class ShipmentMcpTools {

    private final ShipmentService shipments;

    public ShipmentMcpTools(ShipmentService shipments) {
        this.shipments = shipments;
    }

    @McpTool(name = "track-shipment", description = "Get the latest tracking events for a shipment",
            annotations = @McpTool.McpAnnotations(readOnlyHint = true, destructiveHint = false))
    public List<TrackingEvent> track(@McpToolParam(description = "Tracking number", required = true) String trackingNumber) {
        return shipments.events(trackingNumber);
    }
}
```

```yaml title="application.yml (server)"
spring:
  ai:
    mcp:
      server:
        name: shipment-mcp
        version: 1.0.0
        protocol: STREAMABLE
        streamable-http:
          mcp-endpoint: /mcp
```

The client, using a remote server next to local tools:

```yaml title="application.yml (client)"
spring:
  ai:
    mcp:
      client:
        streamable-http:
          connections:
            shipments:
              url: https://shipments.internal.example
```

```java title="AgentConfig.java"
@Bean
ChatClient opsAgent(ChatClient.Builder builder, SyncMcpToolCallbackProvider mcpTools, LocalTools localTools) {
    return builder
        .defaultSystem("You help the operations team investigate delayed deliveries.")
        .defaultTools(localTools, mcpTools)
        .build();
}
```

Securing the server endpoint with Spring Security:

```java title="McpSecurityConfig.java"
@Bean
SecurityFilterChain mcpSecurity(HttpSecurity http) throws Exception {
    return http
        .securityMatcher("/mcp/**")
        .authorizeHttpRequests(auth -> auth.anyRequest().hasAuthority("SCOPE_shipments.read"))
        .oauth2ResourceServer(oauth -> oauth.jwt(Customizer.withDefaults()))
        .build();
}
```

### Real-life scenario

A platform team exposed internal operations as MCP tools so that several teams' agents could use them. The first version ran with default settings on the internal network, and a security scan showed that any pod could list and call `rebook-shipment`. They added OAuth 2 resource-server security with per-tool scopes, marked write tools with `destructiveHint = true`, and the consuming teams put `rebook-shipment` behind a tool call confirmation policy using `ToolCallConfirmationPolicy.forTools("rebook-shipment")`, since they didn't own the tool's metadata.

### Pitfalls

- **Open endpoints**: the HTTP transports accept every request by default; anyone on the network can enumerate and invoke tools.
- **Trusting remote tool output**: a compromised or careless server can return text that acts as a prompt injection.
- **Name clashes between local and MCP tools**: `ChatClient` rejects duplicate names, but a hand-built loop silently runs the first match.
- **Too many tools**: large MCP servers can expose dozens of tools; filter them, or use the tool search advisor so only relevant definitions are sent.
- **Leaking tool context**: by default the MCP tool callbacks forward every `ToolContext` entry to the remote server as the request's `_meta`. Keep secrets out of tool context, or configure a filtering `ToolContextToMcpMetaConverter` (there is a `noOp()` one).

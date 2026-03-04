# OpenClaw Architecture

## 1. High-Level System Overview

```mermaid
graph TB
    subgraph Clients["Client Apps"]
        iOS["iOS App<br/>(SwiftUI)"]
        macOS["macOS App<br/>(SwiftUI + Menu Bar)"]
        Android["Android App<br/>(Kotlin)"]
        WebUI["Web Control UI<br/>(Lit + Vite)"]
        CLI["CLI<br/>(Commander.js)"]
    end

    subgraph Gateway["Gateway Server"]
        HTTP["HTTP Server<br/>(Express 5)"]
        WS["WebSocket Server<br/>(ws / JSON-RPC)"]
        ChannelMgr["Channel Manager"]
        AgentRunner["Agent Runner"]
        CronSvc["Cron Service"]
        PluginReg["Plugin Registry"]
        Heartbeat["Heartbeat Runner"]
        Discovery["Discovery<br/>(Bonjour/mDNS)"]
    end

    subgraph Channels["Messaging Channels"]
        TG["Telegram<br/>(grammy)"]
        WA["WhatsApp<br/>(Baileys)"]
        DC["Discord<br/>(@buape/carbon)"]
        SL["Slack<br/>(@slack/bolt)"]
        SG["Signal<br/>(signal-cli REST)"]
        IM["iMessage<br/>(imsg)"]
        MT["Matrix"]
        MS["MS Teams"]
        IRC2["IRC"]
        LN["LINE"]
        MORE["Feishu · Nostr · Twitch<br/>Zalo · Mattermost<br/>Synology · Nextcloud<br/>Tlon · Google Chat<br/>BlueBubbles"]
    end

    subgraph Providers["LLM Providers"]
        Anthropic["Anthropic Claude"]
        OpenAI["OpenAI"]
        Google["Google Gemini"]
        Ollama["Ollama (local)"]
        Bedrock["AWS Bedrock"]
        Copilot["GitHub Copilot"]
        Others["OpenRouter · Together<br/>Mistral · Venice<br/>vLLM · HuggingFace<br/>MiniMax · Qwen<br/>Moonshot · Doubao<br/>+ more"]
    end

    subgraph Storage["Storage Layer"]
        Config["Config<br/>(~/.openclaw/config.yaml)"]
        Sessions["Sessions<br/>(JSONL transcripts)"]
        Memory["Memory Index<br/>(SQLite + sqlite-vec)"]
        Creds["Credentials<br/>(encrypted)"]
        MediaStore["Media Store<br/>(content-addressed)"]
    end

    iOS & macOS & Android & WebUI -->|WebSocket| WS
    CLI -->|Direct| AgentRunner
    macOS -->|IPC Protocol| Gateway

    HTTP -->|Webhooks| ChannelMgr
    WS -->|JSON-RPC| AgentRunner

    ChannelMgr --> TG & WA & DC & SL & SG & IM & MT & MS & IRC2 & LN & MORE

    AgentRunner -->|API Calls| Anthropic & OpenAI & Google & Ollama & Bedrock & Copilot & Others

    AgentRunner --> Sessions & Memory & MediaStore
    Gateway --> Config & Creds
    PluginReg --> ChannelMgr

    style Gateway fill:#1a1a2e,stroke:#e94560,color:#fff
    style Clients fill:#16213e,stroke:#0f3460,color:#fff
    style Channels fill:#0f3460,stroke:#533483,color:#fff
    style Providers fill:#533483,stroke:#e94560,color:#fff
    style Storage fill:#1a1a2e,stroke:#0f3460,color:#fff
```

## 2. Source Code Module Architecture

```mermaid
graph TB
    subgraph Entry["Entry Points"]
        entry["entry.ts"]
        index["index.ts"]
        mjs["openclaw.mjs"]
    end

    subgraph CLILayer["CLI Layer (src/cli/)"]
        program["program.ts<br/>Commander.js"]
        subgraph SubCLIs["Sub-CLIs"]
            gw_cli["gateway-cli"]
            daemon_cli["daemon-cli"]
            node_cli["node-cli"]
            cron_cli["cron-cli"]
            plugins_cli["plugins-cli"]
            secrets_cli["secrets-cli"]
            update_cli["update-cli"]
            models_cli["models-cli"]
            pairing_cli["pairing-cli"]
        end
    end

    subgraph Commands["Commands (src/commands/)"]
        setup["setup"]
        onboard["onboard"]
        configure["configure"]
        doctor["doctor"]
        message["message"]
        agent_cmd["agent"]
        status["status / health"]
        auth_choice["auth-choice"]
    end

    subgraph AgentCore["Agent Core (src/agents/)"]
        runner["pi-embedded-runner<br/>runEmbeddedPiAgent()"]
        models["models-config<br/>Model Catalog"]
        auth_profiles["auth-profiles<br/>Multi-key Rotation"]
        tools["Agent Tools"]
        sandbox["Docker Sandbox"]
        skills["Skills Manager"]
        subagent["Subagent Registry"]
        compact["Compaction Engine"]
    end

    subgraph ToolSet["Agent Tools (src/agents/tools/)"]
        bash_tool["bash / exec"]
        web_fetch["web-fetch"]
        web_search["web-search"]
        browser_tool["browser"]
        memory_tool["memory"]
        msg_tool["message send"]
        pdf_tool["PDF extract"]
        image_tool["image"]
        tts_tool["TTS"]
        cron_tool["cron"]
        channel_actions["Channel Actions<br/>(Discord/Slack/TG/WA)"]
    end

    subgraph GatewayCore["Gateway (src/gateway/)"]
        server["server.impl.ts<br/>startGatewayServer()"]
        http_srv["server-http.ts<br/>Express 5"]
        ws_srv["server-ws-runtime.ts<br/>WebSocket"]
        protocol["protocol/<br/>JSON-RPC Schema"]
        channels_srv["server-channels.ts"]
        chat_srv["server-chat.ts"]
        cron_srv["server-cron.ts"]
        openai_api["openai-http.ts<br/>OpenAI-compat API"]
    end

    subgraph ChannelCore["Channels (src/channels/)"]
        registry["registry.ts"]
        allowlists["allow-from / allowlists"]
        cmd_gate["command-gating"]
        streaming["draft-stream"]
        typing["typing indicators"]
        thread_bind["thread-bindings"]
    end

    subgraph Infra["Infrastructure (src/infra/)"]
        outbound["outbound/<br/>Delivery Pipeline"]
        net["net/<br/>SSRF Guards"]
        tls["tls/<br/>Fingerprinting"]
        ports["Ports / Env"]
        heartbeat_r["heartbeat-runner"]
    end

    subgraph DataLayer["Data Layer"]
        config_mod["config/<br/>Zod Schema"]
        sessions_mod["sessions/<br/>Transcript Store"]
        memory_mod["memory/<br/>SQLite + Vec"]
        secrets_mod["secrets/<br/>Credential Mgmt"]
        media_mod["media/<br/>Pipeline"]
    end

    subgraph PluginSys["Plugin System (src/plugins/)"]
        plug_reg["Plugin Registry"]
        plug_runtime["Plugin Runtime"]
        plug_hooks["Hook Runner"]
        plug_http["HTTP Routes"]
        plug_sdk["Plugin SDK<br/>(src/plugin-sdk/)"]
    end

    mjs --> entry --> program
    program --> SubCLIs & Commands
    Commands --> AgentCore & GatewayCore & ChannelCore & DataLayer

    server --> http_srv & ws_srv & channels_srv & chat_srv & cron_srv & openai_api
    server --> plug_reg

    runner --> tools --> ToolSet
    runner --> models & auth_profiles & compact & skills & sandbox
    runner -.->|"@mariozechner/pi-ai<br/>streamSimple()"| LLM_API["LLM API Call"]

    channels_srv --> registry
    registry --> allowlists & cmd_gate & streaming

    server --> outbound
    outbound --> registry

    runner --> memory_mod & sessions_mod & media_mod
    server --> config_mod & secrets_mod

    plug_reg --> plug_runtime & plug_hooks & plug_http
    plug_sdk --> plug_reg

    style Entry fill:#2d3436,stroke:#636e72,color:#fff
    style CLILayer fill:#2d3436,stroke:#636e72,color:#fff
    style AgentCore fill:#6c5ce7,stroke:#a29bfe,color:#fff
    style GatewayCore fill:#e17055,stroke:#fab1a0,color:#fff
    style ChannelCore fill:#00b894,stroke:#55efc4,color:#fff
    style DataLayer fill:#0984e3,stroke:#74b9ff,color:#fff
    style PluginSys fill:#fdcb6e,stroke:#ffeaa7,color:#000
    style Infra fill:#636e72,stroke:#b2bec3,color:#fff
```

## 3. Message Flow (Inbound to Outbound)

```mermaid
sequenceDiagram
    participant User as User (Messaging App)
    participant Channel as Channel Plugin
    participant AllowList as Allow-From Check
    participant CmdGate as Command Gating
    participant Router as Routing Engine
    participant Lane as Concurrency Lane
    participant Agent as Pi-Embedded Agent
    participant LLM as LLM Provider API
    participant Tools as Agent Tools
    participant Outbound as Outbound Pipeline
    participant Target as Target Channel

    User->>Channel: Send message
    Channel->>AllowList: Check sender authorization
    AllowList-->>Channel: Authorized

    Channel->>CmdGate: Check command permissions
    CmdGate-->>Channel: Permitted

    Channel->>Router: resolveAgentRoute(channel, account, peer)
    Router-->>Channel: agentId + sessionKey

    Channel->>Lane: Enqueue in session lane
    Lane->>Agent: runEmbeddedPiAgent()

    loop Agent Loop
        Agent->>LLM: streamSimple() API call
        LLM-->>Agent: Stream response + tool calls

        opt Tool Calls
            Agent->>Tools: Execute tool
            Tools-->>Agent: Tool result
        end
    end

    Agent->>Outbound: AgentToolResult (text + attachments)
    Outbound->>Outbound: Resolve action params
    Outbound->>Target: Deliver via channel adapter
    Target->>User: Reply message
```

## 4. Gateway Server Internal Architecture

```mermaid
graph TB
    subgraph HTTPLayer["HTTP Server (Express 5)"]
        openai["/openai/* — OpenAI-compat API"]
        responses["/responses/* — Responses API"]
        hooks_ep["/hooks/* — Webhook Handlers"]
        slack_ep["/slack/* — Slack Events"]
        canvas["/canvas/* — Canvas A2UI"]
        tools_ep["/tools/* — Tool Invocation"]
        control_ui["/ — Control UI Static"]
        plugin_routes["/plugins/* — Plugin Routes"]
    end

    subgraph WSLayer["WebSocket Server"]
        jsonrpc["JSON-RPC Protocol"]
        methods["server-methods.ts<br/>Handler Dispatch"]
    end

    subgraph CoreServices["Core Services"]
        channel_mgr["Channel Manager<br/>server-channels.ts"]
        agent_handler["Agent Event Handler<br/>server-chat.ts"]
        cron_service["Cron Service<br/>server-cron.ts"]
        heartbeat["Heartbeat Runner"]
        exec_approval["Exec Approval Manager"]
        node_reg["Node Registry"]
    end

    subgraph Networking["Network Services"]
        discovery["Bonjour/mDNS Discovery"]
        tailscale["Tailscale Exposure"]
        tls_fp["TLS Fingerprint"]
    end

    subgraph PluginLayer["Plugin Runtime"]
        p_registry["Plugin Registry"]
        p_channels["Channel Plugins"]
        p_tools["Tool Plugins"]
        p_hooks["Hook Plugins"]
        p_services["Background Services"]
    end

    HTTPLayer --> CoreServices
    WSLayer --> CoreServices

    channel_mgr --> p_channels
    agent_handler --> p_tools & p_hooks
    p_registry --> p_channels & p_tools & p_hooks & p_services
    plugin_routes --> p_registry

    CoreServices --> Networking

    style HTTPLayer fill:#e17055,stroke:#fab1a0,color:#fff
    style WSLayer fill:#e17055,stroke:#fab1a0,color:#fff
    style CoreServices fill:#6c5ce7,stroke:#a29bfe,color:#fff
    style Networking fill:#636e72,stroke:#b2bec3,color:#fff
    style PluginLayer fill:#fdcb6e,stroke:#ffeaa7,color:#000
```

## 5. Plugin & Extension Ecosystem

```mermaid
graph LR
    subgraph SDK["Plugin SDK (src/plugin-sdk/)"]
        api["OpenClawPluginApi"]
    end

    subgraph ChannelExtensions["Channel Extensions"]
        direction TB
        telegram_ext["@openclaw/telegram"]
        whatsapp_ext["@openclaw/whatsapp"]
        discord_ext["@openclaw/discord"]
        slack_ext["@openclaw/slack"]
        signal_ext["@openclaw/signal"]
        imessage_ext["@openclaw/imessage"]
        matrix_ext["@openclaw/matrix"]
        msteams_ext["@openclaw/msteams"]
        irc_ext["@openclaw/irc"]
        line_ext["@openclaw/line"]
        googlechat_ext["@openclaw/googlechat"]
        feishu_ext["@openclaw/feishu"]
        mattermost_ext["@openclaw/mattermost"]
        nostr_ext["@openclaw/nostr"]
        nextcloud_ext["@openclaw/nextcloud-talk"]
        synology_ext["@openclaw/synology-chat"]
        tlon_ext["@openclaw/tlon"]
        twitch_ext["@openclaw/twitch"]
        zalo_ext["@openclaw/zalo"]
        zalouser_ext["@openclaw/zalouser"]
        bluebubbles_ext["@openclaw/bluebubbles"]
    end

    subgraph ProviderExtensions["Provider Extensions"]
        copilot_ext["@openclaw/copilot-proxy"]
        gemini_ext["@openclaw/google-gemini-cli-auth"]
        minimax_ext["@openclaw/minimax-portal-auth"]
        qwen_ext["@openclaw/qwen-portal-auth"]
    end

    subgraph ToolExtensions["Tool & Utility Extensions"]
        acpx_ext["@openclaw/acpx"]
        otel_ext["@openclaw/diagnostics-otel"]
        diffs_ext["@openclaw/diffs"]
        llm_task_ext["@openclaw/llm-task"]
        lobster_ext["@openclaw/lobster"]
        memory_core_ext["@openclaw/memory-core"]
        memory_lance_ext["@openclaw/memory-lancedb"]
        prose_ext["@openclaw/open-prose"]
        voice_ext["@openclaw/voice-call"]
        pair_ext["@openclaw/device-pair"]
        phone_ext["@openclaw/phone-control"]
        talk_ext["@openclaw/talk-voice"]
        thread_ext["@openclaw/thread-ownership"]
    end

    api -->|registerChannel| ChannelExtensions
    api -->|registerTool| ToolExtensions
    api -->|registerHook| ToolExtensions
    api -->|registerHttpRoute| ProviderExtensions

    style SDK fill:#fdcb6e,stroke:#ffeaa7,color:#000
    style ChannelExtensions fill:#00b894,stroke:#55efc4,color:#fff
    style ProviderExtensions fill:#533483,stroke:#a29bfe,color:#fff
    style ToolExtensions fill:#0984e3,stroke:#74b9ff,color:#fff
```

## 6. LLM Provider Integration

```mermaid
graph TB
    subgraph AgentRunner["Agent Runner"]
        model_cfg["models-config.ts<br/>Model Catalog"]
        provider_cfg["models-config.providers.ts<br/>Provider Resolution"]
        auth["model-auth.ts<br/>API Key Resolution"]
        profiles["auth-profiles.ts<br/>Multi-key Rotation"]
    end

    subgraph Protocols["API Protocols"]
        anthropic_proto["anthropic-messages"]
        openai_proto["openai-completions"]
        ollama_proto["ollama native"]
    end

    subgraph AnthropicProviders["Anthropic Protocol"]
        anthropic_p["Anthropic"]
        minimax_p["MiniMax"]
        moonshot_p["Moonshot / Kimi"]
        xiaomi_p["Xiaomi"]
        cloudflare_p["Cloudflare AI GW"]
    end

    subgraph OpenAIProviders["OpenAI-compat Protocol"]
        openai_p["OpenAI"]
        google_p["Google Gemini"]
        bedrock_p["AWS Bedrock"]
        copilot_p["GitHub Copilot"]
        openrouter_p["OpenRouter"]
        together_p["Together"]
        huggingface_p["HuggingFace"]
        venice_p["Venice"]
        doubao_p["Doubao / Volcengine"]
        mistral_p["Mistral"]
        nvidia_p["NVIDIA"]
        vllm_p["vLLM (local)"]
        litellm_p["LiteLLM Proxy"]
        vercel_p["Vercel AI GW"]
        qwen_p["Qwen"]
        kilocode_p["Kilocode"]
    end

    subgraph OllamaProvider["Ollama Protocol"]
        ollama_p["Ollama (local)"]
    end

    model_cfg --> provider_cfg
    provider_cfg --> auth --> profiles

    profiles --> anthropic_proto --> AnthropicProviders
    profiles --> openai_proto --> OpenAIProviders
    profiles --> ollama_proto --> OllamaProvider

    style AgentRunner fill:#6c5ce7,stroke:#a29bfe,color:#fff
    style Protocols fill:#636e72,stroke:#b2bec3,color:#fff
    style AnthropicProviders fill:#e17055,stroke:#fab1a0,color:#fff
    style OpenAIProviders fill:#00b894,stroke:#55efc4,color:#fff
    style OllamaProvider fill:#0984e3,stroke:#74b9ff,color:#fff
```

## 7. Data & Storage Architecture

```mermaid
graph TB
    subgraph ConfigLayer["Configuration"]
        config_yaml["~/.openclaw/config.yaml<br/>Zod-validated schema"]
        env_vars["Environment Variables<br/>(~/.profile)"]
    end

    subgraph SessionStore["Session Storage"]
        transcripts["~/.openclaw/agents/&lt;agentId&gt;/<br/>sessions/*.jsonl<br/>Per-agent transcripts"]
        session_mgr["SessionManager<br/>(@mariozechner/pi-coding-agent)"]
        delivery["Delivery tracking<br/>Disk budget + pruning"]
    end

    subgraph MemoryIndex["Memory Index"]
        sqlite["node:sqlite<br/>(Node 22+ built-in)"]
        vec["sqlite-vec<br/>Vector similarity (ANN)"]
        fts["FTS5<br/>Full-text search (BM25)"]
        hybrid["Hybrid Search<br/>Vector + Keyword + MMR"]
        watcher["File Watcher<br/>(chokidar)"]
    end

    subgraph Embeddings["Embedding Providers"]
        embed_openai["OpenAI"]
        embed_google["Google Gemini"]
        embed_mistral["Mistral"]
        embed_ollama["Ollama"]
        embed_voyage["Voyage"]
        embed_local["Local (node-llama-cpp)"]
    end

    subgraph Credentials["Credential Store"]
        creds["~/.openclaw/credentials/<br/>Encrypted, scoped"]
        runtime_snap["Runtime Snapshot"]
    end

    subgraph MediaPipeline["Media Pipeline"]
        fetch["URL Fetcher"]
        store["Content-Addressed Store"]
        image_ops["Image Ops (sharp)"]
        audio_proc["Audio Processing"]
        pdf_ext["PDF Extract (pdfjs-dist)"]
        vision["Vision / Transcription"]
    end

    config_yaml --> session_mgr
    session_mgr --> transcripts & delivery

    sqlite --> vec & fts --> hybrid
    watcher --> sqlite
    hybrid --> Embeddings

    Credentials --> runtime_snap

    fetch --> store --> image_ops & audio_proc & pdf_ext
    store --> vision

    style ConfigLayer fill:#636e72,stroke:#b2bec3,color:#fff
    style SessionStore fill:#0984e3,stroke:#74b9ff,color:#fff
    style MemoryIndex fill:#6c5ce7,stroke:#a29bfe,color:#fff
    style Embeddings fill:#533483,stroke:#a29bfe,color:#fff
    style Credentials fill:#e17055,stroke:#fab1a0,color:#fff
    style MediaPipeline fill:#00b894,stroke:#55efc4,color:#fff
```

## 8. Native Apps Architecture

```mermaid
graph TB
    subgraph SharedKit["OpenClawKit (apps/shared/)"]
        protocol["OpenClawProtocol<br/>IPC + WebSocket"]
        shared_models["Shared Data Models"]
    end

    subgraph MacApp["macOS App (apps/macos/)"]
        menubar["Menu Bar App"]
        mac_gateway["Gateway Host<br/>(embedded server)"]
        mac_ipc["IPC Bridge"]
        mac_cli["OpenClawMacCLI"]
    end

    subgraph IOSApp["iOS App (apps/ios/)"]
        chat_ui["Chat UI"]
        camera["Camera Module"]
        calendar["Calendar Module"]
        ios_gateway["Gateway Client"]
        ios_ipc["IPC Module"]
    end

    subgraph AndroidApp["Android App (apps/android/)"]
        android_ui["Kotlin UI"]
        android_gateway["Gateway Client"]
    end

    subgraph WebControlUI["Web Control UI (ui/)"]
        lit["Lit Web Components"]
        vite["Vite Build"]
        app_gw["Gateway Dashboard"]
        app_chat["Chat Interface"]
        app_channels["Channel Config"]
        app_settings["Settings Panel"]
    end

    SharedKit --> MacApp & IOSApp

    mac_gateway -->|"Hosts"| Gateway["Gateway Server"]
    ios_gateway -->|WebSocket| Gateway
    android_gateway -->|WebSocket| Gateway
    lit -->|WebSocket| Gateway

    style SharedKit fill:#fdcb6e,stroke:#ffeaa7,color:#000
    style MacApp fill:#636e72,stroke:#b2bec3,color:#fff
    style IOSApp fill:#0984e3,stroke:#74b9ff,color:#fff
    style AndroidApp fill:#00b894,stroke:#55efc4,color:#fff
    style WebControlUI fill:#e17055,stroke:#fab1a0,color:#fff
```

## 9. Routing & Session Resolution

```mermaid
flowchart TB
    Msg["Incoming Message"] --> Resolve["resolveAgentRoute()"]

    Resolve --> P1{"Peer match?<br/>binding.peer"}
    P1 -->|Yes| Agent1["Agent + Session Key"]
    P1 -->|No| P2{"Thread parent?<br/>binding.peer.parent"}

    P2 -->|Yes| Agent1
    P2 -->|No| P3{"Guild + Roles?<br/>binding.guild + roles"}

    P3 -->|Yes| Agent1
    P3 -->|No| P4{"Guild?<br/>binding.guild"}

    P4 -->|Yes| Agent1
    P4 -->|No| P5{"Team?<br/>binding.team"}

    P5 -->|Yes| Agent1
    P5 -->|No| P6{"Account?<br/>binding.account"}

    P6 -->|Yes| Agent1
    P6 -->|No| P7{"Channel?<br/>binding.channel"}

    P7 -->|Yes| Agent1
    P7 -->|No| Default["Default Agent"]

    Agent1 --> SessionKey["Build Session Key<br/>(channel:account:peer)"]
    Default --> SessionKey

    SessionKey --> Lane["Concurrency Lane<br/>(per-session queue)"]
    Lane --> Runner["runEmbeddedPiAgent()"]

    style Msg fill:#e17055,stroke:#fab1a0,color:#fff
    style Resolve fill:#6c5ce7,stroke:#a29bfe,color:#fff
    style Agent1 fill:#00b894,stroke:#55efc4,color:#fff
    style Default fill:#636e72,stroke:#b2bec3,color:#fff
    style Runner fill:#6c5ce7,stroke:#a29bfe,color:#fff
```

## 10. Deployment Options

```mermaid
graph TB
    subgraph Local["Local Deployment"]
        mac_app["macOS Menu Bar App<br/>(Gateway embedded)"]
        cli_run["CLI: openclaw gateway run"]
        daemon_run["Daemon: launchd / systemd"]
    end

    subgraph Docker["Docker Deployment"]
        dockerfile["Dockerfile"]
        compose["docker-compose.yml"]
        sandbox_img["Dockerfile.sandbox<br/>(Agent sandbox)"]
        sandbox_browser["Dockerfile.sandbox-browser"]
    end

    subgraph Cloud["Cloud Deployment"]
        fly["Fly.io<br/>(fly.toml)"]
        render["Render<br/>(render.yaml)"]
    end

    subgraph Networking2["Network Access"]
        tailscale2["Tailscale Funnel"]
        bonjour["Bonjour/mDNS<br/>(LAN discovery)"]
        https["HTTPS<br/>(custom cert)"]
    end

    Local --> Networking2
    Docker --> Cloud
    Cloud --> Networking2

    style Local fill:#6c5ce7,stroke:#a29bfe,color:#fff
    style Docker fill:#0984e3,stroke:#74b9ff,color:#fff
    style Cloud fill:#e17055,stroke:#fab1a0,color:#fff
    style Networking2 fill:#00b894,stroke:#55efc4,color:#fff
```

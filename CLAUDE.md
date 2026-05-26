# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

- Install all dependencies: `npm run install:all`
- Run backend API: `npm run dev:server`
- Build/watch WeChat mini program: `npm run dev:client`
- Build mini program once: `npm run build:client`
- Type check both apps: `npm run typecheck`
- Build backend: `npm run build --prefix server`
- Run backend only from `server/`: `npm run dev`
- Type check frontend only: `npm run typecheck --prefix client`
- Type check backend only: `npm run typecheck --prefix server`

There is no test suite configured yet.

## Runtime configuration

Backend config lives in `server/.env`; use `server/.env.example` as the template. Required values:

- `LLM_PROVIDER`: `openai`, `deepseek`, `qwen`, `moonshot`, `zhipu`, `baichuan`, `yi`, or `custom`
- `LLM_API_KEY`
- `LLM_MODEL`
- `LLM_JSON_MODE`: set to `false` if the provider does not support `response_format`
- `LLM_BASE_URL`: only for `custom` or overriding a provider endpoint
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `CORS_ORIGINS`

Frontend API base URL is controlled by `TARO_APP_API_BASE_URL`; production mini program usage requires an HTTPS backend domain configured in WeChat request allowed domains.

## Architecture

This is a Taro React TypeScript WeChat mini program plus an Express TypeScript API.

The frontend lives in `client/`. It uses Taro pages for the three product flows: idea input, generated result display, and history. `client/src/api.ts` is the only frontend HTTP boundary and returns `DirectorResult` objects from the backend. Result data generated from the home page is temporarily passed to the result page through Taro storage under `latestDirectorResult`; history detail pages load by `id`.

The backend lives in `server/`. `server/src/index.ts` wires Express, CORS, JSON parsing, `/health`, `/api`, and centralized error handling. `server/src/routes/director.ts` owns the public API routes: generate, history list, and history detail. `server/src/services/llm.ts` wraps OpenAI-compatible Chat Completions providers and validates the model response shape with Zod before data is saved. `server/src/services/supabase.ts` creates the Supabase service-role client.

The database schema is in `supabase/schema.sql`. The current `director_plans` table stores generated plans globally with `storyboard` and `camera_design` as `jsonb`.

## Known product/security gaps

- API endpoints currently have no authentication or user isolation.
- `/api/generate` has no rate limit and can consume paid LLM quota if exposed publicly.
- History is global because `director_plans` has no `user_id` column or RLS policy.
- Backend uses Supabase service role; keep it server-only.

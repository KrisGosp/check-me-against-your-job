import type { NextConfig } from "next";
import "./scripts/load-env.mjs";

const nextConfig: NextConfig = {
	agentRules: false,
	experimental: { agentUpgrade: false },
	outputFileTracingIncludes: { "/api/check": ["./docs/career*.md", "./docs/skill*.json"] },
};

export default nextConfig;

import type { NextConfig } from "next";
import "./scripts/load-env.mjs";

const nextConfig: NextConfig = {
	agentRules: false,
	experimental: { agentUpgrade: false },
};

export default nextConfig;

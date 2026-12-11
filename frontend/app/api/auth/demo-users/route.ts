export const dynamic = "force-dynamic";

import { jsonOk } from "@/lib/server/util";

// Port of backend/app/api/auth.py -> GET /api/auth/demo-users

export async function GET() {
  return jsonOk([
    {
      role: "ADMIN",
      name: "Operations Commander",
      email: "ops@aapkaaahar.in",
      organization: "Aapka Aahar Operations Tower",
      badge: "Full Logistics Control",
    },
    {
      role: "DONOR",
      name: "Vikramaditya Singhania",
      email: "banquet@crystalgrand.in",
      organization: "Grand Crystal Banquet & Convention",
      badge: "Banquet Surplus Reporting",
    },
    {
      role: "RECEIVER",
      name: "Sunita Deshmukh",
      email: "sunita@aaharmitra.org",
      organization: "Aahar Mitra Foundation (NGO A)",
      badge: "Shelter Demand Intake",
    },
    {
      role: "VOLUNTEER",
      name: "Rahul Sharma",
      email: "rahul.rescue@aahar.org",
      organization: "Rapid Courier Fleet",
      badge: "Mobile Waypoint Navigation",
    },
  ]);
}

import { one } from "@/lib/server/db";
import { jsonOk, jsonError, tokenHex } from "@/lib/server/util";

// Port of backend/app/api/auth.py -> POST /api/auth/login

const DEMO_ACCOUNTS: Record<
  string,
  {
    user_id: string;
    name: string;
    role: string;
    org_id: string | null;
    org_name: string;
  }
> = {
  "ops@aapkaaahar.in": {
    user_id: "usr-admin-01",
    name: "Operations Commander",
    role: "ADMIN",
    org_id: "org-admin-00",
    org_name: "Aapka Aahar Operations Tower (South Delhi)",
  },
  "banquet@crystalgrand.in": {
    user_id: "usr-donor-01",
    name: "Vikramaditya Singhania",
    role: "DONOR",
    org_id: "org-banquet-01",
    org_name: "Grand Crystal Banquet & Convention",
  },
  "sunita@aaharmitra.org": {
    user_id: "usr-rec-01",
    name: "Sunita Deshmukh",
    role: "RECEIVER",
    org_id: "rec-ngo-01",
    org_name: "Aahar Mitra Foundation (NGO A)",
  },
  "rahul.rescue@aahar.org": {
    user_id: "usr-vol-01",
    name: "Rahul Sharma",
    role: "VOLUNTEER",
    org_id: null,
    org_name: "Rapid Volunteer Courier Fleet",
  },
};

export async function POST(req: Request) {
  try {
    let body: any = {};
    try {
      body = await req.json();
    } catch {}

    const cleanEmail = String(body.email ?? "").trim().toLowerCase();

    // Check known demo accounts first
    if (cleanEmail && DEMO_ACCOUNTS[cleanEmail]) {
      const acc = DEMO_ACCOUNTS[cleanEmail];
      return jsonOk({
        token: `tk-aahar-${tokenHex(8)}`,
        user_id: acc.user_id,
        name: acc.name,
        email: cleanEmail,
        role: acc.role,
        organization_id: acc.org_id,
        organization_name: acc.org_name,
        message: `Welcome back, ${acc.name}! Signed in as ${acc.role}.`,
      });
    }

    // Check database users
    if (cleanEmail) {
      const user = await one<{
        id: string;
        name: string;
        email: string | null;
        role: string;
        organization_id: string | null;
        org_name: string | null;
      }>(
        `SELECT u.id, u.name, u.email, u.role, u.organization_id, o.name AS org_name
         FROM users u
         LEFT JOIN organizations o ON o.id = u.organization_id
         WHERE u.email = $1
         LIMIT 1`,
        [cleanEmail]
      );

      if (user) {
        return jsonOk({
          token: `tk-aahar-${tokenHex(8)}`,
          user_id: user.id,
          name: user.name,
          email: user.email || cleanEmail,
          role: user.role,
          organization_id: user.organization_id ?? null,
          organization_name: user.org_name ?? null,
          message: `Welcome back, ${user.name}!`,
        });
      }
    }

    // Fallback to role-based quick login if provided
    if (body.role) {
      const roleUpper = String(body.role).toUpperCase();
      for (const [email, acc] of Object.entries(DEMO_ACCOUNTS)) {
        if (acc.role === roleUpper) {
          return jsonOk({
            token: `tk-aahar-${tokenHex(8)}`,
            user_id: acc.user_id,
            name: acc.name,
            email,
            role: acc.role,
            organization_id: acc.org_id,
            organization_name: acc.org_name,
            message: `Logged in as ${acc.role} (${acc.name}).`,
          });
        }
      }
    }

    return jsonError(401, {
      detail: "Invalid credentials. Use one of the 1-Click Judge Accounts.",
    });
  } catch (e: any) {
    return jsonError(500, { detail: String(e?.message || e) });
  }
}

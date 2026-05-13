import type { Agency } from "@/lib/types";

export type Role = "agency" | "admin";

export type DemoUser = {
  email: string;
  password: string;
  name: string;
  agencyId: Agency["id"];
  role: Role;
};

/**
 * Demo user directory. In production this is a per-agency identity provider
 * (Cognito for external, Federate for internal Amazonians). Passwords here
 * are intentionally weak demo values.
 */
export const DEMO_USERS: DemoUser[] = [
  {
    email: "jeff@horizon.com",
    password: "demo",
    name: "Jeff Starr",
    agencyId: "horizon",
    role: "agency",
  },
  {
    email: "maria@northstar.com",
    password: "demo",
    name: "Maria Chen",
    agencyId: "northstar",
    role: "agency",
  },
  {
    email: "alex@axiom.com",
    password: "demo",
    name: "Alex Rivera",
    agencyId: "axiom",
    role: "agency",
  },
  {
    email: "admin@amazon.com",
    password: "demo",
    name: "Amazon Ads Admin",
    agencyId: "horizon",
    role: "admin",
  },
];

export function findUser(email: string, password: string): DemoUser | null {
  return (
    DEMO_USERS.find(
      (u) => u.email.toLowerCase() === email.toLowerCase() && u.password === password,
    ) ?? null
  );
}

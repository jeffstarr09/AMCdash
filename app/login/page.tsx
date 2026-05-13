import { redirect } from "next/navigation";
import { Car } from "lucide-react";
import { findUser } from "@/lib/users";
import { setSessionCookie, getSession } from "@/lib/session";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; from?: string }>;
}) {
  const params = await searchParams;
  const session = await getSession();
  if (session) redirect(params.from ?? "/");

  async function loginAction(formData: FormData) {
    "use server";
    const email = String(formData.get("email") ?? "");
    const password = String(formData.get("password") ?? "");
    const user = findUser(email, password);
    if (!user) redirect("/login?error=invalid");
    await setSessionCookie(user);
    redirect("/");
  }

  return (
    <main className="min-h-screen flex items-center justify-center px-6">
      <div className="card w-full max-w-md p-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-lg bg-smile flex items-center justify-center">
            <Car className="w-5 h-5 text-squid" />
          </div>
          <div>
            <h1 className="font-display text-lg font-semibold text-white leading-tight">
              AMC Dashboard
            </h1>
            <div className="text-xs text-cobalt">Automotive Intelligence</div>
          </div>
        </div>
        <form action={loginAction} className="space-y-4">
          <Field name="email" label="Work email" type="email" defaultValue="jeff@horizon.com" />
          <Field name="password" label="Password" type="password" defaultValue="demo" />
          {params.error === "invalid" && (
            <div className="text-xs text-rose-400">Invalid email or password.</div>
          )}
          <button
            type="submit"
            className="w-full bg-smile text-squid font-semibold rounded-lg py-2.5 text-sm hover:bg-smile-600 transition"
          >
            Sign in
          </button>
        </form>
        <div className="mt-6 pt-4 border-t border-squid-600 text-[11px] text-cobalt-light space-y-1">
          <div className="font-medium text-offwhite">Demo accounts (password: demo)</div>
          <div>jeff@horizon.com · Horizon Media Group</div>
          <div>maria@northstar.com · Northstar Performance</div>
          <div>alex@axiom.com · Axiom Auto Marketing</div>
          <div>admin@amazon.com · all agencies</div>
        </div>
      </div>
    </main>
  );
}

function Field({
  name,
  label,
  type,
  defaultValue,
}: {
  name: string;
  label: string;
  type: string;
  defaultValue?: string;
}) {
  return (
    <label className="block">
      <span className="text-[11px] uppercase tracking-wider text-cobalt">{label}</span>
      <input
        name={name}
        type={type}
        defaultValue={defaultValue}
        required
        className="mt-1 w-full bg-squid-900 border border-squid-600 rounded-lg px-3 py-2 text-sm text-offwhite focus:outline-none focus:border-smile"
      />
    </label>
  );
}

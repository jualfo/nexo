"use server";

import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { one } from "@/lib/db";
import { SESSION_COOKIE, sessionCookieOptions, signSession } from "@/lib/session";

const schema = z.object({
  email: z.string().email("Correo no válido"),
  password: z.string().min(1, "Escribe tu contraseña"),
  next: z.string().optional(),
});

export type LoginState = { error?: string };

export async function login(_prev: LoginState, form: FormData): Promise<LoginState> {
  const parsed = schema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  const { email, password, next } = parsed.data;
  const user = await one<{ id: number; name: string; email: string; password_hash: string }>(
    "SELECT id, name, email, password_hash FROM users WHERE email = ? LIMIT 1",
    [email.toLowerCase().trim()],
  );
  const ok = user ? await bcrypt.compare(password, user.password_hash) : false;
  if (!user || !ok) return { error: "Correo o contraseña incorrectos" };

  const token = await signSession({ uid: user.id, name: user.name, email: user.email });
  (await cookies()).set(SESSION_COOKIE, token, sessionCookieOptions);

  redirect(next && next.startsWith("/") && !next.startsWith("//") ? next : "/dia");
}

export async function logout() {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/login");
}

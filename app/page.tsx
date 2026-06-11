import { redirect } from "next/navigation";

export default function Home() {
  // Middleware + the protected layout decide whether the user lands on the
  // dashboard or is bounced to /login.
  redirect("/dashboard");
}

import type { Metadata } from "next";
import { AuthForm } from "@/components/auth-form";
export const metadata: Metadata = { title: "Customer Account" };
export default function LoginPage(){return <section className="auth-page wrap"><div className="auth-intro"><span className="eyebrow">YOUR BABALI ACCOUNT</span><h1>Your experiences,<br/><em>all in one place.</em></h1><p>Sign in to review your orders and account information. More customer features can be enabled as the platform grows.</p></div><AuthForm/></section>;}

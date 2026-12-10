import Link from "next/link";
import { LoginForm } from "@/components/login-form";
export default function Login(){return <main className="container page"><div className="panel" style={{maxWidth:500,margin:"auto"}}><span className="eyebrow">WELCOME BACK</span><h1 style={{fontSize:32}}>Sign in to Candy Store</h1><LoginForm/><p className="muted">New to Candy Store? <Link href="/register" style={{color:"var(--orange)"}}>Create an account</Link></p></div></main>}

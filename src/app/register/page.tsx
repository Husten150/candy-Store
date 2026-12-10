import Link from "next/link";
import { RegisterForm } from "@/components/register-form";
export default function Register(){return <main className="container page"><div className="panel" style={{maxWidth:500,margin:"auto"}}><span className="eyebrow">JOIN THE GOOD STUFF</span><h1 style={{fontSize:32}}>Create your account</h1><RegisterForm/><p className="muted">Already registered? <Link href="/login" style={{color:"var(--orange)"}}>Sign in</Link></p></div></main>}

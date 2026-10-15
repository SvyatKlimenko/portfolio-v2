import TransitionLink from '@/components/PageTransitions';
import Arrow from '@/components/Arrow';
import type {Metadata} from 'next';
import {PageTransitions} from '@/components/PageTransitions';
import Header from '@/components/Header';
import './globals.css';
export const metadata:Metadata={metadataBase:new URL(process.env.NEXT_PUBLIC_SITE_URL||'https://sviat-studio-portfolio-2026.cheerygrape4.chatgpt.site'),title:{default:'Sviatoslav Klymenko — WordPress & React Developer',template:'%s — Sviatoslav Klymenko'},description:'Commercial websites since 2020. Custom WordPress, React interfaces, headless CMS and thoughtful creative development.',openGraph:{title:'Sviatoslav Klymenko — Thoughtfully built.',description:'WordPress, React & the details in between.',type:'website',images:['/social.png']}};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en" data-scroll-behavior="smooth"><body><PageTransitions><TransitionLink className="skip-link" href="#main">Skip to content</TransitionLink><Header/>{children}<footer className="footer"><TransitionLink className="wordmark" href="/">sviat<span>✳</span></TransitionLink><span>Independent thinking. Thoughtful development.</span><span>© {new Date().getFullYear()} Sviatoslav Klymenko</span><TransitionLink href="#main">Back to top <Arrow direction="up"/></TransitionLink></footer></PageTransitions></body></html>}

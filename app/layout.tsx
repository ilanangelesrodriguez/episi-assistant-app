import type {Metadata} from 'next';import type {ReactNode} from 'react';import './globals.css';
export const metadata:Metadata={title:'EPISI Assistant | Orientación universitaria',description:'Asistente académico y administrativo de la EPISI UNS.'};
export default function Layout({children}:{children:ReactNode}){return <html lang="es"><body>{children}</body></html>;}

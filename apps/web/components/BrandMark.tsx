/** Shared CollectDesk monogram. Keep in sync with app/icon.svg. */
export default function BrandMark({className}:{className?:string}){
 return <svg className={className} viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><rect width="48" height="48" rx="11" fill="#202020"/><path d="M23 12h-3a12 12 0 0 0 0 24h3v-5h-3a7 7 0 0 1 0-14h3z" fill="#fafafa"/><path d="M27 12h3a12 12 0 0 1 0 24h-3v-5h3a7 7 0 0 0 0-14h-3z" style={{fill:'var(--mark-accent,#ff4d55)'}}/><path d="M20 22h10v4H20z" style={{fill:'var(--mark-accent,#ff4d55)'}}/></svg>;
}

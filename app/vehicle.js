export default function Vehicle({bike}){
 return <svg className="fleet" aria-label={bike?"Delivery bike":"Delivery truck"} role="img" viewBox="0 0 200 110">
 <defs><linearGradient id="metal" x2="0" y2="1"><stop stopColor="#fafafa"/><stop offset=".75" stopColor="#e5e6e7"/><stop offset="1" stopColor="#bbbfc3"/></linearGradient></defs>
 <ellipse cx="108" cy="101" rx="94" ry="5" fill="#000" opacity=".09"/>
 {bike?<g><path d="M42 83L75 40H107L132 64H169L150 85H77L68 57" fill="url(#metal)" stroke="#252526" strokeWidth="5"/><path d="M41 82L72 20H88M100 45H156M115 79L151 85" fill="none" strokeWidth="7" stroke="#191919"/><rect x="120" y="5" width="55" height="37" rx="4" fill="#292929"/><path d="M34 68Q45 46 71 66L61 74Z" fill="#ddd"/></g>:<g>
 <rect x="22" y="73" width="176" height="14" rx="2" fill="#232323"/>
 <rect x="74" y="9" width="125" height="63" rx="1" fill="url(#metal)" stroke="#999"/>
 <path d="M16 79V52L31 27Q33 22 65 21L69 76H60Q42 61 30 81Z" fill="url(#metal)" stroke="#96989a"/>
 <path d="M20 51L34 29H55V47Z" fill="#202226"/><path d="M24 49L36 31H50Z" fill="#49525a"/>
 <path d="M58 28V66H30V50M74 68H199" stroke="#aaa" fill="none"/>
 <path d="M12 72H26V81H12ZM18 44H23V56H18ZM46 52H55V55H46ZM79 75H112V90H79Z" fill="#343434"/>
 <path d="M17 62H26V67H17Z" fill="#fff"/>
 </g>}
 {(bike?[42,151]:[45,163]).map(x=><g key={x}><circle cx={x} cy="85" r="16" fill="#1c1c1d"/><circle cx={x} cy="85" r="10" fill="#858585" stroke="#000" strokeWidth="2"/><circle cx={x} cy="85" r="7" fill="none" stroke="#dadada" strokeWidth="3" strokeDasharray="3 2"/><circle cx={x} cy="85" r="3" fill="#363636"/></g>)}
 </svg>
}

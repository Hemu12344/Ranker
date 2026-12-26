import dns from 'node:dns'
export function configureDNS(){
 const servers=process.env.DNS_SERVERS?.split(',').map(s=>s.trim()).filter(Boolean)
 if(servers?.length)dns.setServers(servers)
}

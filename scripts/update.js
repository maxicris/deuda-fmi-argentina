import {readFile,writeFile,rename} from 'node:fs/promises'
const root='https://www.imf.org/external/np/fin/'
const date=s=>new Date(s+' UTC').toISOString().slice(0,10)
async function table(path){
 const r=await fetch(root+path,{signal:AbortSignal.timeout(30000)})
 if(!r.ok)throw Error('FMI '+r.status)
 return (await r.text()).replace(/<[^>]*>|&nbsp;/g,' ').replace(/\s+/g,' ')
}
const [b,r]=await Promise.all([table('tad/balmov2.aspx?type=TOTAL'),table('data/rms_sdrv.aspx')])
const balanceDate=date(b.match(/Movement From .*? to (\w+ \d+, \d{4})/i)[1])
const sdr=Number(b.match(/ Argentina [\d,]+ [\d,]+ [\d,]+ ([\d,]+)/)[1].replaceAll(',',''))
const rateDate=date(r.match(/(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday), (\w+ \d+, \d{4})/)[1])
const usd=Number(r.match(/SDR1 = US\$ (\d+\.\d+)/)[1])
const last=JSON.parse(await readFile('data/data.json'))
if(!(sdr>=0&&usd>0&&balanceDate>=last.balanceDate&&rateDate>=last.rateDate))throw Error('Datos inválidos o anteriores')
const capturedAt=balanceDate===last.balanceDate ? last.capturedAt : new Date().toISOString()
const data={sdr,balanceDate,usd,rateDate,capturedAt}
if(last.sdr===sdr&&last.usd===usd&&last.balanceDate===balanceDate&&last.rateDate===rateDate)process.exit(0)
await writeFile('data/data.tmp',JSON.stringify(data)+'\n')
await rename('data/data.tmp','data/data.json')
console.log(data)

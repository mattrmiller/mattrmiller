import { writeFileSync } from 'node:fs'

export function renderHeatmap({ days, updated }) {
  const day = 86400000
  const end = Date.parse(updated)
  const start = end - (364 + new Date(end).getUTCDay()) * day
  const iso = time => new Date(time).toISOString().slice(0,10)
  for (const dark of [false, true]) {
    const [bg, line, ink, muted] = dark
      ? ['#0d1117','#30363d','#f0f6fc','#a6b3c2']
      : ['#ffffff','#d0d7de','#1f2328','#52606e']
    const palette = dark ? ['#202832','#094937','#087858','#15ad7b','#47dfad']
      : ['#e7edf1','#a0ecd2','#49c59b','#138361','#04513e']
    const text = (x,y,value,size=13,color=muted,weight=500) =>
      `<text x="${x}" y="${y}" font-size="${size}" fill="${color}" font-weight="${weight}">${value}</text>`
    const square = (x,y,i) => `<rect x="${x}" y="${y}" width="11" height="11" rx="2" fill="${palette[i]}"/>`
    const cells = []
    let total = 0
    for (let time = start; time <= end; time += day) {
      const date = new Date(time)
      const n = days[iso(time)]
      const week = Math.floor((time-start)/(day*7))
      const x = 67+week*13.5
      if (date.getUTCDate() === 1 && week < 52)
        cells.push(text(x,63,date.toLocaleString('en-US',{month:'short',timeZone:'UTC'})))
      if (n == null) continue
      total += n
      cells.push(square(x,73+date.getUTCDay()*14,n===0?0:n<4?1:n<9?2:n<16?3:4))
    }
    const title = total.toLocaleString('en-US')+' contributions'
    const svg = [
      '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="214" viewBox="0 0 800 214" font-family="system-ui,sans-serif">',
      `<title>${title} from ${iso(start)} to ${updated}</title>`,
      `<rect x="1" y="1" width="798" height="212" rx="16" fill="${bg}" stroke="${line}"/>`,
      text(23,34,title,18,ink,650),text(575,33,iso(start)+' – '+updated),
      ...['Mon','Wed','Fri'].map((s,i)=>text(23,97+i*28,s)),
      ...cells,text(623,195,'Less'),...palette.map((_,i)=>square(660+i*15,185,i)),text(741,195,'More'),'</svg>',''
    ]
    writeFileSync('assets/github-heatmap'+(dark?'-dark':'')+'.svg',svg.join('\n'))
  }
}

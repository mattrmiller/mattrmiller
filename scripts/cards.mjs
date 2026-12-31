import { writeFileSync } from 'node:fs'

const escape = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const metals = { gold:['#fff2ac','#efae32','#995511'], silver:['#f3f8ff','#bfcddd','#64748b'], bronze:['#ffdbb2','#df905c','#914220'] }

export function renderCards({updated, metrics, languages, years}, trophies, includesPrivate) {
  for (const dark of [false,true]) {
    const [bg,tile,ink,muted,line,accent] = dark
      ? ['#0d1117','#161b22','#f0f6fc','#a6b3c2','#30363d','#47dfad']
      : ['#ffffff','#f6f8fa','#1f2328','#52606e','#d0d7de','#087856']
    const colors = ['#15b887','#539bf5','#a78bfa','#edaa42','#ec7799',dark?'#596576':'#ccd5df']
    const text = (x,y,str,size=14,color=muted,weight=500,anchor='start') =>
      `<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="${size}" font-weight="${weight}" fill="${color}">${escape(str)}</text>`
    const rect = (x,y,w,h,fill,r=8,stroke='none') =>
      `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}"/>`
    function save(name,height,title,parts) {
      const path = 'assets/github-'+name+(dark?'-dark':'')+'.svg'
      writeFileSync(path, [`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="${height}" viewBox="0 0 800 ${height}" font-family="system-ui, sans-serif">`,
        `<title>${escape(title)}</title>`,rect(1,1,798,height-2,bg,16,line),...parts,'</svg>',''].join('\n'))
    }

    const stats = [rect(24,22,5,22,accent,2),text(41,40,'@mattrmiller',21,ink,700),
      text(775,38,'Updated '+updated,14,muted,500,'end')]
    metrics.forEach(([name,n],i) => {
      const x = 24+i*152
      stats.push(rect(x,63,144,81,tile,10,line),text(x+13,89,name),
        text(x+13,126,n.toLocaleString('en-US')+([1,2].includes(i)?'d':''),26,accent,700))
    })
    stats.push(text(24,185,'Annual contributions',17,ink,650),
      rect(394,170,1,208,line,0),text(417,185,'Languages by code size',17,ink,650))
    const recent = years.slice(-6)
    const max = Math.max(1,...recent.map(([,n])=>n))
    recent.forEach(([year,n],i) => {
      const x = 49+i*59, h = Math.round(116*n/max)
      stats.push(rect(x-19,347-h,38,h,i===recent.length-1?accent:dark?'#24866e':'#74d8b9',4),
        text(x,338-h,n.toLocaleString('en-US'),12,ink,550,'middle'),text(x,370,year,13,muted,500,'middle'))
    })
    const slices = [...languages]
    const other = 100-languages.reduce((sum,[,p])=>sum+p,0)
    if (other > 0.05) slices.push(['Other',other])
    let offset = 0
    slices.forEach(([name,p],i) => {
      const y = 221+29*i
      const part = Math.min(p,100-offset)
      stats.push(`<circle cx="485" cy="289" r="56" fill="none" stroke="${colors[i]}" stroke-width="20" pathLength="100" stroke-dasharray="${Math.max(0,part-0.35)} 100" stroke-dashoffset="-${offset}" transform="rotate(-90 485 289)"/>`,
        rect(570,y-10,10,10,colors[i],3),text(589,y,name.length>16?name.slice(0,15)+'…':name,13,ink),
        text(775,y,p.toFixed(1)+'%',13,muted,550,'end'))
      offset += part
    })
    stats.push(rect(24,394,752,1,line,0),rect(25,413,9,9,accent,5),
      text(43,422,includesPrivate?'Public and private repositories':'Public repository metrics only',13,muted))
    save('stats',441,'Matt Miller · '+metrics.map(m=>m.join(' ')).join(', '),stats)

    const awards = ['<defs>']
    for (const [id,stops] of Object.entries(metals)) {
      awards.push(`<linearGradient id="${id}" x2="1" y2="1">${stops.map((color,i)=>`<stop offset="${i/2}" stop-color="${color}"/>`).join('')}</linearGradient>`)
    }
    awards.push('</defs>',rect(24,22,5,22,accent,2),text(41,40,'Profile trophy ranks',19,ink,700),
      text(775,39,'Based on collected totals',14,muted,500,'end'))
    trophies.forEach(([title,rank],i) => {
      const metal = rank==='★'||rank.startsWith('S')?'gold':rank.startsWith('A')?'silver':'bronze'
      awards.push(`<g transform="translate(${96+i%5*152} ${101+Math.floor(i/5)*114})">`,
        rect(-72,-42,144,105,tile,10,line),
        `<path d="M-29 -26H29V0Q29 18 0 30Q-29 18 -29 0Z" fill="url(#${metal})"/>
        <path d="M-24 -21H24V0Q24 14 0 24Q-24 14 -24 0Z" fill="none" stroke="#ffffff" stroke-opacity=".65"/>`,
        text(0,6,rank,18,'#1b2027',800,'middle'),text(0,49,title,14,ink,600,'middle'),'</g>')
    })
    save('trophies',70+Math.ceil(trophies.length/5)*114,trophies.map(t=>t.join(' ')).join(', '),awards)
  }
}

import { mkdir, writeFile } from 'node:fs/promises'
const source = 'https://fonts.googleapis.com/css2?family=Noto+Serif+SC:wght@400;500;600&display=swap'
const headers = { 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36' }
const response = await fetch(source, { headers })
if (!response.ok) throw new Error(`Font stylesheet: ${response.status}`)
let css = await response.text()
const urls = [...new Set(css.match(/https:\/\/[^)]+/g))]
await mkdir('public/fonts', { recursive: true })
let total = 0
for (let offset = 0; offset < urls.length; offset += 6) {
  await Promise.all(urls.slice(offset, offset + 6).map(async (url, i) => {
    const name = `noto-serif-sc-${offset + i}.woff2`
    const font = await fetch(url)
    if (!font.ok) throw new Error(`Font asset: ${font.status}`)
    const bytes = Buffer.from(await font.arrayBuffer())
    total += bytes.length
    await writeFile(`public/fonts/${name}`, bytes)
    css = css.replaceAll(url, `/fonts/${name}`)
  }))
}
const license = await fetch('https://raw.githubusercontent.com/notofonts/noto-cjk/main/Serif/LICENSE')
if (!license.ok) throw new Error(`Font license: ${license.status}`)
await writeFile('public/fonts/OFL.txt', await license.text())
await writeFile('public/fonts/noto-serif-sc.css', `/* Noto Serif SC; SIL Open Font License. Source: ${source} */\n${css}`)
console.log(`${urls.length} unicode subsets, ${Math.round(total / 1024)} KiB; browser loads only required subsets.`)

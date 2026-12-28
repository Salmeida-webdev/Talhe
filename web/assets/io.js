import {esc,money,num} from './charts.js';
export function download(name,content,type){let blob=content instanceof Blob?content:new Blob([content],{type});let a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}
export function parseCSV(text){
 let lines=[],row=[],cell='',quoted=false,sep=text.split('\n')[0].includes(';')?';':',';
 for(let i=0;i<text.length;i++){let c=text[i];if(c==='"'){if(quoted&&text[i+1]==='"'){cell+='"';i++}else quoted=!quoted;}else if(c===sep&&!quoted){row.push(cell);cell=''}else if((c==='\n'||c==='\r')&&!quoted){if(c==='\r'&&text[i+1]==='\n')i++;row.push(cell);if(row.some(Boolean))lines.push(row);row=[];cell=''}else cell+=c;}
 row.push(cell);if(row.some(Boolean))lines.push(row);let headers=(lines.shift()||[]).map(x=>x.replace(/^\uFEFF/,'').trim());return lines.map(r=>Object.fromEntries(headers.map((h,i)=>[h,r[i]||''])));
}
const crcTable=Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0});
function crc(a){let c=-1;for(let b of a)c=crcTable[(c^b)&255]^(c>>>8);return (c^-1)>>>0}
const encoder=new TextEncoder(),decoder=new TextDecoder();
function zip(files){
 let chunks=[],central=[],offset=0;const header=(n)=>{let a=new Uint8Array(n);return [a,new DataView(a.buffer)]};
 for(let [name,body] of Object.entries(files)){let n=encoder.encode(name),b=encoder.encode(body),c=crc(b),[h,v]=header(30);v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint32(14,c,true);v.setUint32(18,b.length,true);v.setUint32(22,b.length,true);v.setUint16(26,n.length,true);chunks.push(h,n,b);
 let [d,w]=header(46);w.setUint32(0,0x02014b50,true);w.setUint16(4,20,true);w.setUint16(6,20,true);w.setUint32(16,c,true);w.setUint32(20,b.length,true);w.setUint32(24,b.length,true);w.setUint16(28,n.length,true);w.setUint32(42,offset,true);central.push(d,n);offset+=30+n.length+b.length;
 }
 let size=central.reduce((s,x)=>s+x.length,0),[e,v]=header(22);v.setUint32(0,0x06054b50,true);v.setUint16(8,Object.keys(files).length,true);v.setUint16(10,Object.keys(files).length,true);v.setUint32(12,size,true);v.setUint32(16,offset,true);return new Blob([...chunks,...central,e],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}
export function xlsx(rows){
 let cells=rows.map((r,i)=>`<row r="${i+1}">${r.map((v,j)=>typeof v==='number'?`<c r="${String.fromCharCode(65+j)}${i+1}"><v>${v}</v></c>`:`<c r="${String.fromCharCode(65+j)}${i+1}" t="inlineStr"><is><t>${esc(v)}</t></is></c>`).join('')}</row>`).join('');
 return zip({'[Content_Types].xml':'<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
 '_rels/.rels':'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
 'xl/workbook.xml':'<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Talhe" sheetId="1" r:id="rId1"/></sheets></workbook>',
 'xl/_rels/workbook.xml.rels':'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>',
 'xl/worksheets/sheet1.xml':`<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${cells}</sheetData></worksheet>`});
}
export async function readXlsx(file){
 let bytes=new Uint8Array(await file.arrayBuffer()),v=new DataView(bytes.buffer),end=-1;
 for(let i=bytes.length-22;i>=Math.max(0,bytes.length-65557);i--)if(v.getUint32(i,true)===0x06054b50){end=i;break}
 if(end<0)throw Error('Planilha inválida');let pos=v.getUint32(end+16,true),count=v.getUint16(end+10,true),files={};
 for(let i=0;i<count;i++){if(v.getUint32(pos,true)!==0x02014b50)throw Error('Arquivo inválido');let method=v.getUint16(pos+10,true),size=v.getUint32(pos+20,true),nl=v.getUint16(pos+28,true),el=v.getUint16(pos+30,true),cl=v.getUint16(pos+32,true),off=v.getUint32(pos+42,true),name=decoder.decode(bytes.slice(pos+46,pos+46+nl));pos+=46+nl+el+cl;
 if(!['xl/sharedStrings.xml','xl/worksheets/sheet1.xml'].includes(name))continue;
 let start=off+30+v.getUint16(off+26,true)+v.getUint16(off+28,true),part=bytes.slice(start,start+size);
 if(method===8){let stream=new Blob([part]).stream().pipeThrough(new DecompressionStream('deflate-raw'));part=new Uint8Array(await new Response(stream).arrayBuffer())}else if(method!==0)throw Error('Compressão não suportada');files[name]=decoder.decode(part);
 }
 let parser=new DOMParser(),shared=files['xl/sharedStrings.xml']?[...parser.parseFromString(files['xl/sharedStrings.xml'],'application/xml').querySelectorAll('si')].map(x=>x.textContent):[];
 let doc=parser.parseFromString(files['xl/worksheets/sheet1.xml']||'','application/xml'),rows=[...doc.querySelectorAll('row')].map(r=>{let a=[];for(let c of r.querySelectorAll('c')){let col=(c.getAttribute('r')||'A').match(/[A-Z]+/)?.[0]||'A',j=0;for(let ch of col)j=j*26+ch.charCodeAt(0)-64;let val=c.querySelector('v')?.textContent||c.querySelector('is')?.textContent||'';a[j-1]=c.getAttribute('t')==='s'?shared[Number(val)]||'':val;}return a});let h=rows.shift()||[];return rows.map(r=>Object.fromEntries(h.map((k,i)=>[k,r[i]||''])));
}
export function csv(rows){return rows.map(r=>r.map(v=>{let s=String(v??'');if(typeof v==='string'&&/^[=+@\-\t\r]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'}).join(';')).join('\r\n')}
export function pdfReport(title,tenant,kpis,months){
 const ascii=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^\x20-\x7e]/g,' ').replace(/[\\()]/g,'\\$&');
 let stream='0.14 0.11 0.17 rg 0 740 612 52 re f\n';
 const text=(x,y,size,s,color='0.14 0.11 0.17')=>`${color} rg BT /F1 ${size} Tf 1 0 0 1 ${x} ${y} Tm (${ascii(s)}) Tj ET\n`;
 stream+=text(32,758,22,'Talhe','1 1 1')+text(32,710,21,title)+text(32,689,11,tenant+' | Dados sinteticos');
 let labels=[['Receita liquida',money(kpis.revenue)],['Lucro bruto',money(kpis.profit)],['Pedidos',num(kpis.orders)],['Margem',num(kpis.margin)+'%']];
 labels.forEach(([a,b],i)=>{let x=32+(i%2)*280,y=640-Math.floor(i/2)*55;stream+='0.96 0.94 0.92 rg '+x+' '+(y-15)+' 260 47 re f\n'+text(x+10,y+13,10,a)+text(x+10,y-3,15,b)});
 stream+=text(32,510,15,'Evolucao mensal');let max=Math.max(1,...months.map(m=>m.value));months.forEach((m,i)=>{let w=540/Math.max(1,months.length),h=m.value/max*220,x=32+i*w;stream+='0.79 0.21 0.15 rg '+x+' 260 '+Math.max(1,w-3)+' '+h+' re f\n';if(i%3===0)stream+=text(x,245,8,m.name)});
 stream+=text(32,50,9,'Desenvolvido por LMX Solucoes Digitais/Segundo Almeida');
 let objs=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',`<< /Length ${stream.length} >>\nstream\n${stream}endstream`];
 let out='%PDF-1.4\n',offsets=[0];objs.forEach((o,i)=>{offsets.push(out.length);out+=(i+1)+' 0 obj\n'+o+'\nendobj\n'});let xref=out.length;out+='xref\n0 6\n0000000000 65535 f \n'+offsets.slice(1).map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF';return out;
}

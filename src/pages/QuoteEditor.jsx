import React, {useState} from 'react'
import { products } from '../data/mockData'

export default function QuoteEditor(){
  const [lines, setLines] = useState([])

  function addLine(product){
    setLines(prev=>[...prev,{ sku: product.sku, name: product.name, qty:1, unitPrice: product.price }])
  }

  function updateQty(i, val){
    const copy = [...lines]; copy[i].qty = Number(val); setLines(copy)
  }

  const subtotal = lines.reduce((s,l)=>s + l.qty * l.unitPrice,0)

  return (
    <div className="page quote-editor">
      <div className="page-header"><h2>Quote Editor</h2></div>

      <div className="quote-shell">
        <aside className="panel product-palette">
          <h4>Pick Material</h4>
          {products.map(p=> (
            <div key={p.sku} className="palette-item">
              <div className="thumb-sm" style={{backgroundImage:`url(${p.image})`}} />
              <div className="p-meta"><div>{p.name}</div><div className="muted">{p.sku}</div></div>
              <div><button className="btn ghost" onClick={()=>addLine(p)}>Add</button></div>
            </div>
          ))}
        </aside>

        <section className="panel quote-area">
          <h4>Lines</h4>
          <table className="quote-table">
            <thead><tr><th>Item</th><th>Qty</th><th>Unit</th><th>Unit Price</th><th>Total</th></tr></thead>
            <tbody>
              {lines.map((l,i)=> (
                <tr key={i}><td>{l.name}</td><td><input value={l.qty} onChange={e=>updateQty(i,e.target.value)} style={{width:60}}/></td><td>m2</td><td>${l.unitPrice}</td><td>${l.qty*l.unitPrice}</td></tr>
              ))}
            </tbody>
          </table>

          <div className="quote-summary">Subtotal: <strong>${subtotal}</strong></div>
          <div style={{marginTop:12}}>
            <button className="btn primary">Save Quote</button>
            <button className="btn">Send Quote</button>
          </div>
        </section>
      </div>
    </div>
  )
}

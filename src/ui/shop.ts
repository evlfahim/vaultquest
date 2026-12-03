import { SHOP_ITEMS, itemLevel, itemCost, buyItem, type MetaState } from '../core/meta'

export class Shop {
  private goldEl: HTMLElement
  private listEl: HTMLElement
  private meta: MetaState
  private onChange: () => void

  constructor(root: HTMLElement, meta: MetaState, onChange: () => void) {
    this.meta = meta
    this.onChange = onChange
    root.innerHTML = `
      <div class="shop-head"><span>Shop</span><span class="shop-gold"></span></div>
      <div class="shop-list"></div>
    `
    this.goldEl = root.querySelector('.shop-gold')!
    this.listEl = root.querySelector('.shop-list')!
  }

  setMeta(meta: MetaState): void {
    this.meta = meta
  }

  update(): void {
    this.goldEl.textContent = `${this.meta.gold}g`
    this.listEl.innerHTML = ''
    for (const item of SHOP_ITEMS) {
      const level = itemLevel(this.meta, item.id)
      const maxed = level >= item.maxLevel
      const cost = itemCost(item, level)
      const row = document.createElement('div')
      row.className = 'shop-item'
      const info = document.createElement('div')
      info.className = 'shop-item-info'
      info.innerHTML = `<strong>${item.name}</strong><span>${item.description}</span><em>Lv ${level}/${item.maxLevel}</em>`
      const btn = document.createElement('button')
      btn.className = 'shop-buy'
      btn.textContent = maxed ? 'MAX' : `${cost}g`
      btn.disabled = maxed || this.meta.gold < cost
      btn.addEventListener('click', () => {
        const res = buyItem(this.meta, item.id)
        if (res.ok) this.onChange()
        this.update()
      })
      row.appendChild(info)
      row.appendChild(btn)
      this.listEl.appendChild(row)
    }
  }
}

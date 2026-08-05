import { useMemo, useRef, useState, type ComponentType, type FormEvent } from 'react'
import { Barcode, Boxes, Building2, Check, CircleAlert, Download, Eye, FileText, ImageUp, Info, Layers3, LoaderCircle, Minus, MoreVertical, PackagePlus, Pencil, Plus, Printer, RefreshCcw, Save, Settings, Star, Trash2, Truck, X } from 'lucide-react'
import { formatMoney, sendJson } from '../lib/api'
import { PromptDialog } from '../components/PromptDialog'
import { barcodeBits, barcodeSvg, categoryPrefix, makeBarcode } from '../lib/barcode'

const tabs = [
  ['info', 'Product Information', PackagePlus], ['pricing', 'Pricing & Inventory', Boxes],
  ['barcode', 'Barcode & Identification', Barcode], ['variants', 'Units & Variants', Layers3],
  ['supplier', 'Supplier', Truck], ['details', 'More Details', FileText],
] as const

type Form = {
  name:string; shortName:string; sku:string; hsnCode:string; category:string; brand:string;
  productType:string; unit:string; description:string; image:string; model:string; color:string;
  warranty:string; weight:string; dimensions:string; country:string; manufacturer:string;
  status:string; tags:string; price:string; cost:string; stock:string; location:string;
  supplierId:string; reorderLevel:string; reorderQuantity:string; trackStock:boolean; allowNegative:boolean;
  barcode:string; barcodeMode:string; barcodeType:string; labelTemplate:string; labelSize:string; labelCopies:string;
  internalReference:string; taxRate:string; taxType:string; priceIncludesTax:boolean; mrp:string; costingMethod:string;
  hasVariants:boolean; trackVariantStock:boolean; variantPricing:boolean; uniqueVariantSku:boolean
  supplierName:string; supplierContact:string; supplierPhone:string; supplierAltPhone:string; supplierEmail:string;
  supplierTin:string; supplierAddress:string; supplierCity:string; supplierCountry:string; paymentTerms:string;
  supplierCurrency:string; defaultPriceList:string; supplierNotes:string; supplierLeadTime:string;
  supplierRating:string; supplierReliability:string
  condition:string; serialized:boolean; trackable:boolean; shelfLife:string; shelfLifeUnit:string; expiryTracking:boolean;
  manufacturerPartNumber:string; manufactureYear:string; highlights:string; incomeAccount:string; cogsAccount:string;
  taxCategory:string; expenseAccount:string; allowSale:boolean; allowPurchase:boolean; allowDiscount:boolean;
  allowReturn:boolean; featured:boolean; requiresWarranty:boolean; webVisibility:string; sortOrder:string; internalNotes:string
}

const initial = (category = ''): Form => ({
  name:'', shortName:'', sku:'', hsnCode:'', category, brand:'', productType:'Stock Item', unit:'Piece',
  description:'', image:'', model:'', color:'', warranty:'', weight:'', dimensions:'', country:'Rwanda',
  manufacturer:'', status:'ACTIVE', tags:'', price:'', cost:'', stock:'', location:'Main Warehouse',
  supplierId:'', reorderLevel:'5', reorderQuantity:'30', trackStock:true, allowNegative:false, barcode:'', barcodeMode:'auto',
  barcodeType:'EAN-13', labelTemplate:'default', labelSize:'40 × 25 mm', labelCopies:'1', internalReference:'',
  taxRate:'18', taxType:'VAT', priceIncludesTax:false, mrp:'', costingMethod:'FIFO', hasVariants:true,
  trackVariantStock:true, variantPricing:true, uniqueVariantSku:false,
  supplierName:'', supplierContact:'', supplierPhone:'', supplierAltPhone:'', supplierEmail:'', supplierTin:'',
  supplierAddress:'', supplierCity:'Kigali', supplierCountry:'Rwanda', paymentTerms:'30 Days', supplierCurrency:'RWF',
  defaultPriceList:'Default Purchase Price List', supplierNotes:'', supplierLeadTime:'5', supplierRating:'4', supplierReliability:'High',
  condition:'New', serialized:false, trackable:true, shelfLife:'12', shelfLifeUnit:'Months', expiryTracking:false,
  manufacturerPartNumber:'', manufactureYear:String(new Date().getFullYear()), highlights:'', incomeAccount:'Sales of Goods',
  cogsAccount:'Cost of Goods Sold', taxCategory:'Standard Rated (18%)', expenseAccount:'Purchases', allowSale:true,
  allowPurchase:true, allowDiscount:true, allowReturn:true, featured:false, requiresWarranty:false,
  webVisibility:'Visible', sortOrder:'0', internalNotes:'',
})

export function ProductCreatePage({ categories, suppliers, close, saved }: { categories:any[]; suppliers:any[]; close:()=>void; saved:()=>void }) {
  const [active, setActive] = useState<(typeof tabs)[number][0]>('info')
  const [form, setForm] = useState<Form>(() => initial(categories[0]?.key || ''))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const set = <K extends keyof Form>(key:K, value:Form[K]) => setForm(current => ({ ...current, [key]:value }))
  const barcode = useMemo(() => makeBarcode(form.category), [form.category])
  const required = [form.name, form.sku, form.category, form.productType, form.unit, form.price, form.location, form.status]
  const completed = required.filter(Boolean).length
  const progress = Math.round(completed / required.length * 100)

  async function submit(mode:'DRAFT'|'ACTIVE', addAnother = false) {
    if (!form.name || !form.category || (mode === 'ACTIVE' && !form.price)) {
      setError('Product name, category and selling price are required before activation.'); setActive(!form.name || !form.category ? 'info' : 'pricing'); return
    }
    setBusy(true); setError('')
    try {
      let supplierId = form.supplierId || null
      if (!supplierId && form.supplierName.trim()) {
        const created = await sendJson<{id?:string}>('/api/suppliers', 'POST', {
          name: form.supplierName.trim(), contact: form.supplierContact.trim(),
          phone: form.supplierPhone.trim(), email: form.supplierEmail.trim(),
        })
        supplierId = created.id || null
      }
      await sendJson('/api/products', 'POST', {
        ...form, barcode:form.barcode || barcode, status:mode, price:Number(form.price || 0), cost:Number(form.cost || 0),
        stock:Number(form.stock || 0), reorderLevel:Number(form.reorderLevel || 5), supplierId,
      })
      saved()
      if (addAnother) { setForm(initial(categories[0]?.key || '')); setActive('info') } else close()
    } catch (issue:any) { setError(issue.message) } finally { setBusy(false) }
  }

  return <div className="product-create fixed inset-0 z-50 overflow-y-auto bg-slate-50 text-slate-950">
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 px-5 py-4 backdrop-blur-xl">
      <div className="mx-auto flex max-w-[1540px] flex-wrap items-start justify-between gap-4">
        <div><div className="mb-2 flex items-center gap-2 text-[10px] font-bold text-slate-500"><span>Inventory</span><span>›</span><span>Products</span><span>›</span><span className="text-slate-800">Add New Product</span></div><h1 className="text-[26px] font-extrabold tracking-[-.035em]">Add New Product</h1><p className="mt-1 text-xs font-medium text-slate-500">Fill in the information below to add a new product to your inventory.</p></div>
        <SaveActions busy={busy} close={close} draft={() => submit('DRAFT')} another={() => submit('ACTIVE', true)} save={() => submit('ACTIVE')}/>
      </div>
    </header>

    <main className="mx-auto max-w-[1540px] px-5 pb-24 pt-3">
      <nav className="product-create-tabs overflow-x-auto border-b border-slate-200"><div className="flex min-w-max justify-between">{tabs.map(([id,label,Icon]) => <button key={id} onClick={() => setActive(id)} className={`flex min-h-12 items-center gap-2 border-b-2 px-4 text-[11px] font-bold ${active === id ? 'border-emerald-700 text-emerald-700' : 'border-transparent text-slate-500 hover:text-slate-900'}`}><Icon size={14}/>{label}{id === 'pricing' && !form.price && <CircleAlert size={13} className="text-orange-500"/>}</button>)}</div></nav>
      {error && <div className="mt-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-xs font-bold text-red-700">{error}</div>}
      <div className="mt-4">
        {active === 'info' && <Information form={form} set={set} categories={categories} barcode={barcode}/>} 
        {active === 'pricing' && <Pricing form={form} set={set}/>} 
        {active === 'barcode' && <BarcodeIdentification form={form} set={set} generated={barcode}/>} 
        {active === 'variants' && <UnitsVariants form={form} set={set}/>} 
        {active === 'supplier' && <SupplierWorkspace form={form} set={set} suppliers={suppliers}/>} 
        {active === 'details' && <MoreDetailsWorkspace form={form} set={set}/>}
      </div>
    </main>

    <footer className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 px-5 py-3 backdrop-blur-xl"><div className="mx-auto flex max-w-[1540px] flex-wrap items-center justify-between gap-4"><div className="min-w-[260px]"><div className="flex justify-between text-[9px] font-bold text-slate-600"><span>Required fields completed: {completed} of {required.length}</span><span>{progress}%</span></div><div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-emerald-700 transition-all" style={{width:`${progress}%`}}/></div></div><SaveActions busy={busy} close={close} draft={() => submit('DRAFT')} another={() => submit('ACTIVE',true)} save={() => submit('ACTIVE')}/></div></footer>
  </div>
}

function Information({ form, set, categories, barcode }: { form:Form; set:<K extends keyof Form>(key:K,value:Form[K])=>void; categories:any[]; barcode:string }) {
  const fileInput = useRef<HTMLInputElement>(null)
  function image(file?:File) { if (!file) return; if (file.size > 5*1024*1024) return; const reader = new FileReader(); reader.onload = () => set('image', String(reader.result)); reader.readAsDataURL(file) }
  const category = categories.find(item => item.key === form.category)
  return <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_350px]">
    <div className="space-y-4">
      <Panel title="Basic Information"><div className="grid gap-5 lg:grid-cols-[220px_minmax(0,1fr)]">
        <div><p className="mb-2 text-[10px] font-bold text-slate-600">Product Images</p><div role="button" tabIndex={0} onKeyDown={event => (event.key==='Enter'||event.key===' ')&&fileInput.current?.click()} onClick={() => fileInput.current?.click()} onDragOver={event => event.preventDefault()} onDrop={event => {event.preventDefault();image(event.dataTransfer.files[0])}} className="grid h-52 w-full cursor-pointer place-items-center overflow-hidden rounded-md border border-dashed border-slate-300 bg-slate-50 text-center text-slate-700 shadow-inner transition hover:border-emerald-500 hover:bg-emerald-50/40 focus:outline-none focus:ring-4 focus:ring-emerald-700/10">{form.image ? <img src={form.image} alt="Preview" className="size-full object-contain p-3"/> : <div><span className="mx-auto grid size-10 place-items-center rounded-full bg-emerald-50 text-emerald-700"><ImageUp size={20}/></span><b className="mt-3 block text-[10px] text-slate-800">Drag & drop images here</b><span className="my-2 block text-[9px] text-slate-400">or</span><span className="inline-flex rounded-md border border-emerald-200 bg-white px-3 py-2 text-[10px] font-bold text-emerald-800 shadow-sm">Upload Image</span><p className="mt-3 text-[8px] font-medium text-slate-500">PNG, JPG up to 5MB</p></div>}</div><input ref={fileInput} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={event => image(event.target.files?.[0])}/><div className="mt-3 grid grid-cols-5 gap-2">{[0,1,2,3].map(value => <div key={value} className="grid h-11 place-items-center overflow-hidden rounded-md border border-slate-200 bg-white">{form.image ? <img src={form.image} alt="" className="size-full object-cover"/> : <ImageUp size={13} className="text-slate-300"/>}</div>)}<div className="grid h-11 place-items-center rounded-md border border-slate-200 bg-white text-[9px] font-bold text-slate-500">+3</div></div></div>
        <div className="grid content-start gap-3 sm:grid-cols-2"><Field label="Product Name" required><TextInput value={form.name} onChange={value => set('name',value)}/></Field><Field label="Short Name"><TextInput value={form.shortName} onChange={value => set('shortName',value)}/></Field><Field label="SKU" required><TextInput value={form.sku} onChange={value => set('sku',value)}/></Field><Field label="HSN Code"><TextInput value={form.hsnCode} onChange={value => set('hsnCode',value)}/></Field><Field label="Category" required><Select value={form.category} onChange={value => set('category',value)} options={categories.map(item => [item.key,item.name])}/><p className="mt-1 text-[8px] text-slate-500">Prefix: {categoryPrefix(form.category)}</p></Field><Field label="Brand"><TextInput value={form.brand} onChange={value => set('brand',value)}/></Field><Field label="Product Type" required><Select value={form.productType} onChange={value => set('productType',value)} options={['Stock Item','Service','Non-stock Item'].map(value => [value,value])}/></Field><Field label="Unit of Measure" required><Select value={form.unit} onChange={value => set('unit',value)} options={['Piece','Pack','Box','Carton','Kilogram','Litre'].map(value => [value,value])}/></Field></div>
      </div><Field label="Description"><textarea value={form.description} onChange={event => set('description',event.target.value.slice(0,500))} className="control mt-1.5 min-h-24 resize-none" placeholder="Describe the product and its key features."/><p className="mt-1 text-right font-mono text-[8px] text-slate-400">{form.description.length} / 500</p></Field></Panel>
      <Panel title="Additional Information"><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"><Field label="Model"><TextInput value={form.model} onChange={value => set('model',value)}/></Field><Field label="Color"><TextInput value={form.color} onChange={value => set('color',value)}/></Field><Field label="Warranty"><TextInput value={form.warranty} onChange={value => set('warranty',value)}/></Field><Field label="Weight"><TextInput value={form.weight} onChange={value => set('weight',value)}/></Field><Field label="Dimensions"><TextInput value={form.dimensions} onChange={value => set('dimensions',value)}/></Field><Field label="Country of Origin"><TextInput value={form.country} onChange={value => set('country',value)}/></Field><Field label="Manufacturer"><TextInput value={form.manufacturer} onChange={value => set('manufacturer',value)}/></Field><Field label="Status"><Select value={form.status} onChange={value => set('status',value)} options={[['ACTIVE','Active'],['INACTIVE','Inactive']]}/></Field><div className="sm:col-span-2 lg:col-span-4"><Field label="Tags"><TextInput value={form.tags} onChange={value => set('tags',value)} placeholder="Select or create tags..."/></Field></div></div></Panel>
    </div>
    <aside className="space-y-4"><Panel title="Quick Preview"><div className="text-center"><div className="mx-auto grid h-36 w-44 place-items-center overflow-hidden rounded-lg bg-slate-50">{form.image ? <img src={form.image} alt="" className="size-full object-contain"/> : <PackagePlus size={42} className="text-slate-300"/>}</div><h3 className="mt-4 text-base font-extrabold">{form.name || 'Product Name'}</h3><div className="mt-3 space-y-2 text-[10px] text-slate-500"><p>SKU: <b className="font-mono text-slate-800">{form.sku || 'Not assigned'}</b></p><p>Category: <b className="text-slate-800">{category?.name || 'Not selected'}</b></p><p>Unit: <b className="text-slate-800">{form.unit}</b></p></div><div className="mt-5 border-t border-dashed border-slate-200 pt-4 text-[10px] font-bold text-emerald-700">Barcode will be generated automatically</div></div></Panel><Panel title="Category Information"><div className="grid grid-cols-2 gap-3 text-[10px]"><Meta label="Category" value={category?.name || 'Not selected'}/><Meta label="Category Prefix" value={categoryPrefix(form.category)}/><Meta label="Next Sequence" value="00532"/><Meta label="Barcode" value={barcode}/></div><div className="mt-4 flex gap-3 rounded-md bg-emerald-50 p-4 text-[10px] leading-5 text-emerald-900"><Info size={16} className="mt-0.5 shrink-0"/><span>Products in this category start with prefix {categoryPrefix(form.category)}, followed by a unique sequence number.</span></div></Panel></aside>
  </div>
}

function MoreDetailsWorkspace({ form, set }: {
  form: Form
  set: <K extends keyof Form>(key: K, value: Form[K]) => void
}) {
  const fileInput = useRef<HTMLInputElement>(null)
  const [documents, setDocuments] = useState<{name:string;size:string;type:string}[]>([])
  const [customFields, setCustomFields] = useState<{id:number;name:string;value:string}[]>([])

  function addFiles(files: FileList | null) {
    if (!files) return
    const added = Array.from(files).map(file => ({
      name:file.name,
      size:file.size > 1024 * 1024 ? `${(file.size / 1024 / 1024).toFixed(1)} MB` : `${Math.ceil(file.size / 1024)} KB`,
      type:file.name.split('.').pop()?.toUpperCase() || 'FILE',
    }))
    setDocuments(current => [...current, ...added])
  }

  function addCustomField() {
    setCustomFields(current => [...current, { id:Date.now(), name:'', value:'' }])
  }

  return (
    <div className="more-details-workspace grid gap-5 xl:grid-cols-[minmax(0,1.65fr)_minmax(330px,.9fr)]">
      <div className="space-y-5">
        <section className="details-card">
          <DetailsHeading title="Product Details" description="Add operational and compliance information about this product."/>
          <div className="details-grid">
            <Field label="Product Type"><Select value={form.productType} onChange={value => set('productType', value)} options={['Physical Product','Stock Item','Service','Non-stock Item'].map(value => [value,value])}/></Field>
            <Field label="Condition"><Select value={form.condition} onChange={value => set('condition', value)} options={['New','Used — Like New','Refurbished','Used'].map(value => [value,value])}/></Field>
            <Switch label="Is Serialized" note="Track individual serial numbers" value={form.serialized} onChange={value => set('serialized', value)}/>
            <Switch label="Is Trackable" note="Track stock for this product" value={form.trackable} onChange={value => set('trackable', value)}/>
            <Field label="Country of Origin"><Select value={form.country} onChange={value => set('country', value)} options={['Rwanda','China','Kenya','Uganda','Tanzania','United Arab Emirates','India'].map(value => [value,value])}/></Field>
            <Field label="HS Code (Optional)"><TextInput value={form.hsnCode} onChange={value => set('hsnCode', value)} placeholder="8443.32.10"/></Field>
            <Field label="Shelf Life (Optional)"><div className="details-inline-input"><TextInput type="number" value={form.shelfLife} onChange={value => set('shelfLife', value)}/><Select value={form.shelfLifeUnit} onChange={value => set('shelfLifeUnit', value)} options={['Days','Weeks','Months','Years'].map(value => [value,value])}/></div></Field>
            <Switch label="Expiry Tracking" note="Notify before expiration" value={form.expiryTracking} onChange={value => set('expiryTracking', value)}/>
            <Field label="Manufacturer"><TextInput value={form.manufacturer} onChange={value => set('manufacturer', value)}/></Field>
            <Field label="Manufacturer Part Number (MPN)"><TextInput value={form.manufacturerPartNumber} onChange={value => set('manufacturerPartNumber', value)} placeholder="Manufacturer reference"/></Field>
            <Field label="Year of Manufacture (Optional)"><TextInput type="number" value={form.manufactureYear} onChange={value => set('manufactureYear', value)}/></Field>
          </div>
          <div className="mt-5"><Field label="Product Highlights (Optional)"><textarea value={form.highlights} onChange={event => set('highlights', event.target.value.slice(0,500))} className="control min-h-24 resize-none" placeholder="Summarize the most important product features..."/><p className="details-counter">{form.highlights.length} / 500</p></Field></div>
        </section>

        <section className="details-card">
          <DetailsHeading title="Accounting & Tax" description="Configure the accounts and tax treatment used in financial reporting."/>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <Field label="Income Account"><Select value={form.incomeAccount} onChange={value => set('incomeAccount', value)} options={['Sales of Goods','Service Revenue','Other Income'].map(value => [value,value])}/></Field>
            <Field label="COGS Account"><Select value={form.cogsAccount} onChange={value => set('cogsAccount', value)} options={['Cost of Goods Sold','Direct Materials','Purchases'].map(value => [value,value])}/></Field>
            <Field label="Tax Category"><Select value={form.taxCategory} onChange={value => set('taxCategory', value)} options={['Standard Rated (18%)','Zero Rated (0%)','Exempt','Out of Scope'].map(value => [value,value])}/></Field>
            <Field label="Default Expense Account"><Select value={form.expenseAccount} onChange={value => set('expenseAccount', value)} options={['Purchases','Inventory Expense','Operating Expense'].map(value => [value,value])}/></Field>
          </div>
        </section>

        <section className="details-card">
          <DetailsHeading title="Additional Settings" description="Control how this product behaves across sales, purchasing and your storefront."/>
          <div className="settings-grid">
            <Switch label="Allow sale" note="Product can be sold to customers" value={form.allowSale} onChange={value => set('allowSale', value)}/>
            <Switch label="Allow return" note="Product can be returned by customers" value={form.allowReturn} onChange={value => set('allowReturn', value)}/>
            <Switch label="Allow purchase" note="Product can be purchased from suppliers" value={form.allowPurchase} onChange={value => set('allowPurchase', value)}/>
            <Switch label="Is featured product" note="Show as featured in web store" value={form.featured} onChange={value => set('featured', value)}/>
            <Switch label="Allow discount" note="Allow discounts on this product" value={form.allowDiscount} onChange={value => set('allowDiscount', value)}/>
            <Switch label="Requires warranty" note="This product comes with warranty" value={form.requiresWarranty} onChange={value => set('requiresWarranty', value)}/>
            <Field label="Web Store Visibility"><Select value={form.webVisibility} onChange={value => set('webVisibility', value)} options={[['Visible','Visible'],['Hidden','Hidden'],['Members Only','Members Only']]}/><p className="details-help">Choose whether customers can discover this product online.</p></Field>
            <Field label="Sort Order"><TextInput type="number" value={form.sortOrder} onChange={value => set('sortOrder', value)}/><p className="details-help">Lower values display first.</p></Field>
          </div>
        </section>
      </div>

      <aside className="space-y-5">
        <section className="details-card">
          <div className="flex items-start justify-between gap-3"><DetailsHeading title="Custom Fields" description="Add business-specific information for this product."/><button type="button" onClick={addCustomField} className="details-outline-button"><Plus size={14}/> Add Field</button></div>
          {customFields.length === 0 ? <div className="custom-empty"><Layers3 size={42}/><b>No custom fields added yet.</b><p>Create fields for specifications unique to your business.</p></div> :
            <div className="mt-5 space-y-3">{customFields.map(field => <div key={field.id} className="custom-field-row"><input value={field.name} onChange={event => setCustomFields(current => current.map(item => item.id === field.id ? {...item,name:event.target.value}:item))} placeholder="Field name"/><input value={field.value} onChange={event => setCustomFields(current => current.map(item => item.id === field.id ? {...item,value:event.target.value}:item))} placeholder="Value"/><button onClick={() => setCustomFields(current => current.filter(item => item.id !== field.id))}><Trash2 size={14}/></button></div>)}</div>}
        </section>

        <section className="details-card">
          <DetailsHeading title="Documents & Attachments" description="Upload manuals, certificates, brochures or warranty documents."/>
          <div role="button" tabIndex={0} onClick={() => fileInput.current?.click()} onDragOver={event => event.preventDefault()} onDrop={event => {event.preventDefault();addFiles(event.dataTransfer.files)}} className="document-dropzone">
            <Download size={24}/><b>Drag & drop files here</b><span>or</span><strong>Browse Files</strong><small>PDF, JPG, PNG, DOC, DOCX · Maximum 8MB</small>
          </div>
          <input ref={fileInput} type="file" multiple className="hidden" accept=".pdf,.jpg,.jpeg,.png,.doc,.docx" onChange={event => addFiles(event.target.files)}/>
          {documents.length > 0 && <div className="document-list">{documents.map((document,index) => <div key={`${document.name}-${index}`}><span className="document-type">{document.type}</span><b>{document.name}</b><small>{document.size}</small><button onClick={() => setDocuments(current => current.filter((_,itemIndex) => itemIndex !== index))}><Trash2 size={14}/></button></div>)}</div>}
        </section>

        <section className="details-card">
          <DetailsHeading title="Internal Notes" description="Private information visible only to authorized team members."/>
          <textarea value={form.internalNotes} onChange={event => set('internalNotes', event.target.value.slice(0,500))} className="control mt-4 min-h-32 resize-none" placeholder="Add internal handling, procurement or sales notes..."/>
          <p className="details-counter">{form.internalNotes.length} / 500</p>
        </section>
      </aside>
    </div>
  )
}

function DetailsHeading({title,description}:{title:string;description:string}) {
  return <div className="details-heading"><h2>{title}</h2><p>{description}</p></div>
}

function SupplierWorkspace({ form, set, suppliers }: {
  form: Form
  set: <K extends keyof Form>(key: K, value: Form[K]) => void
  suppliers: any[]
}) {
  const rating = Math.max(0, Math.min(5, Number(form.supplierRating || 0)))
  const selected = suppliers.find(item => String(item.id) === form.supplierId)

  function chooseSupplier(id: string) {
    const supplier = suppliers.find(item => String(item.id) === id)
    set('supplierId', id)
    if (!supplier) return
    set('supplierName', supplier.name || '')
    set('supplierContact', supplier.contact || '')
    set('supplierPhone', supplier.phone || '')
    set('supplierEmail', supplier.email || '')
    set('supplierAddress', supplier.address || '')
    set('supplierCity', supplier.city || 'Kigali')
    set('supplierCountry', supplier.country || 'Rwanda')
  }

  function startNewSupplier() {
    set('supplierId', '')
    set('supplierName', '')
    set('supplierContact', '')
    set('supplierPhone', '')
    set('supplierAltPhone', '')
    set('supplierEmail', '')
    set('supplierTin', '')
    set('supplierAddress', '')
    set('supplierNotes', '')
  }

  const fieldClass = 'supplier-field'
  return (
    <div className="supplier-workspace grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
      <section className="supplier-main-card">
        <div className="supplier-section-heading">
          <div>
            <h2>Supplier Information</h2>
            <p>Select or add the supplier from whom this product is sourced.</p>
          </div>
          {selected && <span className="supplier-linked"><Check size={14}/> Existing supplier linked</span>}
        </div>

        <div className="supplier-source-picker">
          <div className="min-w-0 flex-1">
            <label>Select Existing Supplier</label>
            <select value={form.supplierId} onChange={event => chooseSupplier(event.target.value)}>
              <option value="">Search supplier by name, phone or email...</option>
              {suppliers.map(item => (
                <option key={item.id} value={item.id}>
                  {item.name} · {item.phone || item.email || 'No contact'}
                </option>
              ))}
            </select>
          </div>
          <span className="supplier-or">OR</span>
          <div className="min-w-0 flex-1">
            <label>Add New Supplier</label>
            <button type="button" onClick={startNewSupplier} className="supplier-add-new">
              <Plus size={16}/> Add New Supplier
            </button>
          </div>
        </div>

        <div className="supplier-form-grid">
          <Field label="Supplier Name" required><TextInput value={form.supplierName} onChange={value => set('supplierName', value)} placeholder="Enter supplier or company name"/></Field>
          <Field label="Contact Person"><TextInput value={form.supplierContact} onChange={value => set('supplierContact', value)} placeholder="Primary contact name"/></Field>
          <Field label="Phone Number"><PhoneInput value={form.supplierPhone} onChange={value => set('supplierPhone', value)}/></Field>
          <Field label="Email"><TextInput type="email" value={form.supplierEmail} onChange={value => set('supplierEmail', value)} placeholder="supplier@company.com"/></Field>
          <Field label="Alternative Phone"><PhoneInput value={form.supplierAltPhone} onChange={value => set('supplierAltPhone', value)}/></Field>
          <Field label="Tax Identification Number (TIN)"><TextInput value={form.supplierTin} onChange={value => set('supplierTin', value)} placeholder="Enter supplier TIN"/></Field>
          <Field label="Address"><TextInput value={form.supplierAddress} onChange={value => set('supplierAddress', value)} placeholder="Street and district"/></Field>
          <Field label="City"><TextInput value={form.supplierCity} onChange={value => set('supplierCity', value)}/></Field>
          <Field label="Country"><Select value={form.supplierCountry} onChange={value => set('supplierCountry', value)} options={[['Rwanda','Rwanda'],['Kenya','Kenya'],['Uganda','Uganda'],['Tanzania','Tanzania'],['China','China'],['United Arab Emirates','United Arab Emirates']]}/></Field>
          <div className={fieldClass}><Field label="Payment Terms"><Select value={form.paymentTerms} onChange={value => set('paymentTerms', value)} options={['Due on Receipt','7 Days','15 Days','30 Days','60 Days','90 Days'].map(value => [value,value])}/><p>Controls the default invoice due date.</p></Field></div>
          <Field label="Currency"><Select value={form.supplierCurrency} onChange={value => set('supplierCurrency', value)} options={[['RWF','RWF — Rwandan Franc'],['USD','USD — US Dollar'],['EUR','EUR — Euro'],['KES','KES — Kenyan Shilling']]}/></Field>
          <div className={fieldClass}><Field label="Default Price List"><Select value={form.defaultPriceList} onChange={value => set('defaultPriceList', value)} options={[['Default Purchase Price List','Default Purchase Price List'],['Wholesale Purchase List','Wholesale Purchase List'],['Import Price List','Import Price List']]}/><p>Applied when purchasing this product.</p></Field></div>
        </div>

        <div className="mt-5">
          <Field label="Notes (Optional)">
            <textarea value={form.supplierNotes} onChange={event => set('supplierNotes', event.target.value.slice(0, 500))} className="control min-h-28 resize-none" placeholder="Add sourcing terms, delivery instructions or relationship notes..."/>
            <p className="mt-2 text-right text-[11px] font-semibold text-slate-400">{form.supplierNotes.length} / 500</p>
          </Field>
        </div>
      </section>

      <aside className="space-y-5">
        <section className="supplier-side-card supplier-summary-card">
          <h2>Supplier Summary</h2>
          <div className="supplier-company-icon"><Building2 size={25}/></div>
          <h3>{form.supplierName || 'No supplier selected'}</h3>
          <div className="supplier-summary-list">
            <SummaryLine label="Contact Person" value={form.supplierContact || 'Not provided'}/>
            <SummaryLine label="Phone" value={form.supplierPhone || 'Not provided'}/>
            <SummaryLine label="Email" value={form.supplierEmail || 'Not provided'}/>
            <SummaryLine label="Address" value={[form.supplierAddress, form.supplierCity, form.supplierCountry].filter(Boolean).join(', ') || 'Not provided'}/>
            <SummaryLine label="Payment Terms" value={form.paymentTerms}/>
          </div>
          <div className="supplier-info-note"><Info size={18}/><p>This supplier will be linked to this product. You can change the supplier after the product is created.</p></div>
        </section>

        <section className="supplier-side-card">
          <h2>Supplier Performance <span>Optional</span></h2>
          <p className="supplier-side-description">Set initial performance expectations for procurement.</p>
          <div className="supplier-performance">
            <Field label="Lead Time (Days)"><TextInput type="number" value={form.supplierLeadTime} onChange={value => set('supplierLeadTime', value)}/><p>Average delivery duration</p></Field>
            <Field label="Quality Rating">
              <div className="supplier-stars">
                {[1,2,3,4,5].map(value => (
                  <button type="button" key={value} aria-label={`${value} star rating`} onClick={() => set('supplierRating', String(value))}>
                    <Star size={21} className={value <= rating ? 'fill-amber-400 text-amber-500' : 'text-slate-300'}/>
                  </button>
                ))}
                <b>{rating}.0</b>
              </div>
            </Field>
            <Field label="Reliability"><Select value={form.supplierReliability} onChange={value => set('supplierReliability', value)} options={[['High','High'],['Medium','Medium'],['Low','Low']]}/></Field>
          </div>
        </section>
      </aside>
    </div>
  )
}

function SupplierDetails({form,set,suppliers}:{form:Form;set:<K extends keyof Form>(key:K,value:Form[K])=>void;suppliers:any[]}) {
  function choose(id:string){const supplier=suppliers.find(item=>String(item.id)===id);set('supplierId',id);if(!supplier)return;set('supplierName',supplier.name||'');set('supplierContact',supplier.contact||'');set('supplierPhone',supplier.phone||'');set('supplierEmail',supplier.email||'');set('supplierAddress',supplier.address||'');set('supplierCity',supplier.city||'Kigali');set('supplierCountry',supplier.country||'Rwanda')}
  function newSupplier(){set('supplierId','');set('supplierName','');set('supplierContact','');set('supplierPhone','');set('supplierAltPhone','');set('supplierEmail','');set('supplierTin','');set('supplierAddress','');set('supplierNotes','')}
  const rating=Math.max(0,Math.min(5,Number(form.supplierRating||0)))
  return <div className="supplier-details grid gap-4 xl:grid-cols-[minmax(0,1.55fr)_minmax(310px,.75fr)]">
    <Panel title="Supplier Information"><p className="-mt-3 text-[9px] text-slate-500">Select or add the supplier from whom this product is sourced.</p><div className="mt-5 grid items-center gap-3 rounded-md border border-slate-200 p-4 md:grid-cols-[1fr_34px_1fr]"><Field label="Select Existing Supplier"><select value={form.supplierId} onChange={event=>choose(event.target.value)} className="control"><option value="">Search supplier by name, phone or email...</option>{suppliers.map(item=><option key={item.id} value={item.id}>{item.name} · {item.phone||item.email||'No contact'}</option>)}</select></Field><span className="text-center text-[9px] font-bold text-slate-400">OR</span><div><p className="mb-1.5 text-[10px] font-bold text-slate-600">Add New Supplier</p><button onClick={newSupplier} className="flex h-10 w-full items-center justify-center gap-2 rounded-md border border-emerald-300 bg-white text-[9px] font-bold text-emerald-700 hover:bg-slate-50"><Plus size={13}/>Add New Supplier</button></div></div>
      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"><Field label="Supplier Name" required><TextInput value={form.supplierName} onChange={value=>set('supplierName',value)}/></Field><Field label="Contact Person"><TextInput value={form.supplierContact} onChange={value=>set('supplierContact',value)}/></Field><Field label="Phone Number"><PhoneInput value={form.supplierPhone} onChange={value=>set('supplierPhone',value)}/></Field><Field label="Email"><TextInput value={form.supplierEmail} onChange={value=>set('supplierEmail',value)} type="email"/></Field><Field label="Alternative Phone"><PhoneInput value={form.supplierAltPhone} onChange={value=>set('supplierAltPhone',value)}/></Field><Field label="Tax Identification Number (TIN)"><TextInput value={form.supplierTin} onChange={value=>set('supplierTin',value)}/></Field><Field label="Address"><TextInput value={form.supplierAddress} onChange={value=>set('supplierAddress',value)}/></Field><Field label="City"><TextInput value={form.supplierCity} onChange={value=>set('supplierCity',value)}/></Field><Field label="Country"><Select value={form.supplierCountry} onChange={value=>set('supplierCountry',value)} options={[['Rwanda','Rwanda'],['Kenya','Kenya'],['Uganda','Uganda'],['Tanzania','Tanzania'],['China','China'],['United Arab Emirates','United Arab Emirates']]}/></Field><Field label="Payment Terms"><Select value={form.paymentTerms} onChange={value=>set('paymentTerms',value)} options={[['Due on Receipt','Due on Receipt'],['7 Days','7 Days'],['15 Days','15 Days'],['30 Days','30 Days'],['60 Days','60 Days'],['90 Days','90 Days']]}/><p className="mt-1 text-[7px] text-slate-500">Payment due within {form.paymentTerms.toLowerCase()}</p></Field><Field label="Currency"><Select value={form.supplierCurrency} onChange={value=>set('supplierCurrency',value)} options={[['RWF','RWF - Rwandan Franc'],['USD','USD - US Dollar'],['EUR','EUR - Euro'],['KES','KES - Kenyan Shilling']]}/></Field><Field label="Default Price List"><Select value={form.defaultPriceList} onChange={value=>set('defaultPriceList',value)} options={[['Default Purchase Price List','Default Purchase Price List'],['Wholesale Purchase List','Wholesale Purchase List'],['Import Price List','Import Price List']]}/><p className="mt-1 text-[7px] text-slate-500">Used when purchasing this product</p></Field><div className="sm:col-span-2 lg:col-span-3"><Field label="Notes (Optional)"><textarea value={form.supplierNotes} onChange={event=>set('supplierNotes',event.target.value.slice(0,500))} className="control min-h-24 resize-none" placeholder="Add sourcing, delivery or relationship notes..."/><p className="mt-1 text-right font-mono text-[8px] text-slate-400">{form.supplierNotes.length} / 500</p></Field></div></div>
    </Panel>
    <aside className="space-y-4"><Panel title="Supplier Summary"><div className="text-center"><span className="mx-auto grid size-14 place-items-center rounded-full bg-emerald-50 text-emerald-700"><Building2 size={24}/></span><h3 className="mt-4 text-base font-extrabold">{form.supplierName||'No supplier selected'}</h3><div className="mx-auto mt-4 max-w-[260px] space-y-2 text-[9px]"><SummaryLine label="Contact Person" value={form.supplierContact||'—'}/><SummaryLine label="Phone" value={form.supplierPhone||'—'}/><SummaryLine label="Email" value={form.supplierEmail||'—'}/><SummaryLine label="Address" value={[form.supplierAddress,form.supplierCity,form.supplierCountry].filter(Boolean).join(', ')||'—'}/><SummaryLine label="Payment Terms" value={form.paymentTerms}/></div><div className="mt-5 flex gap-3 rounded-md bg-emerald-50/70 p-4 text-left text-[9px] leading-5 text-emerald-900"><Info size={15} className="mt-0.5 shrink-0 text-emerald-700"/><span>This supplier will be linked to this product. You can change the supplier anytime after the product is created.</span></div></div></Panel>
      <Panel title="Supplier Performance (Optional)"><p className="-mt-3 text-[8px] text-slate-500">Add performance details for this supplier.</p><div className="mt-4 space-y-4"><Field label="Lead Time (Days)"><div className="flex items-center gap-3"><TextInput type="number" value={form.supplierLeadTime} onChange={value=>set('supplierLeadTime',value)}/><span className="whitespace-nowrap text-[8px] text-slate-500">Average delivery time in days</span></div></Field><Field label="Quality Rating"><div className="flex items-center gap-3"><div className="flex rounded-md border border-slate-200 bg-white px-2 py-2">{[1,2,3,4,5].map(value=><button key={value} onClick={()=>set('supplierRating',String(value))} type="button" aria-label={`Rate supplier ${value} out of 5`} className="rating-star grid size-6 place-items-center"><Star size={17} className={value<=rating?'fill-emerald-600 text-emerald-600':'text-slate-300'}/></button>)}</div><span className="text-[8px] text-slate-500">Based on past purchases</span></div></Field><Field label="Reliability"><div className="flex items-center gap-3"><Select value={form.supplierReliability} onChange={value=>set('supplierReliability',value)} options={[['High','High'],['Medium','Medium'],['Low','Low']]}/><span className="whitespace-nowrap text-[8px] text-slate-500">Supplier reliability level</span></div></Field></div></Panel></aside>
  </div>
}

function PhoneInput({value,onChange}:{value:string;onChange:(value:string)=>void}){return <div className="flex"><span className="flex h-[42px] items-center rounded-l-md border border-r-0 border-slate-300 bg-slate-50 px-2 text-sm">🇷🇼</span><input value={value} onChange={event=>onChange(event.target.value)} placeholder="+250 788 123 456" className="control rounded-l-none"/></div>}
function SummaryLine({label,value}:{label:string;value:string}){return <p><b>{label}:</b> <span className="font-medium text-slate-600">{value}</span></p>}

function UnitsVariants({form,set}:{form:Form;set:<K extends keyof Form>(key:K,value:Form[K])=>void}) {
  const [units,setUnits]=useState([{name:form.unit||'Piece',code:'PCS',type:'Base Unit',rate:1},{name:'Box',code:'BOX',type:'Sales Unit',rate:10},{name:'Carton',code:'CTN',type:'Sales Unit',rate:50},{name:'Pallet',code:'PLT',type:'Purchase Unit',rate:1000}])
  const [base,setBase]=useState(0),[colors,setColors]=useState(['Black','White']),[models,setModels]=useState([form.model||'Standard'])
  const [unitDialog,setUnitDialog]=useState(false),[valueDialog,setValueDialog]=useState<'color'|'model'|null>(null)
  const variants=form.hasVariants?colors.flatMap(color=>models.map(model=>({color,model,sku:`${form.sku||'PRD-0001'}-${color.slice(0,2).toUpperCase()}-${model.replace(/\s/g,'').toUpperCase()}`,stock:0}))):[]
  function addUnit(name:string,rate:number){setUnits(current=>[...current,{name,code:name.slice(0,3).toUpperCase(),type:'Sales Unit',rate:Math.max(1,rate)}])}
  function addValue(type:'color'|'model',value:string){type==='color'?setColors(current=>current.includes(value)?current:[...current,value]):setModels(current=>current.includes(value)?current:[...current,value])}
  return <div className="units-variants space-y-4">
      <Panel title="Units of Measure"><div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_240px]"><div><div className="mb-3 flex gap-2 rounded-md bg-emerald-50/70 px-3 py-2.5 text-[9px] text-emerald-900"><Info size={14} className="shrink-0 text-emerald-700"/>Define how this product is sold, purchased and measured in your business.</div><div className="overflow-x-auto rounded-md border border-slate-200"><table className="w-full min-w-[700px] text-left text-[10px]"><thead><tr><th className="px-3">Unit Name</th><th>Unit Code</th><th>Unit Type</th><th>Base Unit</th><th>Conversion Rate</th><th className="px-3 text-right">Action</th></tr></thead><tbody>{units.map((unit,index)=><tr key={`${unit.name}-${index}`} className="border-t border-slate-100"><td className="px-3 py-2 font-bold">{unit.name}</td><td className="font-mono">{unit.code}</td><td><span className={`rounded px-2 py-1 text-[8px] font-bold ${unit.type==='Base Unit'?'bg-emerald-50 text-emerald-700':unit.type==='Purchase Unit'?'bg-violet-50 text-violet-700':'bg-blue-50 text-blue-700'}`}>{unit.type}</span></td><td><input type="radio" name="base-unit" checked={base===index} onChange={()=>{setBase(index);set('unit',unit.name)}} aria-label={`Use ${unit.name} as base unit`} className="size-4 accent-emerald-700"/></td><td className="font-mono">{unit.rate===1?'1':`1 ${unit.name} = ${unit.rate} ${units[base]?.name||'Piece'}`}</td><td className="px-3 text-right"><button className="icon-action"><MoreVertical size={13}/></button></td></tr>)}</tbody></table><button onClick={()=>setUnitDialog(true)} className="unit-add-button flex h-9 w-full items-center justify-center gap-2 border-t border-slate-200 bg-white text-[9px] font-bold text-emerald-700 hover:bg-slate-50"><Plus size={13}/>Add New Unit</button></div></div><Hint title="About Units">The base unit is the smallest unit of measurement for this product. All other units are converted based on the base unit. Example: 1 Box = 10 Pieces means selling one box decreases stock by 10.</Hint></div></Panel>
    <Panel title="Product Variants (Optional)"><div className="mb-4 flex flex-wrap items-start justify-between gap-3"><div><p className="text-[9px] text-slate-500">Create variants for this product, such as size, color or model.</p></div><Switch label="This product has variants" note="" value={form.hasVariants} onChange={value=>set('hasVariants',value)}/></div>{form.hasVariants&&<div className="grid gap-4 xl:grid-cols-[1.08fr_.92fr]"><div className="space-y-4"><section className="rounded-md border border-slate-200 p-4"><h3 className="text-[10px] font-extrabold">Variant Attributes</h3><p className="mt-1 text-[8px] text-slate-500">Define attributes that describe your product variants.</p><AttributeRow label="Color" values={colors} remove={value=>setColors(current=>current.filter(item=>item!==value))} add={()=>setValueDialog('color')}/><AttributeRow label="Model" values={models} remove={value=>setModels(current=>current.filter(item=>item!==value))} add={()=>setValueDialog('model')}/><button onClick={()=>setValueDialog('color')} className="mt-3 flex h-9 w-full items-center justify-center gap-2 rounded-md border border-slate-200 text-[9px] font-bold text-emerald-700"><Plus size={13}/>Add Attribute</button></section><div className="grid gap-4 sm:grid-cols-[1fr_180px]"><section className="rounded-md border border-slate-200 p-4"><h3 className="mb-3 text-[10px] font-extrabold">Variant Settings</h3><VariantCheck label="Track inventory for variants separately" note="Maintain separate stock for each variant" value={form.trackVariantStock} change={value=>set('trackVariantStock',value)}/><VariantCheck label="Allow different prices for variants" note="Set unique selling price for each variant" value={form.variantPricing} change={value=>set('variantPricing',value)}/><VariantCheck label="Generate unique SKU for each variant" note="System auto-generates variant SKUs" value={form.uniqueVariantSku} change={value=>set('uniqueVariantSku',value)}/></section><aside className="rounded-md bg-violet-50 p-4"><div className="flex gap-2 text-[9px] font-bold text-violet-700"><Info size={14}/>Variant Example</div><p className="mt-4 text-center text-[9px] leading-5 text-violet-900/75">With {colors.length} colors and {models.length} models, this product will have<br/><b>{colors.length} × {models.length} = {variants.length} variants.</b></p></aside></div></div><section className="overflow-hidden rounded-md border border-slate-200"><div className="flex items-center justify-between p-4"><h3 className="text-[10px] font-extrabold">Variants Preview</h3><span className="rounded bg-emerald-50 px-2 py-1 text-[8px] font-bold text-emerald-700">Total Variants: {variants.length}</span></div><div className="max-h-[340px] overflow-auto"><table className="w-full text-left text-[10px]"><thead><tr><th className="px-3">Color</th><th>Model</th><th>SKU (Auto)</th><th className="px-3">Stock</th></tr></thead><tbody>{variants.map(variant=><tr key={variant.sku} className="border-t border-slate-100"><td className="px-3 py-2">{variant.color}</td><td>{variant.model}</td><td className="font-mono text-[9px]">{variant.sku}</td><td className="px-3 font-mono">{variant.stock}</td></tr>)}</tbody></table></div><p className="border-t border-slate-100 p-3 text-[8px] text-slate-500">Showing {variants.length} of {variants.length} variants</p></section></div>}</Panel>
  {unitDialog&&<AddUnitDialog baseUnitName={units[base]?.name||'base units'} close={()=>setUnitDialog(false)} onSubmit={addUnit}/>}
  {valueDialog&&<PromptDialog title={`Add ${valueDialog} value`} label={valueDialog==='color'?'Color name':'Model name'} placeholder={valueDialog==='color'?'e.g. Navy Blue':'e.g. Pro Max'} required close={()=>setValueDialog(null)} onSubmit={value=>addValue(valueDialog,value)}/>}
  </div>
}
function AddUnitDialog({baseUnitName,close,onSubmit}:{baseUnitName:string;close:()=>void;onSubmit:(name:string,rate:number)=>void}){
  const[name,setName]=useState(''),[rate,setRate]=useState('1')
  function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();if(!name.trim())return;onSubmit(name.trim(),Number(rate)||1);close()}
  return <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/55 p-4 backdrop-blur-[3px]" onMouseDown={e=>e.target===e.currentTarget&&close()}>
   <form onSubmit={submit} role="dialog" aria-modal="true" className="w-full max-w-sm overflow-hidden rounded-[22px] border border-slate-200 bg-white text-slate-900 shadow-[0_30px_90px_rgba(15,35,30,.28)]">
    <div className="p-6"><div className="flex items-start justify-between"><h2 className="text-base font-extrabold text-slate-900">Add new unit</h2><button type="button" onClick={close} className="grid size-8 shrink-0 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"><X size={16}/></button></div>
     <label className="mt-4 block"><span className="mb-1.5 block text-xs font-bold text-slate-700">Unit name</span><input autoFocus required value={name} onChange={e=>setName(e.target.value)} placeholder="e.g. Bundle" className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-900 shadow-sm outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10"/></label>
     <label className="mt-3 block"><span className="mb-1.5 block text-xs font-bold text-slate-700">How many {baseUnitName} are in one {name||'unit'}?</span><input required type="number" min="1" value={rate} onChange={e=>setRate(e.target.value)} className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-900 shadow-sm outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10"/></label>
    </div>
    <div className="flex justify-end gap-2 border-t border-slate-100 bg-slate-50 px-6 py-4"><button type="button" onClick={close} className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 shadow-sm transition hover:bg-slate-50">Cancel</button><button className="rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-emerald-700/20 transition hover:bg-emerald-800">Add unit</button></div>
   </form>
  </div>
}

function AttributeRow({label,values,remove,add}:{label:string;values:string[];remove:(value:string)=>void;add:()=>void}){return <div className="mt-3 flex flex-wrap items-center gap-2"><span className="flex h-9 min-w-28 items-center rounded-md border border-slate-200 bg-white px-3 text-[9px] font-bold">{label}</span>{values.map(value=><span key={value} className="inline-flex h-9 items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-3 text-[9px] font-semibold">{value}<button onClick={()=>remove(value)} className="text-slate-400 hover:text-red-600"><X size={11}/></button></span>)}<button onClick={add} className="flex h-9 items-center gap-1 rounded-md border border-emerald-200 bg-white px-3 text-[9px] font-bold text-emerald-700"><Plus size={11}/>Add Value</button></div>}
function VariantCheck({label,note,value,change}:{label:string;note:string;value:boolean;change:(value:boolean)=>void}){return <label className="mb-3 flex cursor-pointer gap-2 last:mb-0"><input type="checkbox" checked={value} onChange={event=>change(event.target.checked)} className="mt-0.5"/><span><b className="block text-[9px]">{label}</b><small className="mt-0.5 block text-[7px] text-slate-500">{note}</small></span></label>}

function BarcodeIdentification({form,set,generated}:{form:Form;set:<K extends keyof Form>(key:K,value:Form[K])=>void;generated:string}) {
  const code=form.barcodeMode==='auto'?(form.barcode||generated):form.barcode,valid=/^\d{13}$/.test(code),prefix=categoryPrefix(form.category),sequence=code.slice(6,12)||'000000',check=code.slice(-1)||'0'
  const copies=Math.max(1,Number(form.labelCopies||1))
  function regenerate(){set('barcode',makeBarcode(form.category))}
  function download(){const svg=barcodeSvg(code),url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'})),link=document.createElement('a');link.href=url;link.download=`${form.sku||'zentro-product'}-barcode.svg`;link.click();URL.revokeObjectURL(url)}
  return <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(420px,1.08fr)]">
    <Panel title="Barcode Configuration"><p className="mb-2 text-[10px] font-bold text-slate-600">Barcode Mode</p><div className="grid gap-2 sm:grid-cols-2">{[['auto','Auto-generate','System will generate unique barcode'],['existing','Use existing barcode','Use barcode from supplier / manufacturer'],['manual','Enter manually','Type or paste barcode number']].map(([id,title,note])=><button key={id} type="button" onClick={()=>set('barcodeMode',id)} className={`flex min-h-16 gap-3 rounded-md border p-3 text-left ${form.barcodeMode===id?'border-emerald-600 bg-emerald-50':'border-slate-200 bg-white hover:border-emerald-300'}`}><span className={`mt-0.5 size-3.5 rounded-full border-2 ${form.barcodeMode===id?'border-emerald-700 bg-emerald-700 shadow-[inset_0_0_0_3px_white]':'border-slate-300'}`}/><span><b className="block text-[10px]">{title}</b><span className="mt-1 block text-[8px] font-medium text-slate-500">{note}</span></span></button>)}</div>
      <div className="mt-4 space-y-4"><Field label="Barcode Type"><Select value={form.barcodeType} onChange={value=>set('barcodeType',value)} options={[['EAN-13','EAN-13 (Recommended)'],['UPC-A','UPC-A'],['CODE-128','Code 128']]}/></Field><Field label="Category Prefix"><div className="flex"><span className="flex h-10 w-20 items-center rounded-l-md border border-r-0 border-slate-300 bg-slate-50 px-3 font-mono text-[10px] font-bold">{prefix}</span><span className="flex h-10 flex-1 items-center rounded-r-md border border-slate-300 bg-white px-3 text-[9px] font-bold text-slate-600">{form.category||'Select category'} <small className="ml-2 font-normal text-slate-400">Prefix for this category</small></span></div></Field>
      <Field label="Generated Barcode"><div className="flex"><div className={`flex h-11 flex-1 items-center rounded-l-md border px-3 font-mono text-base font-bold ${valid?'border-emerald-200 bg-emerald-50/40 text-emerald-700':'border-slate-300 bg-white text-slate-700'}`}>{code||'0000000000000'}</div><button onClick={regenerate} className="grid h-11 w-11 place-items-center rounded-r-md border border-l-0 border-slate-300 bg-white text-slate-500 hover:text-emerald-700"><RefreshCcw size={14}/></button></div><div className="mt-2 flex justify-between text-[8px]"><span className="text-slate-500">Unique barcode for this product</span><b className={valid?'text-emerald-700':'text-amber-600'}>{valid?'✓ Barcode is valid and unique':'Enter a valid 13-digit barcode'}</b></div></Field>
      {form.barcodeMode!=='auto'&&<Field label="Barcode Number"><TextInput value={form.barcode} onChange={value=>set('barcode',value.replace(/\D/g,'').slice(0,13))} placeholder="Enter 13 digits"/></Field>}
      <div className="grid grid-cols-2 gap-3"><Field label="Sequence Number"><TextInput value={sequence} onChange={()=>{}}/></Field><Field label="Check Digit"><TextInput value={check} onChange={()=>{}}/></Field></div>
      <div className="rounded-md bg-emerald-50/70 p-4"><div className="flex items-center gap-2 text-[9px] font-bold text-emerald-800"><Info size={14}/> Barcode Structure</div><div className="mt-4 grid grid-cols-4 gap-2 text-center">{[['041','Business Code'],[prefix,'Category Prefix'],[sequence,'Sequence Number'],[check,'Check Digit']].map(([value,label])=><div key={label}><b className="font-mono text-[11px] text-emerald-900">{value}</b><p className="mt-1 text-[7px] text-emerald-800/70">{label}</p></div>)}</div></div>
      <div><h3 className="mb-3 text-[10px] font-extrabold">Additional Identification</h3><div className="grid gap-3 sm:grid-cols-2"><Field label="SKU (Stock Keeping Unit)"><TextInput value={form.sku} onChange={value=>set('sku',value)}/></Field><Field label="GTIN (Global Trade Item Number)"><TextInput value={code} onChange={value=>set('barcode',value.replace(/\D/g,'').slice(0,13))}/></Field><div className="sm:col-span-2"><Field label="Internal Reference (Optional)"><TextInput value={form.internalReference} onChange={value=>set('internalReference',value)} placeholder="Enter internal reference..."/></Field></div></div></div></div>
    </Panel>
    <div className="space-y-4"><Panel title="Barcode Preview"><p className="-mt-2 text-[9px] text-slate-500">This is how the barcode will appear on the label.</p><BarcodeGraphic code={code}/><div className="flex justify-center gap-8 text-[8px] text-slate-500"><span>Symbology: {form.barcodeType}</span><span>Width: 37.29 mm</span><span>Height: 25.93 mm</span></div></Panel>
      <Panel title="Label & Printing"><div className="grid gap-4 sm:grid-cols-[1fr_auto]"><Field label="Label Template"><Select value={form.labelTemplate} onChange={value=>set('labelTemplate',value)} options={[['default','Default Product Label (40 × 25 mm)'],['compact','Compact Label (30 × 20 mm)']]}/></Field><button className="mt-[17px] flex h-10 items-center gap-2 rounded-md border border-slate-200 bg-white px-3 text-[9px] font-bold text-slate-700"><Settings size={13}/>Manage Templates</button></div><div className="mt-4 grid gap-4 sm:grid-cols-[1fr_120px]"><Field label="Label Size"><Select value={form.labelSize} onChange={value=>set('labelSize',value)} options={[['40 × 25 mm','40 × 25 mm'],['30 × 20 mm','30 × 20 mm'],['50 × 30 mm','50 × 30 mm']]}/></Field><Field label="Copies"><div className="flex h-10"><button onClick={()=>set('labelCopies',String(Math.max(1,copies-1)))} className="grid w-10 place-items-center rounded-l-md border border-slate-200 bg-white"><Minus size={12}/></button><span className="grid flex-1 place-items-center border-y border-slate-200 font-mono text-[10px]">{copies}</span><button onClick={()=>set('labelCopies',String(copies+1))} className="grid w-10 place-items-center rounded-r-md border border-slate-200 bg-white"><Plus size={12}/></button></div></Field></div><div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4"><LabelAction icon={Eye} text="Preview Label"/><LabelAction icon={Printer} text="Print Barcode" onClick={()=>window.print()}/><LabelAction icon={Download} text="Download PNG" onClick={download}/><LabelAction icon={Download} text="Download PDF" onClick={()=>window.print()}/></div><button onClick={()=>window.print()} className="mt-2 flex h-10 w-full items-center justify-center gap-2 rounded-md border border-slate-200 bg-white text-[9px] font-bold"><Printer size={13}/>Print Batch Labels</button></Panel>
      <Panel title="Barcode Rules"><div className="grid gap-4 sm:grid-cols-[1fr_190px]"><div className="space-y-3">{[['One unique barcode per product','Each product must have a unique barcode'],['Barcodes cannot be duplicated','System prevents duplicate barcodes in this business'],['Barcode can be regenerated','You can regenerate if needed before saving'],['Barcode can be replaced later','Authorized users can update barcode anytime']].map(([title,note])=><div key={title} className="flex gap-2"><Check size={13} className="mt-0.5 shrink-0 text-emerald-700"/><div><b className="block text-[9px]">{title}</b><p className="mt-0.5 text-[7px] text-slate-500">{note}</p></div></div>)}</div><div className="rounded-md bg-amber-50 p-4"><div className="flex gap-2 text-[9px] font-bold text-amber-800"><Info size={14}/>Tip</div><p className="mt-3 text-[8px] leading-5 text-amber-900/70">Barcodes are linked to product, variant and unit. You can print labels anytime from the product details page.</p></div></div></Panel></div>
  </div>
}

function Pricing({form,set}:{form:Form;set:<K extends keyof Form>(key:K,value:Form[K])=>void}) {
  const cost=Number(form.cost||0),price=Number(form.price||0),stock=Number(form.stock||0),tax=Number(form.taxRate||0)
  const margin=price-cost,marginRate=price?margin/price*100:0,markup=cost?margin/cost*100:0,totalValue=cost*stock
  const warehouses=[['Main Warehouse',stock],['Kicukiro Store',0],['Muhima Store',0],['Rubavu Store',0]] as const
  const tiers=[['Retail Price','1','9',price,0],['Wholesale Price','10','49',Math.round(price*.956),4.44],['Distributor Price','50','+',Math.round(price*.9),10]] as const
  return <div className="space-y-4">
    <Panel title="Pricing Information"><div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_300px]"><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"><Field label="Unit Cost (RWF)" required><TextInput type="number" value={form.cost} onChange={value=>set('cost',value)}/></Field><Field label="Selling Price (RWF)" required><TextInput type="number" value={form.price} onChange={value=>set('price',value)}/></Field><Field label="Tax Rate"><Select value={form.taxRate} onChange={value=>set('taxRate',value)} options={[['0','0%'],['5','5%'],['18','18%']]}/></Field><Meta label="Last Purchase Price" value={formatMoney(cost)}/><Field label="MRP (RWF)"><TextInput type="number" value={form.mrp} onChange={value=>set('mrp',value)}/></Field><Field label="Tax Type"><Select value={form.taxType} onChange={value=>set('taxType',value)} options={[['VAT','VAT'],['EXEMPT','Tax Exempt'],['ZERO','Zero Rated']]}/></Field><Meta label="Profit Margin" value={`${marginRate.toFixed(2)}%`}/><Meta label="Markup" value={`${markup.toFixed(2)}%`}/><Switch label="Price Includes Tax" note="Tax will be added on selling price" value={form.priceIncludesTax} onChange={value=>set('priceIncludesTax',value)}/></div><Hint title="How it works">Selling price is calculated from unit cost, markup and tax. You can modify any value and the others adjust automatically.</Hint></div></Panel>
    <Panel title="Inventory & Stock"><div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5"><Switch label="Track Inventory" note="Enable stock tracking for this product" value={form.trackStock} onChange={value=>set('trackStock',value)}/><UnitField label="Initial Stock" value={form.stock} unit={form.unit} onChange={value=>set('stock',value)}/><UnitField label="Reorder Level" value={form.reorderLevel} unit={form.unit} onChange={value=>set('reorderLevel',value)}/><UnitField label="Reorder Quantity" value={form.reorderQuantity} unit={form.unit} onChange={value=>set('reorderQuantity',value)}/><Switch label="Allow Negative Stock" note="Allow stock to go below zero" value={form.allowNegative} onChange={value=>set('allowNegative',value)}/></div></Panel>
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1.7fr)_minmax(300px,1fr)]"><Panel title="Warehouse Stock Distribution (Initial Stock Allocation)"><div className="overflow-x-auto"><table className="w-full min-w-[600px] text-left text-[10px]"><thead><tr><th>Warehouse</th><th>Initial Stock</th><th>Available After Save</th></tr></thead><tbody>{warehouses.map(([name,qty],index)=><tr key={name} className="border-t border-slate-100"><td className="py-2 font-bold">{name}{index===0&&<span className="ml-2 rounded bg-emerald-50 px-2 py-0.5 text-[8px] text-emerald-700">Default</span>}</td><td><span className="inline-flex items-center gap-2"><input className="h-8 w-20 rounded-md border border-slate-200 px-2 font-mono" value={qty} readOnly/><span>{form.unit}</span></span></td><td className="font-mono font-bold">{qty} {form.unit}</td></tr>)}</tbody><tfoot><tr className="border-t border-slate-200 font-bold"><td className="py-2">Total</td><td>{stock} {form.unit}</td><td>{stock} {form.unit}</td></tr></tfoot></table></div><div className="mt-3 flex gap-2 rounded-md bg-amber-50 p-3 text-[9px] leading-4 text-amber-900"><CircleAlert size={14} className="shrink-0"/>Initial stock is allocated when the product is saved.</div></Panel><Panel title="Cost & Valuation"><div className="grid gap-4 sm:grid-cols-2"><Field label="Costing Method"><Select value={form.costingMethod} onChange={value=>set('costingMethod',value)} options={[['FIFO','FIFO'],['LIFO','LIFO'],['AVERAGE','Weighted Average']]}/></Field><Meta label="Average Cost" value={formatMoney(cost)}/><Meta label="Total Stock Value" value={formatMoney(totalValue)}/><Meta label="Inventory Value (FIFO)" value={formatMoney(totalValue)}/><Meta label="Inventory Value (LIFO)" value={formatMoney(totalValue)}/><Meta label="Tax per Unit" value={formatMoney(price*tax/100)}/></div></Panel></div>
    <Panel title="Pricing Tiers (Optional)"><div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_280px]"><div className="overflow-x-auto"><table className="w-full min-w-[650px] text-left text-[10px]"><thead><tr><th>Tier Name</th><th>Min. Quantity</th><th>Max. Quantity</th><th>Selling Price (RWF)</th><th>Discount</th><th>Action</th></tr></thead><tbody>{tiers.map(tier=><tr key={tier[0]} className="border-t border-slate-100"><td className="py-2 font-bold">{tier[0]}</td><td>{tier[1]}</td><td>{tier[2]}</td><td className="font-mono font-bold">{formatMoney(tier[3])}</td><td>{tier[4].toFixed(2)}%</td><td><button className="mr-1 text-slate-500 hover:text-emerald-700"><Pencil size={12}/></button><button className="text-slate-500 hover:text-red-600"><Trash2 size={12}/></button></td></tr>)}</tbody></table><button className="mt-2 flex items-center gap-1 text-[10px] font-bold text-emerald-700"><Plus size={13}/> Add Pricing Tier</button></div><Hint title="Tier Pricing">Customers pay the price according to the quantity in their cart during sales.</Hint></div></Panel>
  </div>
}
function SaveActions({busy,close,draft,another,save}:any){return <div className="flex flex-wrap gap-2"><Button onClick={close}>Cancel</Button><Button onClick={draft} icon={Save} disabled={busy}>Save as Draft</Button><Button onClick={another} icon={PackagePlus} disabled={busy}>Save & Add Another</Button><Button primary onClick={save} icon={busy?LoaderCircle:Save} spinning={busy} disabled={busy}>Save Product</Button></div>}
function Button({children,onClick,icon:Icon,primary,disabled,spinning}:any){return <button disabled={disabled} onClick={onClick} className={`flex h-10 items-center gap-2 rounded-md border px-4 text-[10px] font-bold shadow-sm ${primary?'border-emerald-800 bg-emerald-700 text-white hover:bg-emerald-800':'border-slate-200 bg-white text-slate-700 hover:border-emerald-300 hover:text-emerald-700'}`}>{Icon&&<Icon size={14} className={spinning?'animate-spin':''}/>} {children}</button>}
function Panel({title,children}:{title:string;children:any}){return <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm"><h2 className="mb-4 text-[13px] font-extrabold">{title}</h2>{children}</section>}
function SimplePanel({title,subtitle,children}:{title:string;subtitle:string;children:any}){return <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm"><h2 className="text-base font-extrabold">{title}</h2><p className="mt-1 text-xs text-slate-500">{subtitle}</p><div className="mt-5">{children}</div></section>}
function Field({label,required,children}:{label:string;required?:boolean;children:any}){return <label className="block text-[10px] font-bold text-slate-600">{label}{required&&<b className="ml-1 text-red-500">*</b>}<div className="mt-1.5">{children}</div></label>}
function TextInput({value,onChange,placeholder,type='text'}:{value:string;onChange:(value:string)=>void;placeholder?:string;type?:string}){return <input type={type} value={value} onChange={event=>onChange(event.target.value)} placeholder={placeholder} className="control"/>}
function Select({value,onChange,options}:{value:string;onChange:(value:string)=>void;options:string[][]}){return <select value={value} onChange={event=>onChange(event.target.value)} className="control">{options.map(([id,label])=><option value={id} key={id}>{label}</option>)}</select>}
function Switch({label,note,value,onChange}:{label:string;note:string;value:boolean;onChange:(value:boolean)=>void}){return <div><p className="text-[10px] font-bold text-slate-600">{label}</p><button type="button" onClick={()=>onChange(!value)} className="mt-2 flex min-h-8 items-center gap-2 text-left"><span className={`relative h-5 w-9 rounded-full transition ${value?'bg-emerald-700':'bg-slate-300'}`}><i className={`absolute top-0.5 size-4 rounded-full bg-white shadow-sm transition ${value?'left-[18px]':'left-0.5'}`}/></span><span className="text-[9px] font-medium text-slate-500">{note}</span></button></div>}
function UnitField({label,value,unit,onChange}:{label:string;value:string;unit:string;onChange:(value:string)=>void}){return <Field label={label}><div className="flex"><input type="number" value={value} onChange={event=>onChange(event.target.value)} className="control rounded-r-none"/><span className="flex min-w-20 items-center justify-center rounded-r-md border border-l-0 border-slate-300 bg-slate-50 px-2 text-[9px] font-bold text-slate-600">{unit}</span></div></Field>}
function Hint({title,children}:{title:string;children:any}){return <aside className="h-fit rounded-md bg-emerald-50/70 p-4 text-emerald-950"><div className="flex gap-3"><Info size={15} className="mt-0.5 shrink-0 text-emerald-700"/><div><b className="text-[10px] text-emerald-800">{title}</b><p className="mt-2 text-[9px] leading-5 text-emerald-950/75">{children}</p></div></div></aside>}
function LabelAction({icon:Icon,text,onClick}:{icon:ComponentType<any>;text:string;onClick?:()=>void}){return <button onClick={onClick} className="flex h-10 items-center justify-center gap-2 rounded-md border border-slate-200 bg-white px-2 text-[8px] font-bold text-slate-700 hover:border-emerald-300 hover:text-emerald-700"><Icon size={12}/>{text}</button>}
function BarcodeGraphic({code}:{code:string}){const bars=barcodeBits(code);return <div className="mx-auto mt-5 max-w-md text-center"><svg viewBox="0 0 190 70" className="h-32 w-full" aria-label={`Barcode ${code}`}>{[...bars].map((bit,index)=>bit==='1'?<rect key={index} x={index*2} y="2" width="1.65" height={index<3||index>91||index>44&&index<50?56:50} fill="#0f172a"/>:null)}</svg><b className="font-mono text-base tracking-[.24em]">{code||'0000000000000'}</b></div>}
function Meta({label,value}:{label:string;value:string}){return <div><p className="text-[9px] font-bold text-slate-500">{label}</p><b className="mt-1 block font-mono text-[10px] text-slate-900">{value}</b></div>}

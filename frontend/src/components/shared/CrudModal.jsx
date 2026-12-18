import { X } from 'lucide-react'

export default function CrudModal({ title, description, fields, initialValues = {}, submitLabel = 'Save changes', onSubmit, onClose, error = '', isSubmitting = false }) {
  const submit = async (event) => {
    event.preventDefault()
    const data = Object.fromEntries(new FormData(event.currentTarget).entries())
    await onSubmit(data)
  }

  return <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
    <section className="reservation-modal crud-modal" role="dialog" aria-modal="true" aria-labelledby="crud-modal-title">
      <button className="icon-button modal-close" type="button" onClick={onClose} aria-label="Close form"><X /></button>
      <div className="modal-heading"><span className="eyebrow">Inventory management</span><h2 id="crud-modal-title">{title}</h2><p>{description}</p></div>
      <form className="crud-form" onSubmit={submit}>
        {fields.map((field) => <label className="profile-field" key={field.name}>
          <span>{field.label}</span>
          {field.type === 'select' ? <select name={field.name} defaultValue={String(initialValues[field.name] ?? field.defaultValue ?? '')} required={field.required !== false}>
            {field.options.map((option) => typeof option === 'string'
              ? <option key={option} value={option}>{option}</option>
              : <option key={option.value} value={option.value}>{option.label}</option>)}
          </select> : field.type === 'textarea' ? <textarea name={field.name} rows="3" defaultValue={initialValues[field.name] ?? ''} required={field.required !== false} placeholder={field.placeholder} />
            : <input name={field.name} type={field.type ?? 'text'} min={field.min} step={field.step} defaultValue={initialValues[field.name] ?? ''} required={field.required !== false} placeholder={field.placeholder} />}
        </label>)}
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="crud-form-actions"><button className="button button-secondary" type="button" onClick={onClose} disabled={isSubmitting}>Cancel</button><button className="button button-primary" type="submit" disabled={isSubmitting}>{isSubmitting ? 'Saving…' : submitLabel}</button></div>
      </form>
    </section>
  </div>
}

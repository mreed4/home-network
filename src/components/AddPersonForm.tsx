import type useAddPersonForm from '../hooks/useAddPersonForm'

function AddPersonForm({ state, idPrefix = '', className = '' }: { state: ReturnType<typeof useAddPersonForm>; idPrefix?: string; className?: string }) {
  const { name, setName, error, canEditPeople, handleSubmit } = state
  return (
    <div className={className}>
      <form className="add-person-form" onSubmit={handleSubmit}>
        <label htmlFor={`${idPrefix}person-name`}>Add a person</label>
        <div className="add-person-controls">
          <input id={`${idPrefix}person-name`} value={name} onChange={(event) => setName(event.target.value)} placeholder="Name" maxLength={80} disabled={!canEditPeople} aria-describedby={error ? `${idPrefix}person-error` : undefined} />
          <button type="submit" className="discovery-button" disabled={!canEditPeople}>Add person</button>
        </div>
      </form>
      {error && <p className="storage-notice" id={`${idPrefix}person-error`} role="alert">{error}</p>}
    </div>
  )
}

export default AddPersonForm
